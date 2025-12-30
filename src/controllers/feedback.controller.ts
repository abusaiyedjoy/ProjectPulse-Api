import { Request, Response, NextFunction } from 'express';
import * as feedbackService from '../services/feedback.service';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/response.util';
import { parsePaginationParams } from '../utils/response.util';
import { SUCCESS_MESSAGES } from '../config/constants';
import { catchAsync } from '../middlewares/errorHandler.middleware';
import { IFeedbackFilter } from '../types/feedback.types';

/**
 * @route   GET /api/feedback
 * @desc    Get all feedback
 * @access  Private
 */
export const getAllFeedback = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { page, limit } = parsePaginationParams(req.query);

    const filter: IFeedbackFilter = {
      projectId: req.query.projectId as string,
      clientId: req.query.clientId as string,
      weekStartDate: req.query.weekStartDate ? new Date(req.query.weekStartDate as string) : undefined,
      issueFlag: req.query.issueFlag === 'true' ? true : req.query.issueFlag === 'false' ? false : undefined,
      satisfactionRatingMin: req.query.satisfactionRatingMin ? parseInt(req.query.satisfactionRatingMin as string) : undefined,
      satisfactionRatingMax: req.query.satisfactionRatingMax ? parseInt(req.query.satisfactionRatingMax as string) : undefined,
      startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
      endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
    };

    const result = await feedbackService.getAllFeedback(filter, page, limit);

    sendPaginated(
      res,
      result.feedback,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Feedback retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/feedback/:id
 * @desc    Get feedback by ID
 * @access  Private
 */
export const getFeedbackById = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const feedback = await feedbackService.getFeedbackById(id);

    sendSuccess(res, feedback, 'Feedback retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/feedback
 * @desc    Create new feedback
 * @access  Private (Client)
 */
export const createFeedback = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const clientId = req.user!.userId;
    const feedbackData = req.body;

    const feedback = await feedbackService.createFeedback(clientId, feedbackData);

    sendCreated(res, feedback, SUCCESS_MESSAGES.FEEDBACK_SUBMITTED);
  }
);

/**
 * @route   PUT /api/feedback/:id
 * @desc    Update feedback
 * @access  Private (Client - Own feedback only)
 */
export const updateFeedback = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const clientId = req.user!.userId;
    const updateData = req.body;

    const feedback = await feedbackService.updateFeedback(id, clientId, updateData);

    sendSuccess(res, feedback, SUCCESS_MESSAGES.UPDATED, 200);
  }
);

/**
 * @route   DELETE /api/feedback/:id
 * @desc    Delete feedback
 * @access  Private (Client - Own feedback only)
 */
export const deleteFeedback = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const clientId = req.user!.userId;

    const result = await feedbackService.deleteFeedback(id, clientId);

    sendSuccess(res, result, SUCCESS_MESSAGES.DELETED, 200);
  }
);

/**
 * @route   GET /api/feedback/project/:projectId
 * @desc    Get feedback by project
 * @access  Private
 */
export const getFeedbackByProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;

    const feedback = await feedbackService.getFeedbackByProject(projectId, limit);

    sendSuccess(res, feedback, 'Feedback retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/feedback/project/:projectId/recent
 * @desc    Get recent feedback by project
 * @access  Private
 */
export const getRecentFeedbackByProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const weeks = req.query.weeks ? parseInt(req.query.weeks as string) : 4;

    const feedback = await feedbackService.getRecentFeedbackByProject(projectId, weeks);

    sendSuccess(res, feedback, 'Recent feedback retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/feedback/client/:clientId
 * @desc    Get feedback by client
 * @access  Private
 */
export const getFeedbackByClient = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { clientId } = req.params;

    const filter: IFeedbackFilter = { clientId };
    const { page, limit } = parsePaginationParams(req.query);

    const result = await feedbackService.getAllFeedback(filter, page, limit);

    sendPaginated(
      res,
      result.feedback,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Feedback retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/feedback/flagged
 * @desc    Get flagged issues
 * @access  Private (Admin)
 */
export const getFlaggedIssues = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.query.projectId as string;

    const flaggedFeedback = await feedbackService.getFlaggedIssues(projectId);

    sendSuccess(res, flaggedFeedback, 'Flagged issues retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/feedback/pending
 * @desc    Get pending feedback for current user
 * @access  Private (Client)
 */
export const getPendingFeedback = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const clientId = req.user!.userId;

    const pendingFeedback = await feedbackService.getPendingFeedback(clientId);

    sendSuccess(res, pendingFeedback, 'Pending feedback retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/feedback/stats
 * @desc    Get feedback statistics
 * @access  Private
 */
export const getFeedbackStats = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectId = req.query.projectId as string;

    const stats = await feedbackService.getFeedbackStats(projectId);

    sendSuccess(res, stats, 'Feedback statistics retrieved successfully', 200);
  }
);