import { Router } from 'express';
import type { AppConfig } from '../config/env.ts';
import { createExternalController } from '../controllers/external.controller.ts';
import { createExternalDataRateLimiter } from '../middleware/security.ts';
import { validateRequest } from '../middleware/validateRequest.ts';
import type { WeatherService } from '../services/weather.service.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import {
  weatherDestinationParamsSchema,
  weatherForecastQuerySchema,
} from '../validators/external.validator.ts';

export function createExternalRouter(cfg: AppConfig, weatherService: WeatherService): Router {
  const router = Router();
  const controller = createExternalController(weatherService);
  const externalRateLimiter = createExternalDataRateLimiter(cfg);

  router.get(
    '/weather/:slug',
    externalRateLimiter,
    validateRequest({
      params: weatherDestinationParamsSchema,
      query: weatherForecastQuerySchema,
    }),
    asyncHandler(controller.getDestinationWeather),
  );

  return router;
}
