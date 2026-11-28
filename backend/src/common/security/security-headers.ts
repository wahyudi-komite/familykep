import type { NextFunction, Request, Response } from 'express';
import type { ServerResponse } from 'node:http';
import {
  findJwtSecretProblems,
  MIN_JWT_SECRET_LENGTH,
} from '../../config/jwt-secret.policy.js';

/**
 * Creates Express middleware that applies defensive HTTP security headers on all responses.
 * Enables HSTS only when running in production behind HTTPS.
 */
export function createSecurityHeadersMiddleware(
  isProduction: boolean,
): (req: Request, res: Response, next: NextFunction) => void {
  return (_req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );
    res.setHeader('X-XSS-Protection', '0');

    if (isProduction) {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains',
      );
    }

    next();
  };
}

/**
 * Applies strict MIME-sniffing, caching, and sandbox CSP headers for static /uploads assets.
 */
export function applyUploadsSecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
}

/**
 * Fails fast on production startup when JWT_SECRET is missing, too short, or uses a known placeholder.
 */
export function assertValidProductionJwtSecret(
  nodeEnv: string | undefined,
  jwtSecret: string | undefined,
): void {
  if (nodeEnv?.trim().toLowerCase() !== 'production') {
    return;
  }

  const normalizedSecret = jwtSecret?.trim() ?? '';
  if (normalizedSecret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters in production.`,
    );
  }

  const problems = findJwtSecretProblems(jwtSecret);
  if (problems.length > 0) {
    throw new Error(`Invalid JWT_SECRET in production: ${problems.join('; ')}`);
  }
}
