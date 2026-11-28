import type { NextFunction, Request, Response } from 'express';
import type { ServerResponse } from 'node:http';
import { describe, expect, it, vi } from 'vitest';
import {
  applyUploadsSecurityHeaders,
  assertValidProductionJwtSecret,
  createSecurityHeadersMiddleware,
} from './security-headers.js';

function createHeaderSpyResponse() {
  const headers = new Map<string, string>();
  const setHeader = vi.fn((name: string, value: string) => {
    headers.set(name, value);
  });
  return {
    headers,
    setHeader,
  };
}

describe('security-headers', () => {
  describe('createSecurityHeadersMiddleware', () => {
    it('sets defensive headers without HSTS when not in production', () => {
      const middleware = createSecurityHeadersMiddleware(false);
      const resSpy = createHeaderSpyResponse();
      const next = vi.fn() as unknown as NextFunction;

      middleware(
        {} as Request,
        { setHeader: resSpy.setHeader } as unknown as Response,
        next,
      );

      expect(resSpy.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(resSpy.headers.get('X-Frame-Options')).toBe('DENY');
      expect(resSpy.headers.get('Referrer-Policy')).toBe(
        'strict-origin-when-cross-origin',
      );
      expect(resSpy.headers.get('Permissions-Policy')).toBe(
        'camera=(), microphone=(), geolocation=()',
      );
      expect(resSpy.headers.get('X-XSS-Protection')).toBe('0');
      expect(resSpy.headers.has('Strict-Transport-Security')).toBe(false);
      expect(next).toHaveBeenCalledTimes(1);
    });

    it('includes Strict-Transport-Security when running in production', () => {
      const middleware = createSecurityHeadersMiddleware(true);
      const resSpy = createHeaderSpyResponse();
      const next = vi.fn() as unknown as NextFunction;

      middleware(
        {} as Request,
        { setHeader: resSpy.setHeader } as unknown as Response,
        next,
      );

      expect(resSpy.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(resSpy.headers.get('X-Frame-Options')).toBe('DENY');
      expect(resSpy.headers.get('Referrer-Policy')).toBe(
        'strict-origin-when-cross-origin',
      );
      expect(resSpy.headers.get('Permissions-Policy')).toBe(
        'camera=(), microphone=(), geolocation=()',
      );
      expect(resSpy.headers.get('X-XSS-Protection')).toBe('0');
      expect(resSpy.headers.get('Strict-Transport-Security')).toBe(
        'max-age=31536000; includeSubDomains',
      );
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('applyUploadsSecurityHeaders', () => {
    it('sets nosniff, cache-control, and sandbox CSP headers for static uploads', () => {
      const resSpy = createHeaderSpyResponse();

      applyUploadsSecurityHeaders({
        setHeader: resSpy.setHeader,
      } as unknown as ServerResponse);

      expect(resSpy.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(resSpy.headers.get('Cache-Control')).toBe('public, max-age=86400');
      expect(resSpy.headers.get('Content-Security-Policy')).toBe(
        "default-src 'none'; sandbox",
      );
    });
  });

  describe('assertValidProductionJwtSecret', () => {
    it('allows missing, short, or placeholder secrets outside production', () => {
      expect(() =>
        assertValidProductionJwtSecret('development', undefined),
      ).not.toThrow();
      expect(() =>
        assertValidProductionJwtSecret('test', 'short'),
      ).not.toThrow();
      expect(() =>
        assertValidProductionJwtSecret(
          undefined,
          'change_me_to_at_least_32_characters_long_secret',
        ),
      ).not.toThrow();
    });

    it('accepts a strong 43+ character non-placeholder secret in production', () => {
      expect(() =>
        assertValidProductionJwtSecret(
          'production',
          'prod-random-9f8e7d6c5b4a3210fedcba9876543210',
        ),
      ).not.toThrow();
    });

    it('rejects missing or whitespace-only secret in production', () => {
      expect(() =>
        assertValidProductionJwtSecret('production', undefined),
      ).toThrow(/at least 43 characters/i);
      expect(() => assertValidProductionJwtSecret('production', '   ')).toThrow(
        /at least 43 characters/i,
      );
    });

    it('rejects secrets shorter than 43 characters in production', () => {
      expect(() =>
        assertValidProductionJwtSecret(
          'PRODUCTION',
          'too-short-secret-value-12345',
        ),
      ).toThrow(/at least 43 characters/i);
    });

    it('rejects placeholder and dev fallback secrets in production', () => {
      expect(() =>
        assertValidProductionJwtSecret(
          'production',
          'change_me_to_at_least_32_characters_long_secret',
        ),
      ).toThrow(/placeholder|fallback/i);

      expect(() =>
        assertValidProductionJwtSecret(
          'production',
          'CHANGE_ME_999999999999999999999999999999999',
        ),
      ).toThrow(/placeholder|fallback/i);

      expect(() =>
        assertValidProductionJwtSecret(
          'production',
          'dev-only-change-this-secret-key-min-32-chars',
        ),
      ).toThrow(/placeholder|fallback/i);
    });
  });
});
