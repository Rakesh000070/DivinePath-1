import { Router, type RequestHandler } from 'express';
import type { AppConfig } from '../config/env.ts';
import { createItineraryController } from '../controllers/itinerary.controller.ts';
import { createAiGenerationRateLimiter } from '../middleware/security.ts';
import { validateRequest } from '../middleware/validateRequest.ts';
import type { ItineraryService } from '../services/itinerary.service.ts';
import type { ItineraryGeneratorService } from '../services/itineraryGenerator.service.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { generateItineraryBodySchema } from '../validators/generateItinerary.validator.ts';
import {
  createItineraryBodySchema,
  itineraryIdParamsSchema,
  updateItineraryBodySchema,
} from '../validators/itinerary.validator.ts';

export function createItineraryRouter(
  cfg: Pick<AppConfig, 'rateLimitWindowMs' | 'aiRateLimitMaxRequests' | 'logLevel'>,
  itineraryService: ItineraryService,
  itineraryGeneratorService: ItineraryGeneratorService,
  requireAuth: RequestHandler,
): Router {
  const router = Router();
  const controller = createItineraryController(
    itineraryService,
    itineraryGeneratorService,
    cfg.logLevel,
  );
  const aiRateLimiter = createAiGenerationRateLimiter(cfg);

  const logGenerateReceived: RequestHandler = (req, res, next) => {
    if (cfg.logLevel !== 'silent' && cfg.logLevel !== 'error' && cfg.logLevel !== 'warn') {
      const bodyObj = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      console.info(
        `[ai-itinerary] ${JSON.stringify({
          timestamp: new Date().toISOString(),
          stage: 'request_received',
          requestId: typeof res.locals.requestId === 'string' ? res.locals.requestId : undefined,
          hasBody: Boolean(req.body && typeof req.body === 'object'),
          timingMode: typeof bodyObj.timingMode === 'string' ? bodyObj.timingMode : null,
          fallbackMode: typeof bodyObj.fallbackMode === 'string' ? bodyObj.fallbackMode : 'ai-only',
        })}`,
      );
    }
    next();
  };

  /**
   * Stateless AI itinerary generation & deterministic budget calculation.
   * Rate-limited and strictly validated. Does NOT persist anything to the database;
   * saving generated itineraries happens exclusively via the authenticated CRUD endpoints below.
   */
  router.post(
    '/generate',
    logGenerateReceived,
    aiRateLimiter,
    validateRequest({ body: generateItineraryBodySchema }),
    asyncHandler(controller.generate),
  );

  /**
   * Stateless deterministic INR budget estimator (no AI call, no DB writes).
   */
  router.post(
    '/estimate-budget',
    validateRequest({ body: generateItineraryBodySchema }),
    asyncHandler(controller.estimateBudget),
  );

  // Every saved-trip persistence route requires valid JWT authentication
  router.use(requireAuth);

  router.get('/', asyncHandler(controller.listMine));

  router.post(
    '/',
    validateRequest({ body: createItineraryBodySchema }),
    asyncHandler(controller.create),
  );

  router.get(
    '/:id',
    validateRequest({ params: itineraryIdParamsSchema }),
    asyncHandler(controller.getById),
  );

  router.patch(
    '/:id',
    validateRequest({ params: itineraryIdParamsSchema, body: updateItineraryBodySchema }),
    asyncHandler(controller.update),
  );

  router.post(
    '/:id/duplicate',
    validateRequest({ params: itineraryIdParamsSchema }),
    asyncHandler(controller.duplicate),
  );

  router.delete(
    '/:id',
    validateRequest({ params: itineraryIdParamsSchema }),
    asyncHandler(controller.remove),
  );

  return router;
}
