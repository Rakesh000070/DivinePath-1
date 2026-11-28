import type { Request, Response } from 'express';
import { databaseManager } from '../config/database.ts';
import type { AppConfig } from '../config/env.ts';
import { sendSuccess } from '../utils/apiResponse.ts';

export function createHealthController(cfg: Pick<AppConfig, 'nodeEnv' | 'allowSeedFallback'>) {
  return {
    getLiveness(_req: Request, res: Response): void {
      sendSuccess(res, {
        status: 'ok',
        service: 'odisha-explorer-api',
        apiVersion: 'v1',
        environment: cfg.nodeEnv,
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      });
    },

    getReadiness(_req: Request, res: Response): void {
      const db = databaseManager.getHealth();
      const isReady = db.status === 'connected';

      sendSuccess(
        res,
        {
          status: isReady ? 'ready' : 'degraded',
          service: 'odisha-explorer-api',
          apiVersion: 'v1',
          database: {
            status: db.status,
            configured: db.configured,
            dbName: db.dbName,
            lastConnectedAt: db.lastConnectedAt,
            lastError: db.lastError,
          },
          destinationFallbackEnabled: cfg.allowSeedFallback,
          timestamp: new Date().toISOString(),
        },
        { statusCode: isReady ? 200 : 503 },
      );
    },
  };
}
