import { Request, Response, NextFunction } from 'express';
import * as timelineService from '../services/timeline.service';
import { sendSuccess, sendCreated } from '../utils/response.util';
import { catchAsync } from '../middlewares/errorHandler.middleware';

/**
 * @route   GET /api/timeline/project/:projectId
 * @desc    Get timeline for a project
 * @access  Private
 */
export const getProjectTimeline = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;

    const timeline = await timelineService.getProjectTimeline(projectId, limit);

    sendSuccess(res, timeline, 'Project timeline retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/timeline/user/:userId
 * @desc    Get timeline for a user
 * @access  Private
 */
export const getUserTimeline = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { userId } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;

    const timeline = await timelineService.getUserTimeline(userId, limit);

    sendSuccess(res, timeline, 'User timeline retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/timeline/recent
 * @desc    Get recent activities (admin)
 * @access  Private (Admin)
 */
export const getRecentActivities = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;

    const activities = await timelineService.getRecentActivities(limit);

    sendSuccess(res, activities, 'Recent activities retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/timeline/type/:activityType
 * @desc    Get activities by type
 * @access  Private
 */
export const getActivitiesByType = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { activityType } = req.params;
    const projectId = req.query.projectId as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;

    const activities = await timelineService.getActivitiesByType(
      activityType as any,
      projectId,
      limit
    );

    sendSuccess(res, activities, 'Activities retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/timeline
 * @desc    Create timeline activity
 * @access  Private
 */
export const createActivity = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const activityData = req.body;

    const activity = await timelineService.createActivity(activityData);

    sendCreated(res, activity, 'Activity created successfully');
  }
);

/**
 * @route   GET /api/timeline/stats
 * @desc    Get activity statistics
 * @access  Private
 */
export const getActivityStats = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.query.projectId as string;

    const stats = await timelineService.getActivityStats(projectId);

    sendSuccess(res, stats, 'Activity statistics retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/timeline/my-activities
 * @desc    Get activities for current user's projects
 * @access  Private
 */
export const getMyActivities = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    const activities = await timelineService.getUserActivitiesForProjects(userId, userRole);

    sendSuccess(res, activities, 'Your activities retrieved successfully', 200);
  }
);