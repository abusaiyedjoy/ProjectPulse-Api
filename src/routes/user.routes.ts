import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isAdmin } from '../middlewares/roleAuth.middleware';
import { validate, validateObjectId } from '../middlewares/validate.middleware';
import {
  createUserValidator,
  updateUserValidator,
  userIdValidator,
  getUsersByRoleValidator,
  userQueryValidator,
} from '../validators/user.validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/users/stats
 * @desc    Get user statistics
 * @access  Private (Admin)
 */
router.get('/stats', isAdmin, userController.getUserStats);

/**
 * @route   GET /api/users/available/employees
 * @desc    Get available employees
 * @access  Private (Admin)
 */
router.get('/available/employees', isAdmin, userController.getAvailableEmployees);

/**
 * @route   GET /api/users/available/clients
 * @desc    Get available clients
 * @access  Private (Admin)
 */
router.get('/available/clients', isAdmin, userController.getAvailableClients);

/**
 * @route   GET /api/users/role/:role
 * @desc    Get users by role
 * @access  Private (Admin)
 */
router.get(
  '/role/:role',
  isAdmin,
  validate(getUsersByRoleValidator),
  userController.getUsersByRole
);

/**
 * @route   GET /api/users
 * @desc    Get all users
 * @access  Private (Admin)
 */
router.get('/', isAdmin, validate(userQueryValidator), userController.getAllUsers);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Private
 */
router.get('/:id', validate(userIdValidator), userController.getUserById);

/**
 * @route   POST /api/users
 * @desc    Create new user
 * @access  Private (Admin)
 */
router.post('/', isAdmin, validate(createUserValidator), userController.createUser);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  isAdmin,
  validate(userIdValidator),
  validate(updateUserValidator),
  userController.updateUser
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user
 * @access  Private (Admin)
 */
router.delete('/:id', isAdmin, validate(userIdValidator), userController.deleteUser);

export default router;