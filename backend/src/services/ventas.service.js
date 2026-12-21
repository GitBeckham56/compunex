import { consultar, transaccion, primeraFila } from '../config/db.js';
import { ErrorApp } from '../utils/ErrorApp.js';
import { sqlPagina } from '../utils/paginacion.js';

/** Lista de ventas (más recientes primero), con filtro opcional por estado. */
export async function listarVentas({ estado }, paginacion) {
  const filtro = estado ? 'WHERE ESTADO = ?' : '';
  const parametros = estado ? [estado] : [];

  const [datos, [conteo]] = await Promise.all([
    consultar(
      `SELECT * FROM V_VENTAS_RESUMEN ${filtro} ORDER BY ID_VENTA DESC ${sqlPagina(paginacion)}`,
      parametros
    ),
    consultar(`SELECT COUNT(*) AS TOTAL FROM V_VENTAS_RESUMEN ${filtro}`, parametros),
  ]);
  return { datos, total: Number(conteo.total) };
}

/** Una venta con sus productos (para ver o imprimir la boleta). */
export async function obtenerVenta(id) {
  const [venta] = await consultar(
    `SELECT r.*, v.FECHA_ANULACION, v.MOTIVO_ANULACION
       FROM V_VENTAS_RESUMEN r
       JOIN VENTAS v ON v.ID_VENTA = r.ID_VENTA
      WHERE r.ID_VENTA = ?`,
    [id]
  );
  if (!venta) throw new ErrorApp(404, 'La venta no existe.');

  venta.detalle = await consultar(
    `SELECT d.ID_PRODUCTO, p.SKU, p.NOMBRE, d.CANTIDAD, d.PRECIO_UNITARIO, d.SUBTOTAL
       FROM DETALLE_VENTA d
       JOIN PRODUCTOS p ON p.ID_PRODUCTO = d.ID_PRODUCTO
      WHERE d.ID_VENTA = ?
      ORDER BY d.ID_DETALLE_VENTA`,
    [id]
  );
  return venta;
}

/**
 * Registra una venta completa en UNA transacción (BD-PER-03).
 * Los procedimientos de Firebird validan el stock, lo descuentan,
 * llenan el kardex y calculan el IGV. Si un producto falla, no se guarda nada.
 */
export async function registrarVenta(d, usuario) {
  const idVenta = await transaccion(usuario.username, async (ejecutar) => {
    const fila = primeraFila(
      await ejecutar('EXECUTE PROCEDURE SP_CREAR_VENTA(?, ?, ?, ?)', [
        d.tipoComprobante,
        d.idCliente,
        usuario.idEmpleado, // el vendedor sale del token, no de la página
        d.idMetodoPago,
      ])
    );
    const id = fila.id_venta_nueva;

    for (const item of d.items) {
      await ejecutar('EXECUTE PROCEDURE SP_AGREGAR_PRODUCTO_VENTA(?, ?, ?)', [
        id,
        item.idProducto,
        item.cantidad,
      ]);
    }
    return id;
  });

  return obtenerVenta(idVenta);
}

/** Anula una venta: el procedimiento devuelve el stock y registra el kardex. */
export async function anularVenta(id, motivo, usuario) {
  await transaccion(usuario.username, (ejecutar) =>
    ejecutar('EXECUTE PROCEDURE SP_ANULAR_VENTA(?, ?)', [id, motivo])
  );
  return obtenerVenta(id);
}
