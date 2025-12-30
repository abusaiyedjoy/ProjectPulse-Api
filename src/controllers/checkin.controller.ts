import { Request, Response, NextFunction } from 'express';
import * as checkinService from '../services/checkin.service';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/response.util';
import { parsePaginationParams } from '../utils/response.util';
import { SUCCESS_MESSAGES } from '../config/constants';
import { catchAsync } from '../middlewares/errorHandler.middleware';
import { ICheckInFilter } from '../types/checkin.types';

/**
 * @route   GET /api/checkins
 * @desc    Get all check-ins
 * @access  Private
 */
export const getAllCheckIns = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { page, limit } = parsePaginationParams(req.query);

    const filter: ICheckInFilter = {
      projectId: req.query.projectId as string,
      employeeId: req.query.employeeId as string,
      weekStartDate: req.query.weekStartDate ? new Date(req.query.weekStartDate as string) : undefined,
      confidenceLevelMin: req.query.confidenceLevelMin ? parseInt(req.query.confidenceLevelMin as string) : undefined,
      confidenceLevelMax: req.query.confidenceLevelMax ? parseInt(req.query.confidenceLevelMax as string) : undefined,
      startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
      endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
    };

    const result = await checkinService.getAllCheckIns(filter, page, limit);

    sendPaginated(
      res,
      result.checkIns,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Check-ins retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/checkins/:id
 * @desc    Get check-in by ID
 * @access  Private
 */
export const getCheckInById = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const checkIn = await checkinService.getCheckInById(id);

    sendSuccess(res, checkIn, 'Check-in retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/checkins
 * @desc    Create new check-in
 * @access  Private (Employee)
 */
export const createCheckIn = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const employeeId = req.user!.userId;
    const checkInData = req.body;

    const checkIn = await checkinService.createCheckIn(employeeId, checkInData);

    sendCreated(res, checkIn, SUCCESS_MESSAGES.CHECKIN_SUBMITTED);
  }
);

/**
 * @route   PUT /api/checkins/:id
 * @desc    Update check-in
 * @access  Private (Employee - Own check-ins only)
 */
export const updateCheckIn = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const employeeId = req.user!.userId;
    const updateData = req.body;

    const checkIn = await checkinService.updateCheckIn(id, employeeId, updateData);

    sendSuccess(res, checkIn, SUCCESS_MESSAGES.UPDATED, 200);
  }
);

/**
 * @route   DELETE /api/checkins/:id
 * @desc    Delete check-in
 * @access  Private (Employee - Own check-ins only)
 */
export const deleteCheckIn = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const employeeId = req.user!.userId;

    const result = await checkinService.deleteCheckIn(id, employeeId);

    sendSuccess(res, result, SUCCESS_MESSAGES.DELETED, 200);
  }
);

/**
 * @route   GET /api/checkins/project/:projectId
 * @desc    Get check-ins by project
 * @access  Private
 */
export const getCheckInsByProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;

    const checkIns = await checkinService.getCheckInsByProject(projectId, limit);

    sendSuccess(res, checkIns, 'Check-ins retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/checkins/project/:projectId/recent
 * @desc    Get recent check-ins by project
 * @access  Private
 */
export const getRecentCheckInsByProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const weeks = req.query.weeks ? parseInt(req.query.weeks as string) : 4;

    const checkIns = await checkinService.getRecentCheckInsByProject(projectId, weeks);

    sendSuccess(res, checkIns, 'Recent check-ins retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/checkins/employee/:employeeId
 * @desc    Get check-ins by employee
 * @access  Private
 */
export const getCheckInsByEmployee = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { employeeId } = req.params;

    const filter: ICheckInFilter = { employeeId };
    const { page, limit } = parsePaginationParams(req.query);

    const result = await checkinService.getAllCheckIns(filter, page, limit);

    sendPaginated(
      res,
      result.checkIns,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Check-ins retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/checkins/pending
 * @desc    Get pending check-ins for current user
 * @access  Private (Employee)
 */
export const getPendingCheckIns = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const employeeId = req.user!.userId;

    const pendingCheckIns = await checkinService.getPendingCheckIns(employeeId);

    sendSuccess(res, pendingCheckIns, 'Pending check-ins retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/checkins/stats
 * @desc    Get check-in statistics
 * @access  Private
 */
export const getCheckInStats = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.query.projectId as string;

    const stats = await checkinService.getCheckInStats(projectId);

    sendSuccess(res, stats, 'Check-in statistics retrieved successfully', 200);
  }
);