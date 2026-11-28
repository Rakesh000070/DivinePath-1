import type { Response } from 'express';
import type { ErrorDetail } from './AppError.ts';

export interface ApiSuccessEnvelope<T, M extends Record<string, unknown> = Record<string, unknown>> {
  success: true;
  data: T;
  meta?: M;
  requestId?: string;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ErrorDetail[];
  };
  requestId?: string;
}

export function sendSuccess<T, M extends Record<string, unknown> = Record<string, unknown>>(
  res: Response,
  data: T,
  options?: { statusCode?: number; meta?: M },
): Response<ApiSuccessEnvelope<T, M>> {
  const statusCode = options?.statusCode ?? 200;
  const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : undefined;

  const payload: ApiSuccessEnvelope<T, M> = {
    success: true,
    data,
    ...(options?.meta ? { meta: options.meta } : {}),
    ...(requestId ? { requestId } : {}),
  };

  return res.status(statusCode).json(payload);
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: ErrorDetail[],
): Response<ApiErrorEnvelope> {
  const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : undefined;

  const payload: ApiErrorEnvelope = {
    success: false,
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
    },
    ...(requestId ? { requestId } : {}),
  };

  return res.status(statusCode).json(payload);
}
