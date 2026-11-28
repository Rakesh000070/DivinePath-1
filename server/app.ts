import express, { type Express } from 'express';
import { config as defaultConfig, type AppConfig } from './config/env.ts';
import { apiNotFoundHandler, createErrorHandler } from './middleware/errorHandler.ts';
import { createRequestLogger } from './middleware/requestLogger.ts';
import {
  createApiRateLimiter,
  createCorsMiddleware,
  createHelmetMiddleware,
  rejectNoSqlOperators,
} from './middleware/security.ts';
import {
  EphemeralAuthItineraryStore,
  sharedEphemeralStore,
} from './repositories/memoryStore.ts';
import { createV1Router } from './routes/v1.routes.ts';
import type { WeatherProviderClient } from './services/weather.service.ts';
import type { StructuredAiProvider } from './utils/geminiClient.ts';

export interface CreateAppOptions {
  config?: AppConfig;
  store?: EphemeralAuthItineraryStore;
  aiProvider?: StructuredAiProvider;
  weatherClient?: WeatherProviderClient;
  attachApiNotFound?: boolean;
  attachErrorHandler?: boolean;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const cfg = options.config ?? defaultConfig;
  const store = options.store ?? sharedEphemeralStore;
  const attachApiNotFound = options.attachApiNotFound ?? true;
  const attachErrorHandler = options.attachErrorHandler ?? true;

  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers
  app.use(createHelmetMiddleware());

  // API-scoped middleware: request logging, strict CORS, body size limits, NoSQL operator filter, rate limiting
  const apiCors = createCorsMiddleware(cfg);
  const apiRateLimiter = createApiRateLimiter(cfg);

  app.use('/api', createRequestLogger(cfg));
  app.use('/api', apiCors);
  app.use('/api', express.json({ limit: cfg.requestBodyLimit }));
  app.use('/api', express.urlencoded({ extended: false, limit: cfg.requestBodyLimit }));
  app.use('/api', rejectNoSqlOperators);
  app.use('/api', apiRateLimiter);

  // Versioned API routes
  app.use('/api/v1', createV1Router(cfg, store, options.aiProvider, options.weatherClient));

  if (attachApiNotFound) {
    app.use('/api', apiNotFoundHandler);
  }

  if (attachErrorHandler) {
    app.use(createErrorHandler(cfg));
  }

  return app;
}
