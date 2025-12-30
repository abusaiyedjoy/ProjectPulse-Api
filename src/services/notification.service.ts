import Notification from '../models/Notification.model';
import Project from '../models/Project.model';
import { AppError } from '../middlewares/errorHandler.middleware';
import { HTTP_STATUS, ERROR_CODES, NotificationType } from '../config/constants';
import { INotificationData } from '../types/common.types';
import logger from '../utils/logger.util';

/**
 * Get all notifications for a user
 */
export const getUserNotifications = async (
  userId: string,
  limit?: number
) => {
  try {
    const query = Notification.find({ userId })
      .populate('relatedProject', 'name status')
      .sort({ createdAt: -1 });

    if (limit) {
      query.limit(limit);
    }

    const notifications = await query;
    return notifications;
  } catch (error) {
    logger.error('Get user notifications error:', error);
    throw error;
  }
};

/**
 * Get unread notifications for a user
 */
export const getUnreadNotifications = async (userId: string) => {
  try {
    const notifications = await Notification.find({
      userId,
      isRead: false,
    })
      .populate('relatedProject', 'name status')
      .sort({ createdAt: -1 });

    return notifications;
  } catch (error) {
    logger.error('Get unread notifications error:', error);
    throw error;
  }
};

/**
 * Get unread count for a user
 */
export const getUnreadCount = async (userId: string): Promise<number> => {
  try {
    const count = await Notification.countDocuments({
      userId,
      isRead: false,
    });

    return count;
  } catch (error) {
    logger.error('Get unread count error:', error);
    throw error;
  }
};

/**
 * Create a notification
 */
export const createNotification = async (data: INotificationData) => {
  try {
    const notification = await Notification.create(data);

    logger.info(`Notification created for user ${data.userId}: ${data.type}`);

    return await notification.populate('relatedProject', 'name status');
  } catch (error) {
    logger.error('Create notification error:', error);
    throw error;
  }
};

/**
 * Mark notification as read
 */
export const markAsRead = async (notificationId: string, userId: string) => {
  try {
    const notification = await Notification.findOne({
      _id: notificationId,
      userId,
    });

    if (!notification) {
      throw new AppError(
        'Notification not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    await notification.markAsRead();

    return notification;
  } catch (error) {
    logger.error('Mark notification as read error:', error);
    throw error;
  }
};

/**
 * Mark all notifications as read for a user
 */
export const markAllAsRead = async (userId: string) => {
  try {
    const result = await Notification.updateMany(
      { userId, isRead: false },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      }
    );

    logger.info(`Marked ${result.modifiedCount} notifications as read for user ${userId}`);

    return {
      markedCount: result.modifiedCount,
      message: `Marked ${result.modifiedCount} notifications as read`,
    };
  } catch (error) {
    logger.error('Mark all as read error:', error);
    throw error;
  }
};

/**
 * Delete a notification
 */
export const deleteNotification = async (
  notificationId: string,
  userId: string
) => {
  try {
    const notification = await Notification.findOne({
      _id: notificationId,
      userId,
    });

    if (!notification) {
      throw new AppError(
        'Notification not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    await Notification.findByIdAndDelete(notificationId);

    logger.info(`Notification deleted: ${notificationId}`);

    return { message: 'Notification deleted successfully' };
  } catch (error) {
    logger.error('Delete notification error:', error);
    throw error;
  }
};

/**
 * Send check-in reminder to employees
 */
export const sendCheckInReminders = async () => {
  try {
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    // Get all active projects
    const projects = await Project.find({
      status: { $ne: 'completed' },
    }).populate('employeeIds', '_id name email');

    let reminderCount = 0;

    for (const project of projects) {
      for (const employee of project.employeeIds as any[]) {
        // Check if check-in already submitted
        const CheckIn = (await import('../models/CheckIn.model')).default;
        const existingCheckIn = await CheckIn.findOne({
          projectId: project._id,
          employeeId: employee._id,
          weekStartDate: currentWeekStart,
        });

        if (!existingCheckIn) {
          await createNotification({
            userId: employee._id.toString(),
            type: NotificationType.CHECKIN_REMINDER,
            title: 'Weekly Check-in Reminder',
            message: `Please submit your weekly check-in for project "${project.name}"`,
            relatedProject: project._id.toString(),
          });

          reminderCount++;
        }
      }
    }

    logger.info(`Sent ${reminderCount} check-in reminders`);

    return {
      reminderCount,
      message: `Sent ${reminderCount} check-in reminders`,
    };
  } catch (error) {
    logger.error('Send check-in reminders error:', error);
    throw error;
  }
};

/**
 * Send feedback reminder to clients
 */
export const sendFeedbackReminders = async () => {
  try {
    const currentWeekStart = new Date();
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
    currentWeekStart.setHours(0, 0, 0, 0);

    // Get all active projects
    const projects = await Project.find({
      status: { $ne: 'completed' },
    }).populate('clientId', '_id name email');

    let reminderCount = 0;

    for (const project of projects) {
      const client = project.clientId as any;

      // Check if feedback already submitted
      const Feedback = (await import('../models/Feedback.model')).default;
      const existingFeedback = await Feedback.findOne({
        projectId: project._id,
        clientId: client._id,
        weekStartDate: currentWeekStart,
      });

      if (!existingFeedback) {
        await createNotification({
          userId: client._id.toString(),
          type: NotificationType.FEEDBACK_REMINDER,
          title: 'Weekly Feedback Reminder',
          message: `Please submit your weekly feedback for project "${project.name}"`,
          relatedProject: project._id.toString(),
        });

        reminderCount++;
      }
    }

    logger.info(`Sent ${reminderCount} feedback reminders`);

    return {
      reminderCount,
      message: `Sent ${reminderCount} feedback reminders`,
    };
  } catch (error) {
    logger.error('Send feedback reminders error:', error);
    throw error;
  }
};

/**
 * Send risk alert notification
 */
export const sendRiskAlert = async (
  projectId: string,
  riskTitle: string,
  severity: string
) => {
  try {
    const project = await Project.findById(projectId).populate([
      { path: 'clientId', select: '_id name email' },
      { path: 'employeeIds', select: '_id name email' },
    ]);

    if (!project) {
      throw new Error('Project not found');
    }

    const client = project.clientId as any;
    const employees = project.employeeIds as any[];

    // Notify client
    await createNotification({
      userId: client._id.toString(),
      type: NotificationType.RISK_ALERT,
      title: `${severity.toUpperCase()} Risk Alert`,
      message: `A ${severity} risk has been reported on project "${project.name}": ${riskTitle}`,
      relatedProject: projectId,
    });

    // Notify all employees
    for (const employee of employees) {
      await createNotification({
        userId: employee._id.toString(),
        type: NotificationType.RISK_ALERT,
        title: `${severity.toUpperCase()} Risk Alert`,
        message: `A ${severity} risk has been reported on project "${project.name}": ${riskTitle}`,
        relatedProject: projectId,
      });
    }

    logger.info(`Risk alert sent for project ${projectId}`);

    return { message: 'Risk alert sent successfully' };
  } catch (error) {
    logger.error('Send risk alert error:', error);
    throw error;
  }
};

/**
 * Send project status change notification
 */
export const sendProjectStatusChangeNotification = async (
  projectId: string,
  oldStatus: string,
  newStatus: string
) => {
  try {
    const project = await Project.findById(projectId).populate([
      { path: 'clientId', select: '_id name email' },
      { path: 'employeeIds', select: '_id name email' },
    ]);

    if (!project) {
      throw new Error('Project not found');
    }

    const client = project.clientId as any;
    const employees = project.employeeIds as any[];

    const message = `Project "${project.name}" status changed from ${oldStatus} to ${newStatus}`;

    // Notify client
    await createNotification({
      userId: client._id.toString(),
      type: NotificationType.PROJECT_STATUS_CHANGE,
      title: 'Project Status Changed',
      message,
      relatedProject: projectId,
    });

    // Notify all employees
    for (const employee of employees) {
      await createNotification({
        userId: employee._id.toString(),
        type: NotificationType.PROJECT_STATUS_CHANGE,
        title: 'Project Status Changed',
        message,
        relatedProject: projectId,
      });
    }

    logger.info(`Project status change notification sent for project ${projectId}`);

    return { message: 'Status change notification sent successfully' };
  } catch (error) {
    logger.error('Send project status change notification error:', error);
    throw error;
  }
};

/**
 * Send issue flagged notification
 */
export const sendIssueFlaggedNotification = async (
  projectId: string,
  clientName: string
) => {
  try {
    const project = await Project.findById(projectId).populate(
      'employeeIds',
      '_id name email'
    );

    if (!project) {
      throw new Error('Project not found');
    }

    const employees = project.employeeIds as any[];

    // Notify all employees
    for (const employee of employees) {
      await createNotification({
        userId: employee._id.toString(),
        type: NotificationType.ISSUE_FLAGGED,
        title: 'Client Flagged an Issue',
        message: `${clientName} has flagged an issue on project "${project.name}"`,
        relatedProject: projectId,
      });
    }

    logger.info(`Issue flagged notification sent for project ${projectId}`);

    return { message: 'Issue flagged notification sent successfully' };
  } catch (error) {
    logger.error('Send issue flagged notification error:', error);
    throw error;
  }
};

/**
 * Cleanup old read notifications
 */
export const cleanupOldNotifications = async (daysOld: number = 30) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await Notification.deleteMany({
      isRead: true,
      readAt: { $lt: cutoffDate },
    });

    logger.info(`Cleaned up ${result.deletedCount} old notifications`);

    return {
      deletedCount: result.deletedCount,
      message: `Deleted ${result.deletedCount} notifications older than ${daysOld} days`,
    };
  } catch (error) {
    logger.error('Cleanup old notifications error:', error);
    throw error;
  }
};