import { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service';
import { sendSuccess, sendCreated } from '../utils/response.util';
import { SUCCESS_MESSAGES } from '../config/constants';
import { catchAsync } from '../middlewares/errorHandler.middleware';

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
export const login = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { email, password } = req.body;

    const result = await authService.loginUser({ email, password });

    sendSuccess(res, result, SUCCESS_MESSAGES.LOGIN_SUCCESS, 200);
  }
);

/**
 * @route   GET /api/auth/me
 * @desc    Get current user
 * @access  Private
 */
export const getCurrentUser = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;

    const user = await authService.getCurrentUser(userId);

    sendSuccess(res, user, 'User retrieved successfully', 200);
  }
);

/**
 * @route   POST /api/auth/refresh-token
 * @desc    Refresh access token
 * @access  Public
 */
export const refreshToken = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const { refreshToken } = req.body;

    const tokens = await authService.refreshAccessToken(refreshToken);

    sendSuccess(res, tokens, 'Token refreshed successfully', 200);
  }
);

/**
 * @route   POST /api/auth/change-password
 * @desc    Change user password
 * @access  Private
 */
export const changePassword = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;
    const { currentPassword, newPassword } = req.body;

    const result = await authService.changePassword(
      userId,
      currentPassword,
      newPassword
    );

    sendSuccess(res, result, 'Password changed successfully', 200);
  }
);

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user
 * @access  Private
 */
export const logout = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const userId = req.user!.userId;

    const result = await authService.logoutUser(userId);

    sendSuccess(res, result, SUCCESS_MESSAGES.LOGOUT_SUCCESS, 200);
  }
);