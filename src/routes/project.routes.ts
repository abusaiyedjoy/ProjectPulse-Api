import { Router } from 'express';
import * as projectController from '../controllers/project.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isAdmin, isProjectMember } from '../middlewares/roleAuth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  createProjectValidator,
  updateProjectValidator,
  updateProjectStatusValidator,
  projectAssignmentValidator,
  projectIdValidator,
  projectQueryValidator,
} from '../validators/project.validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/projects/stats
 * @desc    Get project statistics
 * @access  Private (Admin)
 */
router.get('/stats', isAdmin, projectController.getProjectStats);

/**
 * @route   GET /api/projects/my-projects
 * @desc    Get user's projects
 * @access  Private
 */
router.get('/my-projects', projectController.getMyProjects);

/**
 * @route   GET /api/projects
 * @desc    Get all projects (role-based)
 * @access  Private
 */
router.get('/', validate(projectQueryValidator), projectController.getAllProjects);

/**
 * @route   POST /api/projects
 * @desc    Create new project
 * @access  Private (Admin)
 */
router.post('/', isAdmin, validate(createProjectValidator), projectController.createProject);

/**
 * @route   GET /api/projects/:id/health-score
 * @desc    Get project health score
 * @access  Private
 */
router.get(
  '/:id/health-score',
  validate(projectIdValidator),
  isProjectMember,
  projectController.getProjectHealthScore
);

/**
 * @route   GET /api/projects/:id/team
 * @desc    Get project team members
 * @access  Private
 */
router.get(
  '/:id/team',
  validate(projectIdValidator),
  isProjectMember,
  projectController.getProjectTeam
);

/**
 * @route   GET /api/projects/:id
 * @desc    Get project by ID
 * @access  Private
 */
router.get(
  '/:id',
  validate(projectIdValidator),
  isProjectMember,
  projectController.getProjectById
);

/**
 * @route   PUT /api/projects/:id
 * @desc    Update project
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  isAdmin,
  validate(projectIdValidator),
  validate(updateProjectValidator),
  projectController.updateProject
);

/**
 * @route   PATCH /api/projects/:id/status
 * @desc    Update project status
 * @access  Private (Admin)
 */
router.patch(
  '/:id/status',
  isAdmin,
  validate(projectIdValidator),
  validate(updateProjectStatusValidator),
  projectController.updateProjectStatus
);

/**
 * @route   DELETE /api/projects/:id
 * @desc    Delete project
 * @access  Private (Admin)
 */
router.delete(
  '/:id',
  isAdmin,
  validate(projectIdValidator),
  projectController.deleteProject
);

/**
 * @route   POST /api/projects/:id/assign
 * @desc    Assign user to project
 * @access  Private (Admin)
 */
router.post(
  '/:id/assign',
  isAdmin,
  validate(projectIdValidator),
  validate(projectAssignmentValidator),
  projectController.assignUserToProject
);

/**
 * @route   DELETE /api/projects/:id/assign/:userId
 * @desc    Remove user from project
 * @access  Private (Admin)
 */
router.delete(
  '/:id/assign/:userId',
  isAdmin,
  validate(projectIdValidator),
  projectController.removeUserFromProject
);

export default router;