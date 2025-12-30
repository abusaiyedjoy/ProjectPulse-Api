import rateLimit from 'express-rate-limit';
import { RATE_LIMITS } from '../config/constants';
import { HTTP_STATUS } from '../config/constants';

/**
 * General API rate limiter
 */
export const apiLimiter = rateLimit({
  windowMs: RATE_LIMITS.API.WINDOW_MS,
  max: RATE_LIMITS.API.MAX_REQUESTS,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later',
    data: null,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      details: 'You have exceeded the rate limit. Please try again later.',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
  handler: (req, res) => {
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
      success: false,
      message: 'Too many requests, please try again later',
      data: null,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        details: {
          limit: RATE_LIMITS.API.MAX_REQUESTS,
          windowMs: RATE_LIMITS.API.WINDOW_MS,
          retryAfter: Math.ceil(RATE_LIMITS.API.WINDOW_MS / 1000),
        },
      },
    });
  },
});

/**
 * Strict rate limiter for sensitive operations
 */
export const strictLimiter = rateLimit({
  windowMs: RATE_LIMITS.STRICT.WINDOW_MS,
  max: RATE_LIMITS.STRICT.MAX_REQUESTS,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
    data: null,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      details: 'Rate limit exceeded for this operation',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
});

/**
 * Auth rate limiter (login, register)
 */
export const authLimiter = rateLimit({
  windowMs: RATE_LIMITS.AUTH.WINDOW_MS,
  max: RATE_LIMITS.AUTH.MAX_REQUESTS,
  message: {
    success: false,
    message: 'Too many login attempts, please try again later',
    data: null,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      details: 'Too many authentication attempts from this IP',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
  skipSuccessfulRequests: true, // Don't count successful logins
  skipFailedRequests: false, // Count failed logins
  handler: (req, res) => {
    res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
      success: false,
      message: 'Too many authentication attempts, please try again later',
      data: null,
      error: {
        code: 'AUTH_RATE_LIMIT_EXCEEDED',
        details: {
          limit: RATE_LIMITS.AUTH.MAX_REQUESTS,
          windowMs: RATE_LIMITS.AUTH.WINDOW_MS,
          retryAfter: Math.ceil(RATE_LIMITS.AUTH.WINDOW_MS / 1000),
        },
      },
    });
  },
});

/**
 * Create custom rate limiter
 */
export const createRateLimiter = (options: {
  windowMs: number;
  max: number;
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}) => {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    message: {
      success: false,
      message: options.message || 'Too many requests',
      data: null,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
      },
    },
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
    skipSuccessfulRequests: options.skipSuccessfulRequests || false,
    skipFailedRequests: options.skipFailedRequests || false,
  });
};