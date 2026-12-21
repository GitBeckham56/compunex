import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { consultar } from '../config/db.js';
import { ErrorApp } from '../utils/ErrorApp.js';
import { logger } from '../config/logger.js';

const MAX_INTENTOS = 5;

// Hash de relleno: se compara aunque el usuario no exista, para que la
// respuesta tarde lo mismo y no revele qué usuarios existen.
const HASH_DE_RELLENO = '$2b$10$ocEntoMTEAtHNZoF0Zb8T.lTPKv0Gc8WHls/Efhu8ZfnfmSwwMXbW';

const MENSAJE_INCORRECTO = 'Usuario o contraseña incorrectos.';

/**
 * Verifica usuario y contraseña. Si son correctos devuelve un token JWT.
 * Aplica el bloqueo tras 5 intentos fallidos seguidos (SEC-01).
 */
export async function iniciarSesion(username, password) {
  // 1. Buscar al usuario con los datos de su empleado
  const [usuario] = await consultar(
    `SELECT u.ID_USUARIO, u.USERNAME, u.CLAVE_HASH, u.ROL,
            u.INTENTOS_FALLIDOS, u.BLOQUEADO, u.ACTIVO,
            e.ID_EMPLEADO, e.NOMBRES, e.APELLIDOS
       FROM USUARIOS u
       JOIN EMPLEADOS e ON e.ID_EMPLEADO = u.ID_EMPLEADO
      WHERE u.USERNAME = ?`,
    [username]
  );

  // 2. Comparar la contraseña con el hash bcrypt (nunca se guarda la clave real)
  const claveCorrecta = await bcrypt.compare(password, usuario?.clave_hash ?? HASH_DE_RELLENO);

  if (!usuario) {
    logger.warn({ evento: 'login_fallido', usuario: username, motivo: 'no_existe' });
    throw new ErrorApp(401, MENSAJE_INCORRECTO);
  }
  if (!usuario.activo) {
    logger.warn({ evento: 'login_fallido', usuario: username, motivo: 'cuenta_inactiva' });
    throw new ErrorApp(403, 'La cuenta está desactivada. Contacte al administrador.');
  }
  if (usuario.bloqueado) {
    logger.warn({ evento: 'login_fallido', usuario: username, motivo: 'cuenta_bloqueada' });
    throw new ErrorApp(423, 'La cuenta está bloqueada por demasiados intentos fallidos. Contacte al administrador.');
  }

  // 3. Contraseña incorrecta: sumar un intento y bloquear al llegar a 5
  if (!claveCorrecta) {
    await consultar(
      `UPDATE USUARIOS
          SET INTENTOS_FALLIDOS = INTENTOS_FALLIDOS + 1,
              BLOQUEADO = CASE WHEN INTENTOS_FALLIDOS + 1 >= ? THEN TRUE ELSE FALSE END
        WHERE ID_USUARIO = ?`,
      [MAX_INTENTOS, usuario.id_usuario]
    );

    if (usuario.intentos_fallidos + 1 >= MAX_INTENTOS) {
      logger.warn({ evento: 'cuenta_bloqueada', usuario: username });
      throw new ErrorApp(423, 'La cuenta fue bloqueada por demasiados intentos fallidos. Contacte al administrador.');
    }
    logger.warn({ evento: 'login_fallido', usuario: username, motivo: 'clave_incorrecta', intento: usuario.intentos_fallidos + 1 });
    throw new ErrorApp(401, MENSAJE_INCORRECTO);
  }

  // 4. Login correcto: reiniciar intentos y guardar la fecha de acceso
  await consultar(
    `UPDATE USUARIOS
        SET INTENTOS_FALLIDOS = 0,
            ULTIMO_ACCESO = LOCALTIMESTAMP
      WHERE ID_USUARIO = ?`,
    [usuario.id_usuario]
  );

  // 5. Crear el token: un "pase" firmado que vence en JWT_EXPIRA (8 horas)
  const datos = {
    id: usuario.id_usuario,
    username: usuario.username,
    rol: usuario.rol,
    idEmpleado: usuario.id_empleado,
    nombre: `${usuario.nombres} ${usuario.apellidos}`,
  };

  const token = jwt.sign(datos, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRA || '8h',
  });

  logger.info({ evento: 'login_exitoso', usuario: username, rol: usuario.rol });
  return { token, usuario: datos };
}
