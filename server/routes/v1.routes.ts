import { Router } from 'express';
import type { AppConfig } from '../config/env.ts';
import { createRequireAuthMiddleware } from '../middleware/auth.ts';
import {
  EphemeralAuthItineraryStore,
  sharedEphemeralStore,
} from '../repositories/memoryStore.ts';
import { AuthService } from '../services/auth.service.ts';
import { DestinationService } from '../services/destination.service.ts';
import { ItineraryService } from '../services/itinerary.service.ts';
import { ItineraryGeneratorService } from '../services/itineraryGenerator.service.ts';
import {
  WeatherService,
  createWeatherClientFromConfig,
  type WeatherProviderClient,
} from '../services/weather.service.ts';
import { sendSuccess } from '../utils/apiResponse.ts';
import {
  GeminiStructuredProvider,
  type StructuredAiProvider,
} from '../utils/geminiClient.ts';
import { createAuthRouter } from './auth.routes.ts';
import { createDestinationRouter } from './destination.routes.ts';
import { createExternalRouter } from './external.routes.ts';
import { createHealthRouter } from './health.routes.ts';
import { createItineraryRouter } from './itinerary.routes.ts';

export function createV1Router(
  cfg: AppConfig,
  store: EphemeralAuthItineraryStore = sharedEphemeralStore,
  aiProvider?: StructuredAiProvider,
  weatherClient?: WeatherProviderClient,
): Router {
  const router = Router();
  const authService = new AuthService(cfg, store);
  const destinationService = new DestinationService(cfg);
  const itineraryService = new ItineraryService(cfg, store);
  const resolvedAiProvider = aiProvider ?? new GeminiStructuredProvider(cfg);
  const itineraryGeneratorService = new ItineraryGeneratorService(
    destinationService,
    resolvedAiProvider,
    cfg.logLevel,
  );
  const resolvedWeatherClient = weatherClient ?? createWeatherClientFromConfig(cfg);
  const weatherService = new WeatherService(
    destinationService,
    resolvedWeatherClient,
    cfg.externalApiTimeoutMs,
  );
  const requireAuth = createRequireAuthMiddleware(cfg, authService);

  router.get('/', (_req, res) => {
    sendSuccess(res, {
      name: 'Odisha Explorer AI API',
      version: 'v1',
      endpoints: {
        health: '/api/v1/health',
        ready: '/api/v1/ready',
        destinations: '/api/v1/destinations',
        destinationDetail: '/api/v1/destinations/:slug',
        authRegister: '/api/v1/auth/register',
        authLogin: '/api/v1/auth/login',
        authMe: '/api/v1/auth/me',
        itineraries: '/api/v1/itineraries',
        itinerariesGenerate: '/api/v1/itineraries/generate',
        itinerariesEstimateBudget: '/api/v1/itineraries/estimate-budget',
        destinationWeather: '/api/v1/external/weather/:slug',
      },
    });
  });

  // Public routes (health, destination discovery & live weather lookup)
  router.use('/', createHealthRouter(cfg));
  router.use('/destinations', createDestinationRouter(cfg));
  router.use('/external', createExternalRouter(cfg, weatherService));

  // Authentication & itinerary routes (POST /generate is stateless; CRUD requires JWT)
  router.use('/auth', createAuthRouter(cfg, authService, requireAuth));
  router.use(
    '/itineraries',
    createItineraryRouter(cfg, itineraryService, itineraryGeneratorService, requireAuth),
  );

  return router;
}
