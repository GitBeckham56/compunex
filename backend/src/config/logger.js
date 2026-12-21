import pino from 'pino';

/**
 * Logs estructurados en formato JSON (FUN-04).
 * Cada línea es un objeto con fecha, nivel y datos, fácil de buscar o analizar.
 * Las contraseñas y los tokens NUNCA se escriben en el log (se reemplazan por [OCULTO]).
 */
export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: { app: 'compunex-backend' },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['req.headers.authorization', 'req.body.password', 'password', 'token'],
    censor: '[OCULTO]',
  },
});
