import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isAdmin, isEmployee, isClient } from '../middlewares/roleAuth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/dashboard/stats
 * @desc    Get general dashboard statistics
 * @access  Private
 */
router.get('/stats', dashboardController.getDashboardStats);

/**
 * @route   GET /api/dashboard/admin/overview
 * @desc    Get admin dashboard overview
 * @access  Private (Admin)
 */
router.get('/admin/overview', isAdmin, dashboardController.getAdminDashboard);

/**
 * @route   GET /api/dashboard/employee/overview
 * @desc    Get employee dashboard overview
 * @access  Private (Employee)
 */
router.get('/employee/overview', isEmployee, dashboardController.getEmployeeDashboard);

/**
 * @route   GET /api/dashboard/client/overview
 * @desc    Get client dashboard overview
 * @access  Private (Client)
 */
router.get('/client/overview', isClient, dashboardController.getClientDashboard);

export default router;