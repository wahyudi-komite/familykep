import 'reflect-metadata';
// The @nestjs/throttler root barrel does not re-export the metadata keys in
// this version, so read them from the same module the decorator writes to.
import {
  THROTTLER_LIMIT,
  THROTTLER_TTL,
} from '@nestjs/throttler/dist/throttler.constants.js';
import { AuthController } from './auth.controller.js';

const NAMED_THROTTLER = 'default';

function methodHandler(method: keyof AuthController): object {
  // Index access keeps the method function (where @Throttle stores metadata)
  // without tripping the no-unbound-method lint rule.
  return (AuthController.prototype as unknown as Record<string, object>)[
    method as string
  ];
}

function throttleFor(method: keyof AuthController): {
  limit: unknown;
  ttl: unknown;
} {
  const handler = methodHandler(method);
  return {
    limit: Reflect.getMetadata(THROTTLER_LIMIT + NAMED_THROTTLER, handler),
    ttl: Reflect.getMetadata(THROTTLER_TTL + NAMED_THROTTLER, handler),
  };
}

describe('AuthController throttling', () => {
  it('throttles login to 10 requests per minute', () => {
    expect(throttleFor('login')).toEqual({ limit: 10, ttl: 60000 });
  });

  it('throttles refresh to 60 requests per minute', () => {
    expect(throttleFor('refresh')).toEqual({ limit: 60, ttl: 60000 });
  });

  it('throttles change-password to 10 requests per minute', () => {
    expect(throttleFor('changePassword')).toEqual({ limit: 10, ttl: 60000 });
  });

  it('throttles the current-user lookup to 60 requests per minute', () => {
    expect(throttleFor('getMe')).toEqual({ limit: 60, ttl: 60000 });
  });

  it('throttles logout to 10 requests per minute', () => {
    expect(throttleFor('logout')).toEqual({ limit: 10, ttl: 60000 });
  });
});
