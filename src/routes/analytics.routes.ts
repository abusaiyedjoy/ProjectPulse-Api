import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isAdmin } from '../middlewares/roleAuth.middleware';
import { validateObjectId } from '../middlewares/validate.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/analytics/portfolio
 * @desc    Get portfolio analytics
 * @access  Private (Admin)
 */
router.get('/portfolio', isAdmin, analyticsController.getPortfolioAnalytics);

/**
 * @route   POST /api/analytics/compare-projects
 * @desc    Compare multiple projects
 * @access  Private (Admin)
 */
router.post('/compare-projects', isAdmin, analyticsController.compareProjects);

/**
 * @route   GET /api/analytics/risks
 * @desc    Get risk analytics
 * @access  Private
 */
router.get('/risks', analyticsController.getRiskAnalytics);

/**
 * @route   GET /api/analytics/chart-data/:projectId
 * @desc    Get chart data for visualization
 * @access  Private
 */
router.get(
  '/chart-data/:projectId',
  validateObjectId('projectId'),
  analyticsController.getChartData
);

/**
 * @route   GET /api/analytics/health-trends/:projectId
 * @desc    Get health score trends
 * @access  Private
 */
router.get(
  '/health-trends/:projectId',
  validateObjectId('projectId'),
  analyticsController.getHealthScoreTrends
);

/**
 * @route   GET /api/analytics/client-satisfaction/:projectId
 * @desc    Get client satisfaction analytics
 * @access  Private
 */
router.get(
  '/client-satisfaction/:projectId',
  validateObjectId('projectId'),
  analyticsController.getClientSatisfactionAnalytics
);

/**
 * @route   GET /api/analytics/employee-confidence/:projectId
 * @desc    Get employee confidence analytics
 * @access  Private
 */
router.get(
  '/employee-confidence/:projectId',
  validateObjectId('projectId'),
  analyticsController.getEmployeeConfidenceAnalytics
);

/**
 * @route   GET /api/analytics/project-progress/:projectId
 * @desc    Get project progress analytics
 * @access  Private
 */
router.get(
  '/project-progress/:projectId',
  validateObjectId('projectId'),
  analyticsController.getProjectProgressAnalytics
);

export default router;