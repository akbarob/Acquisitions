import jwt from 'jsonwebtoken';

const JWT_SECRET =
    process.env.JWT_SECRET || 'your-secret-key-please-change-this';

const JWT_EXPIRATION = '1h'; // Token expiration time

export const JWTTOKEN = {
    generateToken: (payload) => {
        try {
            return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRATION });
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    },

    verifyToken: (token) => {
        try {
            return jwt.verify(token, JWT_SECRET);
        } catch (error) {
            throw new Error('Invalid or expired token');
        }
    },
};
