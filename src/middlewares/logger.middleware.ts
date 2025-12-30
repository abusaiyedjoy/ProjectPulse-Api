import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger.util';
import { NODE_ENV } from '../config/env';

/**
 * Custom request logger middleware
 */
export const loggerMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Start time
  const startTime = Date.now();

  // Store original end function
  const originalEnd = res.end;

  // Override end function to log after response
  res.end = function (chunk?: any, encoding?: any, callback?: any): any {
    // Restore original end function
    res.end = originalEnd;

    // Calculate duration
    const duration = Date.now() - startTime;

    // Log request details
    const logData = {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent'),
      userId: req.user?.userId || 'anonymous',
      timestamp: new Date().toISOString(),
    };

    // Determine log level based on status code
    if (res.statusCode >= 500) {
      logger.error('Request error', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('Request warning', logData);
    } else if (NODE_ENV === 'development') {
      logger.info(
        `${logData.method} ${logData.url} ${logData.statusCode} - ${logData.duration}`
      );
    }

    // Call original end function
    return res.end.call(this, chunk, encoding, callback);
  };

  next();
};

/**
 * Log specific routes in detail (for debugging)
 */
export const detailedLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const logData = {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.originalUrl,
    headers: req.headers,
    query: req.query,
    body: req.body,
    ip: req.ip,
    userId: req.user?.userId,
  };

  // Don't log sensitive information
  if (logData.body && logData.body.password) {
    logData.body.password = '[REDACTED]';
  }

  logger.debug('Detailed request log', logData);

  next();
};

/**
 * Log slow requests (requests taking more than threshold)
 */
export const slowRequestLogger = (thresholdMs: number = 1000) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();

    const originalEnd = res.end;

    res.end = function (chunk?: any, encoding?: any, callback?: any): any {
      res.end = originalEnd;

      const duration = Date.now() - startTime;

      if (duration > thresholdMs) {
        logger.warn('Slow request detected', {
          method: req.method,
          url: req.originalUrl,
          duration: `${duration}ms`,
          threshold: `${thresholdMs}ms`,
          userId: req.user?.userId,
        });
      }

      return res.end.call(this, chunk, encoding, callback);
    };

    next();
  };
};

/**
 * Log authentication attempts
 */
export const authLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const originalJson = res.json;

  res.json = function (body: any): any {
    // Log authentication result
    const success = body.success !== false;
    const email = req.body.email || 'unknown';

    if (success) {
      logger.info('Authentication successful', {
        email,
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
    } else {
      logger.warn('Authentication failed', {
        email,
        ip: req.ip,
        reason: body.message || 'unknown',
      });
    }

    return originalJson.call(this, body);
  };

  next();
};

/**
 * Log database operations
 */
export const dbOperationLogger = (operation: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    logger.debug('Database operation', {
      operation,
      method: req.method,
      url: req.originalUrl,
      userId: req.user?.userId,
    });

    next();
  };
};