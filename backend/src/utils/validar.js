import { ErrorApp } from './ErrorApp.js';

/*
 * Validaciones en el servidor (FUN-02): aunque la página ya valide,
 * el backend vuelve a revisar todo, porque una petición se puede
 * enviar sin pasar por la página.
 */

function vacio(valor) {
  return valor === undefined || valor === null || String(valor).trim() === '';
}

/** Texto: recorta espacios y controla largo mínimo y máximo. */
export function texto(valor, campo, { requerido = true, min = 1, max = 255 } = {}) {
  if (vacio(valor)) {
    if (requerido) throw new ErrorApp(400, `El campo "${campo}" es obligatorio.`);
    return null;
  }
  const t = String(valor).trim();
  if (t.length < min) throw new ErrorApp(400, `El campo "${campo}" debe tener al menos ${min} caracteres.`);
  if (t.length > max) throw new ErrorApp(400, `El campo "${campo}" no puede tener más de ${max} caracteres.`);
  return t;
}

/** Número entero dentro de un rango. */
export function entero(valor, campo, { requerido = true, min = 1, max = 2147483647 } = {}) {
  if (vacio(valor)) {
    if (requerido) throw new ErrorApp(400, `El campo "${campo}" es obligatorio.`);
    return null;
  }
  const n = Number(valor);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ErrorApp(400, `El campo "${campo}" debe ser un número entero entre ${min} y ${max}.`);
  }
  return n;
}

/** Dinero: número con hasta 2 decimales, no negativo. */
export function dinero(valor, campo, { requerido = true, min = 0 } = {}) {
  if (vacio(valor)) {
    if (requerido) throw new ErrorApp(400, `El campo "${campo}" es obligatorio.`);
    return null;
  }
  const n = Number(valor);
  if (!Number.isFinite(n) || n < min || n > 9999999999.99) {
    throw new ErrorApp(400, `El campo "${campo}" debe ser un monto válido mayor o igual a ${min}.`);
  }
  return Math.round(n * 100) / 100;
}

/** Uno de varios valores permitidos. */
export function opcion(valor, campo, permitidos) {
  const t = String(valor ?? '').trim().toUpperCase();
  if (!permitidos.includes(t)) {
    throw new ErrorApp(400, `El campo "${campo}" debe ser: ${permitidos.join(' o ')}.`);
  }
  return t;
}

/** Verdadero o falso (acepta true/false, 1/0, "true"/"false"). */
export function booleano(valor, campo, { requerido = false } = {}) {
  if (vacio(valor)) {
    if (requerido) throw new ErrorApp(400, `El campo "${campo}" es obligatorio.`);
    return null;
  }
  if (valor === true || valor === 1 || valor === '1' || valor === 'true') return true;
  if (valor === false || valor === 0 || valor === '0' || valor === 'false') return false;
  throw new ErrorApp(400, `El campo "${campo}" debe ser verdadero o falso.`);
}

/** Lista no vacía (por ejemplo, los productos de una venta). */
export function lista(valor, campo, { max = 100 } = {}) {
  if (!Array.isArray(valor) || valor.length === 0) {
    throw new ErrorApp(400, `Debe incluir al menos un elemento en "${campo}".`);
  }
  if (valor.length > max) {
    throw new ErrorApp(400, `"${campo}" no puede tener más de ${max} elementos.`);
  }
  return valor;
}
