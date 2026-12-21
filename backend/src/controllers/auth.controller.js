import { iniciarSesion } from '../services/auth.service.js';
import { ErrorApp } from '../utils/ErrorApp.js';

// POST /api/auth/login   Cuerpo: { "username": "...", "password": "..." }
export async function login(req, res, next) {
  try {
    // Validación en el servidor (FUN-02): nunca confiar solo en la página
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!username || !password) {
      throw new ErrorApp(400, 'Ingrese usuario y contraseña.');
    }
    if (username.length > 30 || password.length > 100) {
      throw new ErrorApp(400, 'Los datos enviados son demasiado largos.');
    }

    const resultado = await iniciarSesion(username, password);
    res.json(resultado);
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/perfil   Devuelve los datos del usuario que inició sesión
export function perfil(req, res) {
  res.json({ usuario: req.usuario });
}
