import User from '../models/User.model';
import { hashPassword, comparePassword } from '../utils/bcrypt.util';
import { generateTokens, verifyRefreshToken } from '../utils/jwt.util';
import { AppError } from '../middlewares/errorHandler.middleware';
import { HTTP_STATUS, ERROR_CODES } from '../config/constants';
import { IUserLogin, IAuthResponse } from '../types/user.types';
import logger from '../utils/logger.util';

/**
 * Login user with email and password
 */
export const loginUser = async (credentials: IUserLogin): Promise<IAuthResponse> => {
  try {
    const { email, password } = credentials;

    // Find user by email and include password field
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      throw new AppError(
        'Invalid email or password',
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_CODES.INVALID_CREDENTIALS
      );
    }

    // Check if user is active
    if (!user.isActive) {
      throw new AppError(
        'Your account has been deactivated',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.FORBIDDEN
      );
    }

    // Compare password
    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      throw new AppError(
        'Invalid email or password',
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_CODES.INVALID_CREDENTIALS
      );
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate tokens
    const tokens = generateTokens({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    logger.info(`User logged in: ${user.email}`);

    return {
      user: userResponse as any,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  } catch (error) {
    logger.error('Login error:', error);
    throw error;
  }
};

/**
 * Get current user by ID
 */
export const getCurrentUser = async (userId: string) => {
  try {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError(
        'User not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    if (!user.isActive) {
      throw new AppError(
        'Your account has been deactivated',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.FORBIDDEN
      );
    }

    return user;
  } catch (error) {
    logger.error('Get current user error:', error);
    throw error;
  }
};

/**
 * Refresh access token using refresh token
 */
export const refreshAccessToken = async (refreshToken: string) => {
  try {
    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Find user
    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new AppError(
        'User not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    if (!user.isActive) {
      throw new AppError(
        'Your account has been deactivated',
        HTTP_STATUS.FORBIDDEN,
        ERROR_CODES.FORBIDDEN
      );
    }

    // Generate new tokens
    const tokens = generateTokens({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    return tokens;
  } catch (error) {
    logger.error('Refresh token error:', error);
    throw new AppError(
      'Invalid or expired refresh token',
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.TOKEN_INVALID
    );
  }
};

/**
 * Change user password
 */
export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
) => {
  try {
    // Find user with password
    const user = await User.findById(userId).select('+password');

    if (!user) {
      throw new AppError(
        'User not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Verify current password
    const isPasswordValid = await comparePassword(currentPassword, user.password);

    if (!isPasswordValid) {
      throw new AppError(
        'Current password is incorrect',
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_CODES.INVALID_CREDENTIALS
      );
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    user.password = hashedPassword;
    await user.save();

    logger.info(`Password changed for user: ${user.email}`);

    return { message: 'Password changed successfully' };
  } catch (error) {
    logger.error('Change password error:', error);
    throw error;
  }
};

/**
 * Logout user (placeholder for future token blacklisting)
 */
export const logoutUser = async (userId: string) => {
  try {
    // In a production app, you might want to:
    // 1. Blacklist the token
    // 2. Store logout timestamp
    // 3. Clear any session data

    logger.info(`User logged out: ${userId}`);

    return { message: 'Logout successful' };
  } catch (error) {
    logger.error('Logout error:', error);
    throw error;
  }
};