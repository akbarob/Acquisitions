import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import db from '../config/database.js';
import { users } from '#models/user.model.js';

export class InvalidCredentialsError extends Error {
    constructor() {
        super('Invalid email or password');
        this.name = 'InvalidCredentialsError';
    }
}

export const hashPassword = (password) => bcrypt.hash(password, 10);

export const comparePassword = (password, hashedPassword) =>
    bcrypt.compare(password, hashedPassword);

export const findUserByEmail = async (email) => {
    const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    return user;
};

export const createUser = async ({ username, email, password, role }) => {
    const hashedPassword = await hashPassword(password);
    const [user] = await db
        .insert(users)
        .values({
            name: username,
            email,
            password: hashedPassword,
            role,
        })
        .returning({ id: users.id, role: users.role });

    return user;
};

export const authenticateUser = async (email, password) => {
    const [user] = await db
        .select({
            id: users.id,
            name: users.name,
            email: users.email,
            password: users.password,
            role: users.role,
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    if (!user || !(await comparePassword(password, user.password))) {
        throw new InvalidCredentialsError();
    }

    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
    };
};
