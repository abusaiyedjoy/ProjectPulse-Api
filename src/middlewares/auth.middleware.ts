import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, extractTokenFromHeader } from '../utils/jwt.util';
import { sendUnauthorized } from '../utils/response.util';
import logger from '../utils/logger.util';

/**
 * Middleware to verify JWT token and authenticate user
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    // Extract token from Authorization header
    const token = extractTokenFromHeader(req.headers.authorization);

    if (!token) {
      return sendUnauthorized(res, 'Access token is required', 'TOKEN_REQUIRED');
    }

    // Verify token
    const decoded = verifyAccessToken(token);

    if (!decoded) {
      return sendUnauthorized(res, 'Invalid or expired token', 'TOKEN_INVALID');
    }

    // Attach user info to request object
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };

    // Log successful authentication in development
    if (process.env.NODE_ENV === 'development') {
      logger.debug(`User authenticated: ${decoded.email} (${decoded.role})`);
    }

    next();
  } catch (error: any) {
    logger.error('Authentication error:', error);

    if (error.message === 'Token expired') {
      return sendUnauthorized(res, 'Token has expired', 'TOKEN_EXPIRED');
    }

    if (error.message === 'Invalid token') {
      return sendUnauthorized(res, 'Invalid token', 'TOKEN_INVALID');
    }

    return sendUnauthorized(res, 'Authentication failed', 'AUTH_FAILED');
  }
};

/**
 * Optional authentication - doesn't fail if no token present
 */
export const optionalAuthenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);

    if (token) {
      const decoded = verifyAccessToken(token);
      
      if (decoded) {
        req.user = {
          userId: decoded.userId,
          email: decoded.email,
          role: decoded.role,
        };
      }
    }

    next();
  } catch (error) {
    // Don't fail, just continue without user
    next();
  }
};