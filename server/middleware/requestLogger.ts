import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AppConfig } from '../config/env.ts';
import { normalizeRequestId } from '../utils/sanitize.ts';

export function createRequestLogger(cfg: Pick<AppConfig, 'logLevel'>): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const requestId = normalizeRequestId(req.headers['x-request-id']);
    res.locals.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const startTime = process.hrtime.bigint();

    res.on('finish', () => {
      if (cfg.logLevel === 'silent') return;

      const durationMs = Number(process.hrtime.bigint() - startTime) / 1_000_000;
      const status = res.statusCode;

      if (cfg.logLevel === 'error' && status < 500) return;
      if (cfg.logLevel === 'warn' && status < 400) return;

      const entry = {
        timestamp: new Date().toISOString(),
        requestId,
        method: req.method,
        path: req.baseUrl + req.path,
        status,
        durationMs: Number(durationMs.toFixed(1)),
      };

      const line = `[http] ${JSON.stringify(entry)}`;
      if (status >= 500) {
        console.error(line);
      } else if (status >= 400) {
        console.warn(line);
      } else {
        console.info(line);
      }
    });

    next();
  };
}
