import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';
import { sendValidationError } from '../utils/response.util';

/**
 * Middleware to validate request using express-validator
 */
export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void | Response> => {
    // Run all validations
    await Promise.all(validations.map((validation) => validation.run(req)));

    // Check for validation errors
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const formattedErrors = errors.array().map((error: any) => ({
        field: error.param || error.path,
        message: error.msg,
        value: error.value,
      }));

      return sendValidationError(
        res,
        'Validation failed',
        formattedErrors
      );
    }

    next();
  };
};

/**
 * Middleware to validate ObjectId parameter
 */
export const validateObjectId = (paramName: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    const mongoose = require('mongoose');
    const id = req.params[paramName];

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return sendValidationError(
        res,
        `Invalid ${paramName}`,
        [{ field: paramName, message: `${paramName} must be a valid ObjectId` }]
      );
    }

    next();
  };
};

/**
 * Middleware to validate multiple ObjectId parameters
 */
export const validateObjectIds = (...paramNames: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    const mongoose = require('mongoose');
    const errors: Array<{ field: string; message: string }> = [];

    paramNames.forEach((paramName) => {
      const id = req.params[paramName];
      
      if (id && !mongoose.Types.ObjectId.isValid(id)) {
        errors.push({
          field: paramName,
          message: `${paramName} must be a valid ObjectId`,
        });
      }
    });

    if (errors.length > 0) {
      return sendValidationError(res, 'Invalid parameters', errors);
    }

    next();
  };
};

/**
 * Middleware to validate request body is not empty
 */
export const validateNotEmpty = (req: Request, res: Response, next: NextFunction): void | Response => {
  if (!req.body || Object.keys(req.body).length === 0) {
    return sendValidationError(
      res,
      'Request body cannot be empty',
      [{ field: 'body', message: 'Request body is required' }]
    );
  }

  next();
};

/**
 * Middleware to validate date range
 */
export const validateDateRange = (
  startDateField: string = 'startDate',
  endDateField: string = 'endDate'
) => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    const startDate = new Date(req.body[startDateField] || req.query[startDateField] as string);
    const endDate = new Date(req.body[endDateField] || req.query[endDateField] as string);

    if (isNaN(startDate.getTime())) {
      return sendValidationError(
        res,
        'Invalid start date',
        [{ field: startDateField, message: 'Start date must be a valid date' }]
      );
    }

    if (isNaN(endDate.getTime())) {
      return sendValidationError(
        res,
        'Invalid end date',
        [{ field: endDateField, message: 'End date must be a valid date' }]
      );
    }

    if (startDate >= endDate) {
      return sendValidationError(
        res,
        'Invalid date range',
        [
          {
            field: endDateField,
            message: 'End date must be after start date',
          },
        ]
      );
    }

    next();
  };
};

/**
 * Middleware to sanitize request body
 */
export const sanitizeBody = (req: Request, res: Response, next: NextFunction): void => {
  if (req.body) {
    Object.keys(req.body).forEach((key) => {
      const value = req.body[key];
      
      // Trim strings
      if (typeof value === 'string') {
        req.body[key] = value.trim();
      }
      
      // Remove empty strings
      if (value === '') {
        delete req.body[key];
      }
    });
  }

  next();
};