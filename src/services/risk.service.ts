import mongoose from 'mongoose';
import Risk from '../models/Risk.model';
import Project from '../models/Project.model';
import Timeline from '../models/Timeline.model';
import { AppError } from '../middlewares/errorHandler.middleware';
import { HTTP_STATUS, ERROR_CODES, RiskSeverity, RiskStatus, ActivityType } from '../config/constants';
import { IRiskCreate, IRiskUpdate, IRiskFilter, IRiskStats } from '../types/risk.types';
import { getProjectHealthScore } from './project.service';
import logger from '../utils/logger.util';

/**
 * Get all risks with filters
 */
export const getAllRisks = async (
  filter: IRiskFilter,
  page: number = 1,
  limit: number = 10
) => {
  try {
    const query: any = {};

    if (filter.projectId) query.projectId = filter.projectId;
    if (filter.severity) query.severity = filter.severity;
    if (filter.status) query.status = filter.status;
    if (filter.reportedBy) query.reportedBy = filter.reportedBy;

    if (filter.search) {
      query.$or = [
        { title: { $regex: filter.search, $options: 'i' } },
        { description: { $regex: filter.search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [risks, total] = await Promise.all([
      Risk.find(query)
        .populate('reportedBy', 'name email department position')
        .populate('resolvedBy', 'name email')
        .populate('projectId', 'name status')
        .skip(skip)
        .limit(limit)
        .sort({ severity: -1, createdAt: -1 }),
      Risk.countDocuments(query),
    ]);

    return {
      risks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    logger.error('Get all risks error:', error);
    throw error;
  }
};

/**
 * Get risk by ID
 */
export const getRiskById = async (riskId: string) => {
  try {
    const risk = await Risk.findById(riskId)
      .populate('reportedBy', 'name email department position')
      .populate('resolvedBy', 'name email')
      .populate('projectId', 'name status');

    if (!risk) {
      throw new AppError(
        'Risk not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    return risk;
  } catch (error) {
    logger.error('Get risk by ID error:', error);
    throw error;
  }
};

/**
 * Create new risk
 */
export const createRisk = async (
  reportedBy: string,
  riskData: IRiskCreate
) => {
  try {
    // Verify project exists
    const project = await Project.findById(riskData.projectId);

    if (!project) {
      throw new AppError(
        'Project not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Verify user is assigned to project
    const isAssigned = project.employeeIds.some(
      id => id.toString() === reportedBy
    );

    if (!isAssigned) {
      throw new AppError(
        'You are not assigned to this project',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.PROJECT_NOT_ASSIGNED
      );
    }

    // Create risk
    const risk = await Risk.create({
      ...riskData,
      reportedBy,
    });

    // Create timeline activity
    await Timeline.create({
      projectId: risk.projectId,
      activityType: ActivityType.RISK_CREATED,
      description: `${risk.severity.toUpperCase()} risk reported: ${risk.title}`,
      performedBy: reportedBy,
      timestamp: new Date(),
    });

    // Recalculate project health score
    await getProjectHealthScore(riskData.projectId);

    logger.info(`Risk created for project ${riskData.projectId} by employee ${reportedBy}`);

    return await risk.populate([
      { path: 'reportedBy', select: 'name email department position' },
      { path: 'projectId', select: 'name status' },
    ]);
  } catch (error) {
    logger.error('Create risk error:', error);
    throw error;
  }
};

/**
 * Update risk
 */
export const updateRisk = async (
  riskId: string,
  userId: string,
  updateData: IRiskUpdate
) => {
  try {
    const risk = await Risk.findById(riskId);

    if (!risk) {
      throw new AppError(
        'Risk not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    const updatedRisk = await Risk.findByIdAndUpdate(
      riskId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate([
      { path: 'reportedBy', select: 'name email department position' },
      { path: 'resolvedBy', select: 'name email' },
      { path: 'projectId', select: 'name status' },
    ]);

    // Create timeline activity
    await Timeline.create({
      projectId: risk.projectId,
      activityType: ActivityType.RISK_UPDATED,
      description: `Risk updated: ${risk.title}`,
      performedBy: userId,
      timestamp: new Date(),
    });

    // Recalculate project health score
    if (risk.projectId) {
      await getProjectHealthScore(risk.projectId.toString());
    }

    logger.info(`Risk updated: ${riskId}`);

    return updatedRisk;
  } catch (error) {
    logger.error('Update risk error:', error);
    throw error;
  }
};

/**
 * Update risk status
 */
export const updateRiskStatus = async (
  riskId: string,
  userId: string,
  status: RiskStatus
) => {
  try {
    const risk = await Risk.findById(riskId);

    if (!risk) {
      throw new AppError(
        'Risk not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    const updateData: any = { status };
    
    if (status === RiskStatus.RESOLVED) {
      updateData.resolvedAt = new Date();
      updateData.resolvedBy = new mongoose.Types.ObjectId(userId);
    }

    const updatedRisk = await Risk.findByIdAndUpdate(
      riskId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate([
      { path: 'reportedBy', select: 'name email department position' },
      { path: 'resolvedBy', select: 'name email' },
      { path: 'projectId', select: 'name status' },
    ]);

    // Create timeline activity
    if (status === RiskStatus.RESOLVED) {
      await Timeline.create({
        projectId: risk.projectId,
        activityType: ActivityType.RISK_RESOLVED,
        description: `Risk resolved: ${risk.title}`,
        performedBy: userId,
        timestamp: new Date(),
      });
    }

    // Recalculate project health score
    if (risk.projectId) {
      await getProjectHealthScore(risk.projectId.toString());
    }

    logger.info(`Risk status updated: ${riskId} -> ${status}`);

    return updatedRisk;
  } catch (error) {
    logger.error('Update risk status error:', error);
    throw error;
  }
};

/**
 * Delete risk
 */
export const deleteRisk = async (riskId: string) => {
  try {
    const risk = await Risk.findById(riskId);

    if (!risk) {
      throw new AppError(
        'Risk not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    const projectId = risk.projectId.toString();
    await Risk.findByIdAndDelete(riskId);

    // Recalculate project health score
    await getProjectHealthScore(projectId);

    logger.info(`Risk deleted: ${riskId}`);

    return { message: 'Risk deleted successfully' };
  } catch (error) {
    logger.error('Delete risk error:', error);
    throw error;
  }
};

/**
 * Get risks by project
 */
export const getRisksByProject = async (projectId: string, status?: RiskStatus) => {
  try {
    const query: any = { projectId };
    
    if (status) {
      query.status = status;
    }

    const risks = await Risk.find(query)
      .populate('reportedBy', 'name email department position')
      .populate('resolvedBy', 'name email')
      .sort({ severity: -1, createdAt: -1 });

    return risks;
  } catch (error) {
    logger.error('Get risks by project error:', error);
    throw error;
  }
};

/**
 * Get open risks
 */
export const getOpenRisks = async (projectId?: string) => {
  try {
    const query: any = { 
      status: { $in: [RiskStatus.OPEN, RiskStatus.IN_PROGRESS] } 
    };
    
    if (projectId) {
      query.projectId = projectId;
    }

    const risks = await Risk.find(query)
      .populate('projectId', 'name status')
      .populate('reportedBy', 'name email department position')
      .sort({ severity: -1, createdAt: -1 });

    return risks;
  } catch (error) {
    logger.error('Get open risks error:', error);
    throw error;
  }
};

/**
 * Get high severity risks
 */
export const getHighSeverityRisks = async (projectId?: string) => {
  try {
    const query: any = { 
      severity: RiskSeverity.HIGH,
      status: { $in: [RiskStatus.OPEN, RiskStatus.IN_PROGRESS] },
    };
    
    if (projectId) {
      query.projectId = projectId;
    }

    const risks = await Risk.find(query)
      .populate('projectId', 'name status')
      .populate('reportedBy', 'name email department position')
      .sort({ createdAt: -1 });

    return risks;
  } catch (error) {
    logger.error('Get high severity risks error:', error);
    throw error;
  }
};

/**
 * Get high-risk projects
 */
export const getHighRiskProjects = async () => {
  try {
    const highRisks = await Risk.aggregate([
      {
        $match: {
          severity: RiskSeverity.HIGH,
          status: { $in: [RiskStatus.OPEN, RiskStatus.IN_PROGRESS] },
        },
      },
      {
        $group: {
          _id: '$projectId',
          highRiskCount: { $sum: 1 },
        },
      },
      {
        $sort: { highRiskCount: -1 },
      },
    ]);

    const projectIds = highRisks.map(r => r._id);

    const projects = await Project.find({ _id: { $in: projectIds } })
      .populate('clientId', 'name email company')
      .populate('employeeIds', 'name email');

    const projectsWithRisks = projects.map(project => {
      const riskData = highRisks.find(r => r._id.toString() === project._id.toString());
      return {
        ...project.toObject(),
        highRiskCount: riskData?.highRiskCount || 0,
      };
    });

    return projectsWithRisks;
  } catch (error) {
    logger.error('Get high-risk projects error:', error);
    throw error;
  }
};

/**
 * Get risk statistics
 */
export const getRiskStats = async (projectId?: string): Promise<IRiskStats> => {
  try {
    const match: any = {};
    if (projectId) match.projectId = new mongoose.Types.ObjectId(projectId);

    const [stats] = await Risk.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalRisks: { $sum: 1 },
          openRisks: {
            $sum: { $cond: [{ $eq: ['$status', RiskStatus.OPEN] }, 1, 0] },
          },
          inProgressRisks: {
            $sum: { $cond: [{ $eq: ['$status', RiskStatus.IN_PROGRESS] }, 1, 0] },
          },
          resolvedRisks: {
            $sum: { $cond: [{ $eq: ['$status', RiskStatus.RESOLVED] }, 1, 0] },
          },
          closedRisks: {
            $sum: { $cond: [{ $eq: ['$status', RiskStatus.CLOSED] }, 1, 0] },
          },
          highSeverityCount: {
            $sum: { $cond: [{ $eq: ['$severity', RiskSeverity.HIGH] }, 1, 0] },
          },
          mediumSeverityCount: {
            $sum: { $cond: [{ $eq: ['$severity', RiskSeverity.MEDIUM] }, 1, 0] },
          },
          lowSeverityCount: {
            $sum: { $cond: [{ $eq: ['$severity', RiskSeverity.LOW] }, 1, 0] },
          },
        },
      },
    ]);

    return stats || {
      totalRisks: 0,
      openRisks: 0,
      inProgressRisks: 0,
      resolvedRisks: 0,
      closedRisks: 0,
      highSeverityCount: 0,
      mediumSeverityCount: 0,
      lowSeverityCount: 0,
    };
  } catch (error) {
    logger.error('Get risk stats error:', error);
    throw error;
  }
};