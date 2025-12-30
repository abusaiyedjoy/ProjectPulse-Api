import { Request, Response, NextFunction } from 'express';
import * as healthScoreService from '../services/healthScore.service';
import { sendSuccess } from '../utils/response.util';
import { catchAsync } from '../middlewares/errorHandler.middleware';

/**
 * @route   GET /api/health-score/:projectId
 * @desc    Calculate and get health score
 * @access  Private
 */
export const getHealthScore = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;

    const healthScore = await healthScoreService.calculateHealthScore(projectId);

    sendSuccess(
      res,
      { healthScore },
      'Health score calculated successfully',
      200
    );
  }
);

/**
 * @route   GET /api/health-score/:projectId/breakdown
 * @desc    Get detailed health score breakdown
 * @access  Private
 */
export const getHealthScoreBreakdown = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;

    const breakdown = await healthScoreService.getHealthScoreBreakdown(projectId);

    sendSuccess(res, breakdown, 'Health score breakdown retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/health-score/recalculate/:projectId
 * @desc    Force recalculate health score
 * @access  Private (Admin)
 */
export const recalculateHealthScore = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;

    await healthScoreService.updateProjectHealthScore(projectId);

    sendSuccess(
      res,
      { message: 'Health score recalculated successfully' },
      'Health score recalculated successfully',
      200
    );
  }
);

/**
 * @route   GET /api/health-score/history/:projectId
 * @desc    Get health score history
 * @access  Private
 */
export const getHealthScoreHistory = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const weeks = req.query.weeks ? parseInt(req.query.weeks as string) : 12;

    // This would require storing historical health scores
    // For now, return the current breakdown
    const breakdown = await healthScoreService.getHealthScoreBreakdown(projectId);

    sendSuccess(res, breakdown, 'Health score history retrieved successfully', 200);
  }
);