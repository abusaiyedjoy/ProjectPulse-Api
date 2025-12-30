// User Roles
export enum UserRole {
  ADMIN = 'admin',
  EMPLOYEE = 'employee',
  CLIENT = 'client',
}

// Project Status
export enum ProjectStatus {
  ON_TRACK = 'on_track',
  AT_RISK = 'at_risk',
  CRITICAL = 'critical',
  COMPLETED = 'completed',
  ON_HOLD = 'on_hold',
}

// Risk Severity Levels
export enum RiskSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

// Risk Status
export enum RiskStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

// Activity Types for Timeline
export enum ActivityType {
  PROJECT_CREATED = 'project_created',
  PROJECT_UPDATED = 'project_updated',
  PROJECT_STATUS_CHANGED = 'project_status_changed',
  CHECKIN_SUBMITTED = 'checkin_submitted',
  FEEDBACK_SUBMITTED = 'feedback_submitted',
  RISK_CREATED = 'risk_created',
  RISK_UPDATED = 'risk_updated',
  RISK_RESOLVED = 'risk_resolved',
  USER_ASSIGNED = 'user_assigned',
  USER_REMOVED = 'user_removed',
  ISSUE_FLAGGED = 'issue_flagged',
}

// Notification Types
export enum NotificationType {
  CHECKIN_REMINDER = 'checkin_reminder',
  FEEDBACK_REMINDER = 'feedback_reminder',
  RISK_ALERT = 'risk_alert',
  PROJECT_STATUS_CHANGE = 'project_status_change',
  ISSUE_FLAGGED = 'issue_flagged',
  ASSIGNMENT = 'assignment',
  GENERAL = 'general',
}

// Health Score Thresholds
export const HEALTH_SCORE_THRESHOLDS = {
  CRITICAL: 60,
  AT_RISK: 80,
  ON_TRACK: 100,
} as const;

// Health Score Interpretation
export const getHealthScoreStatus = (score: number): ProjectStatus => {
  if (score >= HEALTH_SCORE_THRESHOLDS.AT_RISK) return ProjectStatus.ON_TRACK;
  if (score >= HEALTH_SCORE_THRESHOLDS.CRITICAL) return ProjectStatus.AT_RISK;
  return ProjectStatus.CRITICAL;
};

// Rating Scale (1-5)
export const RATING_MIN = 1;
export const RATING_MAX = 5;

// Confidence Level Scale (1-5)
export const CONFIDENCE_MIN = 1;
export const CONFIDENCE_MAX = 5;

// Percentage Completion Scale (0-100)
export const COMPLETION_MIN = 0;
export const COMPLETION_MAX = 100;

// Date Formats
export const DATE_FORMATS = {
  DATE_ONLY: 'YYYY-MM-DD',
  DATETIME: 'YYYY-MM-DD HH:mm:ss',
  DISPLAY_DATE: 'MMM DD, YYYY',
  DISPLAY_DATETIME: 'MMM DD, YYYY HH:mm',
} as const;

// Pagination Defaults
export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

// Time Periods for Analysis
export const TIME_PERIODS = {
  WEEK: 7,
  TWO_WEEKS: 14,
  MONTH: 30,
  QUARTER: 90,
} as const;

// Check-in and Feedback Windows
export const CHECKIN_WINDOW_DAYS = 7; // Weekly check-ins
export const FEEDBACK_WINDOW_DAYS = 7; // Weekly feedback

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

// Error Codes
export const ERROR_CODES = {
  // Authentication Errors
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  
  // Validation Errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  
  // Resource Errors
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  RESOURCE_ALREADY_EXISTS: 'RESOURCE_ALREADY_EXISTS',
  DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
  
  // Business Logic Errors
  CHECKIN_ALREADY_SUBMITTED: 'CHECKIN_ALREADY_SUBMITTED',
  FEEDBACK_ALREADY_SUBMITTED: 'FEEDBACK_ALREADY_SUBMITTED',
  INVALID_DATE_RANGE: 'INVALID_DATE_RANGE',
  PROJECT_NOT_ASSIGNED: 'PROJECT_NOT_ASSIGNED',
  USER_NOT_ASSIGNED: 'USER_NOT_ASSIGNED',
  
  // System Errors
  DATABASE_ERROR: 'DATABASE_ERROR',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'Login successful',
  LOGOUT_SUCCESS: 'Logout successful',
  CREATED: 'Resource created successfully',
  UPDATED: 'Resource updated successfully',
  DELETED: 'Resource deleted successfully',
  CHECKIN_SUBMITTED: 'Check-in submitted successfully',
  FEEDBACK_SUBMITTED: 'Feedback submitted successfully',
  RISK_CREATED: 'Risk created successfully',
  RISK_RESOLVED: 'Risk resolved successfully',
} as const;

// Project Health Score Configuration
export const HEALTH_SCORE_CONFIG = {
  // Weight percentages (must sum to 100)
  WEIGHTS: {
    CLIENT_SATISFACTION: 35,
    EMPLOYEE_CONFIDENCE: 25,
    PROGRESS_COMPLETION: 25,
    RISK_FACTOR: 15,
  },
  
  // Number of recent records to consider
  RECENT_RECORDS_COUNT: 4, // Last 4 weeks
  
  // Risk severity impact on score
  RISK_IMPACT: {
    [RiskSeverity.LOW]: 5,
    [RiskSeverity.MEDIUM]: 10,
    [RiskSeverity.HIGH]: 20,
  },
  
  // Maximum risk penalty
  MAX_RISK_PENALTY: 30,
} as const;

// Email Templates
export const EMAIL_TEMPLATES = {
  CHECKIN_REMINDER: 'checkin_reminder',
  FEEDBACK_REMINDER: 'feedback_reminder',
  RISK_ALERT: 'risk_alert',
  PROJECT_ASSIGNED: 'project_assigned',
  ISSUE_FLAGGED: 'issue_flagged',
} as const;

// File Upload Configuration
export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.gif', '.pdf'],
} as const;

// Regex Patterns
export const REGEX_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
  PHONE: /^\+?[\d\s-()]+$/,
  URL: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/,
} as const;

// Cache Keys
export const CACHE_KEYS = {
  USER: (id: string) => `user:${id}`,
  PROJECT: (id: string) => `project:${id}`,
  HEALTH_SCORE: (projectId: string) => `health_score:${projectId}`,
  DASHBOARD: (role: string, userId: string) => `dashboard:${role}:${userId}`,
} as const;

// Cache TTL (Time To Live) in seconds
export const CACHE_TTL = {
  SHORT: 5 * 60, // 5 minutes
  MEDIUM: 15 * 60, // 15 minutes
  LONG: 60 * 60, // 1 hour
  DAY: 24 * 60 * 60, // 24 hours
} as const;

// Rate Limiting
export const RATE_LIMITS = {
  AUTH: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 5, // 5 login attempts
  },
  API: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 100, // 100 requests per IP
  },
  STRICT: {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 50, // 50 requests per IP
  },
} as const;

// Default Values
export const DEFAULTS = {
  PROJECT_STATUS: ProjectStatus.ON_TRACK,
  RISK_STATUS: RiskStatus.OPEN,
  RISK_SEVERITY: RiskSeverity.MEDIUM,
  PAGINATION_PAGE: 1,
  PAGINATION_LIMIT: 10,
  HEALTH_SCORE: 100,
} as const;

// Database Collection Names
export const COLLECTIONS = {
  USERS: 'users',
  PROJECTS: 'projects',
  CHECKINS: 'checkins',
  FEEDBACKS: 'feedbacks',
  RISKS: 'risks',
  TIMELINES: 'timelines',
  NOTIFICATIONS: 'notifications',
} as const;