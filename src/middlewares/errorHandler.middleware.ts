import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants';
import { NODE_ENV } from '../config/env';
import logger from '../utils/logger.util';
import { ApiResponse } from '../utils/response.util';

/**
 * Custom error class
 */
export class AppError extends Error {
  statusCode: number;
  errorCode: string;
  isOperational: boolean;

  constructor(
    message: string,
    statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    errorCode: string = ERROR_CODES.INTERNAL_ERROR
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Handle Mongoose CastError (Invalid ObjectId)
 */
const handleCastError = (error: mongoose.Error.CastError): AppError => {
  const message = `Invalid ${error.path}: ${error.value}`;
  return new AppError(message, HTTP_STATUS.BAD_REQUEST, ERROR_CODES.INVALID_INPUT);
};

/**
 * Handle Mongoose Duplicate Key Error
 */
const handleDuplicateKeyError = (error: any): AppError => {
  const field = Object.keys(error.keyValue)[0];
  const value = error.keyValue[field];
  const message = `${field} '${value}' already exists`;
  return new AppError(message, HTTP_STATUS.CONFLICT, ERROR_CODES.DUPLICATE_ENTRY);
};

/**
 * Handle Mongoose Validation Error
 */
const handleValidationError = (error: mongoose.Error.ValidationError): AppError => {
  const errors = Object.values(error.errors).map((err: any) => err.message);
  const message = `Validation failed: ${errors.join(', ')}`;
  return new AppError(message, HTTP_STATUS.UNPROCESSABLE_ENTITY, ERROR_CODES.VALIDATION_ERROR);
};

/**
 * Handle JWT Errors
 */
const handleJWTError = (): AppError => {
  return new AppError(
    'Invalid token. Please log in again',
    HTTP_STATUS.UNAUTHORIZED,
    ERROR_CODES.TOKEN_INVALID
  );
};

const handleJWTExpiredError = (): AppError => {
  return new AppError(
    'Token expired. Please log in again',
    HTTP_STATUS.UNAUTHORIZED,
    ERROR_CODES.TOKEN_EXPIRED
  );
};

/**
 * Send error response in development
 */
const sendErrorDev = (error: AppError, res: Response): void => {
  const response: ApiResponse = {
    success: false,
    message: error.message,
    data: null,
    error: {
      code: error.errorCode || ERROR_CODES.INTERNAL_ERROR,
      details: {
        statusCode: error.statusCode,
        stack: error.stack,
        isOperational: error.isOperational,
      },
    },
  };

  res.status(error.statusCode).json(response);
};

/**
 * Send error response in production
 */
const sendErrorProd = (error: AppError, res: Response): void => {
  // Operational, trusted error: send message to client
  if (error.isOperational) {
    const response: ApiResponse = {
      success: false,
      message: error.message,
      data: null,
      error: {
        code: error.errorCode || ERROR_CODES.INTERNAL_ERROR,
      },
    };

    res.status(error.statusCode).json(response);
  } else {
    // Programming or unknown error: don't leak error details
    logger.error('ERROR 💥', error);

    const response: ApiResponse = {
      success: false,
      message: 'Something went wrong',
      data: null,
      error: {
        code: ERROR_CODES.INTERNAL_ERROR,
      },
    };

    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json(response);
  }
};

/**
 * Global error handler middleware
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  error.errorCode = err.errorCode || ERROR_CODES.INTERNAL_ERROR;
  error.isOperational = err.isOperational !== undefined ? err.isOperational : false;

  // Log error
  logger.error(`Error: ${error.message}`, {
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userId: req.user?.userId,
    stack: err.stack,
  });

  // Handle specific error types
  if (err.name === 'CastError') {
    error = handleCastError(err);
  }

  if (err.code === 11000) {
    error = handleDuplicateKeyError(err);
  }

  if (err.name === 'ValidationError') {
    error = handleValidationError(err);
  }

  if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  }

  if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  }

  // Send error response
  if (NODE_ENV === 'development') {
    sendErrorDev(error, res);
  } else {
    sendErrorProd(error, res);
  }
};

/**
 * Async error wrapper - catches errors in async route handlers
 */
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Not found error handler
 */
export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  const error = new AppError(
    `Route ${req.originalUrl} not found`,
    HTTP_STATUS.NOT_FOUND,
    ERROR_CODES.RESOURCE_NOT_FOUND
  );
  next(error);
};