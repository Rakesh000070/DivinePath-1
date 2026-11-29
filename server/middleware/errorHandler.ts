import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import type { AppConfig } from '../config/env.ts';
import { AppError } from '../utils/AppError.ts';
import { sendError } from '../utils/apiResponse.ts';
import { redactSecretsForLog } from '../utils/sanitize.ts';

export function apiNotFoundHandler(req: Request, res: Response): void {
  sendError(
    res,
    404,
    'API_ROUTE_NOT_FOUND',
    `No API endpoint matches ${req.method} ${req.originalUrl}.`,
  );
}

export function createErrorHandler(
  cfg: Pick<AppConfig, 'isProduction' | 'logLevel'>,
): ErrorRequestHandler {
  return (err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) {
      return;
    }

    // 1. Operational AppError instances
    if (err instanceof AppError) {
      if (
        cfg.logLevel !== 'silent' &&
        req.originalUrl.startsWith('/api/v1/itineraries/generate')
      ) {
        const logPayload = {
          timestamp: new Date().toISOString(),
          stage: err.code === 'VALIDATION_ERROR' ? 'validation_failed' : 'request_failed',
          requestId: typeof res.locals.requestId === 'string' ? res.locals.requestId : undefined,
          httpStatus: err.statusCode,
          errorCode: err.code,
          detailFields: err.details?.map((d) => d.field).filter(Boolean) ?? [],
          message: redactSecretsForLog(err.message),
        };
        if (err.statusCode >= 500) {
          console.error(`[ai-itinerary] ${JSON.stringify(logPayload)}`);
        } else if (cfg.logLevel !== 'error') {
          console.warn(`[ai-itinerary] ${JSON.stringify(logPayload)}`);
        }
      }
      sendError(res, err.statusCode, err.code, err.message, err.details);
      return;
    }

    // 2. Zod validation errors
    if (err instanceof ZodError) {
      const details = err.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        message: issue.message,
      }));
      sendError(res, 400, 'VALIDATION_ERROR', 'Request validation failed.', details);
      return;
    }

    // 3. Express body-parser size limit / malformed JSON errors
    if (err && typeof err === 'object') {
      const bodyErr = err as { type?: string; status?: number; code?: number; keyValue?: Record<string, unknown> };

      if (bodyErr.type === 'entity.too.large' || bodyErr.status === 413) {
        sendError(
          res,
          413,
          'PAYLOAD_TOO_LARGE',
          'Request body exceeds the maximum permitted payload size.',
        );
        return;
      }

      if (err instanceof SyntaxError && bodyErr.status === 400) {
        sendError(res, 400, 'INVALID_JSON', 'Request body contains malformed JSON.');
        return;
      }

      // MongoDB duplicate key error
      if (bodyErr.code === 11000) {
        const fields = bodyErr.keyValue ? Object.keys(bodyErr.keyValue).join(', ') : 'field';
        sendError(res, 409, 'DUPLICATE_RESOURCE', `A record with that ${fields} already exists.`);
        return;
      }
    }

    // 4. Mongoose validation & cast errors
    if (err instanceof mongoose.Error.ValidationError) {
      const details = Object.values(err.errors).map((item) => ({
        field: item.path,
        message: item.message,
      }));
      sendError(res, 400, 'DATABASE_VALIDATION_ERROR', 'Data validation failed.', details);
      return;
    }

    if (err instanceof mongoose.Error.CastError) {
      sendError(
        res,
        400,
        'INVALID_IDENTIFIER',
        `Invalid value provided for "${err.path}".`,
      );
      return;
    }

    // 5. Unexpected errors (never leak stack traces in production)
    if (cfg.logLevel !== 'silent') {
      console.error('[server-error]', err);
    }

    const message = cfg.isProduction
      ? 'An unexpected server error occurred. Please try again later.'
      : err instanceof Error
        ? err.message
        : 'An unexpected server error occurred.';

    sendError(res, 500, 'INTERNAL_SERVER_ERROR', message);
  };
}
