import Feedback from '../models/Feedback.model';
import Project from '../models/Project.model';
import Timeline from '../models/Timeline.model';
import { AppError } from '../middlewares/errorHandler.middleware';
import { HTTP_STATUS, ERROR_CODES, ActivityType } from '../config/constants';
import { IFeedbackCreate, IFeedbackUpdate, IFeedbackFilter, IFeedbackStats } from '../types/feedback.types';
import { getProjectHealthScore } from './project.service';
import logger from '../utils/logger.util';

/**
 * Get all feedback with filters
 */
export const getAllFeedback = async (
  filter: IFeedbackFilter,
  page: number = 1,
  limit: number = 10
) => {
  try {
    const query: any = {};

    if (filter.projectId) query.projectId = filter.projectId;
    if (filter.clientId) query.clientId = filter.clientId;
    if (filter.weekStartDate) query.weekStartDate = filter.weekStartDate;
    if (filter.issueFlag !== undefined) query.issueFlag = filter.issueFlag;

    if (filter.satisfactionRatingMin !== undefined || filter.satisfactionRatingMax !== undefined) {
      query.satisfactionRating = {};
      if (filter.satisfactionRatingMin !== undefined) query.satisfactionRating.$gte = filter.satisfactionRatingMin;
      if (filter.satisfactionRatingMax !== undefined) query.satisfactionRating.$lte = filter.satisfactionRatingMax;
    }

    if (filter.startDate || filter.endDate) {
      query.weekStartDate = {};
      if (filter.startDate) query.weekStartDate.$gte = new Date(filter.startDate);
      if (filter.endDate) query.weekStartDate.$lte = new Date(filter.endDate);
    }

    const skip = (page - 1) * limit;

    const [feedback, total] = await Promise.all([
      Feedback.find(query)
        .populate('clientId', 'name email company')
        .populate('projectId', 'name status')
        .skip(skip)
        .limit(limit)
        .sort({ weekStartDate: -1 }),
      Feedback.countDocuments(query),
    ]);

    return {
      feedback,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    logger.error('Get all feedback error:', error);
    throw error;
  }
};

/**
 * Get feedback by ID
 */
export const getFeedbackById = async (feedbackId: string) => {
  try {
    const feedback = await Feedback.findById(feedbackId)
      .populate('clientId', 'name email company')
      .populate('projectId', 'name status');

    if (!feedback) {
      throw new AppError(
        'Feedback not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    return feedback;
  } catch (error) {
    logger.error('Get feedback by ID error:', error);
    throw error;
  }
};

/**
 * Create new feedback
 */
export const createFeedback = async (
  clientId: string,
  feedbackData: IFeedbackCreate
) => {
  try {
    // Verify project exists
    const project = await Project.findById(feedbackData.projectId);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Verify client is assigned to project
    if (project.clientId.toString() !== clientId) {
      throw new AppError(
        'You are not the client for this project',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.PROJECT_NOT_ASSIGNED
      );
    }

    // Check if feedback already exists for this week
    const existingFeedback = await Feedback.findOne({
      projectId: feedbackData.projectId,
      clientId,
      weekStartDate: feedbackData.weekStartDate,
    });

    if (existingFeedback) {
      throw new AppError(
        'Feedback already submitted for this week',
        HTTP_STATUS.CONFLICT,
        ERROR_CODES.FEEDBACK_ALREADY_SUBMITTED
      );
    }

    // Create feedback
    const feedback = await Feedback.create({
      ...feedbackData,
      clientId,
    });

    // Create timeline activity
    await Timeline.create({
      projectId: feedback.projectId,
      activityType: ActivityType.FEEDBACK_SUBMITTED,
      description: `Client feedback received: ${feedback.satisfactionRating}/5 satisfaction`,
      performedBy: clientId,
      timestamp: new Date(),
    });

    // If issue is flagged, create another timeline entry
    if (feedback.issueFlag) {
      await Timeline.create({
        projectId: feedback.projectId,
        activityType: ActivityType.ISSUE_FLAGGED,
        description: 'Client flagged an issue requiring attention',
        performedBy: clientId,
        timestamp: new Date(),
      });
    }

    // Recalculate project health score
    await getProjectHealthScore(feedbackData.projectId);

    logger.info(`Feedback created for project ${feedbackData.projectId} by client ${clientId}`);

    return await feedback.populate([
      { path: 'clientId', select: 'name email company' },
      { path: 'projectId', select: 'name status' },
    ]);
  } catch (error) {
    logger.error('Create feedback error:', error);
    throw error;
  }
};

/**
 * Update feedback
 */
export const updateFeedback = async (
  feedbackId: string,
  clientId: string,
  updateData: IFeedbackUpdate
) => {
  try {
    const feedback = await Feedback.findById(feedbackId);

    if (!feedback) {
      throw new AppError(
        'Feedback not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Verify ownership
    if (feedback.clientId.toString() !== clientId) {
      throw new AppError(
        'You can only update your own feedback',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.FORBIDDEN
      );
    }

    const updatedFeedback = await Feedback.findByIdAndUpdate(
      feedbackId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate([
      { path: 'clientId', select: 'name email company' },
      { path: 'projectId', select: 'name status' },
    ]);

    // Recalculate project health score
    if (feedback.projectId) {
      await getProjectHealthScore(feedback.projectId.toString());
    }

    logger.info(`Feedback updated: ${feedbackId}`);

    return updatedFeedback;
  } catch (error) {
    logger.error('Update feedback error:', error);
    throw error;
  }
};

/**
 * Delete feedback
 */
export const deleteFeedback = async (feedbackId: string, clientId: string) => {
  try {
    const feedback = await Feedback.findById(feedbackId);

    if (!feedback) {
      throw new AppError(
        'Feedback not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Verify ownership
    if (feedback.clientId.toString() !== clientId) {
      throw new AppError(
        'You can only delete your own feedback',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.FORBIDDEN
      );
    }

    const projectId = feedback.projectId.toString();
    await Feedback.findByIdAndDelete(feedbackId);

    // Recalculate project health score
    await getProjectHealthScore(projectId);

    logger.info(`Feedback deleted: ${feedbackId}`);

    return { message: 'Feedback deleted successfully' };
  } catch (error) {
    logger.error('Delete feedback error:', error);
    throw error;
  }
};

/**
 * Get feedback by project
 */
export const getFeedbackByProject = async (projectId: string, limit?: number) => {
  try {
    const query = Feedback.find({ projectId })
      .populate('clientId', 'name email company')
      .sort({ weekStartDate: -1 });

    if (limit) {
      query.limit(limit);
    }

    const feedback = await query;
    return feedback;
  } catch (error) {
    logger.error('Get feedback by project error:', error);
    throw error;
  }
};

/**
 * Get recent feedback by project
 */
export const getRecentFeedbackByProject = async (projectId: string, weeks: number = 4) => {
  try {
    const weeksAgo = new Date();
    weeksAgo.setDate(weeksAgo.getDate() - (weeks * 7));

    const feedback = await Feedback.find({
      projectId,
      weekStartDate: { $gte: weeksAgo },
    })
      .populate('clientId', 'name email company')
      .sort({ weekStartDate: -1 });

    return feedback;
  } catch (error) {
    logger.error('Get recent feedback by project error:', error);
    throw error;
  }
};

/**
 * Get flagged issues
 */
export const getFlaggedIssues = async (projectId?: string) => {
  try {
    const query: any = { issueFlag: true };
    
    if (projectId) {
      query.projectId = projectId;
    }

    const flaggedFeedback = await Feedback.find(query)
      .populate('projectId', 'name status')
      .populate('clientId', 'name email company')
      .sort({ submittedAt: -1 });

    return flaggedFeedback;
  } catch (error) {
    logger.error('Get flagged issues error:', error);
    throw error;
  }
};

/**
 * Get pending feedback for client
 */
export const getPendingFeedback = async (clientId: string) => {
  try {
    // Get projects where client is assigned
    const projects = await Project.find({
      clientId,
      status: { $ne: 'completed' },
    });

    // Get current week start date
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    // Check which projects don't have feedback for current week
    const pendingProjects = [];

    for (const project of projects) {
      const existingFeedback = await Feedback.findOne({
        projectId: project._id,
        clientId,
        weekStartDate: currentWeekStart,
      });

      if (!existingFeedback) {
        pendingProjects.push({
          projectId: project._id,
          projectName: project.name,
          weekStartDate: currentWeekStart,
          isOverdue: false,
        });
      }
    }

    return pendingProjects;
  } catch (error) {
    logger.error('Get pending feedback error:', error);
    throw error;
  }
};

/**
 * Get feedback statistics
 */
export const getFeedbackStats = async (projectId?: string): Promise<IFeedbackStats> => {
  try {
    const match: any = {};
    if (projectId) match.projectId = projectId;

    const [stats] = await Feedback.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalFeedback: { $sum: 1 },
          averageSatisfaction: { $avg: '$satisfactionRating' },
          averageCommunication: { $avg: '$communicationRating' },
          flaggedIssuesCount: {
            $sum: { $cond: ['$issueFlag', 1, 0] },
          },
          positiveFeedbackCount: {
            $sum: {
              $cond: [
                { 
                  $and: [
                    { $gte: ['$satisfactionRating', 4] },
                    { $gte: ['$communicationRating', 4] }
                  ] 
                },
                1,
                0
              ],
            },
          },
          negativeFeedbackCount: {
            $sum: {
              $cond: [
                { 
                  $or: [
                    { $lte: ['$satisfactionRating', 2] },
                    { $lte: ['$communicationRating', 2] }
                  ] 
                },
                1,
                0
              ],
            },
          },
        },
      },
    ]);

    return stats || {
      totalFeedback: 0,
      averageSatisfaction: 0,
      averageCommunication: 0,
      flaggedIssuesCount: 0,
      positiveFeedbackCount: 0,
      negativeFeedbackCount: 0,
    };
  } catch (error) {
    logger.error('Get feedback stats error:', error);
    throw error;
  }
};