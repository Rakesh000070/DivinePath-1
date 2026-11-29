import cors from 'cors';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import type { AppConfig } from '../config/env.ts';
import { AppError, BadRequestError } from '../utils/AppError.ts';
import { sendError } from '../utils/apiResponse.ts';
import { containsMongoOperatorKey } from '../utils/sanitize.ts';

/**
 * Security headers via Helmet, configured so the AI Studio preview iframe and
 * Vite dev/SPA assets continue functioning smoothly alongside strict defaults.
 */
export function createHelmetMiddleware(): RequestHandler {
  return helmet({
    frameguard: false,
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
}

/**
 * Explicit CORS allowlist (never wildcard with credentials).
 * Allows same-origin requests (whether without an Origin header or when Origin matches
 * the request's own Host / X-Forwarded-Host), configured APP_URL / CORS_ORIGINS, and local dev origins.
 */
export function createCorsMiddleware(cfg: Pick<AppConfig, 'corsAllowedOrigins'>): RequestHandler {
  const allowed = new Set(cfg.corsAllowedOrigins);

  return cors((req, callback) => {
    const origin = req.header('origin');
    const forwardedHost = req.header('x-forwarded-host')?.split(',')[0]?.trim();
    const requestHost = forwardedHost || req.get('host');
    const forwardedProto = req.header('x-forwarded-proto')?.split(',')[0]?.trim();
    const requestProto = forwardedProto || req.protocol || 'http';
    const selfOrigin = requestHost ? `${requestProto}://${requestHost}` : null;

    const isSameOrigin =
      Boolean(origin && selfOrigin && origin.toLowerCase() === selfOrigin.toLowerCase()) ||
      Boolean(origin && requestHost && (origin === `https://${requestHost}` || origin === `http://${requestHost}`));

    if (!origin || isSameOrigin || allowed.has(origin)) {
      callback(null, {
        origin: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Requested-With'],
        exposedHeaders: ['X-Request-Id', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
        credentials: false,
        maxAge: 600,
      });
      return;
    }

    callback(new AppError('Origin is not permitted by CORS policy.', 403, 'CORS_ORIGIN_DENIED'));
  });
}

/**
 * Rejects nested `$` or `.` keys in untrusted query/body payloads as
 * defense-in-depth against MongoDB operator injection.
 */
export function rejectNoSqlOperators(req: Request, _res: Response, next: NextFunction): void {
  if (
    containsMongoOperatorKey(req.body) ||
    containsMongoOperatorKey(req.query) ||
    containsMongoOperatorKey(req.params)
  ) {
    next(new BadRequestError('Request contains prohibited operator characters.'));
    return;
  }
  next();
}

/**
 * Rate limiting for `/api/*` endpoints with standard draft-7 headers and
 * consistent JSON error envelopes.
 */
export function createApiRateLimiter(
  cfg: Pick<AppConfig, 'rateLimitWindowMs' | 'rateLimitMaxRequests'>,
): RequestHandler {
  return rateLimit({
    windowMs: cfg.rateLimitWindowMs,
    limit: cfg.rateLimitMaxRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(_req, res) {
      sendError(
        res,
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many API requests from this client. Please wait a moment and try again.',
      );
    },
  });
}

export function createAuthRateLimiter(
  cfg: Pick<AppConfig, 'rateLimitWindowMs' | 'authRateLimitMaxRequests'>,
): RequestHandler {
  return rateLimit({
    windowMs: cfg.rateLimitWindowMs,
    limit: cfg.authRateLimitMaxRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(_req, res) {
      sendError(
        res,
        429,
        'AUTH_RATE_LIMIT_EXCEEDED',
        'Too many authentication attempts. Please wait a few minutes and try again.',
      );
    },
  });
}

export function createAiGenerationRateLimiter(
  cfg: Pick<AppConfig, 'rateLimitWindowMs' | 'aiRateLimitMaxRequests'>,
): RequestHandler {
  return rateLimit({
    windowMs: cfg.rateLimitWindowMs,
    limit: cfg.aiRateLimitMaxRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(_req, res) {
      sendError(
        res,
        429,
        'AI_RATE_LIMIT_EXCEEDED',
        'Too many itinerary generation requests. Please wait a few minutes before generating another itinerary.',
      );
    },
  });
}

export function createExternalDataRateLimiter(
  cfg: Pick<AppConfig, 'rateLimitWindowMs' | 'externalApiRateLimitMaxRequests'>,
): RequestHandler {
  return rateLimit({
    windowMs: cfg.rateLimitWindowMs,
    limit: cfg.externalApiRateLimitMaxRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler(_req, res) {
      sendError(
        res,
        429,
        'EXTERNAL_RATE_LIMIT_EXCEEDED',
        'Too many live weather or external data requests. Please wait a moment and try again.',
      );
    },
  });
}
