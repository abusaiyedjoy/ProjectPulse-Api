import { Request, Response, NextFunction } from 'express';
import * as projectService from '../services/project.service';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/response.util';
import { parsePaginationParams } from '../utils/response.util';
import { SUCCESS_MESSAGES } from '../config/constants';
import { catchAsync } from '../middlewares/errorHandler.middleware';
import { IProjectFilter } from '../types/project.types';

/**
 * @route   GET /api/projects
 * @desc    Get all projects (role-based)
 * @access  Private
 */
export const getAllProjects = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;
    const userRole = req.user!.role;
    const { page, limit } = parsePaginationParams(req.query);

    const filter: IProjectFilter = {
      status: req.query.status as any,
      clientId: req.query.clientId as string,
      employeeId: req.query.employeeId as string,
      search: req.query.search as string,
      healthScoreMin: req.query.healthScoreMin ? parseInt(req.query.healthScoreMin as string) : undefined,
      healthScoreMax: req.query.healthScoreMax ? parseInt(req.query.healthScoreMax as string) : undefined,
    };

    const result = await projectService.getAllProjects(userId, userRole, filter, page, limit);

    sendPaginated(
      res,
      result.projects,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Projects retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/projects/:id
 * @desc    Get project by ID
 * @access  Private
 */
export const getProjectById = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const project = await projectService.getProjectById(id);

    sendSuccess(res, project, 'Project retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/projects
 * @desc    Create new project
 * @access  Private (Admin)
 */
export const createProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const projectData = req.body;

    const project = await projectService.createProject(projectData);

    sendCreated(res, project, SUCCESS_MESSAGES.CREATED);
  }
);

/**
 * @route   PUT /api/projects/:id
 * @desc    Update project
 * @access  Private (Admin)
 */
export const updateProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const updateData = req.body;

    const project = await projectService.updateProject(id, updateData);

    sendSuccess(res, project, SUCCESS_MESSAGES.UPDATED, 200);
  }
);

/**
 * @route   PATCH /api/projects/:id/status
 * @desc    Update project status
 * @access  Private (Admin)
 */
export const updateProjectStatus = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const { status } = req.body;

    const project = await projectService.updateProjectStatus(id, status);

    sendSuccess(res, project, 'Project status updated successfully', 200);
  }
);

/**
 * @route   DELETE /api/projects/:id
 * @desc    Delete project
 * @access  Private (Admin)
 */
export const deleteProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const result = await projectService.deleteProject(id);

    sendSuccess(res, result, SUCCESS_MESSAGES.DELETED, 200);
  }
);

/**
 * @route   POST /api/projects/:id/assign
 * @desc    Assign user to project
 * @access  Private (Admin)
 */
export const assignUserToProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const { userId } = req.body;

    const project = await projectService.assignUserToProject(id, userId);

    sendSuccess(res, project, 'User assigned to project successfully', 200);
  }
);

/**
 * @route   DELETE /api/projects/:id/assign/:userId
 * @desc    Remove user from project
 * @access  Private (Admin)
 */
export const removeUserFromProject = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id, userId } = req.params;

    const project = await projectService.removeUserFromProject(id, userId);

    sendSuccess(res, project, 'User removed from project successfully', 200);
  }
);

/**
 * @route   GET /api/projects/my-projects
 * @desc    Get user's projects
 * @access  Private
 */
export const getMyProjects = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;
    const userRole = req.user!.role;
    const { page, limit } = parsePaginationParams(req.query);

    const result = await projectService.getAllProjects(userId, userRole, {}, page, limit);

    sendPaginated(
      res,
      result.projects,
      result.pagination.page,
      result.pagination.limit,
      result.pagination.total,
      'Your projects retrieved successfully'
    );
  }
);

/**
 * @route   GET /api/projects/:id/health-score
 * @desc    Get project health score
 * @access  Private
 */
export const getProjectHealthScore = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const healthScore = await projectService.getProjectHealthScore(id);

    sendSuccess(res, { healthScore }, 'Health score calculated successfully', 200);
  }
);

/**
 * @route   GET /api/projects/stats
 * @desc    Get project statistics
 * @access  Private (Admin)
 */
export const getProjectStats = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const stats = await projectService.getProjectStats();

    sendSuccess(res, stats, 'Project statistics retrieved successfully', 200);
  }
);

/**
 * @route   GET /api/projects/:id/team
 * @desc    Get project team members
 * @access  Private
 */
export const getProjectTeam = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    const project = await projectService.getProjectById(id);

    const team = {
      client: project.clientId,
      employees: project.employeeIds,
    };

    sendSuccess(res, team, 'Project team retrieved successfully', 200);
  }
);