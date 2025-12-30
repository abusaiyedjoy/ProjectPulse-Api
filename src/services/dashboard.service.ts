import Project from '../models/Project.model';
import CheckIn from '../models/CheckIn.model';
import Feedback from '../models/Feedback.model';
import Risk from '../models/Risk.model';
import Timeline from '../models/Timeline.model';
import { UserRole, ProjectStatus, RiskSeverity } from '../config/constants';
import { IDashboardStats } from '../types/common.types';
import logger from '../utils/logger.util';

/**
 * Get admin dashboard data
 */
export const getAdminDashboard = async () => {
  try {
    // Get current week start
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    const [
      projectStats,
      missingCheckIns,
      missingFeedback,
      highRiskProjects,
      recentActivity,
      overdueProjects,
    ] = await Promise.all([
      // Project statistics
      Project.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            avgHealthScore: { $avg: '$healthScore' },
          },
        },
      ]),

      // Projects missing check-ins this week
      Project.find({
        status: { $ne: ProjectStatus.COMPLETED },
      }).then(async (projects) => {
        const projectsWithMissingCheckIns = [];
        
        for (const project of projects) {
          if (project.employeeIds.length === 0) continue;
          
          const checkInCount = await CheckIn.countDocuments({
            projectId: project._id,
            weekStartDate: currentWeekStart,
          });
          
          if (checkInCount < project.employeeIds.length) {
            projectsWithMissingCheckIns.push({
              projectId: project._id,
              projectName: project.name,
              expectedCheckIns: project.employeeIds.length,
              receivedCheckIns: checkInCount,
            });
          }
        }
        
        return projectsWithMissingCheckIns;
      }),

      // Projects missing feedback this week
      Project.find({
        status: { $ne: ProjectStatus.COMPLETED },
      }).then(async (projects) => {
        const projectsWithMissingFeedback = [];
        
        for (const project of projects) {
          const feedbackCount = await Feedback.countDocuments({
            projectId: project._id,
            weekStartDate: currentWeekStart,
          });
          
          if (feedbackCount === 0) {
            projectsWithMissingFeedback.push({
              projectId: project._id,
              projectName: project.name,
            });
          }
        }
        
        return projectsWithMissingFeedback;
      }),

      // High risk projects
      Risk.aggregate([
        {
          $match: {
            severity: RiskSeverity.HIGH,
            status: { $in: ['open', 'in_progress'] },
          },
        },
        {
          $group: {
            _id: '$projectId',
            riskCount: { $sum: 1 },
          },
        },
        {
          $sort: { riskCount: -1 },
        },
        {
          $limit: 5,
        },
        {
          $lookup: {
            from: 'projects',
            localField: '_id',
            foreignField: '_id',
            as: 'project',
          },
        },
        {
          $unwind: '$project',
        },
      ]),

      // Recent activity
      Timeline.find()
        .populate('performedBy', 'name email role')
        .populate('projectId', 'name')
        .sort({ timestamp: -1 })
        .limit(10),

      // Overdue projects
      Project.countDocuments({
        endDate: { $lt: new Date() },
        status: { $ne: ProjectStatus.COMPLETED },
      }),
    ]);

    // Process project stats
    const stats = {
      totalProjects: 0,
      onTrack: 0,
      atRisk: 0,
      critical: 0,
      completed: 0,
      averageHealthScore: 0,
    };

    let totalHealthScore = 0;
    projectStats.forEach((stat) => {
      stats.totalProjects += stat.count;
      totalHealthScore += stat.avgHealthScore * stat.count;
      
      if (stat._id === ProjectStatus.ON_TRACK) stats.onTrack = stat.count;
      if (stat._id === ProjectStatus.AT_RISK) stats.atRisk = stat.count;
      if (stat._id === ProjectStatus.CRITICAL) stats.critical = stat.count;
      if (stat._id === ProjectStatus.COMPLETED) stats.completed = stat.count;
    });

    stats.averageHealthScore = stats.totalProjects > 0 
      ? Math.round(totalHealthScore / stats.totalProjects) 
      : 0;

    return {
      stats,
      missingCheckIns,
      missingFeedback,
      highRiskProjects: highRiskProjects.map(hrp => ({
        projectId: hrp._id,
        projectName: hrp.project.name,
        projectStatus: hrp.project.status,
        riskCount: hrp.riskCount,
      })),
      recentActivity,
      overdueProjects,
    };
  } catch (error) {
    logger.error('Get admin dashboard error:', error);
    throw error;
  }
};

/**
 * Get employee dashboard data
 */
export const getEmployeeDashboard = async (employeeId: string) => {
  try {
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    const [
      assignedProjects,
      pendingCheckIns,
      myRisks,
      recentActivity,
    ] = await Promise.all([
      // Assigned projects
      Project.find({ employeeIds: employeeId })
        .populate('clientId', 'name email company')
        .sort({ status: 1, endDate: 1 }),

      // Projects needing check-ins
      Project.find({
        employeeIds: employeeId,
        status: { $ne: ProjectStatus.COMPLETED },
      }).then(async (projects) => {
        const pending = [];
        
        for (const project of projects) {
          const checkIn = await CheckIn.findOne({
            projectId: project._id,
            employeeId,
            weekStartDate: currentWeekStart,
          });
          
          if (!checkIn) {
            pending.push({
              projectId: project._id,
              projectName: project.name,
              projectStatus: project.status,
              weekStartDate: currentWeekStart,
            });
          }
        }
        
        return pending;
      }),

      // My risks
      Risk.find({ reportedBy: employeeId })
        .populate('projectId', 'name status')
        .sort({ severity: -1, createdAt: -1 })
        .limit(10),

      // Recent activity on my projects
      Project.find({ employeeIds: employeeId }).then(async (projects) => {
        const projectIds = projects.map(p => p._id);
        
        return Timeline.find({ projectId: { $in: projectIds } })
          .populate('performedBy', 'name email role')
          .populate('projectId', 'name')
          .sort({ timestamp: -1 })
          .limit(10);
      }),
    ]);

    // Calculate statistics
    const stats = {
      totalProjects: assignedProjects.length,
      activeProjects: assignedProjects.filter(p => p.status !== ProjectStatus.COMPLETED).length,
      pendingCheckIns: pendingCheckIns.length,
      openRisks: myRisks.filter(r => r.status === 'open' || r.status === 'in_progress').length,
    };

    return {
      stats,
      assignedProjects,
      pendingCheckIns,
      myRisks,
      recentActivity,
    };
  } catch (error) {
    logger.error('Get employee dashboard error:', error);
    throw error;
  }
};

/**
 * Get client dashboard data
 */
export const getClientDashboard = async (clientId: string) => {
  try {
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    const [
      myProjects,
      pendingFeedback,
      myFeedbackHistory,
      recentActivity,
    ] = await Promise.all([
      // My projects
      Project.find({ clientId })
        .populate('employeeIds', 'name email department position')
        .sort({ status: 1, endDate: 1 }),

      // Projects needing feedback
      Project.find({
        clientId,
        status: { $ne: ProjectStatus.COMPLETED },
      }).then(async (projects) => {
        const pending = [];
        
        for (const project of projects) {
          const feedback = await Feedback.findOne({
            projectId: project._id,
            clientId,
            weekStartDate: currentWeekStart,
          });
          
          if (!feedback) {
            pending.push({
              projectId: project._id,
              projectName: project.name,
              projectStatus: project.status,
              healthScore: project.healthScore,
              weekStartDate: currentWeekStart,
            });
          }
        }
        
        return pending;
      }),

      // My feedback history
      Feedback.find({ clientId })
        .populate('projectId', 'name status')
        .sort({ submittedAt: -1 })
        .limit(10),

      // Recent activity on my projects
      Project.find({ clientId }).then(async (projects) => {
        const projectIds = projects.map(p => p._id);
        
        return Timeline.find({ projectId: { $in: projectIds } })
          .populate('performedBy', 'name email role')
          .populate('projectId', 'name')
          .sort({ timestamp: -1 })
          .limit(10);
      }),
    ]);

    // Calculate statistics
    const stats = {
      totalProjects: myProjects.length,
      activeProjects: myProjects.filter(p => p.status !== ProjectStatus.COMPLETED).length,
      criticalProjects: myProjects.filter(p => p.status === ProjectStatus.CRITICAL).length,
      pendingFeedback: pendingFeedback.length,
      averageHealthScore: myProjects.length > 0
        ? Math.round(myProjects.reduce((sum, p) => sum + (p.healthScore || 0), 0) / myProjects.length)
        : 0,
    };

    return {
      stats,
      myProjects,
      pendingFeedback,
      myFeedbackHistory,
      recentActivity,
    };
  } catch (error) {
    logger.error('Get client dashboard error:', error);
    throw error;
  }
};

/**
 * Get general dashboard statistics
 */
export const getDashboardStats = async (
  userId: string,
  userRole: UserRole
): Promise<IDashboardStats> => {
  try {
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    let projectQuery: any = {};
    
    if (userRole === UserRole.CLIENT) {
      projectQuery.clientId = userId;
    } else if (userRole === UserRole.EMPLOYEE) {
      projectQuery.employeeIds = userId;
    }

    const [
      totalProjects,
      activeProjects,
      completedProjects,
      criticalProjects,
      totalUsers,
      pendingCheckIns,
      pendingFeedback,
      openRisks,
    ] = await Promise.all([
      Project.countDocuments(projectQuery),
      Project.countDocuments({ ...projectQuery, status: { $ne: ProjectStatus.COMPLETED } }),
      Project.countDocuments({ ...projectQuery, status: ProjectStatus.COMPLETED }),
      Project.countDocuments({ ...projectQuery, status: ProjectStatus.CRITICAL }),
      userRole === UserRole.ADMIN ? Project.distinct('clientId').then(clients => clients.length) : 0,
      
      // Pending check-ins (for employees)
      userRole === UserRole.EMPLOYEE
        ? Project.find({ employeeIds: userId, status: { $ne: ProjectStatus.COMPLETED } }).then(async (projects) => {
            let count = 0;
            for (const project of projects) {
              const checkIn = await CheckIn.findOne({
                projectId: project._id,
                employeeId: userId,
                weekStartDate: currentWeekStart,
              });
              if (!checkIn) count++;
            }
            return count;
          })
        : 0,

      // Pending feedback (for clients)
      userRole === UserRole.CLIENT
        ? Project.find({ clientId: userId, status: { $ne: ProjectStatus.COMPLETED } }).then(async (projects) => {
            let count = 0;
            for (const project of projects) {
              const feedback = await Feedback.findOne({
                projectId: project._id,
                clientId: userId,
                weekStartDate: currentWeekStart,
              });
              if (!feedback) count++;
            }
            return count;
          })
        : 0,

      // Open risks
      userRole === UserRole.EMPLOYEE
        ? Risk.countDocuments({
            reportedBy: userId,
            status: { $in: ['open', 'in_progress'] },
          })
        : Project.find(projectQuery).then(async (projects) => {
            const projectIds = projects.map(p => p._id);
            return Risk.countDocuments({
              projectId: { $in: projectIds },
              status: { $in: ['open', 'in_progress'] },
            });
          }),
    ]);

    return {
      totalProjects,
      activeProjects,
      completedProjects,
      criticalProjects,
      totalUsers,
      pendingCheckIns,
      pendingFeedback,
      openRisks,
    };
  } catch (error) {
    logger.error('Get dashboard stats error:', error);
    throw error;
  }
};