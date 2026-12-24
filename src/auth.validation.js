import z from 'zod';

export const registerSchema = z.object({
    username: z.string().min(3, 'Username must be at least 3 characters long'),
    email: z.email({ error: 'Invalid email address' }).toLowerCase(),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    role: z
        .enum(['user', 'admin'], 'Role must be either "user" or "admin"')
        .default('user'),
});

export const loginSchema = z.object({
    email: z.email({ error: 'Invalid email address' }).toLowerCase(),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
});
