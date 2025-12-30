import { Request, Response, NextFunction } from 'express';
import * as analyticsService from '../services/analytics.service';
import { sendSuccess } from '../utils/response.util';
import { catchAsync } from '../middlewares/errorHandler.middleware';

/**
 * @route   GET /api/analytics/health-trends/:projectId
 * @desc    Get health score trends
 * @access  Private
 */
export const getHealthScoreTrends = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const weeks = req.query.weeks ? parseInt(req.query.weeks as string) : 12;

    const trends = await analyticsService.getHealthScoreTrends(projectId, weeks);

    sendSuccess(res, trends, 'Health score trends retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/analytics/client-satisfaction/:projectId
 * @desc    Get client satisfaction analytics
 * @access  Private
 */
export const getClientSatisfactionAnalytics = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;

    const analytics = await analyticsService.getClientSatisfactionAnalytics(projectId);

    sendSuccess(res, analytics, 'Client satisfaction analytics retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/analytics/employee-confidence/:projectId
 * @desc    Get employee confidence analytics
 * @access  Private
 */
export const getEmployeeConfidenceAnalytics = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;

    const analytics = await analyticsService.getEmployeeConfidenceAnalytics(projectId);

    sendSuccess(res, analytics, 'Employee confidence analytics retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/analytics/project-progress/:projectId
 * @desc    Get project progress analytics
 * @access  Private
 */
export const getProjectProgressAnalytics = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;

    const analytics = await analyticsService.getProjectProgressAnalytics(projectId);

    sendSuccess(res, analytics, 'Project progress analytics retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/analytics/risks
 * @desc    Get risk analytics
 * @access  Private
 */
export const getRiskAnalytics = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.query.projectId as string;

    const analytics = await analyticsService.getRiskAnalytics(projectId);

    sendSuccess(res, analytics, 'Risk analytics retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/analytics/compare-projects
 * @desc    Compare multiple projects
 * @access  Private (Admin)
 */
export const compareProjects = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectIds } = req.body;

    const comparison = await analyticsService.compareProjects(projectIds);

    sendSuccess(res, comparison, 'Project comparison retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/analytics/portfolio
 * @desc    Get portfolio analytics
 * @access  Private (Admin)
 */
export const getPortfolioAnalytics = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const analytics = await analyticsService.getPortfolioAnalytics();

    sendSuccess(res, analytics, 'Portfolio analytics retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/analytics/chart-data/:projectId
 * @desc    Get chart data for visualization
 * @access  Private
 */
export const getChartData = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const dataType = req.query.type as 'confidence' | 'satisfaction' | 'progress' | 'health';
    const weeks = req.query.weeks ? parseInt(req.query.weeks as string) : 12;

    const chartData = await analyticsService.getChartData(projectId, dataType, weeks);

    sendSuccess(res, chartData, 'Chart data retrieved successfully', 200);
  }
);