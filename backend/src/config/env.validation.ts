import { findJwtSecretProblems } from './jwt-secret.policy.js';

const NODE_ENVIRONMENTS = [
  'development',
  'test',
  'production',
  'staging',
] as const;
const STORAGE_DRIVERS = ['local', 'r2'] as const;

const DEFAULT_APP_PORT = '3000';
const DEFAULT_CORS_ORIGINS = 'http://localhost:4200';
const DEFAULT_DB_HOST = 'localhost';
const DEFAULT_DB_PORT = '3306';
const DEFAULT_DB_USERNAME = 'root';
const DEFAULT_DB_NAME = 'familykep';
const DEFAULT_JWT_EXPIRES_IN = '8h';
const DEFAULT_STORAGE_DRIVER = 'local';
const DEFAULT_STORAGE_LOCAL_PATH = './uploads';
const DEFAULT_STORAGE_PUBLIC_BASE_URL = 'http://localhost:3000/uploads';
const DEFAULT_STORAGE_MAX_FILE_BYTES = String(5 * 1024 * 1024);
const DEFAULT_TIMEZONE = 'Asia/Jakarta';

type NodeEnvironment = (typeof NODE_ENVIRONMENTS)[number];
type StorageDriver = (typeof STORAGE_DRIVERS)[number];

function toEnvString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return undefined;
}

function readRawString(
  env: Record<string, unknown>,
  key: string,
): string | undefined {
  return toEnvString(env[key]);
}

function readString(
  env: Record<string, unknown>,
  key: string,
  fallback?: string,
): string | undefined {
  const value = readRawString(env, key);
  if (value === undefined) {
    return fallback;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function isValidPort(value: string): boolean {
  const port = Number(value);
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

function isValidPositiveInteger(value: string): boolean {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0;
}

/**
 * Validates and normalizes environment variables before NestJS starts.
 *
 * The application must fail fast when configuration is missing or unsafe
 * instead of silently falling back to development defaults (especially for
 * JWT_SECRET, which would otherwise make every deployment share a known key).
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

  const jwtSecret = readRawString(rawEnv, 'JWT_SECRET');
  if (!jwtSecret || jwtSecret.trim().length === 0) {
    errors.push(
      "JWT_SECRET is required. Generate one with: node -e \"console.log(require('crypto').randomBytes(64).toString('base64url'))\"",
    );
  } else {
    errors.push(...findJwtSecretProblems(jwtSecret));
  }

  const jwtExpiresIn = readString(
    rawEnv,
    'JWT_EXPIRES_IN',
    DEFAULT_JWT_EXPIRES_IN,
  ) as string;
  const expiresInMatch = /^(\d+)(ms|[smhdwy])$/i.exec(jwtExpiresIn);
  if (!expiresInMatch || Number(expiresInMatch[1]) <= 0) {
    errors.push(
      'JWT_EXPIRES_IN must be a positive duration with a unit, such as 8h, 30m, or 3600s',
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

  const dbHost = readString(rawEnv, 'DB_HOST', DEFAULT_DB_HOST) as string;
  const dbPort = readString(rawEnv, 'DB_PORT', DEFAULT_DB_PORT) as string;
  const dbUsername = readString(
    rawEnv,
    'DB_USERNAME',
    DEFAULT_DB_USERNAME,
  ) as string;
  const dbName = readString(rawEnv, 'DB_NAME', DEFAULT_DB_NAME) as string;
  const dbPassword = toEnvString(rawEnv['DB_PASSWORD']) ?? '';

  if (!isValidPort(dbPort)) {
    errors.push('DB_PORT must be an integer between 1 and 65535');
  }
  if (!dbHost) {
    errors.push('DB_HOST must not be empty');
  }
  if (!dbUsername) {
    errors.push('DB_USERNAME must not be empty');
  }
  if (!dbName) {
    errors.push('DB_NAME must not be empty');
  }

  const storageDriver = readString(
    rawEnv,
    'STORAGE_DRIVER',
    DEFAULT_STORAGE_DRIVER,
  ) as StorageDriver;
  if (!STORAGE_DRIVERS.includes(storageDriver)) {
    errors.push(`STORAGE_DRIVER must be one of: ${STORAGE_DRIVERS.join(', ')}`);
  }

  const storageLocalPath = readString(
    rawEnv,
    'STORAGE_LOCAL_PATH',
    DEFAULT_STORAGE_LOCAL_PATH,
  ) as string;
  const storagePublicBaseUrl = readString(
    rawEnv,
    'STORAGE_PUBLIC_BASE_URL',
    DEFAULT_STORAGE_PUBLIC_BASE_URL,
  ) as string;
  const storageMaxFileBytes = readString(
    rawEnv,
    'STORAGE_MAX_FILE_BYTES',
    DEFAULT_STORAGE_MAX_FILE_BYTES,
  ) as string;

  if (!storageLocalPath) {
    errors.push('STORAGE_LOCAL_PATH must not be empty');
  }
  if (!isValidHttpUrl(storagePublicBaseUrl)) {
    errors.push('STORAGE_PUBLIC_BASE_URL must be a valid http(s) URL');
  }
  if (!isValidPositiveInteger(storageMaxFileBytes)) {
    errors.push('STORAGE_MAX_FILE_BYTES must be a positive integer');
  }

  const defaultTimezone = readString(
    rawEnv,
    'DEFAULT_TIMEZONE',
    DEFAULT_TIMEZONE,
  ) as string;
  if (!isValidTimezone(defaultTimezone)) {
    errors.push(
      `DEFAULT_TIMEZONE must be a valid IANA timezone (received "${defaultTimezone}")`,
    );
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
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: jwtExpiresIn,
    CORS_ORIGINS: corsOrigins.join(','),
    DB_HOST: dbHost,
    DB_PORT: dbPort,
    DB_USERNAME: dbUsername,
    DB_PASSWORD: dbPassword,
    DB_NAME: dbName,
    STORAGE_DRIVER: storageDriver,
    STORAGE_LOCAL_PATH: storageLocalPath,
    STORAGE_PUBLIC_BASE_URL: storagePublicBaseUrl,
    STORAGE_MAX_FILE_BYTES: storageMaxFileBytes,
    DEFAULT_TIMEZONE: defaultTimezone,
  };
}
