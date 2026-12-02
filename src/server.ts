import 'dotenv/config';
import { app } from './app.js';
import { prisma } from './config/db.js';
import { logger } from './logging/logger.js';

const port = Number(process.env.PORT ?? 4000);
const server = app.listen(port, () => logger.info({ event: 'server.listening', port }, `PELITA API listening on http://localhost:${port}`));

async function shutdown(signal: string) {
  logger.info({ event: 'server.shutdown.started', signal }, `${signal} received; shutting down API`);
  server.close(async (error) => {
    if (error) {
      logger.error({ event: 'server.shutdown.failed', errorName: error.name }, 'HTTP server shutdown failed');
      process.exitCode = 1;
    }
    await prisma.$disconnect();
    process.exit();
  });
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
