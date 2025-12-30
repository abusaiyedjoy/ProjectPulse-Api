import mongoose from 'mongoose';
import Project from '../models/Project.model';
import User from '../models/User.model';
import Timeline from '../models/Timeline.model';
import { AppError } from '../middlewares/errorHandler.middleware';
import { HTTP_STATUS, ERROR_CODES, UserRole, ProjectStatus, ActivityType } from '../config/constants';
import { IProjectCreate, IProjectUpdate, IProjectFilter, IProjectStats } from '../types/project.types';
import { calculateHealthScore } from './healthScore.service';
import logger from '../utils/logger.util';

/**
 * Get all projects based on user role
 */
export const getAllProjects = async (
  userId: string,
  userRole: UserRole,
  filter: IProjectFilter,
  page: number = 1,
  limit: number = 10
) => {
  try {
    const query: any = {};

    // Role-based filtering
    if (userRole === UserRole.CLIENT) {
      query.clientId = userId;
    } else if (userRole === UserRole.EMPLOYEE) {
      query.employeeIds = userId;
    }
    // Admin can see all projects

    // Apply additional filters
    if (filter.status) {
      query.status = filter.status;
    }

    if (filter.clientId) {
      query.clientId = filter.clientId;
    }

    if (filter.employeeId) {
      query.employeeIds = filter.employeeId;
    }

    if (filter.search) {
      query.$or = [
        { name: { $regex: filter.search, $options: 'i' } },
        { description: { $regex: filter.search, $options: 'i' } },
      ];
    }

    if (filter.healthScoreMin !== undefined || filter.healthScoreMax !== undefined) {
      query.healthScore = {};
      if (filter.healthScoreMin !== undefined) query.healthScore.$gte = filter.healthScoreMin;
      if (filter.healthScoreMax !== undefined) query.healthScore.$lte = filter.healthScoreMax;
    }

    const skip = (page - 1) * limit;

    const [projects, total] = await Promise.all([
      Project.find(query)
        .populate('clientId', 'name email company')
        .populate('employeeIds', 'name email department position')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Project.countDocuments(query),
    ]);

    return {
      projects,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    logger.error('Get all projects error:', error);
    throw error;
  }
};

/**
 * Get project by ID
 */
export const getProjectById = async (projectId: string) => {
  try {
    const project = await Project.findById(projectId)
      .populate('clientId', 'name email company')
      .populate('employeeIds', 'name email department position');

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    return project;
  } catch (error) {
    logger.error('Get project by ID error:', error);
    throw error;
  }
};

/**
 * Create new project
 */
export const createProject = async (projectData: IProjectCreate) => {
  try {
    // Verify client exists and has correct role
    const client = await User.findById(projectData.clientId);
    if (!client || client.role !== UserRole.CLIENT) {
      throw new AppError(
        'Invalid client',
        HTTP_STATUS.BAD_REQUEST,
        ERROR_CODES.INVALID_INPUT
      );
    }

    // Verify all employees exist and have correct role
    if (projectData.employeeIds && projectData.employeeIds.length > 0) {
      const employees = await User.find({
        _id: { $in: projectData.employeeIds },
      });

      if (employees.length !== projectData.employeeIds.length) {
        throw new AppError(
          'One or more employees not found',
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.INVALID_INPUT
        );
      }

      const invalidEmployees = employees.filter(emp => emp.role !== UserRole.EMPLOYEE);
      if (invalidEmployees.length > 0) {
        throw new AppError(
          'All team members must be employees',
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.INVALID_INPUT
        );
      }
    }

    // Create project
    const project = await Project.create(projectData);

    // Create timeline activity
    await Timeline.create({
      projectId: project._id,
      activityType: ActivityType.PROJECT_CREATED,
      description: `Project "${project.name}" was created`,
      timestamp: new Date(),
    });

    logger.info(`New project created: ${project.name}`);

    return await project.populate([
      { path: 'clientId', select: 'name email company' },
      { path: 'employeeIds', select: 'name email department position' },
    ]);
  } catch (error) {
    logger.error('Create project error:', error);
    throw error;
  }
};

/**
 * Update project
 */
export const updateProject = async (projectId: string, updateData: IProjectUpdate) => {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // If clientId is being updated, verify it
    if (updateData.clientId) {
      const client = await User.findById(updateData.clientId);
      if (!client || client.role !== UserRole.CLIENT) {
        throw new AppError(
          'Invalid client',
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.INVALID_INPUT
        );
      }
    }

    // If employeeIds are being updated, verify them
    if (updateData.employeeIds) {
      const employees = await User.find({
        _id: { $in: updateData.employeeIds },
      });

      if (employees.length !== updateData.employeeIds.length) {
        throw new AppError(
          'One or more employees not found',
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.INVALID_INPUT
        );
      }

      const invalidEmployees = employees.filter(emp => emp.role !== UserRole.EMPLOYEE);
      if (invalidEmployees.length > 0) {
        throw new AppError(
          'All team members must be employees',
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.INVALID_INPUT
        );
      }
    }

    // Update project
    const updatedProject = await Project.findByIdAndUpdate(
      projectId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate([
      { path: 'clientId', select: 'name email company' },
      { path: 'employeeIds', select: 'name email department position' },
    ]);

    // Create timeline activity
    await Timeline.create({
      projectId: project._id,
      activityType: ActivityType.PROJECT_UPDATED,
      description: `Project "${project.name}" was updated`,
      timestamp: new Date(),
    });

    logger.info(`Project updated: ${updatedProject?.name}`);

    return updatedProject;
  } catch (error) {
    logger.error('Update project error:', error);
    throw error;
  }
};

/**
 * Update project status
 */
export const updateProjectStatus = async (projectId: string, status: ProjectStatus) => {
  try {
    const project = await Project.findByIdAndUpdate(
      projectId,
      { $set: { status } },
      { new: true, runValidators: true }
    ).populate([
      { path: 'clientId', select: 'name email company' },
      { path: 'employeeIds', select: 'name email department position' },
    ]);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Create timeline activity
    await Timeline.create({
      projectId: project._id,
      activityType: ActivityType.PROJECT_STATUS_CHANGED,
      description: `Project status changed to ${status}`,
      timestamp: new Date(),
    });

    logger.info(`Project status updated: ${project.name} -> ${status}`);

    return project;
  } catch (error) {
    logger.error('Update project status error:', error);
    throw error;
  }
};

/**
 * Delete project
 */
export const deleteProject = async (projectId: string) => {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    await Project.findByIdAndDelete(projectId);

    logger.info(`Project deleted: ${project.name}`);

    return { message: 'Project deleted successfully' };
  } catch (error) {
    logger.error('Delete project error:', error);
    throw error;
  }
};

/**
 * Assign user to project
 */
export const assignUserToProject = async (projectId: string, userId: string) => {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    const user = await User.findById(userId);

    if (!user) {
      throw new AppError(
        'User not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Check if already assigned
    if (user.role === UserRole.EMPLOYEE) {
      const isAssigned = project.employeeIds.some(id => id.toString() === userId);
      if (isAssigned) {
        throw new AppError(
          'Employee already assigned to this project',
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.DUPLICATE_ENTRY
        );
      }

      project.employeeIds.push(new mongoose.Types.ObjectId(userId));
    } else if (user.role === UserRole.CLIENT) {
      project.clientId = new mongoose.Types.ObjectId(userId);
    } else {
      throw new AppError(
        'Only employees and clients can be assigned to projects',
        HTTP_STATUS.BAD_REQUEST,
        ERROR_CODES.INVALID_INPUT
      );
    }

    await project.save();

    // Create timeline activity
    await Timeline.create({
      projectId: project._id,
      activityType: ActivityType.USER_ASSIGNED,
      description: `${user.name} (${user.role}) was assigned to the project`,
      performedBy: userId,
      timestamp: new Date(),
    });

    logger.info(`User ${user.name} assigned to project ${project.name}`);

    return await project.populate([
      { path: 'clientId', select: 'name email company' },
      { path: 'employeeIds', select: 'name email department position' },
    ]);
  } catch (error) {
    logger.error('Assign user to project error:', error);
    throw error;
  }
};

/**
 * Remove user from project
 */
export const removeUserFromProject = async (projectId: string, userId: string) => {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    const user = await User.findById(userId);

    if (!user) {
      throw new AppError(
        'User not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    if (user.role === UserRole.EMPLOYEE) {
      project.employeeIds = project.employeeIds.filter(
        id => id.toString() !== userId
      );
    } else {
      throw new AppError(
        'Cannot remove client from project',
        HTTP_STATUS.BAD_REQUEST,
        ERROR_CODES.INVALID_INPUT
      );
    }

    await project.save();

    // Create timeline activity
    await Timeline.create({
      projectId: project._id,
      activityType: ActivityType.USER_REMOVED,
      description: `${user.name} (${user.role}) was removed from the project`,
      timestamp: new Date(),
    });

    logger.info(`User ${user.name} removed from project ${project.name}`);

    return await project.populate([
      { path: 'clientId', select: 'name email company' },
      { path: 'employeeIds', select: 'name email department position' },
    ]);
  } catch (error) {
    logger.error('Remove user from project error:', error);
    throw error;
  }
};

/**
 * Get project statistics
 */
export const getProjectStats = async (): Promise<IProjectStats> => {
  try {
    const [totalProjects, statusStats, healthScores] = await Promise.all([
      Project.countDocuments(),
      Project.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Project.aggregate([
        {
          $group: {
            _id: null,
            avgHealthScore: { $avg: '$healthScore' },
          },
        },
      ]),
    ]);

    const stats: IProjectStats = {
      totalProjects,
      onTrackCount: 0,
      atRiskCount: 0,
      criticalCount: 0,
      completedCount: 0,
      averageHealthScore: healthScores[0]?.avgHealthScore || 0,
      overdueCount: 0,
    };

    statusStats.forEach((stat) => {
      if (stat._id === ProjectStatus.ON_TRACK) stats.onTrackCount = stat.count;
      if (stat._id === ProjectStatus.AT_RISK) stats.atRiskCount = stat.count;
      if (stat._id === ProjectStatus.CRITICAL) stats.criticalCount = stat.count;
      if (stat._id === ProjectStatus.COMPLETED) stats.completedCount = stat.count;
    });

    // Count overdue projects
    const overdueProjects = await Project.countDocuments({
      endDate: { $lt: new Date() },
      status: { $ne: ProjectStatus.COMPLETED },
    });
    stats.overdueCount = overdueProjects;

    return stats;
  } catch (error) {
    logger.error('Get project stats error:', error);
    throw error;
  }
};

/**
 * Get project health score
 */
export const getProjectHealthScore = async (projectId: string) => {
  try {
    const healthScore = await calculateHealthScore(projectId);
    
    // Update project with new health score
    await Project.findByIdAndUpdate(projectId, {
      healthScore,
      lastHealthScoreUpdate: new Date(),
    });

    return healthScore;
  } catch (error) {
    logger.error('Get project health score error:', error);
    throw error;
  }
};