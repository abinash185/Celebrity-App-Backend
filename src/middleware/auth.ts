import { Response, NextFunction } from 'express';
import { AuthRequest, IAuthPayload } from '../types';
import { verifyAccessToken } from '../utils/jwt';
import { sendError } from '../utils/response';
import logger from '../utils/logger';

export const protect = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 'Access denied. No token provided.', 401);
      return;
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      sendError(res, 'Access denied. Invalid token format.', 401);
      return;
    }

    const decoded = verifyAccessToken(token) as IAuthPayload;
    req.user = decoded;
    next();
  } catch (error) {
    logger.error(`Auth middleware error: ${error}`);
    sendError(res, 'Access denied. Token is invalid or expired.', 401);
  }
};

export const restrictTo = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Not authenticated', 401);
      return;
    }

    if (!roles.includes(req.user.role)) {
      sendError(res, 'You do not have permission to perform this action', 403);
      return;
    }

    next();
  };
};

export const optionalAuth = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      if (token) {
        const decoded = verifyAccessToken(token) as IAuthPayload;
        req.user = decoded;
      }
    }
  } catch {
    // Token invalid — continue without user
  }
  next();
};
