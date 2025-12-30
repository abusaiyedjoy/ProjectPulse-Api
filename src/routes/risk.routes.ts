import { Router } from 'express';
import * as riskController from '../controllers/risk.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { isEmployee, isAdmin, isAdminOrEmployee } from '../middlewares/roleAuth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  createRiskValidator,
  updateRiskValidator,
  updateRiskStatusValidator,
  riskIdValidator,
  riskProjectIdValidator,
  riskSeverityValidator,
  riskStatusValidator,
  riskQueryValidator,
} from '../validators/risk.validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/risks/stats
 * @desc    Get risk statistics
 * @access  Private
 */
router.get('/stats', riskController.getRiskStats);

/**
 * @route   GET /api/risks/high-risk-projects
 * @desc    Get projects with high risks
 * @access  Private (Admin)
 */
router.get('/high-risk-projects', isAdmin, riskController.getHighRiskProjects);

/**
 * @route   GET /api/risks/high-severity
 * @desc    Get high severity risks
 * @access  Private
 */
router.get('/high-severity', riskController.getHighSeverityRisks);

/**
 * @route   GET /api/risks/open
 * @desc    Get open risks
 * @access  Private
 */
router.get('/open', riskController.getOpenRisks);

/**
 * @route   GET /api/risks/severity/:level
 * @desc    Get risks by severity
 * @access  Private
 */
router.get(
  '/severity/:level',
  validate(riskSeverityValidator),
  riskController.getRisksBySeverity
);

/**
 * @route   GET /api/risks/status/:status
 * @desc    Get risks by status
 * @access  Private
 */
router.get(
  '/status/:status',
  validate(riskStatusValidator),
  riskController.getRisksByStatus
);

/**
 * @route   GET /api/risks/project/:projectId
 * @desc    Get risks by project
 * @access  Private
 */
router.get(
  '/project/:projectId',
  validate(riskProjectIdValidator),
  riskController.getRisksByProject
);

/**
 * @route   GET /api/risks
 * @desc    Get all risks
 * @access  Private
 */
router.get('/', validate(riskQueryValidator), riskController.getAllRisks);

/**
 * @route   POST /api/risks
 * @desc    Create new risk
 * @access  Private (Employee)
 */
router.post('/', isEmployee, validate(createRiskValidator), riskController.createRisk);

/**
 * @route   GET /api/risks/:id
 * @desc    Get risk by ID
 * @access  Private
 */
router.get('/:id', validate(riskIdValidator), riskController.getRiskById);

/**
 * @route   PUT /api/risks/:id
 * @desc    Update risk
 * @access  Private
 */
router.put(
  '/:id',
  isAdminOrEmployee,
  validate(riskIdValidator),
  validate(updateRiskValidator),
  riskController.updateRisk
);

/**
 * @route   PATCH /api/risks/:id/status
 * @desc    Update risk status
 * @access  Private
 */
router.patch(
  '/:id/status',
  isAdminOrEmployee,
  validate(riskIdValidator),
  validate(updateRiskStatusValidator),
  riskController.updateRiskStatus
);

/**
 * @route   DELETE /api/risks/:id
 * @desc    Delete risk
 * @access  Private (Admin)
 */
router.delete('/:id', isAdmin, validate(riskIdValidator), riskController.deleteRisk);

export default router;