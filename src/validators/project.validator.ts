import { body, param, query } from 'express-validator';
import { ProjectStatus } from '../config/constants';

/**
 * Validation rules for creating a project
 */
export const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required')
    .isLength({ min: 3, max: 200 })
    .withMessage('Project name must be between 3 and 200 characters'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Project description is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),

  body('startDate')
    .notEmpty()
    .withMessage('Start date is required')
    .isISO8601()
    .withMessage('Start date must be a valid date')
    .toDate(),

  body('endDate')
    .notEmpty()
    .withMessage('End date is required')
    .isISO8601()
    .withMessage('End date must be a valid date')
    .toDate()
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),

  body('clientId')
    .notEmpty()
    .withMessage('Client ID is required')
    .isMongoId()
    .withMessage('Invalid client ID'),

  body('employeeIds')
    .optional()
    .isArray()
    .withMessage('Employee IDs must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const mongoose = require('mongoose');
        const allValid = value.every((id: string) => 
          mongoose.Types.ObjectId.isValid(id)
        );
        if (!allValid) {
          throw new Error('All employee IDs must be valid');
        }
      }
      return true;
    }),

  body('status')
    .optional()
    .isIn(Object.values(ProjectStatus))
    .withMessage('Invalid project status'),
];

/**
 * Validation rules for updating a project
 */
export const updateProjectValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Project name must be between 3 and 200 characters'),

  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),

  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date')
    .toDate(),

  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date')
    .toDate(),

  body('status')
    .optional()
    .isIn(Object.values(ProjectStatus))
    .withMessage('Invalid project status'),

  body('clientId')
    .optional()
    .isMongoId()
    .withMessage('Invalid client ID'),

  body('employeeIds')
    .optional()
    .isArray()
    .withMessage('Employee IDs must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        const mongoose = require('mongoose');
        const allValid = value.every((id: string) => 
          mongoose.Types.ObjectId.isValid(id)
        );
        if (!allValid) {
          throw new Error('All employee IDs must be valid');
        }
      }
      return true;
    }),
];

/**
 * Validation rules for updating project status
 */
export const updateProjectStatusValidator = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(Object.values(ProjectStatus))
    .withMessage('Invalid project status'),
];

/**
 * Validation rules for project assignment
 */
export const projectAssignmentValidator = [
  body('userId')
    .notEmpty()
    .withMessage('User ID is required')
    .isMongoId()
    .withMessage('Invalid user ID'),

  body('role')
    .optional()
    .isIn(['client', 'employee'])
    .withMessage('Role must be either client or employee'),
];

/**
 * Validation rules for project ID parameter
 */
export const projectIdValidator = [
  param('id')
    .notEmpty()
    .withMessage('Project ID is required')
    .isMongoId()
    .withMessage('Invalid project ID'),
];

/**
 * Validation rules for project query filters
 */
export const projectQueryValidator = [
  query('status')
    .optional()
    .isIn(Object.values(ProjectStatus))
    .withMessage('Invalid project status'),

  query('clientId')
    .optional()
    .isMongoId()
    .withMessage('Invalid client ID'),

  query('employeeId')
    .optional()
    .isMongoId()
    .withMessage('Invalid employee ID'),

  query('search')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Search query cannot exceed 200 characters'),

  query('healthScoreMin')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Health score min must be between 0 and 100'),

  query('healthScoreMax')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Health score max must be between 0 and 100'),

  query('startDateFrom')
    .optional()
    .isISO8601()
    .withMessage('Start date from must be a valid date'),

  query('startDateTo')
    .optional()
    .isISO8601()
    .withMessage('Start date to must be a valid date'),

  query('endDateFrom')
    .optional()
    .isISO8601()
    .withMessage('End date from must be a valid date'),

  query('endDateTo')
    .optional()
    .isISO8601()
    .withMessage('End date to must be a valid date'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];