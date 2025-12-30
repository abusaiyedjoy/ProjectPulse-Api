import winston from 'winston';
import path from 'path';
import { NODE_ENV, LOG_LEVEL, LOG_FILE_ENABLED } from '../config/env';

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    if (stack) {
      return `[${timestamp}] ${level.toUpperCase()}: ${message}\n${stack}`;
    }
    return `[${timestamp}] ${level.toUpperCase()}: ${message}`;
  })
);

// Define colored format for console
const coloredFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    if (stack) {
      return `[${timestamp}] ${level}: ${message}\n${stack}`;
    }
    return `[${timestamp}] ${level}: ${message}`;
  })
);

// Define transports
const transports: winston.transport[] = [
  // Console transport
  new winston.transports.Console({
    format: NODE_ENV === 'development' ? coloredFormat : logFormat,
  }),
];

// Add file transports only if enabled
if (LOG_FILE_ENABLED) {
  const logsDir = path.join(__dirname, '../../logs');

  // Error log file
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      format: logFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  // Combined log file
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      format: logFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  );

  // Separate file for warnings
  transports.push(
    new winston.transports.File({
      filename: path.join(logsDir, 'warnings.log'),
      level: 'warn',
      format: logFormat,
      maxsize: 5242880, // 5MB
      maxFiles: 3,
    })
  );
}

// Create logger
const logger = winston.createLogger({
  level: LOG_LEVEL,
  format: logFormat,
  transports,
  exitOnError: false,
});

// Handle uncaught exceptions and unhandled rejections
if (LOG_FILE_ENABLED) {
  const logsDir = path.join(__dirname, '../../logs');

  logger.exceptions.handle(
    new winston.transports.File({
      filename: path.join(logsDir, 'exceptions.log'),
      format: logFormat,
    })
  );

  logger.rejections.handle(
    new winston.transports.File({
      filename: path.join(logsDir, 'rejections.log'),
      format: logFormat,
    })
  );
}

// Add stream for Morgan HTTP logger
export const stream = {
  write: (message: string) => {
    logger.info(message.trim());
  },
};

// Custom log methods for specific use cases
export const logRequest = (method: string, url: string, statusCode: number, duration: number) => {
  logger.info(`${method} ${url} ${statusCode} - ${duration}ms`);
};

export const logError = (error: Error, context?: string) => {
  const message = context ? `${context}: ${error.message}` : error.message;
  logger.error(message, { stack: error.stack });
};

export const logDatabaseQuery = (query: string, duration: number) => {
  if (NODE_ENV === 'development') {
    logger.debug(`DB Query: ${query} - ${duration}ms`);
  }
};

export const logAuthAttempt = (email: string, success: boolean, ip?: string) => {
  const message = `Auth attempt for ${email}: ${success ? 'SUCCESS' : 'FAILED'}`;
  const logData = ip ? `${message} from ${ip}` : message;
  
  if (success) {
    logger.info(logData);
  } else {
    logger.warn(logData);
  }
};

export const logApiCall = (endpoint: string, userId?: string, duration?: number) => {
  const message = `API: ${endpoint}`;
  const details = [];
  
  if (userId) details.push(`User: ${userId}`);
  if (duration) details.push(`${duration}ms`);
  
  logger.info(`${message}${details.length ? ' - ' + details.join(', ') : ''}`);
};

// Export logger as default
export default logger;