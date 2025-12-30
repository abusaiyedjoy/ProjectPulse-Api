import { body, param, query } from 'express-validator';
import { RATING_MIN, RATING_MAX } from '../config/constants';

/**
 * Validation rules for creating feedback
 */
export const createFeedbackValidator = [
  body('projectId')
    .notEmpty()
    .withMessage('Project ID is required')
    .isMongoId()
    .withMessage('Invalid project ID'),

  body('weekStartDate')
    .notEmpty()
    .withMessage('Week start date is required')
    .isISO8601()
    .withMessage('Week start date must be a valid date')
    .toDate(),

  body('satisfactionRating')
    .notEmpty()
    .withMessage('Satisfaction rating is required')
    .isInt({ min: RATING_MIN, max: RATING_MAX })
    .withMessage(`Satisfaction rating must be between ${RATING_MIN} and ${RATING_MAX}`),

  body('communicationRating')
    .notEmpty()
    .withMessage('Communication rating is required')
    .isInt({ min: RATING_MIN, max: RATING_MAX })
    .withMessage(`Communication rating must be between ${RATING_MIN} and ${RATING_MAX}`),

  body('comments')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Comments cannot exceed 2000 characters'),

  body('issueFlag')
    .optional()
    .isBoolean()
    .withMessage('Issue flag must be a boolean'),
];

/**
 * Validation rules for updating feedback
 */
export const updateFeedbackValidator = [
  body('satisfactionRating')
    .optional()
    .isInt({ min: RATING_MIN, max: RATING_MAX })
    .withMessage(`Satisfaction rating must be between ${RATING_MIN} and ${RATING_MAX}`),

  body('communicationRating')
    .optional()
    .isInt({ min: RATING_MIN, max: RATING_MAX })
    .withMessage(`Communication rating must be between ${RATING_MIN} and ${RATING_MAX}`),

  body('comments')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Comments cannot exceed 2000 characters'),

  body('issueFlag')
    .optional()
    .isBoolean()
    .withMessage('Issue flag must be a boolean'),
];

/**
 * Validation rules for feedback ID parameter
 */
export const feedbackIdValidator = [
  param('id')
    .notEmpty()
    .withMessage('Feedback ID is required')
    .isMongoId()
    .withMessage('Invalid feedback ID'),
];

/**
 * Validation rules for project ID parameter
 */
export const feedbackProjectIdValidator = [
  param('projectId')
    .notEmpty()
    .withMessage('Project ID is required')
    .isMongoId()
    .withMessage('Invalid project ID'),
];

/**
 * Validation rules for client ID parameter
 */
export const feedbackClientIdValidator = [
  param('clientId')
    .notEmpty()
    .withMessage('Client ID is required')
    .isMongoId()
    .withMessage('Invalid client ID'),
];

/**
 * Validation rules for feedback query filters
 */
export const feedbackQueryValidator = [
  query('projectId')
    .optional()
    .isMongoId()
    .withMessage('Invalid project ID'),

  query('clientId')
    .optional()
    .isMongoId()
    .withMessage('Invalid client ID'),

  query('weekStartDate')
    .optional()
    .isISO8601()
    .withMessage('Week start date must be a valid date'),

  query('issueFlag')
    .optional()
    .isBoolean()
    .withMessage('Issue flag must be a boolean'),

  query('satisfactionRatingMin')
    .optional()
    .isInt({ min: RATING_MIN, max: RATING_MAX })
    .withMessage(`Satisfaction rating min must be between ${RATING_MIN} and ${RATING_MAX}`),

  query('satisfactionRatingMax')
    .optional()
    .isInt({ min: RATING_MIN, max: RATING_MAX })
    .withMessage(`Satisfaction rating max must be between ${RATING_MIN} and ${RATING_MAX}`),

  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),

  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];