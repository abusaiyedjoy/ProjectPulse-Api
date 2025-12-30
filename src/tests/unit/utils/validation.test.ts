import {
  isValidObjectId,
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidRating,
  isValidPercentage,
  isValidDateRange,
  validateRequiredFields,
  isValidLength,
  isNonEmptyArray,
  areValidObjectIds,
  cleanObject,
} from '../../../src/utils/validation.util';

describe('Validation Utility Tests', () => {
  describe('isValidObjectId', () => {
    it('should return true for valid ObjectId', () => {
      expect(isValidObjectId('507f1f77bcf86cd799439011')).toBe(true);
      expect(isValidObjectId('507f191e810c19729de860ea')).toBe(true);
    });

    it('should return false for invalid ObjectId', () => {
      expect(isValidObjectId('invalid')).toBe(false);
      expect(isValidObjectId('123')).toBe(false);
      expect(isValidObjectId('')).toBe(false);
    });
  });

  describe('isValidEmail', () => {
    it('should return true for valid email', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@company.co.uk')).toBe(true);
      expect(isValidEmail('user+tag@example.com')).toBe(true);
    });

    it('should return false for invalid email', () => {
      expect(isValidEmail('invalid')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
      expect(isValidEmail('user@')).toBe(false);
      expect(isValidEmail('user @example.com')).toBe(false);
    });
  });

  describe('isValidPassword', () => {
    it('should return true for valid password', () => {
      expect(isValidPassword('Password@123')).toBe(true);
      expect(isValidPassword('MyP@ssw0rd')).toBe(true);
      expect(isValidPassword('Test123!@#')).toBe(true);
    });

    it('should return false for invalid password', () => {
      expect(isValidPassword('password')).toBe(false); // no uppercase, number, special char
      expect(isValidPassword('PASSWORD')).toBe(false); // no lowercase, number, special char
      expect(isValidPassword('Pass123')).toBe(false); // no special char
      expect(isValidPassword('Pass@')).toBe(false); // no number
      expect(isValidPassword('short')).toBe(false); // too short
    });
  });

  describe('isValidPhone', () => {
    it('should return true for valid phone', () => {
      expect(isValidPhone('+1234567890')).toBe(true);
      expect(isValidPhone('123-456-7890')).toBe(true);
      expect(isValidPhone('(123) 456-7890')).toBe(true);
    });

    it('should return false for invalid phone', () => {
      expect(isValidPhone('abc')).toBe(false);
      expect(isValidPhone('12-ab-34')).toBe(false);
    });
  });

  describe('isValidRating', () => {
    it('should return true for valid rating (1-5)', () => {
      expect(isValidRating(1)).toBe(true);
      expect(isValidRating(3)).toBe(true);
      expect(isValidRating(5)).toBe(true);
    });

    it('should return false for invalid rating', () => {
      expect(isValidRating(0)).toBe(false);
      expect(isValidRating(6)).toBe(false);
      expect(isValidRating(3.5)).toBe(false); // not integer
      expect(isValidRating(-1)).toBe(false);
    });
  });

  describe('isValidPercentage', () => {
    it('should return true for valid percentage (0-100)', () => {
      expect(isValidPercentage(0)).toBe(true);
      expect(isValidPercentage(50)).toBe(true);
      expect(isValidPercentage(100)).toBe(true);
      expect(isValidPercentage(75.5)).toBe(true);
    });

    it('should return false for invalid percentage', () => {
      expect(isValidPercentage(-1)).toBe(false);
      expect(isValidPercentage(101)).toBe(false);
      expect(isValidPercentage(150)).toBe(false);
    });
  });

  describe('isValidDateRange', () => {
    it('should return true for valid date range', () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-12-31');
      expect(isValidDateRange(startDate, endDate)).toBe(true);
    });

    it('should return false for invalid date range', () => {
      const startDate = new Date('2024-12-31');
      const endDate = new Date('2024-01-01');
      expect(isValidDateRange(startDate, endDate)).toBe(false);
    });

    it('should return false for same date', () => {
      const date = new Date('2024-01-01');
      expect(isValidDateRange(date, date)).toBe(false);
    });
  });

  describe('validateRequiredFields', () => {
    it('should return valid for object with all required fields', () => {
      const obj = { name: 'John', email: 'john@example.com', age: 30 };
      const required = ['name', 'email', 'age'];
      const result = validateRequiredFields(obj, required);
      
      expect(result.isValid).toBe(true);
      expect(result.missingFields).toHaveLength(0);
    });

    it('should return invalid with missing fields', () => {
      const obj = { name: 'John', age: 30 };
      const required = ['name', 'email', 'age'];
      const result = validateRequiredFields(obj, required);
      
      expect(result.isValid).toBe(false);
      expect(result.missingFields).toContain('email');
    });

    it('should treat empty string as missing', () => {
      const obj = { name: '', email: 'john@example.com' };
      const required = ['name', 'email'];
      const result = validateRequiredFields(obj, required);
      
      expect(result.isValid).toBe(false);
      expect(result.missingFields).toContain('name');
    });
  });

  describe('isValidLength', () => {
    it('should return true for string within length range', () => {
      expect(isValidLength('hello', 3, 10)).toBe(true);
      expect(isValidLength('test', 4, 4)).toBe(true);
    });

    it('should return false for string outside length range', () => {
      expect(isValidLength('hi', 3, 10)).toBe(false);
      expect(isValidLength('this is too long', 3, 10)).toBe(false);
    });

    it('should trim string before checking length', () => {
      expect(isValidLength('  test  ', 4, 4)).toBe(true);
    });
  });

  describe('isNonEmptyArray', () => {
    it('should return true for non-empty array', () => {
      expect(isNonEmptyArray([1, 2, 3])).toBe(true);
      expect(isNonEmptyArray(['a'])).toBe(true);
    });

    it('should return false for empty array', () => {
      expect(isNonEmptyArray([])).toBe(false);
    });

    it('should return false for non-array', () => {
      expect(isNonEmptyArray('not an array' as any)).toBe(false);
      expect(isNonEmptyArray(null as any)).toBe(false);
    });
  });

  describe('areValidObjectIds', () => {
    it('should return true for array of valid ObjectIds', () => {
      const ids = ['507f1f77bcf86cd799439011', '507f191e810c19729de860ea'];
      expect(areValidObjectIds(ids)).toBe(true);
    });

    it('should return false for array with invalid ObjectId', () => {
      const ids = ['507f1f77bcf86cd799439011', 'invalid'];
      expect(areValidObjectIds(ids)).toBe(false);
    });

    it('should return false for empty array', () => {
      expect(areValidObjectIds([])).toBe(false);
    });
  });

  describe('cleanObject', () => {
    it('should remove null and undefined values', () => {
      const obj = { a: 1, b: null, c: undefined, d: 'test', e: 0, f: false };
      const cleaned = cleanObject(obj);
      
      expect(cleaned).toEqual({ a: 1, d: 'test', e: 0, f: false });
      expect(cleaned).not.toHaveProperty('b');
      expect(cleaned).not.toHaveProperty('c');
    });

    it('should keep falsy values that are not null/undefined', () => {
      const obj = { a: 0, b: false, c: '', d: null };
      const cleaned = cleanObject(obj);
      
      expect(cleaned).toEqual({ a: 0, b: false, c: '' });
    });

    it('should return empty object for object with only null/undefined', () => {
      const obj = { a: null, b: undefined };
      const cleaned = cleanObject(obj);
      
      expect(cleaned).toEqual({});
    });
  });
});