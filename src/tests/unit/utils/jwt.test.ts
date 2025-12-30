import {
  generateAccessToken,
  generateRefreshToken,
  generateTokens,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
  extractTokenFromHeader,
  isTokenExpired,
  getTokenExpiration,
  TokenPayload,
} from '../../../src/utils/jwt.util';

describe('JWT Utility Tests', () => {
  const testPayload: TokenPayload = {
    userId: '507f1f77bcf86cd799439011',
    email: 'test@example.com',
    role: 'employee',
  };

  describe('generateAccessToken', () => {
    it('should generate a valid access token', () => {
      const token = generateAccessToken(testPayload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3); // JWT has 3 parts
    });

    it('should generate different tokens for different payloads', () => {
      const token1 = generateAccessToken(testPayload);
      const token2 = generateAccessToken({
        ...testPayload,
        userId: '507f191e810c19729de860ea',
      });
      
      expect(token1).not.toBe(token2);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token', () => {
      const token = generateRefreshToken(testPayload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.').length).toBe(3);
    });
  });

  describe('generateTokens', () => {
    it('should generate both access and refresh tokens', () => {
      const tokens = generateTokens(testPayload);
      
      expect(tokens).toHaveProperty('accessToken');
      expect(tokens).toHaveProperty('refreshToken');
      expect(tokens.accessToken).toBeDefined();
      expect(tokens.refreshToken).toBeDefined();
      expect(tokens.accessToken).not.toBe(tokens.refreshToken);
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify a valid access token', () => {
      const token = generateAccessToken(testPayload);
      const decoded = verifyAccessToken(token);
      
      expect(decoded.userId).toBe(testPayload.userId);
      expect(decoded.email).toBe(testPayload.email);
      expect(decoded.role).toBe(testPayload.role);
      expect(decoded).toHaveProperty('iat');
      expect(decoded).toHaveProperty('exp');
    });

    it('should throw error for invalid token', () => {
      expect(() => {
        verifyAccessToken('invalid.token.here');
      }).toThrow();
    });

    it('should throw error for tampered token', () => {
      const token = generateAccessToken(testPayload);
      const tamperedToken = token.slice(0, -5) + 'xxxxx';
      
      expect(() => {
        verifyAccessToken(tamperedToken);
      }).toThrow();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify a valid refresh token', () => {
      const token = generateRefreshToken(testPayload);
      const decoded = verifyRefreshToken(token);
      
      expect(decoded.userId).toBe(testPayload.userId);
      expect(decoded.email).toBe(testPayload.email);
      expect(decoded.role).toBe(testPayload.role);
    });

    it('should throw error for invalid refresh token', () => {
      expect(() => {
        verifyRefreshToken('invalid.token.here');
      }).toThrow();
    });
  });

  describe('decodeToken', () => {
    it('should decode token without verification', () => {
      const token = generateAccessToken(testPayload);
      const decoded = decodeToken(token);
      
      expect(decoded).not.toBeNull();
      expect(decoded?.userId).toBe(testPayload.userId);
      expect(decoded?.email).toBe(testPayload.email);
    });

    it('should return null for invalid token format', () => {
      const decoded = decodeToken('not.a.token');
      expect(decoded).toBeNull();
    });
  });

  describe('extractTokenFromHeader', () => {
    it('should extract token from valid Bearer header', () => {
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.token';
      const header = `Bearer ${token}`;
      
      const extracted = extractTokenFromHeader(header);
      expect(extracted).toBe(token);
    });

    it('should return null for missing header', () => {
      expect(extractTokenFromHeader(undefined)).toBeNull();
      expect(extractTokenFromHeader('')).toBeNull();
    });

    it('should return null for invalid header format', () => {
      expect(extractTokenFromHeader('InvalidFormat token')).toBeNull();
      expect(extractTokenFromHeader('Bearer')).toBeNull();
      expect(extractTokenFromHeader('token')).toBeNull();
    });

    it('should handle case sensitivity', () => {
      const token = 'test.token.here';
      expect(extractTokenFromHeader(`Bearer ${token}`)).toBe(token);
      expect(extractTokenFromHeader(`bearer ${token}`)).toBeNull(); // lowercase not accepted
    });
  });

  describe('isTokenExpired', () => {
    it('should return false for valid non-expired token', () => {
      const token = generateAccessToken(testPayload);
      expect(isTokenExpired(token)).toBe(false);
    });

    it('should return true for invalid token', () => {
      expect(isTokenExpired('invalid.token')).toBe(true);
    });

    it('should return true for token without expiration', () => {
      // This is a malformed token that might not have exp claim
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.test';
      expect(isTokenExpired(token)).toBe(true);
    });
  });

  describe('getTokenExpiration', () => {
    it('should return expiration timestamp for valid token', () => {
      const token = generateAccessToken(testPayload);
      const expiration = getTokenExpiration(token);
      
      expect(expiration).not.toBeNull();
      expect(typeof expiration).toBe('number');
      expect(expiration!).toBeGreaterThan(Date.now() / 1000);
    });

    it('should return null for invalid token', () => {
      const expiration = getTokenExpiration('invalid.token');
      expect(expiration).toBeNull();
    });
  });

  describe('Token Lifecycle', () => {
    it('should create, verify, and decode token successfully', () => {
      // Generate
      const token = generateAccessToken(testPayload);
      expect(token).toBeDefined();
      
      // Verify
      const verified = verifyAccessToken(token);
      expect(verified.userId).toBe(testPayload.userId);
      
      // Decode
      const decoded = decodeToken(token);
      expect(decoded?.userId).toBe(testPayload.userId);
      
      // Check expiration
      expect(isTokenExpired(token)).toBe(false);
    });

    it('should handle complete auth flow with both tokens', () => {
      const tokens = generateTokens(testPayload);
      
      // Verify access token
      const accessDecoded = verifyAccessToken(tokens.accessToken);
      expect(accessDecoded.userId).toBe(testPayload.userId);
      
      // Verify refresh token
      const refreshDecoded = verifyRefreshToken(tokens.refreshToken);
      expect(refreshDecoded.userId).toBe(testPayload.userId);
      
      // Both should have same user data
      expect(accessDecoded.email).toBe(refreshDecoded.email);
    });
  });
});