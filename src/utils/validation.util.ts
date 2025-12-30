import mongoose from 'mongoose';
import { REGEX_PATTERNS } from '../config/constants';

/**
 * Validate if string is a valid MongoDB ObjectId
 */
export const isValidObjectId = (id: string): boolean => {
  return mongoose.Types.ObjectId.isValid(id);
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  return REGEX_PATTERNS.EMAIL.test(email);
};

/**
 * Validate password format
 */
export const isValidPassword = (password: string): boolean => {
  return REGEX_PATTERNS.PASSWORD.test(password);
};

/**
 * Validate phone number format
 */
export const isValidPhone = (phone: string): boolean => {
  return REGEX_PATTERNS.PHONE.test(phone);
};

/**
 * Validate URL format
 */
export const isValidUrl = (url: string): boolean => {
  return REGEX_PATTERNS.URL.test(url);
};

/**
 * Validate date is in the future
 */
export const isFutureDate = (date: Date): boolean => {
  return new Date(date).getTime() > Date.now();
};

/**
 * Validate date is in the past
 */
export const isPastDate = (date: Date): boolean => {
  return new Date(date).getTime() < Date.now();
};

/**
 * Validate date range (start date before end date)
 */
export const isValidDateRange = (startDate: Date, endDate: Date): boolean => {
  return new Date(startDate).getTime() < new Date(endDate).getTime();
};

/**
 * Validate rating (1-5)
 */
export const isValidRating = (rating: number): boolean => {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5;
};

/**
 * Validate percentage (0-100)
 */
export const isValidPercentage = (percentage: number): boolean => {
  return typeof percentage === 'number' && percentage >= 0 && percentage <= 100;
};

/**
 * Sanitize string input
 */
export const sanitizeString = (input: string): string => {
  return input.trim().replace(/\s+/g, ' ');
};

/**
 * Validate required fields in object
 */
export const validateRequiredFields = (
  obj: Record<string, any>,
  requiredFields: string[]
): { isValid: boolean; missingFields: string[] } => {
  const missingFields = requiredFields.filter(field => {
    const value = obj[field];
    return value === undefined || value === null || value === '';
  });

  return {
    isValid: missingFields.length === 0,
    missingFields,
  };
};

/**
 * Validate string length
 */
export const isValidLength = (
  str: string,
  min: number,
  max: number
): boolean => {
  const length = str.trim().length;
  return length >= min && length <= max;
};

/**
 * Validate array is not empty
 */
export const isNonEmptyArray = (arr: any[]): boolean => {
  return Array.isArray(arr) && arr.length > 0;
};

/**
 * Validate all items in array are valid ObjectIds
 */
export const areValidObjectIds = (ids: string[]): boolean => {
  if (!Array.isArray(ids) || ids.length === 0) return false;
  return ids.every(id => isValidObjectId(id));
};

/**
 * Remove undefined and null values from object
 */
export const cleanObject = <T extends Record<string, any>>(obj: T): Partial<T> => {
  const cleaned: any = {};
  
  Object.keys(obj).forEach(key => {
    const value = obj[key];
    if (value !== undefined && value !== null) {
      cleaned[key] = value;
    }
  });
  
  return cleaned;
};

/**
 * Validate enum value
 */
export const isValidEnumValue = <T extends Record<string, any>>(
  value: any,
  enumObj: T
): boolean => {
  return Object.values(enumObj).includes(value);
};

/**
 * Parse and validate integer from string
 */
export const parseInteger = (
  value: any,
  defaultValue: number,
  min?: number,
  max?: number
): number => {
  const parsed = parseInt(value, 10);
  
  if (isNaN(parsed)) return defaultValue;
  
  if (min !== undefined && parsed < min) return min;
  if (max !== undefined && parsed > max) return max;
  
  return parsed;
};

/**
 * Parse and validate float from string
 */
export const parseFloat = (
  value: any,
  defaultValue: number,
  min?: number,
  max?: number
): number => {
  const parsed = Number.parseFloat(value);
  
  if (isNaN(parsed)) return defaultValue;
  
  if (min !== undefined && parsed < min) return min;
  if (max !== undefined && parsed > max) return max;
  
  return parsed;
};

/**
 * Parse and validate boolean from string
 */
export const parseBoolean = (value: any, defaultValue = false): boolean => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    return value.toLowerCase() === 'true';
  }
  return defaultValue;
};

/**
 * Validate and parse date
 */
export const parseDate = (value: any): Date | null => {
  if (!value) return null;
  
  const date = new Date(value);
  
  if (isNaN(date.getTime())) return null;
  
  return date;
};

/**
 * Create validation error message
 */
export const createValidationError = (
  field: string,
  message: string
): { field: string; message: string } => {
  return { field, message };
};

/**
 * Format validation errors array
 */
export const formatValidationErrors = (
  errors: Array<{ field: string; message: string }>
): Record<string, string> => {
  const formatted: Record<string, string> = {};
  
  errors.forEach(error => {
    formatted[error.field] = error.message;
  });
  
  return formatted;
};