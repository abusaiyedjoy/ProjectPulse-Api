import { body, param, query } from 'express-validator';
import { CONFIDENCE_MIN, CONFIDENCE_MAX, COMPLETION_MIN, COMPLETION_MAX } from '../config/constants';

/**
 * Validation rules for creating a check-in
 */
export const createCheckInValidator = [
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

  body('progressSummary')
    .trim()
    .notEmpty()
    .withMessage('Progress summary is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Progress summary must be between 10 and 2000 characters'),

  body('blockers')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Blockers description cannot exceed 1000 characters'),

  body('confidenceLevel')
    .notEmpty()
    .withMessage('Confidence level is required')
    .isInt({ min: CONFIDENCE_MIN, max: CONFIDENCE_MAX })
    .withMessage(`Confidence level must be between ${CONFIDENCE_MIN} and ${CONFIDENCE_MAX}`),

  body('estimatedCompletion')
    .notEmpty()
    .withMessage('Estimated completion is required')
    .isInt({ min: COMPLETION_MIN, max: COMPLETION_MAX })
    .withMessage(`Estimated completion must be between ${COMPLETION_MIN} and ${COMPLETION_MAX}%`),
];

/**
 * Validation rules for updating a check-in
 */
export const updateCheckInValidator = [
  body('progressSummary')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Progress summary must be between 10 and 2000 characters'),

  body('blockers')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Blockers description cannot exceed 1000 characters'),

  body('confidenceLevel')
    .optional()
    .isInt({ min: CONFIDENCE_MIN, max: CONFIDENCE_MAX })
    .withMessage(`Confidence level must be between ${CONFIDENCE_MIN} and ${CONFIDENCE_MAX}`),

  body('estimatedCompletion')
    .optional()
    .isInt({ min: COMPLETION_MIN, max: COMPLETION_MAX })
    .withMessage(`Estimated completion must be between ${COMPLETION_MIN} and ${COMPLETION_MAX}%`),
];

/**
 * Validation rules for check-in ID parameter
 */
export const checkInIdValidator = [
  param('id')
    .notEmpty()
    .withMessage('Check-in ID is required')
    .isMongoId()
    .withMessage('Invalid check-in ID'),
];

/**
 * Validation rules for project ID parameter
 */
export const checkInProjectIdValidator = [
  param('projectId')
    .notEmpty()
    .withMessage('Project ID is required')
    .isMongoId()
    .withMessage('Invalid project ID'),
];

/**
 * Validation rules for employee ID parameter
 */
export const checkInEmployeeIdValidator = [
  param('employeeId')
    .notEmpty()
    .withMessage('Employee ID is required')
    .isMongoId()
    .withMessage('Invalid employee ID'),
];

/**
 * Validation rules for check-in query filters
 */
export const checkInQueryValidator = [
  query('projectId')
    .optional()
    .isMongoId()
    .withMessage('Invalid project ID'),

  query('employeeId')
    .optional()
    .isMongoId()
    .withMessage('Invalid employee ID'),

  query('weekStartDate')
    .optional()
    .isISO8601()
    .withMessage('Week start date must be a valid date'),

  query('confidenceLevelMin')
    .optional()
    .isInt({ min: CONFIDENCE_MIN, max: CONFIDENCE_MAX })
    .withMessage(`Confidence level min must be between ${CONFIDENCE_MIN} and ${CONFIDENCE_MAX}`),

  query('confidenceLevelMax')
    .optional()
    .isInt({ min: CONFIDENCE_MIN, max: CONFIDENCE_MAX })
    .withMessage(`Confidence level max must be between ${CONFIDENCE_MIN} and ${CONFIDENCE_MAX}`),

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