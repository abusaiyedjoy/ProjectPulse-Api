export interface IPaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
}

export interface IPaginationResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface IDateRange {
  startDate: Date;
  endDate: Date;
}

export interface IQueryFilter {
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface IApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T | null;
  error?: {
    code: string;
    details?: any;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface IErrorResponse {
  success: false;
  message: string;
  data: null;
  error: {
    code: string;
    details?: any;
  };
}

export interface ISuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface IValidationError {
  field: string;
  message: string;
}

export interface IDashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  criticalProjects: number;
  totalUsers: number;
  pendingCheckIns: number;
  pendingFeedback: number;
  openRisks: number;
}

export interface ITimelineActivity {
  id: string;
  projectId: string;
  projectName: string;
  activityType: string;
  description: string;
  performedBy?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  timestamp: Date;
}

export interface INotificationData {
  userId: string;
  type: string;
  title: string;
  message: string;
  relatedProject?: string;
  relatedEntity?: {
    type: string;
    id: string;
  };
}

export interface IHealthScoreInput {
  clientSatisfaction: number;
  employeeConfidence: number;
  progressCompletion: number;
  riskFactor: number;
}

export interface IAnalyticsData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
  }>;
}

export interface IChartData {
  date: string;
  value: number;
  label?: string;
}

export type SortOrder = 'asc' | 'desc';

export type DatePeriod = 'week' | 'month' | 'quarter' | 'year';

export interface IFileUpload {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  url: string;
}