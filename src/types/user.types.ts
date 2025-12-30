import { UserRole } from '../config/constants';

export interface IUserCreate {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  department?: string;
  position?: string;
  company?: string;
}

export interface IUserUpdate {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  department?: string;
  position?: string;
  company?: string;
  avatar?: string;
  isActive?: boolean;
}

export interface IUserLogin {
  email: string;
  password: string;
}

export interface IUserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  department?: string;
  position?: string;
  company?: string;
  avatar?: string;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAuthResponse {
  user: IUserResponse;
  accessToken: string;
  refreshToken: string;
}

export interface IChangePassword {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface IResetPassword {
  email: string;
}

export interface IUserFilter {
  role?: UserRole;
  isActive?: boolean;
  department?: string;
  search?: string;
}

export interface IUserStats {
  totalUsers: number;
  adminCount: number;
  employeeCount: number;
  clientCount: number;
  activeUsers: number;
  inactiveUsers: number;
}