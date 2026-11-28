import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const IS_OPTIONAL_AUTH_KEY = 'isOptionalAuth';

/** Marks an endpoint as accessible without authentication. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Marks an endpoint as optionally authenticated (guest passes through with user = null). */
export const OptionalAuth = () => SetMetadata(IS_OPTIONAL_AUTH_KEY, true);
