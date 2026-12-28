import { eq } from 'drizzle-orm';
import logger from '#config/logger.js';
import { users } from '#models/user.model.js';
import db from '#config/database.js';
import { hashPassword } from '#services/auth.service.js';

export const getallUsers = async () => {
    try {
        const allUsers = await db
            .select({
                id: users.id,
                role: users.role,
                name: users.name,
                email: users.email,
                created_at: users.createdAt,
                updated_at: users.updatedAt,
            })
            .from(users);
        return allUsers;
    } catch (error) {
        logger.error('Error fetching users:', error);
        throw new Error('Error fetching users');
    }
};

export const getUserById = async (id) => {
    try {
        const [user] = await db
            .select({
                id: users.id,
                role: users.role,
                name: users.name,
                email: users.email,
                created_at: users.createdAt,
                updated_at: users.updatedAt,
            })
            .from(users)
            .where(eq(users.id, id))
            .limit(1);
        return user;
    } catch (error) {
        logger.error(`Error fetching user with ID ${id}:`, error);
        throw new Error('Error fetching user by ID');
    }
};

export const updateUser = async (id, userData) => {
    try {
        const updates = {};
        const name = userData.username ?? userData.name;

        if (typeof name === 'string') {
            updates.name = name;
        }
        if (typeof userData.email === 'string') {
            updates.email = userData.email;
        }
        if (typeof userData.password === 'string' && userData.password.length > 0) {
            updates.password = await hashPassword(userData.password);
        }
        if (Object.keys(updates).length === 0) {
            return undefined;
        }

        const [updatedUser] = await db
            .update(users)
            .set(updates)
            .where(eq(users.id, id))
            .returning({
                id: users.id,
                role: users.role,
                name: users.name,
                email: users.email,
                created_at: users.createdAt,
                updated_at: users.updatedAt,
            });
        return updatedUser;
    } catch (error) {
        logger.error(`Error updating user with ID ${id}:`, error);
        throw new Error('Error updating user');
    }
};

export const deleteUser = async (id) => {
    try {
        await db.query('DELETE FROM users WHERE id = $1', [id]);
        return { message: 'User deleted successfully' };
    } catch (error) {
        logger.error(`Error deleting user with ID ${id}:`, error);
        throw new Error('Error deleting user');
    }
};
