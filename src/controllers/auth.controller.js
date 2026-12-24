import { loginSchema, registerSchema } from '../auth.validation.js';
import { formatvalidationErrors } from '../utils/format.js';
import logger from '#config/logger.js';
import { COOKIE_OPTIONS } from '#config/cookies.js';
import { JWTTOKEN } from '#utils/jwt.js';
import {
    authenticateUser,
    createUser,
    findUserByEmail,
    InvalidCredentialsError,
} from '#services/auth.service.js';
import z from 'zod';

export const register = async (req, res, next) => {
    try {
        const { username, email, password, role } = req.body ?? {};

        // Validate the request body using Zod schema
        const parsedData = registerSchema.parse({
            username,
            email,
            password,
            role,
        });

        // Check if the user already exists
        const existingUser = await findUserByEmail(parsedData.email);
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const newUser = await createUser(parsedData);

        // Generate JWT token
        const token = JWTTOKEN.generateToken({
            id: newUser.id,
            role: newUser.role,
        });

        // Set the token in cookies
        COOKIE_OPTIONS.set(res, 'token', token);

        res.status(201).json({
            message: 'User registered successfully',
            token,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            const formattedErrors = formatvalidationErrors(error.issues);
            return res.status(400).json({ errors: formattedErrors });
        }
        logger.error('Failed to register user', {
            message: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
        });
        next(error);
    }
};

export const signIn = async (req, res, next) => {
    try {
        const { email, password } = loginSchema.parse(req.body ?? {});
        const user = await authenticateUser(email, password);
        const token = JWTTOKEN.generateToken({
            id: user.id,
            role: user.role,
        });

        COOKIE_OPTIONS.set(res, 'token', token);

        res.status(200).json({
            message: 'User signed in successfully',
            token,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            const formattedErrors = formatvalidationErrors(error.issues);
            return res.status(400).json({ errors: formattedErrors });
        }
        if (error instanceof InvalidCredentialsError) {
            logger.warn('Authentication failed', { message: error.message });
            return res.status(401).json({ message: error.message });
        }
        logger.error('Failed to sign in user', {
            message: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
        });
        next(error);
    }
};

export const signOut = async (req, res, next) => {
    try {
        COOKIE_OPTIONS.clear(res, 'token');
        res.status(200).json({ message: 'User signed out successfully' });
    } catch (error) {
        logger.error('Failed to sign out user', {
            message: error instanceof Error ? error.message : String(error),
            stack: error instanceof Error ? error.stack : undefined,
        });
        next(error);
    }
};
