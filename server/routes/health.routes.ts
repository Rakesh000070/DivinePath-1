import { Router } from 'express';
import type { AppConfig } from '../config/env.ts';
import { createHealthController } from '../controllers/health.controller.ts';

export function createHealthRouter(cfg: Pick<AppConfig, 'nodeEnv' | 'allowSeedFallback'>): Router {
  const router = Router();
  const controller = createHealthController(cfg);

  router.get('/health', controller.getLiveness);
  router.get('/ready', controller.getReadiness);

  return router;
}
