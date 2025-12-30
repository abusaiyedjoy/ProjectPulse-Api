import { Router } from 'express';
import * as checkinController from '../controllers/checkin.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isEmployee, isAdminOrEmployee } from '../middlewares/roleAuth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  createCheckInValidator,
  updateCheckInValidator,
  checkInIdValidator,
  checkInProjectIdValidator,
  checkInEmployeeIdValidator,
  checkInQueryValidator,
} from '../validators/checkin.validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/checkins/stats
 * @desc    Get check-in statistics
 * @access  Private
 */
router.get('/stats', checkinController.getCheckInStats);

/**
 * @route   GET /api/checkins/pending
 * @desc    Get pending check-ins for current user
 * @access  Private (Employee)
 */
router.get('/pending', isEmployee, checkinController.getPendingCheckIns);

/**
 * @route   GET /api/checkins/employee/:employeeId
 * @desc    Get check-ins by employee
 * @access  Private
 */
router.get(
  '/employee/:employeeId',
  validate(checkInEmployeeIdValidator),
  checkinController.getCheckInsByEmployee
);

/**
 * @route   GET /api/checkins/project/:projectId/recent
 * @desc    Get recent check-ins by project
 * @access  Private
 */
router.get(
  '/project/:projectId/recent',
  validate(checkInProjectIdValidator),
  checkinController.getRecentCheckInsByProject
);

/**
 * @route   GET /api/checkins/project/:projectId
 * @desc    Get check-ins by project
 * @access  Private
 */
router.get(
  '/project/:projectId',
  validate(checkInProjectIdValidator),
  checkinController.getCheckInsByProject
);

/**
 * @route   GET /api/checkins
 * @desc    Get all check-ins
 * @access  Private
 */
router.get('/', validate(checkInQueryValidator), checkinController.getAllCheckIns);

/**
 * @route   POST /api/checkins
 * @desc    Create new check-in
 * @access  Private (Employee)
 */
router.post(
  '/',
  isEmployee,
  validate(createCheckInValidator),
  checkinController.createCheckIn
);

/**
 * @route   GET /api/checkins/:id
 * @desc    Get check-in by ID
 * @access  Private
 */
router.get('/:id', validate(checkInIdValidator), checkinController.getCheckInById);

/**
 * @route   PUT /api/checkins/:id
 * @desc    Update check-in
 * @access  Private (Employee - Own check-ins only)
 */
router.put(
  '/:id',
  isEmployee,
  validate(checkInIdValidator),
  validate(updateCheckInValidator),
  checkinController.updateCheckIn
);

/**
 * @route   DELETE /api/checkins/:id
 * @desc    Delete check-in
 * @access  Private (Employee - Own check-ins only)
 */
router.delete(
  '/:id',
  isEmployee,
  validate(checkInIdValidator),
  checkinController.deleteCheckIn
);

export default router;