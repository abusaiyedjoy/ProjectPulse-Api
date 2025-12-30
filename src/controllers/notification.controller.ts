import { Request, Response, NextFunction } from 'express';
import * as notificationService from '../services/notification.service';
import { sendSuccess, sendCreated } from '../utils/response.util';
import { catchAsync } from '../middlewares/errorHandler.middleware';

/**
 * @route   GET /api/notifications
 * @desc    Get all notifications for current user
 * @access  Private
 */
export const getUserNotifications = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;

    const notifications = await notificationService.getUserNotifications(userId, limit);

    sendSuccess(res, notifications, 'Notifications retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/notifications/unread
 * @desc    Get unread notifications
 * @access  Private
 */
export const getUnreadNotifications = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;

    const notifications = await notificationService.getUnreadNotifications(userId);

    sendSuccess(res, notifications, 'Unread notifications retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/notifications/unread/count
 * @desc    Get unread notification count
 * @access  Private
 */
export const getUnreadCount = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;

    const count = await notificationService.getUnreadCount(userId);

    sendSuccess(res, { count }, 'Unread count retrieved successfully', 200);
  }
);

/**
 * @route   PATCH /api/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
export const markAsRead = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const userId = req.user!.userId;

    const notification = await notificationService.markAsRead(id, userId);

    sendSuccess(res, notification, 'Notification marked as read', 200);
  }
);

/**
 * @route   POST /api/notifications/mark-all-read
 * @desc    Mark all notifications as read
 * @access  Private
 */
export const markAllAsRead = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;

    const result = await notificationService.markAllAsRead(userId);

    sendSuccess(res, result, 'All notifications marked as read', 200);
  }
);

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete notification
 * @access  Private
 */
export const deleteNotification = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const userId = req.user!.userId;

    const result = await notificationService.deleteNotification(id, userId);

    sendSuccess(res, result, 'Notification deleted successfully', 200);
  }
);

/**
 * @route   POST /api/notifications/send-checkin-reminders
 * @desc    Send check-in reminders (admin/scheduled)
 * @access  Private (Admin)
 */
export const sendCheckInReminders = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const result = await notificationService.sendCheckInReminders();

    sendSuccess(res, result, 'Check-in reminders sent successfully', 200);
  }
);

/**
 * @route   POST /api/notifications/send-feedback-reminders
 * @desc    Send feedback reminders (admin/scheduled)
 * @access  Private (Admin)
 */
export const sendFeedbackReminders = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const result = await notificationService.sendFeedbackReminders();

    sendSuccess(res, result, 'Feedback reminders sent successfully', 200);
  }
);