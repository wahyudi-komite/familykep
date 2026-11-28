/**
 * Single source of truth for JWT secret strength policy.
 *
 * Both the startup environment validator (`config/env.validation.ts`) and the
 * production defence-in-depth guard (`common/security/security-headers.ts`)
 * consume these rules so the two gates can never drift apart.
 */

/** 256-bit secret encoded as base64url is 43 characters. */
export const MIN_JWT_SECRET_LENGTH = 43;

/** Rejects low-entropy secrets such as `'a'.repeat(64)` or dictionary padding. */
export const MIN_JWT_SECRET_UNIQUE_CHARACTERS = 16;

export const WEAK_JWT_SECRET_MARKERS = [
  'change_me',
  'change-me',
  'changeme',
  'dev-only',
  'placeholder',
  'your-secret',
  'your_secret',
  'secret',
  'password',
  'example',
  'insecure',
  'jwt-secret',
  'test-secret',
] as const;

/**
 * Returns a list of human-readable problems with `secret`, or an empty array
 * when the secret satisfies the policy. Never includes the secret value itself
 * so the result is safe to log or surface in startup errors.
 */
export function findJwtSecretProblems(secret: string | undefined): string[] {
  if (secret === undefined || secret.trim().length === 0) {
    return ['JWT_SECRET is required'];
  }

  const problems: string[] = [];

  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    problems.push(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long`,
    );
  }

  if (new Set(secret).size < MIN_JWT_SECRET_UNIQUE_CHARACTERS) {
    problems.push(
      `JWT_SECRET must contain at least ${MIN_JWT_SECRET_UNIQUE_CHARACTERS} distinct characters`,
    );
  }

  const normalizedSecret = secret.toLowerCase();
  if (
    WEAK_JWT_SECRET_MARKERS.some((marker) => normalizedSecret.includes(marker))
  ) {
    problems.push(
      'JWT_SECRET must not use a placeholder or documented default value',
    );
  }

  return problems;
}
