import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

/**
 * Cabeceras de seguridad HTTP (SEC-02): protegen contra XSS, clickjacking,
 * detección de tipo de contenido, etc. También oculta que usamos Express.
 */
export const cabecerasSeguridad = helmet();

/** Límite general: máximo 300 peticiones por minuto desde una misma IP. */
export const limiteGeneral = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { mensaje: 'Demasiadas peticiones. Espere un momento e intente de nuevo.' },
});

/**
 * Límite del login (SEC-01): máximo 10 intentos FALLIDOS cada 15 minutos por IP.
 * Complementa el bloqueo por usuario (5 intentos): este frena a quien prueba
 * contraseñas con muchos usuarios distintos desde el mismo equipo.
 */
export const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true, // los logins correctos no cuentan
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos de inicio de sesión desde este equipo. Intente de nuevo en 15 minutos.' },
});
