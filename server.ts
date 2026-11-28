import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createApp } from './server/app.ts';
import { databaseManager } from './server/config/database.ts';
import { config } from './server/config/env.ts';
import { apiNotFoundHandler, createErrorHandler } from './server/middleware/errorHandler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer(): Promise<void> {
  // Attempt MongoDB connection when MONGODB_URI is configured; boot cleanly either way
  await databaseManager.connect(config);

  const app = createApp({
    config,
    attachApiNotFound: true,
    attachErrorHandler: false,
  });

  if (!config.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');

    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
          apiNotFoundHandler(req, res);
          return;
        }
        if (fs.existsSync(indexHtml)) {
          res.sendFile(indexHtml);
          return;
        }
        next();
      });
    }
  }

  // Final centralized error handler
  app.use(createErrorHandler(config));

  const server = app.listen(config.port, '0.0.0.0', () => {
    const dbHealth = databaseManager.getHealth();
    console.info(
      `[server] Odisha Explorer AI running on http://0.0.0.0:${config.port} (env=${config.nodeEnv}, db=${dbHealth.status})`,
    );
  });

  async function shutdown(signal: string): Promise<void> {
    console.info(`[server] Received ${signal}. Closing server gracefully...`);
    server.close(async () => {
      await databaseManager.disconnect();
      process.exit(0);
    });
  }

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
