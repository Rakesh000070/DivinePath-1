import { Router } from 'express';
import type { AppConfig } from '../config/env.ts';
import { createDestinationController } from '../controllers/destination.controller.ts';
import { validateRequest } from '../middleware/validateRequest.ts';
import { DestinationService } from '../services/destination.service.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import {
  destinationSlugParamsSchema,
  listDestinationsQuerySchema,
} from '../validators/destination.validator.ts';

export function createDestinationRouter(cfg: Pick<AppConfig, 'allowSeedFallback'>): Router {
  const router = Router();
  const service = new DestinationService(cfg);
  const controller = createDestinationController(service);

  router.get(
    '/',
    validateRequest({ query: listDestinationsQuerySchema }),
    asyncHandler(controller.listDestinations),
  );

  router.get(
    '/:slug',
    validateRequest({ params: destinationSlugParamsSchema }),
    asyncHandler(controller.getDestinationBySlug),
  );

  return router;
}
