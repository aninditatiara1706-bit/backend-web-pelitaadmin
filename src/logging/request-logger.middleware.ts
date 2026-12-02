import { randomUUID } from 'node:crypto';
import { Request, Response } from 'express';
import { pinoHttp } from 'pino-http';
import { logger } from './logger.js';

function safeRoute(req: Request) {
  const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
  return pathname.replace(/\/c[a-z0-9]{24}(?=\/|$)/gi, '/:id');
}

export const requestLogger = pinoHttp<Request, Response>({
  logger,
  genReqId: () => randomUUID(),
  customLogLevel: (_req, res, error) => {
    if (error || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  customProps: () => ({ event: 'http.request.completed' }),
  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      route: safeRoute(req),
      userId: req.user?.id,
      userRole: req.user?.role,
    }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});
