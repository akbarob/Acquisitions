import logger from '#config/logger.js';
import {
    getallUsers,
    getUserById,
    updateUser,
} from '#services/users.service.js';

export const fetchAllUsers = async (req, res, next) => {
    try {
        logger.info('Fetching all users from the database');
        const allUsers = await getallUsers();
        res.json({
            message: 'Users fetched successfully',
            data: allUsers,
            count: allUsers.length,
        });
    } catch (error) {
        logger.error('Error fetching users:', error);
        return next(error);
    }
};

export const fetchUserById = async (req, res, next) => {
    const userId = Number(req.params.id);
    const authenticatedUserId = req?.user?.id;
    if (!Number.isInteger(userId) || userId < 1) {
        return res
            .status(400)
            .json({ message: 'User ID must be a positive integer' });
    }

    try {
        logger.info(`Fetching user with ID: ${userId}`);
        const user = await getUserById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        } // Block access if the IDs don't match (unless they are an admin)
        if (userId !== authenticatedUserId && req?.user?.role !== 'admin') {
            return res.status(403).json({
                error: 'Forbidden: You can only access your own data',
            });
        }
        res.json({
            message: 'User fetched successfully',
            data: user,
        });
    } catch (error) {
        logger.error(`Error fetching user with ID ${userId}:`, error);
        return next(error);
    }
};
export const updateUserById = async (req, res, next) => {
    const userId = Number(req.params.id);
    const authenticatedUserId = req?.user?.id;
    if (!Number.isInteger(userId) || userId < 1) {
        return res
            .status(400)
            .json({ message: 'User ID must be a positive integer' });
    }

    // Block access if the IDs don't match (unless they are an admin)
    if (userId !== authenticatedUserId && req?.user?.role !== 'admin') {
        return res.status(403).json({
            error: 'Forbidden: You can only access your own data',
        });
    }

    const userData = req.body ?? {};
    const hasUpdatableField = ['name', 'email', 'password'].some(
        (field) =>
            typeof userData[field] === 'string' && userData[field].length > 0,
    );
    if (!hasUpdatableField) {
        return res.status(400).json({
            message:
                'Provide a non-empty username, name, email, or password to update',
        });
    }

    try {
        logger.info(`Updating user with ID: ${userId}`);
        const updatedUser = await updateUser(userId, userData);
        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({
            message: 'User updated successfully',
            data: updatedUser,
        });
    } catch (error) {
        logger.error(`Error updating user with ID ${userId}:`, error);
        return next(error);
    }
};
