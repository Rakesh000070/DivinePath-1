import { Router, type RequestHandler } from 'express';
import type { AppConfig } from '../config/env.ts';
import { createAuthController } from '../controllers/auth.controller.ts';
import { createAuthRateLimiter } from '../middleware/security.ts';
import { validateRequest } from '../middleware/validateRequest.ts';
import type { AuthService } from '../services/auth.service.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { loginBodySchema, registerBodySchema } from '../validators/auth.validator.ts';

export function createAuthRouter(
  cfg: Pick<AppConfig, 'rateLimitWindowMs' | 'authRateLimitMaxRequests'>,
  authService: AuthService,
  requireAuth: RequestHandler,
): Router {
  const router = Router();
  const controller = createAuthController(authService);
  const authRateLimiter = createAuthRateLimiter(cfg);

  router.post(
    '/register',
    authRateLimiter,
    validateRequest({ body: registerBodySchema }),
    asyncHandler(controller.register),
  );

  router.post(
    '/login',
    authRateLimiter,
    validateRequest({ body: loginBodySchema }),
    asyncHandler(controller.login),
  );

  router.get('/me', requireAuth, controller.getCurrentUser);
  router.post('/logout', requireAuth, controller.logout);

  return router;
}
