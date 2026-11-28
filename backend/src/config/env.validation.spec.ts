import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './env.validation.js';

const VALID_SECRET =
  '9f8e7d6c5b4a3210fedcba9876543210abcdef0123456789abcdef0123456789';

function baseEnv(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    NODE_ENV: 'development',
    JWT_SECRET: VALID_SECRET,
    ...overrides,
  };
}

describe('validateEnvironment', () => {
  it('applies safe defaults for optional values', () => {
    const result = validateEnvironment(baseEnv());

    expect(result['NODE_ENV']).toBe('development');
    expect(result['APP_PORT']).toBe('3000');
    expect(result['JWT_EXPIRES_IN']).toBe('8h');
    expect(result['CORS_ORIGINS']).toBe('http://localhost:4200');
    expect(result['DB_HOST']).toBe('localhost');
    expect(result['DB_PORT']).toBe('3306');
    expect(result['DB_USERNAME']).toBe('root');
    expect(result['DB_NAME']).toBe('familykep');
    expect(result['DB_PASSWORD']).toBe('');
    expect(result['STORAGE_DRIVER']).toBe('local');
    expect(result['STORAGE_LOCAL_PATH']).toBe('./uploads');
    expect(result['STORAGE_PUBLIC_BASE_URL']).toBe(
      'http://localhost:3000/uploads',
    );
    expect(result['STORAGE_MAX_FILE_BYTES']).toBe(String(5 * 1024 * 1024));
    expect(result['DEFAULT_TIMEZONE']).toBe('Asia/Jakarta');
  });

  it('normalizes non-secret values and preserves the exact JWT secret', () => {
    const paddedSecret = `  ${VALID_SECRET}  `;
    const result = validateEnvironment(
      baseEnv({
        JWT_SECRET: paddedSecret,
        NODE_ENV: ' production ',
        APP_PORT: ' 8080 ',
        CORS_ORIGINS: ' https://admin.example.com , https://www.example.com ',
      }),
    );

    expect(result['JWT_SECRET']).toBe(paddedSecret);
    expect(result['NODE_ENV']).toBe('production');
    expect(result['APP_PORT']).toBe('8080');
    expect(result['CORS_ORIGINS']).toBe(
      'https://admin.example.com,https://www.example.com',
    );
  });

  it('passes unrelated environment keys through untouched', () => {
    const result = validateEnvironment(baseEnv({ UNRELATED_KEY: 'kept' }));
    expect(result['UNRELATED_KEY']).toBe('kept');
  });

  it('fails when NODE_ENV is missing', () => {
    expect(() => validateEnvironment({ JWT_SECRET: VALID_SECRET })).toThrow(
      /NODE_ENV is required/,
    );
  });

  it('accepts staging as an explicit non-production environment', () => {
    expect(() =>
      validateEnvironment(baseEnv({ NODE_ENV: 'staging' })),
    ).not.toThrow();
  });

  it('fails when JWT_SECRET is missing or whitespace-only', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'development' })).toThrow(
      /JWT_SECRET is required/,
    );
    expect(() => validateEnvironment(baseEnv({ JWT_SECRET: '   ' }))).toThrow(
      /JWT_SECRET is required/,
    );
  });

  it('accepts exactly 43 characters and rejects shorter secrets', () => {
    expect(() =>
      validateEnvironment(baseEnv({ JWT_SECRET: VALID_SECRET.slice(0, 43) })),
    ).not.toThrow();
    expect(() =>
      validateEnvironment(baseEnv({ JWT_SECRET: VALID_SECRET.slice(0, 42) })),
    ).toThrow(/at least 43 characters/);
  });

  it('rejects low-diversity secrets such as repeated characters', () => {
    expect(() =>
      validateEnvironment(baseEnv({ JWT_SECRET: 'a'.repeat(64) })),
    ).toThrow(/distinct characters/);
  });

  it('rejects documented placeholders case-insensitively', () => {
    expect(() =>
      validateEnvironment(
        baseEnv({
          JWT_SECRET: 'DEV-ONLY-CHANGE-THIS-SECRET-KEY-MIN-32-CHARS',
        }),
      ),
    ).toThrow(/placeholder or documented default/);
    expect(() =>
      validateEnvironment(
        baseEnv({
          JWT_SECRET: 'passwordpasswordpasswordpasswordpasswordpassword',
        }),
      ),
    ).toThrow(/placeholder or documented default/);
  });

  it('fails on invalid APP_PORT', () => {
    expect(() => validateEnvironment(baseEnv({ APP_PORT: '70000' }))).toThrow(
      /APP_PORT/,
    );
    expect(() => validateEnvironment(baseEnv({ APP_PORT: 'abc' }))).toThrow(
      /APP_PORT/,
    );
  });

  it('fails on invalid NODE_ENV', () => {
    expect(() => validateEnvironment(baseEnv({ NODE_ENV: 'qa' }))).toThrow(
      /NODE_ENV/,
    );
  });

  it('fails on wildcard or invalid CORS origins', () => {
    expect(() => validateEnvironment(baseEnv({ CORS_ORIGINS: '*' }))).toThrow(
      /CORS_ORIGINS/,
    );
    expect(() =>
      validateEnvironment(baseEnv({ CORS_ORIGINS: 'not-a-url' })),
    ).toThrow(/CORS_ORIGINS/);
  });

  it('requires JWT_EXPIRES_IN to be a positive duration with a unit', () => {
    expect(() =>
      validateEnvironment(baseEnv({ JWT_EXPIRES_IN: 'eight hours' })),
    ).toThrow(/JWT_EXPIRES_IN/);
    expect(() =>
      validateEnvironment(baseEnv({ JWT_EXPIRES_IN: '3600' })),
    ).toThrow(/JWT_EXPIRES_IN/);
    expect(() =>
      validateEnvironment(baseEnv({ JWT_EXPIRES_IN: '0h' })),
    ).toThrow(/JWT_EXPIRES_IN/);
    expect(() =>
      validateEnvironment(baseEnv({ JWT_EXPIRES_IN: '3600s' })),
    ).not.toThrow();
  });

  it('fails on unsupported STORAGE_DRIVER', () => {
    expect(() =>
      validateEnvironment(baseEnv({ STORAGE_DRIVER: 's3' })),
    ).toThrow(/STORAGE_DRIVER/);
  });

  it('fails on invalid storage size or timezone', () => {
    expect(() =>
      validateEnvironment(baseEnv({ STORAGE_MAX_FILE_BYTES: '0' })),
    ).toThrow(/STORAGE_MAX_FILE_BYTES/);
    expect(() =>
      validateEnvironment(baseEnv({ DEFAULT_TIMEZONE: 'Mars/Olympus' })),
    ).toThrow(/DEFAULT_TIMEZONE/);
  });
});
