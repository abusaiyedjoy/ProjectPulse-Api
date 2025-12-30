import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../config/constants';
import { sendForbidden } from '../utils/response.util';
import logger from '../utils/logger.util';

/**
 * Middleware to authorize user based on roles
 * @param allowedRoles - Array of roles that are allowed to access the route
 */
export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    // Check if user is authenticated
    if (!req.user) {
      return sendForbidden(res, 'Authentication required', 'AUTH_REQUIRED');
    }

    // Check if user role is in allowed roles
    if (!allowedRoles.includes(req.user.role)) {
      logger.warn(
        `Unauthorized access attempt by ${req.user.email} (${req.user.role}) to ${req.originalUrl}`
      );

      return sendForbidden(
        res,
        'You do not have permission to access this resource',
        'INSUFFICIENT_PERMISSIONS'
      );
    }

    // User is authorized
    next();
  };
};

/**
 * Middleware to check if user is admin
 */
export const isAdmin = authorizeRoles(UserRole.ADMIN);

/**
 * Middleware to check if user is employee
 */
export const isEmployee = authorizeRoles(UserRole.EMPLOYEE);

/**
 * Middleware to check if user is client
 */
export const isClient = authorizeRoles(UserRole.CLIENT);

/**
 * Middleware to check if user is admin or employee
 */
export const isAdminOrEmployee = authorizeRoles(UserRole.ADMIN, UserRole.EMPLOYEE);

/**
 * Middleware to check if user is admin or client
 */
export const isAdminOrClient = authorizeRoles(UserRole.ADMIN, UserRole.CLIENT);

/**
 * Middleware to check if user owns the resource or is admin
 */
export const isOwnerOrAdmin = (userIdField: string = 'userId') => {
  return (req: Request, res: Response, next: NextFunction): void | Response => {
    if (!req.user) {
      return sendForbidden(res, 'Authentication required', 'AUTH_REQUIRED');
    }

    // Admins have access to everything
    if (req.user.role === UserRole.ADMIN) {
      return next();
    }

    // Check if user owns the resource
    const resourceUserId = req.params[userIdField] || req.body[userIdField];

    if (req.user.userId !== resourceUserId) {
      return sendForbidden(
        res,
        'You can only access your own resources',
        'RESOURCE_ACCESS_DENIED'
      );
    }

    next();
  };
};

/**
 * Middleware to check if user is assigned to a project
 */
export const isProjectMember = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    if (!req.user) {
      return sendForbidden(res, 'Authentication required', 'AUTH_REQUIRED');
    }

    // Admins have access to all projects
    if (req.user.role === UserRole.ADMIN) {
      return next();
    }

    const projectId = req.params.projectId || req.body.projectId;

    if (!projectId) {
      return sendForbidden(res, 'Project ID is required', 'PROJECT_ID_REQUIRED');
    }

    // Import Project model dynamically to avoid circular dependency
    const Project = (await import('../models/Project.model')).default;
    const project = await Project.findById(projectId);

    if (!project) {
      return sendForbidden(res, 'Project not found', 'PROJECT_NOT_FOUND');
    }

    // Check if client owns the project
    if (req.user.role === UserRole.CLIENT) {
      if (project.clientId.toString() !== req.user.userId) {
        return sendForbidden(
          res,
          'You do not have access to this project',
          'PROJECT_ACCESS_DENIED'
        );
      }
      return next();
    }

    // Check if employee is assigned to the project
    if (req.user.role === UserRole.EMPLOYEE) {
      const isAssigned = project.employeeIds.some(
        (id) => id.toString() === req.user!.userId
      );

      if (!isAssigned) {
        return sendForbidden(
          res,
          'You are not assigned to this project',
          'PROJECT_NOT_ASSIGNED'
        );
      }
      return next();
    }

    return sendForbidden(res, 'Access denied', 'ACCESS_DENIED');
  } catch (error) {
    logger.error('Error in isProjectMember middleware:', error);
    return sendForbidden(res, 'Authorization failed', 'AUTH_FAILED');
  }
};