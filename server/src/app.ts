import cors from 'cors';
import express, { type Express } from 'express';
import { config } from './config/env.js';
import { createAppContainer, type AppContainer } from './container.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/apiRouter.js';

export interface CreatedApp {
  app: Express;
  container: AppContainer;
}

export async function createApp(options?: {
  storeDir?: string;
  dbFileName?: string;
}): Promise<CreatedApp> {
  const container = createAppContainer(options);
  await container.store.init();

  const app = express();

  const allowedOrigins = new Set([
    config.clientUrl,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.has(origin) ||
          origin.endsWith('.trycloudflare.com') ||
          origin.endsWith('.lhr.life') ||
          origin.endsWith('.localhost.run') ||
          origin.endsWith('.pinggy.link') ||
          origin.endsWith('.pinggy.io') ||
          origin.endsWith('.loca.lt')
        ) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createApiRouter(container));

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Requested API route was not found.',
      },
      meta: { timestamp: new Date().toISOString() },
    });
  });

  app.use(errorHandler);

  return { app, container };
}
