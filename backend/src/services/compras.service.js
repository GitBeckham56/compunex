import { consultar, transaccion, primeraFila } from '../config/db.js';
import { ErrorApp } from '../utils/ErrorApp.js';
import { sqlPagina } from '../utils/paginacion.js';

const RESUMEN = `
  SELECT c.ID_COMPRA, c.FECHA, c.NUM_DOCUMENTO,
         p.RUC, p.RAZON_SOCIAL AS PROVEEDOR,
         e.NOMBRES || ' ' || e.APELLIDOS AS REGISTRADO_POR,
         c.TOTAL
    FROM COMPRAS c
    JOIN PROVEEDORES p ON p.ID_PROVEEDOR = c.ID_PROVEEDOR
    JOIN EMPLEADOS   e ON e.ID_EMPLEADO  = c.ID_EMPLEADO`;

export async function listarCompras(paginacion) {
  const [datos, [conteo]] = await Promise.all([
    consultar(`${RESUMEN} ORDER BY c.ID_COMPRA DESC ${sqlPagina(paginacion)}`),
    consultar('SELECT COUNT(*) AS TOTAL FROM COMPRAS'),
  ]);
  return { datos, total: Number(conteo.total) };
}

export async function obtenerCompra(id) {
  const [compra] = await consultar(`${RESUMEN} WHERE c.ID_COMPRA = ?`, [id]);
  if (!compra) throw new ErrorApp(404, 'La compra no existe.');

  compra.detalle = await consultar(
    `SELECT d.ID_PRODUCTO, p.SKU, p.NOMBRE, d.CANTIDAD, d.COSTO_UNITARIO, d.SUBTOTAL
       FROM DETALLE_COMPRA d
       JOIN PRODUCTOS p ON p.ID_PRODUCTO = d.ID_PRODUCTO
      WHERE d.ID_COMPRA = ?
      ORDER BY d.ID_DETALLE_COMPRA`,
    [id]
  );
  return compra;
}

/** Registra una compra completa en UNA transacción: suma stock y llena el kardex. */
export async function registrarCompra(d, usuario) {
  const idCompra = await transaccion(usuario.username, async (ejecutar) => {
    const fila = primeraFila(
      await ejecutar('EXECUTE PROCEDURE SP_CREAR_COMPRA(?, ?, ?)', [
        d.idProveedor,
        usuario.idEmpleado,
        d.numDocumento,
      ])
    );
    const id = fila.id_compra_nueva;

    for (const item of d.items) {
      await ejecutar('EXECUTE PROCEDURE SP_AGREGAR_PRODUCTO_COMPRA(?, ?, ?, ?)', [
        id,
        item.idProducto,
        item.cantidad,
        item.costoUnitario,
      ]);
    }
    return id;
  });

  return obtenerCompra(idCompra);
}
