import { consultar } from '../config/db.js';

// Listas cortas para llenar los desplegables de la página

export function listarCategorias() {
  return consultar(`
    SELECT ID_CATEGORIA, NOMBRE, DESCRIPCION
      FROM CATEGORIAS
     WHERE ACTIVO = TRUE
     ORDER BY NOMBRE`);
}

export function listarMarcas() {
  return consultar(`
    SELECT ID_MARCA, NOMBRE
      FROM MARCAS
     WHERE ACTIVO = TRUE
     ORDER BY NOMBRE`);
}

export function listarMetodosPago() {
  return consultar(`
    SELECT ID_METODO_PAGO, NOMBRE
      FROM METODOS_PAGO
     WHERE ACTIVO = TRUE
     ORDER BY ID_METODO_PAGO`);
}

export function listarProveedores() {
  return consultar(`
    SELECT ID_PROVEEDOR, RUC, RAZON_SOCIAL, CONTACTO, TELEFONO, EMAIL
      FROM PROVEEDORES
     WHERE ACTIVO = TRUE
     ORDER BY RAZON_SOCIAL`);
}
