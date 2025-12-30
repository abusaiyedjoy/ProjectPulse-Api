import { Response } from 'express';
import { HTTP_STATUS } from '../config/constants';

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T | null;
  error?: {
    code: string;
    details?: any;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Send success response
 */
export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = HTTP_STATUS.OK
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
  };

  return res.status(statusCode).json(response);
};

/**
 * Send created response (201)
 */
export const sendCreated = <T>(
  res: Response,
  data: T,
  message = 'Resource created successfully'
): Response => {
  return sendSuccess(res, data, message, HTTP_STATUS.CREATED);
};

/**
 * Send no content response (204)
 */
export const sendNoContent = (res: Response): Response => {
  return res.status(HTTP_STATUS.NO_CONTENT).send();
};

/**
 * Send error response
 */
export const sendError = (
  res: Response,
  message: string,
  errorCode: string,
  statusCode = HTTP_STATUS.BAD_REQUEST,
  details?: any
): Response => {
  const response: ApiResponse = {
    success: false,
    message,
    data: null,
    error: {
      code: errorCode,
      details,
    },
  };

  return res.status(statusCode).json(response);
};

/**
 * Send bad request error (400)
 */
export const sendBadRequest = (
  res: Response,
  message = 'Bad request',
  errorCode = 'BAD_REQUEST',
  details?: any
): Response => {
  return sendError(res, message, errorCode, HTTP_STATUS.BAD_REQUEST, details);
};

/**
 * Send unauthorized error (401)
 */
export const sendUnauthorized = (
  res: Response,
  message = 'Unauthorized',
  errorCode = 'UNAUTHORIZED'
): Response => {
  return sendError(res, message, errorCode, HTTP_STATUS.UNAUTHORIZED);
};

/**
 * Send forbidden error (403)
 */
export const sendForbidden = (
  res: Response,
  message = 'Access forbidden',
  errorCode = 'FORBIDDEN'
): Response => {
  return sendError(res, message, errorCode, HTTP_STATUS.FORBIDDEN);
};

/**
 * Send not found error (404)
 */
export const sendNotFound = (
  res: Response,
  message = 'Resource not found',
  errorCode = 'NOT_FOUND'
): Response => {
  return sendError(res, message, errorCode, HTTP_STATUS.NOT_FOUND);
};

/**
 * Send conflict error (409)
 */
export const sendConflict = (
  res: Response,
  message = 'Resource already exists',
  errorCode = 'CONFLICT'
): Response => {
  return sendError(res, message, errorCode, HTTP_STATUS.CONFLICT);
};

/**
 * Send validation error (422)
 */
export const sendValidationError = (
  res: Response,
  message = 'Validation failed',
  details?: any
): Response => {
  return sendError(
    res,
    message,
    'VALIDATION_ERROR',
    HTTP_STATUS.UNPROCESSABLE_ENTITY,
    details
  );
};

/**
 * Send internal server error (500)
 */
export const sendInternalError = (
  res: Response,
  message = 'Internal server error',
  errorCode = 'INTERNAL_ERROR',
  details?: any
): Response => {
  return sendError(res, message, errorCode, HTTP_STATUS.INTERNAL_SERVER_ERROR, details);
};

/**
 * Send paginated response
 */
export const sendPaginated = <T>(
  res: Response,
  data: T[],
  page: number,
  limit: number,
  total: number,
  message = 'Success'
): Response => {
  const totalPages = Math.ceil(total / limit);

  const response: ApiResponse<T[]> = {
    success: true,
    message,
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };

  return res.status(HTTP_STATUS.OK).json(response);
};

/**
 * Parse pagination parameters from query
 */
export const parsePaginationParams = (query: any): {
  page: number;
  limit: number;
  skip: number;
} => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/**
 * Parse sort parameters from query
 */
export const parseSortParams = (query: any): Record<string, 1 | -1> => {
  if (!query.sort) {
    return { createdAt: -1 }; // Default sort
  }

  const sortParams: Record<string, 1 | -1> = {};
  const sortFields = query.sort.split(',');

  sortFields.forEach((field: string) => {
    if (field.startsWith('-')) {
      sortParams[field.substring(1)] = -1;
    } else {
      sortParams[field] = 1;
    }
  });

  return sortParams;
};