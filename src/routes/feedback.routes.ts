import { Router } from 'express';
import * as feedbackController from '../controllers/feedback.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isClient, isAdmin } from '../middlewares/roleAuth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  createFeedbackValidator,
  updateFeedbackValidator,
  feedbackIdValidator,
  feedbackProjectIdValidator,
  feedbackClientIdValidator,
  feedbackQueryValidator,
} from '../validators/feedback.validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/feedback/stats
 * @desc    Get feedback statistics
 * @access  Private
 */
router.get('/stats', feedbackController.getFeedbackStats);

/**
 * @route   GET /api/feedback/flagged
 * @desc    Get flagged issues
 * @access  Private (Admin)
 */
router.get('/flagged', isAdmin, feedbackController.getFlaggedIssues);

/**
 * @route   GET /api/feedback/pending
 * @desc    Get pending feedback for current user
 * @access  Private (Client)
 */
router.get('/pending', isClient, feedbackController.getPendingFeedback);

/**
 * @route   GET /api/feedback/client/:clientId
 * @desc    Get feedback by client
 * @access  Private
 */
router.get(
  '/client/:clientId',
  validate(feedbackClientIdValidator),
  feedbackController.getFeedbackByClient
);

/**
 * @route   GET /api/feedback/project/:projectId/recent
 * @desc    Get recent feedback by project
 * @access  Private
 */
router.get(
  '/project/:projectId/recent',
  validate(feedbackProjectIdValidator),
  feedbackController.getRecentFeedbackByProject
);

/**
 * @route   GET /api/feedback/project/:projectId
 * @desc    Get feedback by project
 * @access  Private
 */
router.get(
  '/project/:projectId',
  validate(feedbackProjectIdValidator),
  feedbackController.getFeedbackByProject
);

/**
 * @route   GET /api/feedback
 * @desc    Get all feedback
 * @access  Private
 */
router.get('/', validate(feedbackQueryValidator), feedbackController.getAllFeedback);

/**
 * @route   POST /api/feedback
 * @desc    Create new feedback
 * @access  Private (Client)
 */
router.post(
  '/',
  isClient,
  validate(createFeedbackValidator),
  feedbackController.createFeedback
);

/**
 * @route   GET /api/feedback/:id
 * @desc    Get feedback by ID
 * @access  Private
 */
router.get('/:id', validate(feedbackIdValidator), feedbackController.getFeedbackById);

/**
 * @route   PUT /api/feedback/:id
 * @desc    Update feedback
 * @access  Private (Client - Own feedback only)
 */
router.put(
  '/:id',
  isClient,
  validate(feedbackIdValidator),
  validate(updateFeedbackValidator),
  feedbackController.updateFeedback
);

/**
 * @route   DELETE /api/feedback/:id
 * @desc    Delete feedback
 * @access  Private (Client - Own feedback only)
 */
router.delete(
  '/:id',
  isClient,
  validate(feedbackIdValidator),
  feedbackController.deleteFeedback
);

export default router;