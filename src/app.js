import express from 'express';
import logger from '#config/logger.js';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { withArcjetRouteProtection } from '#utils/withArcjetRouteProtection.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());
app.use(
    morgan('combined', {
        stream: { write: (message) => logger.info(message.trim()) },
    }),
);

app.get(
    '/',
    withArcjetRouteProtection((req, res) => {
        logger.info('Received request at / endpoint');
        res.status(200).send('Hello, World! from aquisitions-api');
    }),
);

const healthCheck = (req, res) => {
    logger.info('Received request at /health endpoint');
    res.status(200).json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
};

app.get('/health', withArcjetRouteProtection(healthCheck));
app.get('/api/health', withArcjetRouteProtection(healthCheck));

app.get(
    '/api',
    withArcjetRouteProtection((req, res) => {
        logger.info('Received request at /api endpoint');
        res.status(200).json({ message: 'API is running' });
    }),
);

app.use('/api/auth', (await import('#routes/auth.route.js')).default);

if (process.env.NODE_ENV === 'development') {
    app.use('/api/users', (await import('#routes/users.route.js')).default);
}

export default app;
