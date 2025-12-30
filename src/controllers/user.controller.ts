import { Request, Response, NextFunction } from 'express';
import * as userService from '../services/user.service';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/response.util';
import { parsePaginationParams } from '../utils/response.util';
import { SUCCESS_MESSAGES } from '../config/constants';
import { catchAsync } from '../middlewares/errorHandler.middleware';
import { IUserFilter } from '../types/user.types';

/**
 * @route   GET /api/users
 * @desc    Get all users
 * @access  Private (Admin)
 */
export const getAllUsers = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { page, limit } = parsePaginationParams(req.query);
    
    const filter: IUserFilter = {
      role: req.query.role as any,
      isActive: req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined,
      department: req.query.department as string,
      search: req.query.search as string,
    };

    const result = await userService.getAllUsers(filter, page, limit);

    sendPaginated(
      res,
      result.users,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Users retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Private
 */
export const getUserById = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const user = await userService.getUserById(id);

    sendSuccess(res, user, 'User retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/users/role/:role
 * @desc    Get users by role
 * @access  Private (Admin)
 */
export const getUsersByRole = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { role } = req.params;

    const users = await userService.getUsersByRole(role as any);

    sendSuccess(res, users, 'Users retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/users
 * @desc    Create new user
 * @access  Private (Admin)
 */
export const createUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userData = req.body;

    const user = await userService.createUser(userData);

    sendCreated(res, user, SUCCESS_MESSAGES.CREATED);
  }
);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user
 * @access  Private (Admin)
 */
export const updateUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const updateData = req.body;

    const user = await userService.updateUser(id, updateData);

    sendSuccess(res, user, SUCCESS_MESSAGES.UPDATED, 200);
  }
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user
 * @access  Private (Admin)
 */
export const deleteUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const result = await userService.deleteUser(id);

    sendSuccess(res, result, SUCCESS_MESSAGES.DELETED, 200);
  }
);

/**
 * @route   GET /api/users/stats
 * @desc    Get user statistics
 * @access  Private (Admin)
 */
export const getUserStats = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const stats = await userService.getUserStats();

    sendSuccess(res, stats, 'User statistics retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/users/available/employees
 * @desc    Get available employees
 * @access  Private (Admin)
 */
export const getAvailableEmployees = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const employees = await userService.getAvailableEmployees();

    sendSuccess(res, employees, 'Available employees retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/users/available/clients
 * @desc    Get available clients
 * @access  Private (Admin)
 */
export const getAvailableClients = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const clients = await userService.getAvailableClients();

    sendSuccess(res, clients, 'Available clients retrieved successfully', 200);
  }
);