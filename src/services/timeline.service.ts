import Timeline from '../models/Timeline.model';
import Project from '../models/Project.model';
import { AppError } from '../middlewares/errorHandler.middleware';
import { HTTP_STATUS, ERROR_CODES, ActivityType, UserRole } from '../config/constants';
import logger from '../utils/logger.util';

/**
 * Get timeline activities for a project
 */
export const getProjectTimeline = async (
  projectId: string,
  limit?: number
) => {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    const query = Timeline.find({ projectId })
      .populate('performedBy', 'name email role')
      .sort({ timestamp: -1 });

    if (limit) {
      query.limit(limit);
    }

    const activities = await query;
    return activities;
  } catch (error) {
    logger.error('Get project timeline error:', error);
    throw error;
  }
};

/**
 * Get timeline activities by user
 */
export const getUserTimeline = async (
  userId: string,
  limit?: number
) => {
  try {
    const query = Timeline.find({ performedBy: userId })
      .populate('projectId', 'name status')
      .sort({ timestamp: -1 });

    if (limit) {
      query.limit(limit);
    }

    const activities = await query;
    return activities;
  } catch (error) {
    logger.error('Get user timeline error:', error);
    throw error;
  }
};

/**
 * Get recent activities across all projects (admin)
 */
export const getRecentActivities = async (limit: number = 20) => {
  try {
    const activities = await Timeline.find()
      .populate('performedBy', 'name email role')
      .populate('projectId', 'name status')
      .sort({ timestamp: -1 })
      .limit(limit);

    return activities;
  } catch (error) {
    logger.error('Get recent activities error:', error);
    throw error;
  }
};

/**
 * Get activities by type
 */
export const getActivitiesByType = async (
  activityType: ActivityType,
  projectId?: string,
  limit?: number
) => {
  try {
    const query: any = { activityType };

    if (projectId) {
      query.projectId = projectId;
    }

    const activities = await Timeline.find(query)
      .populate('performedBy', 'name email role')
      .populate('projectId', 'name status')
      .sort({ timestamp: -1 })
      .limit(limit || 50);

    return activities;
  } catch (error) {
    logger.error('Get activities by type error:', error);
    throw error;
  }
};

/**
 * Get activities for date range
 */
export const getActivitiesByDateRange = async (
  projectId: string,
  startDate: Date,
  endDate: Date
) => {
  try {
    const activities = await Timeline.find({
      projectId,
      timestamp: {
        $gte: startDate,
        $lte: endDate,
      },
    })
      .populate('performedBy', 'name email role')
      .sort({ timestamp: -1 });

    return activities;
  } catch (error) {
    logger.error('Get activities by date range error:', error);
    throw error;
  }
};

/**
 * Create timeline activity
 */
export const createActivity = async (data: {
  projectId: string;
  activityType: ActivityType;
  description: string;
  performedBy?: string;
  metadata?: Record<string, any>;
}) => {
  try {
    const activity = await Timeline.create({
      projectId: data.projectId,
      activityType: data.activityType,
      description: data.description,
      performedBy: data.performedBy || null,
      metadata: data.metadata || {},
      timestamp: new Date(),
    });

    logger.info(`Timeline activity created: ${data.activityType} for project ${data.projectId}`);

    return await activity.populate([
      { path: 'performedBy', select: 'name email role' },
      { path: 'projectId', select: 'name status' },
    ]);
  } catch (error) {
    logger.error('Create timeline activity error:', error);
    throw error;
  }
};

/**
 * Get activity statistics
 */
export const getActivityStats = async (projectId?: string) => {
  try {
    const match: any = {};
    if (projectId) match.projectId = projectId;

    const stats = await Timeline.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$activityType',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    const result: Record<string, number> = {};
    stats.forEach((stat) => {
      result[stat._id] = stat.count;
    });

    return result;
  } catch (error) {
    logger.error('Get activity stats error:', error);
    throw error;
  }
};

/**
 * Get user activities for specific projects
 */
export const getUserActivitiesForProjects = async (
  userId: string,
  userRole: UserRole
) => {
  try {
    let projectIds: string[] = [];

    if (userRole === UserRole.CLIENT) {
      const projects = await Project.find({ clientId: userId });
      projectIds = projects.map((p) => p._id.toString());
    } else if (userRole === UserRole.EMPLOYEE) {
      const projects = await Project.find({ employeeIds: userId });
      projectIds = projects.map((p) => p._id.toString());
    } else {
      // Admin can see all
      return getRecentActivities(50);
    }

    const activities = await Timeline.find({
      projectId: { $in: projectIds },
    })
      .populate('performedBy', 'name email role')
      .populate('projectId', 'name status')
      .sort({ timestamp: -1 })
      .limit(50);

    return activities;
  } catch (error) {
    logger.error('Get user activities for projects error:', error);
    throw error;
  }
};

/**
 * Get activity timeline with grouping by date
 */
export const getGroupedTimeline = async (
  projectId: string,
  days: number = 30
) => {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const activities = await Timeline.aggregate([
      {
        $match: {
          projectId: projectId,
          timestamp: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' },
          },
          activities: { $push: '$$ROOT' },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 },
      },
    ]);

    // Populate references in grouped activities
    for (const group of activities) {
      for (const activity of group.activities) {
        const populated = await Timeline.findById(activity._id)
          .populate('performedBy', 'name email role')
          .populate('projectId', 'name status');
        
        if (populated) {
          Object.assign(activity, populated.toObject());
        }
      }
    }

    return activities;
  } catch (error) {
    logger.error('Get grouped timeline error:', error);
    throw error;
  }
};

/**
 * Delete old timeline entries (cleanup)
 */
export const cleanupOldTimeline = async (daysOld: number = 365) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await Timeline.deleteMany({
      timestamp: { $lt: cutoffDate },
    });

    logger.info(`Cleaned up ${result.deletedCount} old timeline entries`);

    return {
      deletedCount: result.deletedCount,
      message: `Deleted ${result.deletedCount} timeline entries older than ${daysOld} days`,
    };
  } catch (error) {
    logger.error('Cleanup old timeline error:', error);
    throw error;
  }
};