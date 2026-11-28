import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AppConfig } from '../config/env.ts';
import type { AuthService } from '../services/auth.service.ts';
import { UnauthorizedError } from '../utils/AppError.ts';
import { verifyAccessToken } from '../utils/jwt.ts';

export function createRequireAuthMiddleware(
  cfg: Pick<AppConfig, 'jwtSecret'>,
  authService: AuthService,
): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new UnauthorizedError(
          'Missing or invalid Authorization header. Sign in to continue.',
          'MISSING_TOKEN',
        );
      }

      const token = authHeader.slice('Bearer '.length).trim();
      if (!token) {
        throw new UnauthorizedError(
          'Authentication token is required. Sign in to continue.',
          'MISSING_TOKEN',
        );
      }

      const claims = verifyAccessToken(token, cfg);
      const { user, persistenceMode } = await authService.getProfileById(claims.sub);

      res.locals.authUser = user;
      res.locals.authPersistenceMode = persistenceMode;
      next();
    } catch (err) {
      next(err);
    }
  };
}
