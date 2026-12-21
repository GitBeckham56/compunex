import jwt from 'jsonwebtoken';

const EMPLEADOS = { ADMIN: 1, VENDEDOR: 2, ALMACEN: 3 };

/** Crea un token válido para un rol, como lo haría el login. */
export function tokenDe(rol, opciones = {}) {
  return jwt.sign(
    { id: EMPLEADOS[rol], username: rol.toLowerCase(), rol, idEmpleado: EMPLEADOS[rol], nombre: `Usuario ${rol}` },
    process.env.JWT_SECRET,
    { expiresIn: '1h', ...opciones }
  );
}

/** Cabecera Authorization lista para usar. */
export const comoRol = (rol) => ({ Authorization: `Bearer ${tokenDe(rol)}` });
