import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  base: {
    service: 'pelita-backend',
    environment: process.env.NODE_ENV ?? 'development',
  },
  redact: {
    paths: [
      'password',
      'passwordHash',
      'token',
      'authorization',
      'cookie',
      'set-cookie',
      '*.password',
      '*.passwordHash',
      '*.token',
      '*.authorization',
      '*.cookie',
      '*.set-cookie',
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers.set-cookie',
    ],
    censor: '[REDACTED]',
  },
});
