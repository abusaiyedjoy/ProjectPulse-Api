import CheckIn from '../models/CheckIn.model';
import Project from '../models/Project.model';
import Timeline from '../models/Timeline.model';
import { AppError } from '../middlewares/errorHandler.middleware';
import { HTTP_STATUS, ERROR_CODES, ActivityType } from '../config/constants';
import { ICheckInCreate, ICheckInUpdate, ICheckInFilter, ICheckInStats } from '../types/checkin.types';
import { getProjectHealthScore } from './project.service';
import logger from '../utils/logger.util';

/**
 * Get all check-ins with filters
 */
export const getAllCheckIns = async (
  filter: ICheckInFilter,
  page: number = 1,
  limit: number = 10
) => {
  try {
    const query: any = {};

    if (filter.projectId) query.projectId = filter.projectId;
    if (filter.employeeId) query.employeeId = filter.employeeId;
    if (filter.weekStartDate) query.weekStartDate = filter.weekStartDate;

    if (filter.confidenceLevelMin !== undefined || filter.confidenceLevelMax !== undefined) {
      query.confidenceLevel = {};
      if (filter.confidenceLevelMin !== undefined) query.confidenceLevel.$gte = filter.confidenceLevelMin;
      if (filter.confidenceLevelMax !== undefined) query.confidenceLevel.$lte = filter.confidenceLevelMax;
    }

    if (filter.startDate || filter.endDate) {
      query.weekStartDate = {};
      if (filter.startDate) query.weekStartDate.$gte = new Date(filter.startDate);
      if (filter.endDate) query.weekStartDate.$lte = new Date(filter.endDate);
    }

    const skip = (page - 1) * limit;

    const [checkIns, total] = await Promise.all([
      CheckIn.find(query)
        .populate('employeeId', 'name email department position')
        .populate('projectId', 'name status')
        .skip(skip)
        .limit(limit)
        .sort({ weekStartDate: -1 }),
      CheckIn.countDocuments(query),
    ]);

    return {
      checkIns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    logger.error('Get all check-ins error:', error);
    throw error;
  }
};

/**
 * Get check-in by ID
 */
export const getCheckInById = async (checkInId: string) => {
  try {
    const checkIn = await CheckIn.findById(checkInId)
      .populate('employeeId', 'name email department position')
      .populate('projectId', 'name status');

    if (!checkIn) {
      throw new AppError(
        'Check-in not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    return checkIn;
  } catch (error) {
    logger.error('Get check-in by ID error:', error);
    throw error;
  }
};

/**
 * Create new check-in
 */
export const createCheckIn = async (
  employeeId: string,
  checkInData: ICheckInCreate
) => {
  try {
    // Verify project exists
    const project = await Project.findById(checkInData.projectId);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Verify employee is assigned to project
    const isAssigned = project.employeeIds.some(
      id => id.toString() === employeeId
    );

    if (!isAssigned) {
      throw new AppError(
        'You are not assigned to this project',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.PROJECT_NOT_ASSIGNED
      );
    }

    // Check if check-in already exists for this week
    const existingCheckIn = await CheckIn.findOne({
      projectId: checkInData.projectId,
      employeeId,
      weekStartDate: checkInData.weekStartDate,
    });

    if (existingCheckIn) {
      throw new AppError(
        'Check-in already submitted for this week',
        HTTP_STATUS.CONFLICT,
        ERROR_CODES.CHECKIN_ALREADY_SUBMITTED
      );
    }

    // Create check-in
    const checkIn = await CheckIn.create({
      ...checkInData,
      employeeId,
    });

    // Create timeline activity
    await Timeline.create({
      projectId: checkIn.projectId,
      activityType: ActivityType.CHECKIN_SUBMITTED,
      description: `Weekly check-in submitted with ${checkIn.confidenceLevel}/5 confidence`,
      performedBy: employeeId,
      timestamp: new Date(),
    });

    // Recalculate project health score
    await getProjectHealthScore(checkInData.projectId);

    logger.info(`Check-in created for project ${checkInData.projectId} by employee ${employeeId}`);

    return await checkIn.populate([
      { path: 'employeeId', select: 'name email department position' },
      { path: 'projectId', select: 'name status' },
    ]);
  } catch (error) {
    logger.error('Create check-in error:', error);
    throw error;
  }
};

/**
 * Update check-in
 */
export const updateCheckIn = async (
  checkInId: string,
  employeeId: string,
  updateData: ICheckInUpdate
) => {
  try {
    const checkIn = await CheckIn.findById(checkInId);

    if (!checkIn) {
      throw new AppError(
        'Check-in not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Verify ownership
    if (checkIn.employeeId.toString() !== employeeId) {
      throw new AppError(
        'You can only update your own check-ins',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.FORBIDDEN
      );
    }

    const updatedCheckIn = await CheckIn.findByIdAndUpdate(
      checkInId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate([
      { path: 'employeeId', select: 'name email department position' },
      { path: 'projectId', select: 'name status' },
    ]);

    // Recalculate project health score
    if (checkIn.projectId) {
      await getProjectHealthScore(checkIn.projectId.toString());
    }

    logger.info(`Check-in updated: ${checkInId}`);

    return updatedCheckIn;
  } catch (error) {
    logger.error('Update check-in error:', error);
    throw error;
  }
};

/**
 * Delete check-in
 */
export const deleteCheckIn = async (checkInId: string, employeeId: string) => {
  try {
    const checkIn = await CheckIn.findById(checkInId);

    if (!checkIn) {
      throw new AppError(
        'Check-in not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Verify ownership
    if (checkIn.employeeId.toString() !== employeeId) {
      throw new AppError(
        'You can only delete your own check-ins',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.FORBIDDEN
      );
    }

    const projectId = checkIn.projectId.toString();
    await CheckIn.findByIdAndDelete(checkInId);

    // Recalculate project health score
    await getProjectHealthScore(projectId);

    logger.info(`Check-in deleted: ${checkInId}`);

    return { message: 'Check-in deleted successfully' };
  } catch (error) {
    logger.error('Delete check-in error:', error);
    throw error;
  }
};

/**
 * Get check-ins by project
 */
export const getCheckInsByProject = async (projectId: string, limit?: number) => {
  try {
    const query = CheckIn.find({ projectId })
      .populate('employeeId', 'name email department position')
      .sort({ weekStartDate: -1 });

    if (limit) {
      query.limit(limit);
    }

    const checkIns = await query;
    return checkIns;
  } catch (error) {
    logger.error('Get check-ins by project error:', error);
    throw error;
  }
};

/**
 * Get recent check-ins by project
 */
export const getRecentCheckInsByProject = async (projectId: string, weeks: number = 4) => {
  try {
    const weeksAgo = new Date();
    weeksAgo.setDate(weeksAgo.getDate() - (weeks * 7));

    const checkIns = await CheckIn.find({
      projectId,
      weekStartDate: { $gte: weeksAgo },
    })
      .populate('employeeId', 'name email department position')
      .sort({ weekStartDate: -1 });

    return checkIns;
  } catch (error) {
    logger.error('Get recent check-ins by project error:', error);
    throw error;
  }
};

/**
 * Get pending check-ins for employee
 */
export const getPendingCheckIns = async (employeeId: string) => {
  try {
    // Get projects assigned to employee
    const projects = await Project.find({
      employeeIds: employeeId,
      status: { $ne: 'completed' },
    });

    // Get current week start date
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    // Check which projects don't have check-ins for current week
    const pendingProjects = [];

    for (const project of projects) {
      const existingCheckIn = await CheckIn.findOne({
        projectId: project._id,
        employeeId,
        weekStartDate: currentWeekStart,
      });

      if (!existingCheckIn) {
        pendingProjects.push({
          projectId: project._id,
          projectName: project.name,
          weekStartDate: currentWeekStart,
          isOverdue: false, // Could add logic to check if it's past due date
        });
      }
    }

    return pendingProjects;
  } catch (error) {
    logger.error('Get pending check-ins error:', error);
    throw error;
  }
};

/**
 * Get check-in statistics
 */
export const getCheckInStats = async (projectId?: string): Promise<ICheckInStats> => {
  try {
    const match: any = {};
    if (projectId) match.projectId = projectId;

    const [stats] = await CheckIn.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalCheckIns: { $sum: 1 },
          averageConfidence: { $avg: '$confidenceLevel' },
          averageCompletion: { $avg: '$estimatedCompletion' },
          checkInsWithBlockers: {
            $sum: { $cond: [{ $gt: ['$blockers', ''] }, 1, 0] },
          },
          lowConfidenceCount: {
            $sum: { $cond: [{ $lte: ['$confidenceLevel', 2] }, 1, 0] },
          },
          highConfidenceCount: {
            $sum: { $cond: [{ $gte: ['$confidenceLevel', 4] }, 1, 0] },
          },
        },
      },
    ]);

    return stats || {
      totalCheckIns: 0,
      averageConfidence: 0,
      averageCompletion: 0,
      checkInsWithBlockers: 0,
      lowConfidenceCount: 0,
      highConfidenceCount: 0,
    };
  } catch (error) {
    logger.error('Get check-in stats error:', error);
    throw error;
  }
};