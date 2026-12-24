import { loginSchema, registerSchema } from '../auth.validation.js';
import { formatvalidationErrors } from '../utils/format.js';
import logger from '#config/logger.js';
import { COOKIE_OPTIONS } from '#config/cookies.js';
import aj from '#config/arcjet.js';
import { JWTTOKEN } from '#utils/jwt.js';
import { protectSignup } from '@arcjet/node';
import {
  authenticateUser,
  createUser,
  findUserByEmail,
  InvalidCredentialsError,
} from '#services/auth.service.js';
import z from 'zod';

const signupProtection = aj.withRule(
  protectSignup({
    rateLimit: {
      mode: 'LIVE',
      interval: '10m',
      max: 5,
    },
    bots: {
      mode: 'LIVE',
      allow: [],
    },
    email: {
      mode: 'LIVE',
      deny: ['DISPOSABLE', 'INVALID', 'NO_MX_RECORDS'],
    },
  }),
);

export const register = async (req, res, next) => {
  try {
    const requestBody = req.body ?? {};
    const parsedRequest = registerSchema.safeParse(requestBody);
    const email = typeof requestBody.email === 'string' ? requestBody.email : '';

    const decision = await signupProtection.protect(req, {
      email,
    });

    if (decision.isDenied()) {
      if (decision.reason.isShield()) {
        logger.warn('Arcjet Shield blocked signup', { requestId: decision.id });
        return res
          .status(403)
          .json({ message: 'Signup request blocked by security protection.' });
      }
      if (decision.reason.isBot()) {
        logger.warn('Arcjet blocked bot signup', { requestId: decision.id });
        return res
          .status(403)
          .json({ message: 'Automated signup requests are not allowed.' });
      }
      if (decision.reason.isRateLimit()) {
        return res.status(429).json({
          message: 'Too many registration attempts. Try again later.',
        });
      }
      if (decision.reason.isEmail()) {
        if (parsedRequest.success) {
          return res.status(400).json({
            message: 'Please use a valid, non-disposable email address.',
          });
        }
      } else {
        return res.status(403).json({ message: 'Registration request denied' });
      }
    }

    if (decision.isErrored() && parsedRequest.success) {
      logger.error('Arcjet signup protection failed', {
        requestId: decision.id,
        message: decision.reason.message,
      });
      return res
        .status(503)
        .json({ message: 'Registration is temporarily unavailable' });
    }

    if (!parsedRequest.success) {
      return res.status(400).json({
        errors: formatvalidationErrors(parsedRequest.error.issues),
      });
    }

    const parsedData = parsedRequest.data;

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
