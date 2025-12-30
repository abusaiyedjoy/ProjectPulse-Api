import { body, param, query } from 'express-validator';
import { RiskSeverity, RiskStatus } from '../config/constants';

/**
 * Validation rules for creating a risk
 */
export const createRiskValidator = [
  body('projectId')
    .notEmpty()
    .withMessage('Project ID is required')
    .isMongoId()
    .withMessage('Invalid project ID'),

  body('title')
    .trim()
    .notEmpty()
    .withMessage('Risk title is required')
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Risk description is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),

  body('severity')
    .notEmpty()
    .withMessage('Risk severity is required')
    .isIn(Object.values(RiskSeverity))
    .withMessage('Invalid risk severity'),

  body('mitigationPlan')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Mitigation plan cannot exceed 2000 characters'),
];

/**
 * Validation rules for updating a risk
 */
export const updateRiskValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),

  body('severity')
    .optional()
    .isIn(Object.values(RiskSeverity))
    .withMessage('Invalid risk severity'),

  body('status')
    .optional()
    .isIn(Object.values(RiskStatus))
    .withMessage('Invalid risk status'),

  body('mitigationPlan')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Mitigation plan cannot exceed 2000 characters'),
];

/**
 * Validation rules for updating risk status
 */
export const updateRiskStatusValidator = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(RiskStatus))
    .withMessage('Invalid risk status'),
];

/**
 * Validation rules for risk ID parameter
 */
export const riskIdValidator = [
  param('id')
    .notEmpty()
    .withMessage('Risk ID is required')
    .isMongoId()
    .withMessage('Invalid risk ID'),
];

/**
 * Validation rules for project ID parameter
 */
export const riskProjectIdValidator = [
  param('projectId')
    .notEmpty()
    .withMessage('Project ID is required')
    .isMongoId()
    .withMessage('Invalid project ID'),
];

/**
 * Validation rules for severity parameter
 */
export const riskSeverityValidator = [
  param('level')
    .notEmpty()
    .withMessage('Severity level is required')
    .isIn(Object.values(RiskSeverity))
    .withMessage('Invalid risk severity level'),
];

/**
 * Validation rules for status parameter
 */
export const riskStatusValidator = [
  param('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(RiskStatus))
    .withMessage('Invalid risk status'),
];

/**
 * Validation rules for risk query filters
 */
export const riskQueryValidator = [
  query('projectId')
    .optional()
    .isMongoId()
    .withMessage('Invalid project ID'),

  query('severity')
    .optional()
    .isIn(Object.values(RiskSeverity))
    .withMessage('Invalid risk severity'),

  query('status')
    .optional()
    .isIn(Object.values(RiskStatus))
    .withMessage('Invalid risk status'),

  query('reportedBy')
    .optional()
    .isMongoId()
    .withMessage('Invalid reporter ID'),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Search query cannot exceed 200 characters'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];