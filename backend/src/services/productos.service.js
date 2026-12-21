import { consultar, primeraFila } from '../config/db.js';
import { ErrorApp } from '../utils/ErrorApp.js';

const COLUMNAS = `
  p.ID_PRODUCTO, p.SKU, p.NOMBRE, p.DESCRIPCION,
  p.ID_CATEGORIA, c.NOMBRE AS CATEGORIA,
  p.ID_MARCA, m.NOMBRE AS MARCA,
  p.PRECIO_COMPRA, p.PRECIO_VENTA, p.STOCK, p.STOCK_MINIMO,
  p.GARANTIA_MESES, p.ACTIVO`;

const DESDE = `
  FROM PRODUCTOS p
  JOIN CATEGORIAS c ON c.ID_CATEGORIA = p.ID_CATEGORIA
  JOIN MARCAS     m ON m.ID_MARCA     = p.ID_MARCA`;

/**
 * Lista productos cuyo NOMBRE o SKU empieza con el texto buscado.
 * Usa los índices IDX_PRODUCTOS_NOMBRE (UPPER(NOMBRE)) y UQ_PRODUCTOS_SKU.
 */
export function listarProductos(busqueda = '', { incluirInactivos = false } = {}) {
  const filtroActivo = incluirInactivos ? '' : 'AND p.ACTIVO = TRUE';
  return consultar(
    `SELECT ${COLUMNAS} ${DESDE}
      WHERE (UPPER(p.NOMBRE) STARTING WITH ? OR p.SKU STARTING WITH ?) ${filtroActivo}
      ORDER BY p.NOMBRE`,
    [busqueda, busqueda]
  );
}

export async function obtenerProducto(id) {
  const [producto] = await consultar(`SELECT ${COLUMNAS} ${DESDE} WHERE p.ID_PRODUCTO = ?`, [id]);
  if (!producto) throw new ErrorApp(404, 'El producto no existe.');
  return producto;
}

/** Crea un producto. El stock empieza en 0 (trigger) y solo sube con compras. */
export async function crearProducto(d, usuarioApp) {
  const fila = primeraFila(
    await consultar(
      `INSERT INTO PRODUCTOS (SKU, NOMBRE, DESCRIPCION, ID_CATEGORIA, ID_MARCA,
                              PRECIO_VENTA, STOCK_MINIMO, GARANTIA_MESES)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING ID_PRODUCTO`,
      [d.sku, d.nombre, d.descripcion, d.idCategoria, d.idMarca,
       d.precioVenta, d.stockMinimo, d.garantiaMeses],
      usuarioApp
    )
  );
  return obtenerProducto(fila.id_producto);
}

/** Edita un producto. STOCK y PRECIO_COMPRA no se pueden cambiar aquí. */
export async function actualizarProducto(id, d, usuarioApp) {
  const actual = await obtenerProducto(id);

  await consultar(
    `UPDATE PRODUCTOS
        SET SKU = ?, NOMBRE = ?, DESCRIPCION = ?, ID_CATEGORIA = ?, ID_MARCA = ?,
            PRECIO_VENTA = ?, STOCK_MINIMO = ?, GARANTIA_MESES = ?, ACTIVO = (? = 1)
      WHERE ID_PRODUCTO = ?`,
    [
      d.sku ?? actual.sku,
      d.nombre ?? actual.nombre,
      d.descripcion !== undefined ? d.descripcion : actual.descripcion,
      d.idCategoria ?? actual.id_categoria,
      d.idMarca ?? actual.id_marca,
      d.precioVenta ?? actual.precio_venta,
      d.stockMinimo ?? actual.stock_minimo,
      d.garantiaMeses ?? actual.garantia_meses,
      (d.activo ?? Boolean(actual.activo)) ? 1 : 0,
      id,
    ],
    usuarioApp
  );
  return obtenerProducto(id);
}
