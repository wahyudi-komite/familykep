const NODE_ENVIRONMENTS = ['development', 'test', 'production', 'staging'] as const;
const SAME_SITE_VALUES = ['lax', 'strict', 'none'] as const;

const DEFAULT_APP_PORT = '3000';
const DEFAULT_CORS_ORIGINS = 'http://localhost:4200';
const DEFAULT_DB_HOST = 'localhost';
const DEFAULT_DB_PORT = '3306';
const DEFAULT_DB_USERNAME = 'root';
const DEFAULT_DB_NAME = 'familykep';
const DEFAULT_JWT_EXPIRES_IN = '8h';
const DEFAULT_JWT_REFRESH_EXPIRES_IN = '30d';
const DEFAULT_JWT_COOKIE_NAME = 'ed_token_data';
const DEFAULT_JWT_REFRESH_COOKIE_NAME = 'ed_refresh_token';

type NodeEnvironment = (typeof NODE_ENVIRONMENTS)[number];
type SameSite = (typeof SAME_SITE_VALUES)[number];

function toEnvString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return undefined;
}

function readString(
  env: Record<string, unknown>,
  key: string,
  fallback?: string,
): string | undefined {
  const value = toEnvString(env[key]);
  if (value === undefined) {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function isValidPort(value: string): boolean {
  const port = Number(value);
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidDuration(value: string): boolean {
  return /^(\d+)(ms|[smhdwy])$/i.test(value) && Number(value.replace(/\D/g, '')) > 0;
}

function findJwtSecretProblems(secret: string): string[] {
  const problems: string[] = [];
  const normalized = secret.trim().toLowerCase();

  if (secret.trim().length < 32) {
    problems.push('JWT_SECRET must be at least 32 characters long');
  }

  const forbidden = [
    'secret',
    'changeme',
    'change-me',
    'password',
    'your-secret',
    'your_secret',
    'jwt-secret',
    'super-secret',
  ];
  if (
    forbidden.includes(normalized) ||
    normalized.startsWith('replace-with') ||
    normalized.includes('change-me') ||
    normalized.includes('changeme')
  ) {
    problems.push('JWT_SECRET must not contain a placeholder or common default value');
  }

  return problems;
}

/**
 * Validates and normalizes environment variables before NestJS starts.
 *
 * The application fails fast when configuration is missing or unsafe instead
 * of silently falling back to development defaults. This mirrors the security
 * guard used by Employee Day 2026, adapted for the Family Visit backend.
 */
export function validateEnvironment(
  rawEnv: Record<string, unknown>,
): Record<string, unknown> {
  const errors: string[] = [];

  const nodeEnvRaw = readString(rawEnv, 'NODE_ENV');
  if (!nodeEnvRaw) {
    errors.push(
      `NODE_ENV is required and must be one of: ${NODE_ENVIRONMENTS.join(', ')}`,
    );
  }
  const nodeEnv = (nodeEnvRaw ?? 'development') as NodeEnvironment;
  if (nodeEnvRaw && !NODE_ENVIRONMENTS.includes(nodeEnv)) {
    errors.push(
      `NODE_ENV must be one of: ${NODE_ENVIRONMENTS.join(', ')} (received "${nodeEnv}")`,
    );
  }

  const appPort = readString(rawEnv, 'APP_PORT', DEFAULT_APP_PORT) as string;
  if (!isValidPort(appPort)) {
    errors.push('APP_PORT must be an integer between 1 and 65535');
  }

  const jwtSecret = readString(rawEnv, 'JWT_SECRET');
  if (!jwtSecret) {
    errors.push('JWT_SECRET is required');
  } else {
    errors.push(...findJwtSecretProblems(jwtSecret));
  }

  const jwtRefreshSecret = readString(rawEnv, 'JWT_REFRESH_SECRET');
  if (!jwtRefreshSecret) {
    errors.push('JWT_REFRESH_SECRET is required');
  } else {
    errors.push(...findJwtSecretProblems(jwtRefreshSecret));
  }

  if (jwtSecret && jwtRefreshSecret && jwtSecret === jwtRefreshSecret) {
    errors.push('JWT_REFRESH_SECRET must be different from JWT_SECRET');
  }

  const jwtExpiresIn = readString(
    rawEnv,
    'JWT_EXPIRES_IN',
    DEFAULT_JWT_EXPIRES_IN,
  ) as string;
  if (!isValidDuration(jwtExpiresIn)) {
    errors.push('JWT_EXPIRES_IN must be a positive duration such as 8h or 30m');
  }

  const jwtRefreshExpiresIn = readString(
    rawEnv,
    'JWT_REFRESH_EXPIRES_IN',
    DEFAULT_JWT_REFRESH_EXPIRES_IN,
  ) as string;
  if (!isValidDuration(jwtRefreshExpiresIn)) {
    errors.push(
      'JWT_REFRESH_EXPIRES_IN must be a positive duration such as 30d or 12h',
    );
  }

  const corsOriginsRaw = readString(
    rawEnv,
    'CORS_ORIGINS',
    DEFAULT_CORS_ORIGINS,
  ) as string;
  const corsOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (corsOrigins.length === 0) {
    errors.push('CORS_ORIGINS must contain at least one allowed origin');
  }
  for (const origin of corsOrigins) {
    if (origin === '*') {
      errors.push(
        'CORS_ORIGINS cannot contain "*" because credentialed CORS is enabled',
      );
    } else if (!isValidHttpUrl(origin)) {
      errors.push(`CORS_ORIGINS contains an invalid origin: "${origin}"`);
    }
  }

  const dbPort = readString(rawEnv, 'DB_PORT', DEFAULT_DB_PORT) as string;
  if (!isValidPort(dbPort)) {
    errors.push('DB_PORT must be an integer between 1 and 65535');
  }

  const dbHost = readString(rawEnv, 'DB_HOST', DEFAULT_DB_HOST) as string;
  const dbUsername = readString(rawEnv, 'DB_USERNAME', DEFAULT_DB_USERNAME) as string;
  const dbName = readString(rawEnv, 'DB_NAME', DEFAULT_DB_NAME) as string;
  const dbPassword = toEnvString(rawEnv['DB_PASSWORD']) ?? '';

  const sameSiteRaw = readString(rawEnv, 'COOKIE_SAME_SITE', 'lax') as string;
  if (!SAME_SITE_VALUES.includes(sameSiteRaw as SameSite)) {
    errors.push(
      `COOKIE_SAME_SITE must be one of: ${SAME_SITE_VALUES.join(', ')}`,
    );
  }

  const cookieSecureRaw = readString(rawEnv, 'COOKIE_SECURE', 'false') as string;
  if (!['true', 'false'].includes(cookieSecureRaw.toLowerCase())) {
    errors.push('COOKIE_SECURE must be either "true" or "false"');
  }

  const cookieName = readString(
    rawEnv,
    'JWT_COOKIE_NAME',
    DEFAULT_JWT_COOKIE_NAME,
  ) as string;
  const refreshCookieName = readString(
    rawEnv,
    'JWT_REFRESH_COOKIE_NAME',
    DEFAULT_JWT_REFRESH_COOKIE_NAME,
  ) as string;
  if (cookieName === refreshCookieName) {
    errors.push('JWT_COOKIE_NAME and JWT_REFRESH_COOKIE_NAME must be different');
  }

  if (errors.length > 0) {
    throw new Error(
      `Invalid environment configuration:\n- ${errors.join('\n- ')}`,
    );
  }

  return {
    ...rawEnv,
    NODE_ENV: nodeEnv,
    APP_PORT: appPort,
    CORS_ORIGINS: corsOrigins.join(','),
    DB_HOST: dbHost,
    DB_PORT: dbPort,
    DB_USERNAME: dbUsername,
    DB_PASSWORD: dbPassword,
    DB_NAME: dbName,
    JWT_SECRET: jwtSecret,
    JWT_REFRESH_SECRET: jwtRefreshSecret,
    JWT_EXPIRES_IN: jwtExpiresIn,
    JWT_REFRESH_EXPIRES_IN: jwtRefreshExpiresIn,
    JWT_COOKIE_NAME: cookieName,
    JWT_REFRESH_COOKIE_NAME: refreshCookieName,
    COOKIE_SECURE: cookieSecureRaw.toLowerCase(),
    COOKIE_SAME_SITE: sameSiteRaw,
  };
}
