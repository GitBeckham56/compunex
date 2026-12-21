import jwt from 'jsonwebtoken';
import { ErrorApp } from '../utils/ErrorApp.js';

/**
 * Exige un token válido en la cabecera:  Authorization: Bearer <token>
 * Si es válido, deja los datos del usuario en req.usuario.
 */
export function verificarToken(req, res, next) {
  const cabecera = req.headers.authorization ?? '';
  const [tipo, token] = cabecera.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return next(new ErrorApp(401, 'Debe iniciar sesión.'));
  }

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new ErrorApp(401, 'La sesión expiró o no es válida. Inicie sesión de nuevo.'));
  }
}

/**
 * Permite el paso solo a ciertos roles (SEC-02).
 * Ejemplo: router.get('/', verificarToken, permitirRoles('ADMIN'), ...)
 */
export function permitirRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario?.rol)) {
      return next(new ErrorApp(403, 'No tiene permiso para realizar esta acción.'));
    }
    next();
  };
}
