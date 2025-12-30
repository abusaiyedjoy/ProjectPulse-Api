import { Router } from 'express';
import * as timelineController from '../controllers/timeline.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isAdmin } from '../middlewares/roleAuth.middleware';
import { validateObjectId } from '../middlewares/validate.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/timeline/stats
 * @desc    Get activity statistics
 * @access  Private
 */
router.get('/stats', timelineController.getActivityStats);

/**
 * @route   GET /api/timeline/my-activities
 * @desc    Get activities for current user's projects
 * @access  Private
 */
router.get('/my-activities', timelineController.getMyActivities);

/**
 * @route   GET /api/timeline/recent
 * @desc    Get recent activities (admin)
 * @access  Private (Admin)
 */
router.get('/recent', isAdmin, timelineController.getRecentActivities);

/**
 * @route   GET /api/timeline/type/:activityType
 * @desc    Get activities by type
 * @access  Private
 */
router.get('/type/:activityType', timelineController.getActivitiesByType);

/**
 * @route   GET /api/timeline/user/:userId
 * @desc    Get timeline for a user
 * @access  Private
 */
router.get(
  '/user/:userId',
  validateObjectId('userId'),
  timelineController.getUserTimeline
);

/**
 * @route   GET /api/timeline/project/:projectId
 * @desc    Get timeline for a project
 * @access  Private
 */
router.get(
  '/project/:projectId',
  validateObjectId('projectId'),
  timelineController.getProjectTimeline
);

/**
 * @route   POST /api/timeline
 * @desc    Create timeline activity (internal use)
 * @access  Private (Admin)
 */
router.post('/', isAdmin, timelineController.createActivity);

export default router;