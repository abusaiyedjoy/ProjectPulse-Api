import { Request, Response, NextFunction } from 'express';
import * as riskService from '../services/risk.service';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/response.util';
import { parsePaginationParams } from '../utils/response.util';
import { SUCCESS_MESSAGES } from '../config/constants';
import { catchAsync } from '../middlewares/errorHandler.middleware';
import { IRiskFilter } from '../types/risk.types';

/**
 * @route   GET /api/risks
 * @desc    Get all risks
 * @access  Private
 */
export const getAllRisks = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { page, limit } = parsePaginationParams(req.query);

    const filter: IRiskFilter = {
      projectId: req.query.projectId as string,
      severity: req.query.severity as any,
      status: req.query.status as any,
      reportedBy: req.query.reportedBy as string,
      search: req.query.search as string,
    };

    const result = await riskService.getAllRisks(filter, page, limit);

    sendPaginated(
      res,
      result.risks,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Risks retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/risks/:id
 * @desc    Get risk by ID
 * @access  Private
 */
export const getRiskById = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const risk = await riskService.getRiskById(id);

    sendSuccess(res, risk, 'Risk retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/risks
 * @desc    Create new risk
 * @access  Private (Employee)
 */
export const createRisk = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const reportedBy = req.user!.userId;
    const riskData = req.body;

    const risk = await riskService.createRisk(reportedBy, riskData);

    sendCreated(res, risk, SUCCESS_MESSAGES.RISK_CREATED);
  }
);

/**
 * @route   PUT /api/risks/:id
 * @desc    Update risk
 * @access  Private
 */
export const updateRisk = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const userId = req.user!.userId;
    const updateData = req.body;

    const risk = await riskService.updateRisk(id, userId, updateData);

    sendSuccess(res, risk, SUCCESS_MESSAGES.UPDATED, 200);
  }
);

/**
 * @route   PATCH /api/risks/:id/status
 * @desc    Update risk status
 * @access  Private
 */
export const updateRiskStatus = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const userId = req.user!.userId;
    const { status } = req.body;

    const risk = await riskService.updateRiskStatus(id, userId, status);

    sendSuccess(res, risk, SUCCESS_MESSAGES.RISK_RESOLVED, 200);
  }
);

/**
 * @route   DELETE /api/risks/:id
 * @desc    Delete risk
 * @access  Private (Admin)
 */
export const deleteRisk = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const result = await riskService.deleteRisk(id);

    sendSuccess(res, result, SUCCESS_MESSAGES.DELETED, 200);
  }
);

/**
 * @route   GET /api/risks/project/:projectId
 * @desc    Get risks by project
 * @access  Private
 */
export const getRisksByProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const status = req.query.status as any;

    const risks = await riskService.getRisksByProject(projectId, status);

    sendSuccess(res, risks, 'Risks retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/risks/severity/:level
 * @desc    Get risks by severity
 * @access  Private
 */
export const getRisksBySeverity = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { level } = req.params;

    const filter: IRiskFilter = { severity: level as any };
    const { page, limit } = parsePaginationParams(req.query);

    const result = await riskService.getAllRisks(filter, page, limit);

    sendPaginated(
      res,
      result.risks,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Risks retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/risks/status/:status
 * @desc    Get risks by status
 * @access  Private
 */
export const getRisksByStatus = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { status } = req.params;

    const filter: IRiskFilter = { status: status as any };
    const { page, limit } = parsePaginationParams(req.query);

    const result = await riskService.getAllRisks(filter, page, limit);

    sendPaginated(
      res,
      result.risks,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Risks retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/risks/open
 * @desc    Get open risks
 * @access  Private
 */
export const getOpenRisks = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.query.projectId as string;

    const risks = await riskService.getOpenRisks(projectId);

    sendSuccess(res, risks, 'Open risks retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/risks/high-severity
 * @desc    Get high severity risks
 * @access  Private
 */
export const getHighSeverityRisks = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.query.projectId as string;

    const risks = await riskService.getHighSeverityRisks(projectId);

    sendSuccess(res, risks, 'High severity risks retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/risks/high-risk-projects
 * @desc    Get projects with high risks
 * @access  Private (Admin)
 */
export const getHighRiskProjects = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projects = await riskService.getHighRiskProjects();

    sendSuccess(res, projects, 'High-risk projects retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/risks/stats
 * @desc    Get risk statistics
 * @access  Private
 */
export const getRiskStats = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.query.projectId as string;

    const stats = await riskService.getRiskStats(projectId);

    sendSuccess(res, stats, 'Risk statistics retrieved successfully', 200);
  }
);