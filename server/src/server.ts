import { createApp } from './app.js';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  const { app } = await createApp();

  app.listen(config.port, () => {
    logger.info('NutriLens Backend Server running', {
      backendUrl: `http://localhost:${config.port}`,
      apiBase: `http://localhost:${config.port}/api`,
      frontendUrl: config.clientUrl,
      foodServiceMode: config.foodServiceMode,
    });
    console.log(`\n  NutriLens API:      http://localhost:${config.port}/api`);
    console.log(`  NutriLens Frontend: ${config.clientUrl}`);
    console.log(`  Food Service Mode:  ${config.foodServiceMode.toUpperCase()}\n`);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start NutriLens server', {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
