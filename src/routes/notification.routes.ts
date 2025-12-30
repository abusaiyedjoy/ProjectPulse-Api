import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isAdmin } from '../middlewares/roleAuth.middleware';
import { validateObjectId } from '../middlewares/validate.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/notifications/unread/count
 * @desc    Get unread notification count
 * @access  Private
 */
router.get('/unread/count', notificationController.getUnreadCount);

/**
 * @route   GET /api/notifications/unread
 * @desc    Get unread notifications
 * @access  Private
 */
router.get('/unread', notificationController.getUnreadNotifications);

/**
 * @route   POST /api/notifications/mark-all-read
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.post('/mark-all-read', notificationController.markAllAsRead);

/**
 * @route   POST /api/notifications/send-checkin-reminders
 * @desc    Send check-in reminders (admin/scheduled)
 * @access  Private (Admin)
 */
router.post(
  '/send-checkin-reminders',
  isAdmin,
  notificationController.sendCheckInReminders
);

/**
 * @route   POST /api/notifications/send-feedback-reminders
 * @desc    Send feedback reminders (admin/scheduled)
 * @access  Private (Admin)
 */
router.post(
  '/send-feedback-reminders',
  isAdmin,
  notificationController.sendFeedbackReminders
);

/**
 * @route   GET /api/notifications
 * @desc    Get all notifications for current user
 * @access  Private
 */
router.get('/', notificationController.getUserNotifications);

/**
 * @route   PATCH /api/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.patch(
  '/:id/read',
  validateObjectId('id'),
  notificationController.markAsRead
);

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete notification
 * @access  Private
 */
router.delete(
  '/:id',
  validateObjectId('id'),
  notificationController.deleteNotification
);

export default router;