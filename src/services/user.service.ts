import User from '../models/User.model';
import { hashPassword } from '../utils/bcrypt.util';
import { AppError } from '../middlewares/errorHandler.middleware';
import { HTTP_STATUS, ERROR_CODES, UserRole } from '../config/constants';
import { IUserCreate, IUserUpdate, IUserFilter, IUserStats } from '../types/user.types';
import logger from '../utils/logger.util';

/**
 * Get all users with filters and pagination
 */
export const getAllUsers = async (
  filter: IUserFilter,
  page: number = 1,
  limit: number = 10
) => {
  try {
    const query: any = {};

    // Apply filters
    if (filter.role) {
      query.role = filter.role;
    }

    if (filter.isActive !== undefined) {
      query.isActive = filter.isActive;
    }

    if (filter.department) {
      query.department = filter.department;
    }

    if (filter.search) {
      query.$or = [
        { name: { $regex: filter.search, $options: 'i' } },
        { email: { $regex: filter.search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(query),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    logger.error('Get all users error:', error);
    throw error;
  }
};

/**
 * Get user by ID
 */
export const getUserById = async (userId: string) => {
  try {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError(
        'User not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    return user;
  } catch (error) {
    logger.error('Get user by ID error:', error);
    throw error;
  }
};

/**
 * Get users by role
 */
export const getUsersByRole = async (role: UserRole) => {
  try {
    const users = await User.find({ role, isActive: true }).sort({ name: 1 });
    return users;
  } catch (error) {
    logger.error('Get users by role error:', error);
    throw error;
  }
};

/**
 * Create new user
 */
export const createUser = async (userData: IUserCreate) => {
  try {
    // Check if email already exists
    const existingUser = await User.findOne({ email: userData.email });

    if (existingUser) {
      throw new AppError(
        'Email already exists',
        HTTP_STATUS.CONFLICT,
        ERROR_CODES.DUPLICATE_ENTRY
      );
    }

    // Hash password
    const hashedPassword = await hashPassword(userData.password);

    // Create user
    const user = await User.create({
      ...userData,
      password: hashedPassword,
    });

    logger.info(`New user created: ${user.email} (${user.role})`);

    return user;
  } catch (error) {
    logger.error('Create user error:', error);
    throw error;
  }
};

/**
 * Update user
 */
export const updateUser = async (userId: string, updateData: IUserUpdate) => {
  try {
    // Check if user exists
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError(
        'User not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // If email is being updated, check for duplicates
    if (updateData.email && updateData.email !== user.email) {
      const existingUser = await User.findOne({ email: updateData.email });

      if (existingUser) {
        throw new AppError(
          'Email already exists',
          HTTP_STATUS.CONFLICT,
          ERROR_CODES.DUPLICATE_ENTRY
        );
      }
    }

    // If password is being updated, hash it
    if (updateData.password) {
      updateData.password = await hashPassword(updateData.password);
    }

    // Update user
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    logger.info(`User updated: ${updatedUser?.email}`);

    return updatedUser;
  } catch (error) {
    logger.error('Update user error:', error);
    throw error;
  }
};

/**
 * Delete user
 */
export const deleteUser = async (userId: string) => {
  try {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError(
        'User not found',
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND
      );
    }

    // Check if user can be deleted
    const canDelete = await user.canBeDeleted();

    if (!canDelete) {
      throw new AppError(
        'Cannot delete user. User is assigned to active projects',
        HTTP_STATUS.BAD_REQUEST,
        ERROR_CODES.RESOURCE_ACCESS_DENIED
      );
    }

    await User.findByIdAndDelete(userId);

    logger.info(`User deleted: ${user.email}`);

    return { message: 'User deleted successfully' };
  } catch (error) {
    logger.error('Delete user error:', error);
    throw error;
  }
};

/**
 * Get user statistics
 */
export const getUserStats = async (): Promise<IUserStats> => {
  try {
    const [totalUsers, roleStats, activeStats] = await Promise.all([
      User.countDocuments(),
      User.aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 },
          },
        },
      ]),
      User.aggregate([
        {
          $group: {
            _id: '$isActive',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const stats: IUserStats = {
      totalUsers,
      adminCount: 0,
      employeeCount: 0,
      clientCount: 0,
      activeUsers: 0,
      inactiveUsers: 0,
    };

    roleStats.forEach((stat) => {
      if (stat._id === UserRole.ADMIN) stats.adminCount = stat.count;
      if (stat._id === UserRole.EMPLOYEE) stats.employeeCount = stat.count;
      if (stat._id === UserRole.CLIENT) stats.clientCount = stat.count;
    });

    activeStats.forEach((stat) => {
      if (stat._id === true) stats.activeUsers = stat.count;
      if (stat._id === false) stats.inactiveUsers = stat.count;
    });

    return stats;
  } catch (error) {
    logger.error('Get user stats error:', error);
    throw error;
  }
};

/**
 * Get available employees (for project assignment)
 */
export const getAvailableEmployees = async () => {
  try {
    const employees = await User.find({
      role: UserRole.EMPLOYEE,
      isActive: true,
    })
      .select('name email department position')
      .sort({ name: 1 });

    return employees;
  } catch (error) {
    logger.error('Get available employees error:', error);
    throw error;
  }
};

/**
 * Get available clients (for project assignment)
 */
export const getAvailableClients = async () => {
  try {
    const clients = await User.find({
      role: UserRole.CLIENT,
      isActive: true,
    })
      .select('name email company')
      .sort({ name: 1 });

    return clients;
  } catch (error) {
    logger.error('Get available clients error:', error);
    throw error;
  }
};