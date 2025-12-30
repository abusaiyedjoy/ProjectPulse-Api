import dotenv from 'dotenv';
import path from 'path';

// Load .env file
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Validate required environment variables
const requiredEnvVars = [
  'NODE_ENV',
  'PORT',
  'MONGODB_URI',
  'JWT_SECRET',
  'JWT_EXPIRE',
  'FRONTEND_URL',
];

const missingEnvVars = requiredEnvVars.filter(
  (envVar) => !process.env[envVar]
);

if (missingEnvVars.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingEnvVars.join(', ')}\n` +
    'Please check your .env file and ensure all required variables are set.'
  );
}

// Helper function to parse boolean environment variables
const parseBoolean = (value: string | undefined, defaultValue = false): boolean => {
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true';
};

// Helper function to parse number environment variables
const parseNumber = (value: string | undefined, defaultValue: number): number => {
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
};

// Export environment variables with type safety
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const PORT = parseNumber(process.env.PORT, 5000);
export const MONGODB_URI = process.env.MONGODB_URI as string;

// JWT Configuration
export const JWT_SECRET = process.env.JWT_SECRET as string;
export const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
export const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || JWT_SECRET;
export const JWT_REFRESH_EXPIRE = process.env.JWT_REFRESH_EXPIRE || '30d';

// Frontend URL
export const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// Rate Limiting
export const RATE_LIMIT_WINDOW_MS = parseNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000); // 15 minutes
export const RATE_LIMIT_MAX_REQUESTS = parseNumber(process.env.RATE_LIMIT_MAX_REQUESTS, 100);

// Email Configuration (Optional)
export const EMAIL_HOST = process.env.EMAIL_HOST || '';
export const EMAIL_PORT = parseNumber(process.env.EMAIL_PORT, 587);
export const EMAIL_USER = process.env.EMAIL_USER || '';
export const EMAIL_PASSWORD = process.env.EMAIL_PASSWORD || '';
export const EMAIL_FROM = process.env.EMAIL_FROM || 'noreply@projectpulse.com';

// Pagination
export const DEFAULT_PAGE_SIZE = parseNumber(process.env.DEFAULT_PAGE_SIZE, 10);
export const MAX_PAGE_SIZE = parseNumber(process.env.MAX_PAGE_SIZE, 100);

// File Upload
export const MAX_FILE_SIZE = parseNumber(process.env.MAX_FILE_SIZE, 5 * 1024 * 1024); // 5MB

// Logging
export const LOG_LEVEL = process.env.LOG_LEVEL || 'info';
export const LOG_FILE_ENABLED = parseBoolean(process.env.LOG_FILE_ENABLED, true);

// Health Score Calculation
export const HEALTH_SCORE_WEIGHTS = {
  clientSatisfaction: parseNumber(process.env.HEALTH_SCORE_CLIENT_WEIGHT, 35),
  employeeConfidence: parseNumber(process.env.HEALTH_SCORE_EMPLOYEE_WEIGHT, 25),
  progressCompletion: parseNumber(process.env.HEALTH_SCORE_PROGRESS_WEIGHT, 25),
  riskFactor: parseNumber(process.env.HEALTH_SCORE_RISK_WEIGHT, 15),
};

// Feature Flags
export const FEATURE_NOTIFICATIONS = parseBoolean(process.env.FEATURE_NOTIFICATIONS, false);
export const FEATURE_EMAIL_ALERTS = parseBoolean(process.env.FEATURE_EMAIL_ALERTS, false);

// Validate health score weights sum to 100
const totalWeight = Object.values(HEALTH_SCORE_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
if (totalWeight !== 100) {
  console.warn(
    `⚠️  Warning: Health score weights sum to ${totalWeight}%, expected 100%. ` +
    `Weights will be automatically normalized.`
  );
}

// Export configuration object
export const config = {
  env: NODE_ENV,
  port: PORT,
  database: {
    uri: MONGODB_URI,
  },
  jwt: {
    secret: JWT_SECRET,
    expire: JWT_EXPIRE,
    refreshSecret: JWT_REFRESH_SECRET,
    refreshExpire: JWT_REFRESH_EXPIRE,
  },
  frontend: {
    url: FRONTEND_URL,
  },
  rateLimit: {
    windowMs: RATE_LIMIT_WINDOW_MS,
    maxRequests: RATE_LIMIT_MAX_REQUESTS,
  },
  email: {
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    user: EMAIL_USER,
    password: EMAIL_PASSWORD,
    from: EMAIL_FROM,
  },
  pagination: {
    defaultPageSize: DEFAULT_PAGE_SIZE,
    maxPageSize: MAX_PAGE_SIZE,
  },
  upload: {
    maxFileSize: MAX_FILE_SIZE,
  },
  logging: {
    level: LOG_LEVEL,
    fileEnabled: LOG_FILE_ENABLED,
  },
  healthScore: {
    weights: HEALTH_SCORE_WEIGHTS,
  },
  features: {
    notifications: FEATURE_NOTIFICATIONS,
    emailAlerts: FEATURE_EMAIL_ALERTS,
  },
};

export default config;