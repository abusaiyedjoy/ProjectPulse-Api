import { Request, Response, NextFunction } from 'express';
import * as dashboardService from '../services/dashboard.service';
import { sendSuccess } from '../utils/response.util';
import { catchAsync } from '../middlewares/errorHandler.middleware';

/**
 * @route   GET /api/dashboard/admin/overview
 * @desc    Get admin dashboard overview
 * @access  Private (Admin)
 */
export const getAdminDashboard = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const dashboard = await dashboardService.getAdminDashboard();

    sendSuccess(res, dashboard, 'Admin dashboard retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/dashboard/employee/overview
 * @desc    Get employee dashboard overview
 * @access  Private (Employee)
 */
export const getEmployeeDashboard = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const employeeId = req.user!.userId;

    const dashboard = await dashboardService.getEmployeeDashboard(employeeId);

    sendSuccess(res, dashboard, 'Employee dashboard retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/dashboard/client/overview
 * @desc    Get client dashboard overview
 * @access  Private (Client)
 */
export const getClientDashboard = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const clientId = req.user!.userId;

    const dashboard = await dashboardService.getClientDashboard(clientId);

    sendSuccess(res, dashboard, 'Client dashboard retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/dashboard/stats
 * @desc    Get general dashboard statistics
 * @access  Private
 */
export const getDashboardStats = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    const stats = await dashboardService.getDashboardStats(userId, userRole);

    sendSuccess(res, stats, 'Dashboard statistics retrieved successfully', 200);
  }
);