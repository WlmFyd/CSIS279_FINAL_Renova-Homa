import type { Request, Response } from 'express';
import type { User } from '../users/entities/user.entity.js';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export interface GqlContext {
  req: AuthenticatedRequest;
  res: Response;
}
