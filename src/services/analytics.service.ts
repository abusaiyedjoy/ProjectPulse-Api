import mongoose from 'mongoose';
import Project from '../models/Project.model';
import CheckIn from '../models/CheckIn.model';
import Feedback from '../models/Feedback.model';
import Risk from '../models/Risk.model';
import { ProjectStatus, RiskSeverity } from '../config/constants';
import { IAnalyticsData, IChartData } from '../types/common.types';
import logger from '../utils/logger.util';

/**
 * Get health score trends over time
 */
export const getHealthScoreTrends = async (
  projectId: string,
  weeks: number = 12
) => {
  try {
    const weeksAgo = new Date();
    weeksAgo.setDate(weeksAgo.getDate() - (weeks * 7));

    // Get check-ins grouped by week
    const checkInTrends = await CheckIn.aggregate([
      {
        $match: {
          projectId: new mongoose.Types.ObjectId(projectId),
          weekStartDate: { $gte: weeksAgo },
        },
      },
      {
        $group: {
          _id: '$weekStartDate',
          avgConfidence: { $avg: '$confidenceLevel' },
          avgCompletion: { $avg: '$estimatedCompletion' },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // Get feedback grouped by week
    const feedbackTrends = await Feedback.aggregate([
      {
        $match: {
          projectId: new mongoose.Types.ObjectId(projectId),
          weekStartDate: { $gte: weeksAgo },
        },
      },
      {
        $group: {
          _id: '$weekStartDate',
          avgSatisfaction: { $avg: '$satisfactionRating' },
          avgCommunication: { $avg: '$communicationRating' },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    return {
      checkInTrends,
      feedbackTrends,
    };
  } catch (error) {
    logger.error('Get health score trends error:', error);
    throw error;
  }
};

/**
 * Get client satisfaction analytics
 */
export const getClientSatisfactionAnalytics = async (projectId: string) => {
  try {
    const [overallStats, weeklyTrends, ratingDistribution] = await Promise.all([
      // Overall statistics
      Feedback.aggregate([
        {
          $match: { projectId: new mongoose.Types.ObjectId(projectId) },
        },
        {
          $group: {
            _id: null,
            avgSatisfaction: { $avg: '$satisfactionRating' },
            avgCommunication: { $avg: '$communicationRating' },
            totalFeedback: { $sum: 1 },
            flaggedIssues: {
              $sum: { $cond: ['$issueFlag', 1, 0] },
            },
          },
        },
      ]),

      // Weekly trends (last 12 weeks)
      Feedback.aggregate([
        {
          $match: {
            projectId: new mongoose.Types.ObjectId(projectId),
            weekStartDate: {
              $gte: new Date(Date.now() - 12 * 7 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: '$weekStartDate',
            avgSatisfaction: { $avg: '$satisfactionRating' },
            avgCommunication: { $avg: '$communicationRating' },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),

      // Rating distribution
      Feedback.aggregate([
        {
          $match: { projectId: new mongoose.Types.ObjectId(projectId) },
        },
        {
          $group: {
            _id: '$satisfactionRating',
            count: { $sum: 1 },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),
    ]);

    return {
      overall: overallStats[0] || {
        avgSatisfaction: 0,
        avgCommunication: 0,
        totalFeedback: 0,
        flaggedIssues: 0,
      },
      weeklyTrends,
      ratingDistribution,
    };
  } catch (error) {
    logger.error('Get client satisfaction analytics error:', error);
    throw error;
  }
};

/**
 * Get employee confidence analytics
 */
export const getEmployeeConfidenceAnalytics = async (projectId: string) => {
  try {
    const [overallStats, weeklyTrends, confidenceDistribution] = await Promise.all([
      // Overall statistics
      CheckIn.aggregate([
        {
          $match: { projectId: new mongoose.Types.ObjectId(projectId) },
        },
        {
          $group: {
            _id: null,
            avgConfidence: { $avg: '$confidenceLevel' },
            avgCompletion: { $avg: '$estimatedCompletion' },
            totalCheckIns: { $sum: 1 },
            withBlockers: {
              $sum: { $cond: [{ $gt: ['$blockers', ''] }, 1, 0] },
            },
          },
        },
      ]),

      // Weekly trends (last 12 weeks)
      CheckIn.aggregate([
        {
          $match: {
            projectId: new mongoose.Types.ObjectId(projectId),
            weekStartDate: {
              $gte: new Date(Date.now() - 12 * 7 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: '$weekStartDate',
            avgConfidence: { $avg: '$confidenceLevel' },
            avgCompletion: { $avg: '$estimatedCompletion' },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),

      // Confidence distribution
      CheckIn.aggregate([
        {
          $match: { projectId: new mongoose.Types.ObjectId(projectId) },
        },
        {
          $group: {
            _id: '$confidenceLevel',
            count: { $sum: 1 },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ]),
    ]);

    return {
      overall: overallStats[0] || {
        avgConfidence: 0,
        avgCompletion: 0,
        totalCheckIns: 0,
        withBlockers: 0,
      },
      weeklyTrends,
      confidenceDistribution,
    };
  } catch (error) {
    logger.error('Get employee confidence analytics error:', error);
    throw error;
  }
};

/**
 * Get project progress analytics
 */
export const getProjectProgressAnalytics = async (projectId: string) => {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      throw new Error('Project not found');
    }

    // Calculate time-based metrics
    const now = new Date();
    const start = new Date(project.startDate);
    const end = new Date(project.endDate);

    const totalDuration = end.getTime() - start.getTime();
    const elapsedTime = now.getTime() - start.getTime();
    const remainingTime = end.getTime() - now.getTime();

    const timeBasedProgress = Math.min(
      100,
      Math.max(0, Math.round((elapsedTime / totalDuration) * 100))
    );

    // Get latest check-in progress
    const latestCheckIn = await CheckIn.findOne({ projectId })
      .sort({ weekStartDate: -1 })
      .limit(1);

    const actualProgress = latestCheckIn?.estimatedCompletion || 0;

    // Get progress trend
    const progressTrend = await CheckIn.aggregate([
      {
        $match: {
          projectId: new mongoose.Types.ObjectId(projectId),
        },
      },
      {
        $group: {
          _id: '$weekStartDate',
          avgProgress: { $avg: '$estimatedCompletion' },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    return {
      timeBasedProgress,
      actualProgress,
      progressGap: actualProgress - timeBasedProgress,
      totalDays: Math.ceil(totalDuration / (1000 * 60 * 60 * 24)),
      elapsedDays: Math.ceil(elapsedTime / (1000 * 60 * 60 * 24)),
      remainingDays: Math.ceil(remainingTime / (1000 * 60 * 60 * 24)),
      progressTrend,
      isOnSchedule: actualProgress >= timeBasedProgress - 10,
    };
  } catch (error) {
    logger.error('Get project progress analytics error:', error);
    throw error;
  }
};

/**
 * Get risk analytics
 */
export const getRiskAnalytics = async (projectId?: string) => {
  try {
    const match: any = {};
    if (projectId) match.projectId = new mongoose.Types.ObjectId(projectId);

    const [
      severityDistribution,
      statusDistribution,
      riskTrends,
      avgResolutionTime,
    ] = await Promise.all([
      // Risk by severity
      Risk.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$severity',
            count: { $sum: 1 },
          },
        },
      ]),

      // Risk by status
      Risk.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),

      // Risk creation trend (last 12 weeks)
      Risk.aggregate([
        {
          $match: {
            ...match,
            createdAt: {
              $gte: new Date(Date.now() - 12 * 7 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              week: { $week: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { '_id.year': 1, '_id.week': 1 },
        },
      ]),

      // Average resolution time
      Risk.aggregate([
        {
          $match: {
            ...match,
            status: { $in: ['resolved', 'closed'] },
            resolvedAt: { $exists: true },
          },
        },
        {
          $project: {
            resolutionTime: {
              $divide: [
                { $subtract: ['$resolvedAt', '$createdAt'] },
                1000 * 60 * 60 * 24, // Convert to days
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgResolutionDays: { $avg: '$resolutionTime' },
          },
        },
      ]),
    ]);

    return {
      severityDistribution,
      statusDistribution,
      riskTrends,
      avgResolutionDays: avgResolutionTime[0]?.avgResolutionDays || 0,
    };
  } catch (error) {
    logger.error('Get risk analytics error:', error);
    throw error;
  }
};

/**
 * Compare multiple projects
 */
export const compareProjects = async (projectIds: string[]) => {
  try {
    const projects = await Project.find({
      _id: { $in: projectIds },
    }).populate('clientId', 'name company');

    const comparisons = await Promise.all(
      projects.map(async (project) => {
        const [checkInStats, feedbackStats, riskStats] = await Promise.all([
          CheckIn.aggregate([
            {
              $match: { projectId: project._id },
            },
            {
              $group: {
                _id: null,
                avgConfidence: { $avg: '$confidenceLevel' },
                avgCompletion: { $avg: '$estimatedCompletion' },
              },
            },
          ]),

          Feedback.aggregate([
            {
              $match: { projectId: project._id },
            },
            {
              $group: {
                _id: null,
                avgSatisfaction: { $avg: '$satisfactionRating' },
              },
            },
          ]),

          Risk.countDocuments({
            projectId: project._id,
            status: { $in: ['open', 'in_progress'] },
          }),
        ]);

        return {
          projectId: project._id,
          projectName: project.name,
          status: project.status,
          healthScore: project.healthScore,
          avgConfidence: checkInStats[0]?.avgConfidence || 0,
          avgCompletion: checkInStats[0]?.avgCompletion || 0,
          avgSatisfaction: feedbackStats[0]?.avgSatisfaction || 0,
          openRisks: riskStats,
        };
      })
    );

    return comparisons;
  } catch (error) {
    logger.error('Compare projects error:', error);
    throw error;
  }
};

/**
 * Get overall portfolio analytics (for admins)
 */
export const getPortfolioAnalytics = async () => {
  try {
    const [
      projectsByStatus,
      avgHealthScoreByStatus,
      totalRisksBySeverity,
      recentTrends,
    ] = await Promise.all([
      // Projects by status
      Project.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),

      // Average health score by status
      Project.aggregate([
        {
          $group: {
            _id: '$status',
            avgHealthScore: { $avg: '$healthScore' },
          },
        },
      ]),

      // Total risks by severity
      Risk.aggregate([
        {
          $match: {
            status: { $in: ['open', 'in_progress'] },
          },
        },
        {
          $group: {
            _id: '$severity',
            count: { $sum: 1 },
          },
        },
      ]),

      // Recent activity trends (last 30 days)
      CheckIn.aggregate([
        {
          $match: {
            weekStartDate: {
              $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$weekStartDate' },
              week: { $week: '$weekStartDate' },
            },
            avgConfidence: { $avg: '$confidenceLevel' },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { '_id.year': 1, '_id.week': 1 },
        },
      ]),
    ]);

    return {
      projectsByStatus,
      avgHealthScoreByStatus,
      totalRisksBySeverity,
      recentTrends,
    };
  } catch (error) {
    logger.error('Get portfolio analytics error:', error);
    throw error;
  }
};

/**
 * Get chart data for visualization
 */
export const getChartData = async (
  projectId: string,
  dataType: 'confidence' | 'satisfaction' | 'progress' | 'health',
  weeks: number = 12
): Promise<IChartData[]> => {
  try {
    const weeksAgo = new Date();
    weeksAgo.setDate(weeksAgo.getDate() - (weeks * 7));

    let data: IChartData[] = [];

    switch (dataType) {
      case 'confidence':
        const checkIns = await CheckIn.aggregate([
          {
            $match: {
              projectId: new mongoose.Types.ObjectId(projectId),
              weekStartDate: { $gte: weeksAgo },
            },
          },
          {
            $group: {
              _id: '$weekStartDate',
              value: { $avg: '$confidenceLevel' },
            },
          },
          {
            $sort: { _id: 1 },
          },
        ]);

        data = checkIns.map((item) => ({
          date: item._id.toISOString().split('T')[0],
          value: Math.round(item.value * 20), // Convert 1-5 to 20-100
          label: 'Confidence',
        }));
        break;

      case 'satisfaction':
        const feedback = await Feedback.aggregate([
          {
            $match: {
              projectId: new mongoose.Types.ObjectId(projectId),
              weekStartDate: { $gte: weeksAgo },
            },
          },
          {
            $group: {
              _id: '$weekStartDate',
              value: { $avg: '$satisfactionRating' },
            },
          },
          {
            $sort: { _id: 1 },
          },
        ]);

        data = feedback.map((item) => ({
          date: item._id.toISOString().split('T')[0],
          value: Math.round(item.value * 20), // Convert 1-5 to 20-100
          label: 'Satisfaction',
        }));
        break;

      case 'progress':
        const progress = await CheckIn.aggregate([
          {
            $match: {
              projectId: new mongoose.Types.ObjectId(projectId),
              weekStartDate: { $gte: weeksAgo },
            },
          },
          {
            $group: {
              _id: '$weekStartDate',
              value: { $avg: '$estimatedCompletion' },
            },
          },
          {
            $sort: { _id: 1 },
          },
        ]);

        data = progress.map((item) => ({
          date: item._id.toISOString().split('T')[0],
          value: Math.round(item.value),
          label: 'Progress',
        }));
        break;
    }

    return data;
  } catch (error) {
    logger.error('Get chart data error:', error);
    throw error;
  }
};