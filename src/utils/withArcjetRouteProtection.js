import aj from '#config/arcjet.js';
import logger from '#config/logger.js';

export const withArcjetRouteProtection = (handler) => async (req, res, next) => {
  let decision;

  try {
    decision = await aj.protect(req);
  } catch (error) {
    logger.error('Arcjet route protection threw an error', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return next(error);
  }

  if (decision.isDenied()) {
    if (decision.reason.isRateLimit()) {
      logger.warn('Arcjet rate limit exceeded', { requestId: decision.id });
      return res
        .status(429)
        .json({ message: 'Too many requests. Try again later.' });
    }

    if (decision.reason.isShield()) {
      logger.warn('Arcjet Shield blocked a request', {
        requestId: decision.id,
      });
    }

    return res.status(403).json({ message: 'Request denied' });
  }

  if (decision.isErrored()) {
    logger.error('Arcjet route protection failed', {
      requestId: decision.id,
      message: decision.reason.message,
    });
    return res
      .status(503)
      .json({ message: 'Request protection is temporarily unavailable' });
  }

  return handler(req, res, next);
};
