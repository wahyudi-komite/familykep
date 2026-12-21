import type { CookieOptions } from 'express';
import type { ConfigService } from '@nestjs/config';

const REFRESH_COOKIE_PATH = '/api/v1/auth';

export interface AuthRuntimeConfig {
  accessSecret: string;
  refreshSecret: string;
  accessExpiresIn: string;
  refreshExpiresIn: string;
  cookieAccessToken: string;
  cookieRefreshToken: string;
  cookieSecure: boolean;
  cookieSameSite: 'lax' | 'strict' | 'none';
}

export function getAuthRuntimeConfig(config: ConfigService): AuthRuntimeConfig {
  const nodeEnv = (config.get<string>('NODE_ENV') ?? 'development').toLowerCase();
  const cookieSecureRaw = (config.get<string>('COOKIE_SECURE') ?? 'false').toLowerCase();
  const sameSiteRaw = (config.get<string>('COOKIE_SAME_SITE') ?? 'lax').toLowerCase();

  return {
    accessSecret: config.getOrThrow<string>('JWT_SECRET'),
    refreshSecret: config.getOrThrow<string>('JWT_REFRESH_SECRET'),
    accessExpiresIn: config.get<string>('JWT_EXPIRES_IN') ?? '8h',
    refreshExpiresIn: config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '30d',
    cookieAccessToken: config.get<string>('JWT_COOKIE_NAME') ?? 'ed_token_data',
    cookieRefreshToken:
      config.get<string>('JWT_REFRESH_COOKIE_NAME') ?? 'ed_refresh_token',
    cookieSecure: cookieSecureRaw === 'true' || nodeEnv === 'production',
    cookieSameSite:
      sameSiteRaw === 'strict' || sameSiteRaw === 'none' ? sameSiteRaw : 'lax',
  };
}

export function parseDurationToMs(value: string): number {
  const match = /^(\d+)(ms|[smhdwy])$/i.exec(value.trim());
  if (!match) {
    return 0;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
    y: 365 * 24 * 60 * 60 * 1000,
  };

  return amount * (multipliers[unit] ?? 0);
}

export function getAccessTokenCookieOptions(
  runtime: AuthRuntimeConfig,
): CookieOptions {
  return {
    httpOnly: true,
    secure: runtime.cookieSecure,
    sameSite: runtime.cookieSameSite,
    path: '/',
    maxAge: parseDurationToMs(runtime.accessExpiresIn),
  };
}

export function getRefreshTokenCookieOptions(
  runtime: AuthRuntimeConfig,
): CookieOptions {
  return {
    httpOnly: true,
    secure: runtime.cookieSecure,
    sameSite: runtime.cookieSameSite,
    // The refresh token is only needed by /api/v1/auth/* endpoints.
    path: REFRESH_COOKIE_PATH,
    maxAge: parseDurationToMs(runtime.refreshExpiresIn),
  };
}

export function getClearCookieOptions(
  runtime: AuthRuntimeConfig,
): CookieOptions {
  return {
    httpOnly: true,
    secure: runtime.cookieSecure,
    sameSite: runtime.cookieSameSite,
    path: '/',
  };
}

export function getClearRefreshCookieOptions(
  runtime: AuthRuntimeConfig,
): CookieOptions {
  return {
    httpOnly: true,
    secure: runtime.cookieSecure,
    sameSite: runtime.cookieSameSite,
    path: REFRESH_COOKIE_PATH,
  };
}
