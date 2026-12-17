
import 'dotenv/config';
import { app } from './app.js';
import { prisma } from './config/db.js';
import { logger } from './logging/logger.js';

const port = Number(process.env.PORT ?? 4000);

const server = app.listen(port, '0.0.0.0', () => {
  logger.info(
    {
      event: 'server.listening',
      port,
      host: '0.0.0.0',
    },
    `PELITA API listening on port ${port}`,
  );
});

async function shutdown(signal: string) {
  logger.info(
    {
      event: 'server.shutdown.started',
      signal,
    },
    `${signal} received; shutting down API`,
  );

  server.close(async (error) => {
    if (error) {
      logger.error(
        {
          event: 'server.shutdown.failed',
          errorName: error.name,
        },
        'HTTP server shutdown failed',
      );

      process.exitCode = 1;
    }

    try {
      await prisma.$disconnect();
      logger.info('Database connection closed');
    } catch (disconnectError) {
      logger.error(
        { error: disconnectError },
        'Database disconnect failed',
      );
      process.exitCode = 1;
    }

    process.exit();
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
