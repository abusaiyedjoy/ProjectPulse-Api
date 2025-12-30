import { ProjectStatus } from '../config/constants';

export interface IProjectCreate {
  name: string;
  description: string;
  startDate: Date;
  endDate: Date;
  clientId: string;
  employeeIds: string[];
  status?: ProjectStatus;
}

export interface IProjectUpdate {
  name?: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  status?: ProjectStatus;
  clientId?: string;
  employeeIds?: string[];
}

export interface IProjectResponse {
  id: string;
  name: string;
  description: string;
  startDate: Date;
  endDate: Date;
  status: ProjectStatus;
  healthScore: number;
  lastHealthScoreUpdate?: Date;
  client?: {
    id: string;
    name: string;
    email: string;
    company?: string;
  };
  employees?: Array<{
    id: string;
    name: string;
    email: string;
    department?: string;
    position?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProjectFilter {
  status?: ProjectStatus;
  clientId?: string;
  employeeId?: string;
  search?: string;
  healthScoreMin?: number;
  healthScoreMax?: number;
  startDateFrom?: Date;
  startDateTo?: Date;
  endDateFrom?: Date;
  endDateTo?: Date;
}

export interface IProjectAssignment {
  projectId: string;
  userId: string;
  role: 'client' | 'employee';
}

export interface IProjectStats {
  totalProjects: number;
  onTrackCount: number;
  atRiskCount: number;
  criticalCount: number;
  completedCount: number;
  averageHealthScore: number;
  overdueCount: number;
}

export interface IHealthScoreBreakdown {
  clientSatisfaction: number;
  employeeConfidence: number;
  progressCompletion: number;
  riskFactor: number;
  totalScore: number;
  status: ProjectStatus;
  calculatedAt: Date;
}

export interface IProjectTimeline {
  projectId: string;
  duration: number;
  daysRemaining: number;
  completionPercentage: number;
  isOverdue: boolean;
}