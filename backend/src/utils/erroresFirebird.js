import { ErrorApp } from './ErrorApp.js';
import { logger } from '../config/logger.js';

/*
 * Convierte los errores técnicos de Firebird en mensajes claros (FUN-02).
 * Ejemplo: 'violation of ... "UQ_CLIENTES_DOCUMENTO"'  →  'Ya existe un cliente con ese documento.'
 */

// Códigos de error de Firebird (gdscode)
const CODIGOS = {
  EXCEPCION: [335544517, 335544848], // EXCEPTION lanzada en un procedimiento
  UNICO: [335544665],                // PRIMARY KEY o UNIQUE repetido
  CLAVE_FORANEA: [335544466],        // FOREIGN KEY
  CHECK: [335544558],                // restricción CHECK
  DOMINIO: [335544347],              // regla de un dominio (D_DINERO, D_STOCK...)
  CONFLICTO: [335544336],            // dos usuarios cambiando la misma fila
  SIN_PERMISO: [335544352],          // el rol no tiene permiso
};

// Mensaje amigable para cada restricción de la base
const MENSAJES = {
  UQ_CLIENTES_DOCUMENTO: 'Ya existe un cliente con ese documento.',
  UQ_PRODUCTOS_SKU: 'Ya existe un producto con ese SKU.',
  UQ_CATEGORIAS_NOMBRE: 'Ya existe una categoría con ese nombre.',
  UQ_MARCAS_NOMBRE: 'Ya existe una marca con ese nombre.',
  UQ_PROVEEDORES_RUC: 'Ya existe un proveedor con ese RUC.',
  UQ_EMPLEADOS_DNI: 'Ya existe un empleado con ese DNI.',
  UQ_EMPLEADOS_EMAIL: 'Ya existe un empleado con ese correo.',
  UQ_USUARIOS_USERNAME: 'Ese nombre de usuario ya está en uso.',
  UQ_COMPRAS_DOCUMENTO: 'Ese documento de ese proveedor ya fue registrado.',
  CHK_CLIENTES_TIPO_DOC: 'El tipo de documento debe ser DNI o RUC.',
  CHK_CLIENTES_NUM_DOC: 'El DNI debe tener 8 dígitos y el RUC 11 dígitos (empezando con 10 o 20).',
  CHK_PRODUCTOS_PRECIOS: 'El precio de venta no puede ser menor que el costo del producto.',
  CHK_PRODUCTOS_GARANTIA: 'La garantía debe estar entre 0 y 60 meses.',
  CHK_EMPLEADOS_DNI: 'El DNI debe tener 8 dígitos.',
  FK_PRODUCTOS_CATEGORIAS: 'La categoría indicada no existe.',
  FK_PRODUCTOS_MARCAS: 'La marca indicada no existe.',
  FK_VENTAS_CLIENTES: 'El cliente indicado no existe o tiene ventas asociadas.',
  FK_VENTAS_METODOS_PAGO: 'El método de pago indicado no existe.',
  FK_COMPRAS_PROVEEDORES: 'El proveedor indicado no existe.',
};

function tieneCodigo(err, lista) {
  return lista.includes(err?.gdscode);
}

/** Saca el texto de una EXCEPTION: "...E_STOCK_INSUFICIENTE, Stock insuficiente... At procedure..." */
function textoDeExcepcion(mensaje) {
  const m = String(mensaje).match(
    /E_[A-Z0-9_]+[\s,\-]+([\s\S]*?)(?:[\s,\-]+At (?:procedure|trigger|block)\b|$)/
  );
  return m?.[1]?.trim() || null;
}

/** Busca el nombre de una restricción (UQ_..., CHK_..., FK_...) dentro del mensaje. */
function nombreRestriccion(mensaje) {
  const nombres = String(mensaje).match(/\b(?:UQ|CHK|FK|PK)_[A-Z0-9_]+\b/g) ?? [];
  return nombres.find((n) => MENSAJES[n]) ?? null;
}

/**
 * Devuelve un ErrorApp con un mensaje claro, o null si el error
 * no es de Firebird (entonces se trata como error inesperado).
 */
export function traducirErrorFirebird(err) {
  if (!err || typeof err.message !== 'string') return null;
  const mensaje = err.message;

  if (tieneCodigo(err, CODIGOS.EXCEPCION) || /\bE_[A-Z0-9_]+\b/.test(mensaje)) {
    return new ErrorApp(400, textoDeExcepcion(mensaje) ?? 'La operación no cumple las reglas del negocio.');
  }

  const restriccion = nombreRestriccion(mensaje);

  if (tieneCodigo(err, CODIGOS.UNICO) || /UNIQUE KEY/i.test(mensaje)) {
    return new ErrorApp(409, MENSAJES[restriccion] ?? 'Ya existe un registro con esos datos.');
  }
  if (tieneCodigo(err, CODIGOS.CLAVE_FORANEA) || /FOREIGN KEY/i.test(mensaje)) {
    return new ErrorApp(409, MENSAJES[restriccion] ?? 'El registro está relacionado con otros datos.');
  }
  if (tieneCodigo(err, CODIGOS.CHECK) || /CHECK constraint/i.test(mensaje)) {
    return new ErrorApp(400, MENSAJES[restriccion] ?? 'Los datos no cumplen las reglas de la base de datos.');
  }
  if (tieneCodigo(err, CODIGOS.DOMINIO) || /validation error for column/i.test(mensaje)) {
    const columna = mensaje.match(/"\w+"\."(\w+)"/)?.[1];
    return new ErrorApp(400, columna ? `El valor de ${columna} no es válido.` : 'Uno de los valores no es válido.');
  }
  if (tieneCodigo(err, CODIGOS.CONFLICTO) || /update conflicts|deadlock/i.test(mensaje)) {
    return new ErrorApp(409, 'Otro usuario está modificando estos datos. Intente de nuevo.');
  }
  if (tieneCodigo(err, CODIGOS.SIN_PERMISO) || /no permission/i.test(mensaje)) {
    logger.error({ err }, 'Firebird rechazó la operación por falta de permisos');
    return new ErrorApp(403, 'La base de datos no permite esta operación.');
  }
  return null;
}
