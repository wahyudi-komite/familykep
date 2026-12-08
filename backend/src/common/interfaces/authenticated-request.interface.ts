import type { Request } from 'express';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
