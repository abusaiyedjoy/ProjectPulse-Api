import { Router } from 'express';
import * as healthScoreController from '../controllers/healthScore.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isAdmin } from '../middlewares/roleAuth.middleware';
import { validateObjectId } from '../middlewares/validate.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/health-score/:projectId/breakdown
 * @desc    Get detailed health score breakdown
 * @access  Private
 */
router.get(
  '/:projectId/breakdown',
  validateObjectId('projectId'),
  healthScoreController.getHealthScoreBreakdown
);

/**
 * @route   GET /api/health-score/:projectId/history
 * @desc    Get health score history
 * @access  Private
 */
router.get(
  '/:projectId/history',
  validateObjectId('projectId'),
  healthScoreController.getHealthScoreHistory
);

/**
 * @route   POST /api/health-score/recalculate/:projectId
 * @desc    Force recalculate health score
 * @access  Private (Admin)
 */
router.post(
  '/recalculate/:projectId',
  isAdmin,
  validateObjectId('projectId'),
  healthScoreController.recalculateHealthScore
);

/**
 * @route   GET /api/health-score/:projectId
 * @desc    Calculate and get health score
 * @access  Private
 */
router.get(
  '/:projectId',
  validateObjectId('projectId'),
  healthScoreController.getHealthScore
);

export default router;