import { consultar } from '../config/db.js';
import { sqlPagina } from '../utils/paginacion.js';

// Fechas útiles calculadas dentro de Firebird
const INICIO_MES = "CAST(DATEADD(1 - EXTRACT(DAY FROM CURRENT_DATE) DAY TO CURRENT_DATE) AS TIMESTAMP)";
const INICIO_MES_ANTERIOR = `DATEADD(-1 MONTH TO ${INICIO_MES})`;
// Mismo día del mes anterior (para comparar períodos iguales)
const FIN_COMPARABLE = 'CAST(DATEADD(1 DAY TO DATEADD(-1 MONTH TO CURRENT_DATE)) AS TIMESTAMP)';
const HACE_30_DIAS = 'CAST(DATEADD(-29 DAY TO CURRENT_DATE) AS TIMESTAMP)';

/** Todo lo que muestra el dashboard, consultado en paralelo. */
export async function datosDashboard() {
  const [
    [hoy], [mes], [mesAnterior], ventasPorDia, stockBajo, masVendidos,
    porCategoria, porMetodoPago, ultimasVentas,
  ] = await Promise.all([
    // Ventas de hoy
    consultar(`
      SELECT COUNT(*) AS CANTIDAD, COALESCE(SUM(TOTAL), 0) AS TOTAL
        FROM VENTAS
       WHERE ESTADO = 'REGISTRADA'
         AND FECHA >= CAST(CURRENT_DATE AS TIMESTAMP)`),

    // Ventas del mes actual
    consultar(`
      SELECT COUNT(*) AS CANTIDAD, COALESCE(SUM(TOTAL), 0) AS TOTAL
        FROM VENTAS
       WHERE ESTADO = 'REGISTRADA'
         AND FECHA >= ${INICIO_MES}`),

    // Mismo período del mes anterior (del día 1 al mismo día de hoy)
    consultar(`
      SELECT COUNT(*) AS CANTIDAD, COALESCE(SUM(TOTAL), 0) AS TOTAL
        FROM VENTAS
       WHERE ESTADO = 'REGISTRADA'
         AND FECHA >= ${INICIO_MES_ANTERIOR}
         AND FECHA <  ${FIN_COMPARABLE}`),

    // Gráfico de los últimos 30 días
    consultar(`
      SELECT DIA, CANTIDAD_VENTAS, TOTAL_VENDIDO
        FROM V_VENTAS_POR_DIA
       WHERE DIA >= DATEADD(-29 DAY TO CURRENT_DATE)
       ORDER BY DIA`),

    consultar('SELECT * FROM V_STOCK_BAJO ORDER BY STOCK'),

    consultar(`
      SELECT FIRST 5 *
        FROM V_PRODUCTOS_MAS_VENDIDOS
       ORDER BY UNIDADES_VENDIDAS DESC`),

    // Ventas por categoría (últimos 30 días)
    consultar(`
      SELECT c.NOMBRE AS CATEGORIA,
             SUM(d.CANTIDAD * d.PRECIO_UNITARIO) AS TOTAL
        FROM DETALLE_VENTA d
        JOIN VENTAS     v ON v.ID_VENTA     = d.ID_VENTA
        JOIN PRODUCTOS  p ON p.ID_PRODUCTO  = d.ID_PRODUCTO
        JOIN CATEGORIAS c ON c.ID_CATEGORIA = p.ID_CATEGORIA
       WHERE v.ESTADO = 'REGISTRADA'
         AND v.FECHA >= ${HACE_30_DIAS}
       GROUP BY c.NOMBRE
       ORDER BY 2 DESC`),

    // Ventas por método de pago (últimos 30 días)
    consultar(`
      SELECT mp.NOMBRE AS METODO,
             COUNT(*) AS CANTIDAD,
             SUM(v.TOTAL) AS TOTAL
        FROM VENTAS v
        JOIN METODOS_PAGO mp ON mp.ID_METODO_PAGO = v.ID_METODO_PAGO
       WHERE v.ESTADO = 'REGISTRADA'
         AND v.FECHA >= ${HACE_30_DIAS}
       GROUP BY mp.NOMBRE
       ORDER BY 3 DESC`),

    // Últimas 5 ventas
    consultar(`
      SELECT FIRST 5 ID_VENTA, FECHA, TIPO_COMPROBANTE, CLIENTE, TOTAL, ESTADO
        FROM V_VENTAS_RESUMEN
       ORDER BY ID_VENTA DESC`),
  ]);

  const numeros = (fila) => ({ cantidad: Number(fila.cantidad), total: Number(fila.total) });

  return {
    ventasHoy: numeros(hoy),
    ventasMes: numeros(mes),
    ventasMesAnterior: numeros(mesAnterior),
    ventasPorDia,
    stockBajo,
    masVendidos,
    porCategoria,
    porMetodoPago,
    ultimasVentas,
  };
}

/** Kardex: movimientos de stock, opcionalmente de un solo producto. */
export async function listarKardex({ idProducto }, paginacion) {
  const filtro = idProducto
    ? 'WHERE m.ID_PRODUCTO = ?'
    : '';
  const parametros = idProducto ? [idProducto] : [];

  const sql = `
    SELECT k.*
      FROM V_KARDEX k
      JOIN MOVIMIENTOS_INVENTARIO m ON m.ID_MOVIMIENTO = k.ID_MOVIMIENTO
      ${filtro}`;

  const [datos, [conteo]] = await Promise.all([
    consultar(`${sql} ORDER BY k.ID_MOVIMIENTO DESC ${sqlPagina(paginacion)}`, parametros),
    consultar(`SELECT COUNT(*) AS TOTAL FROM MOVIMIENTOS_INVENTARIO m ${filtro}`, parametros),
  ]);
  return { datos, total: Number(conteo.total) };
}

/** Auditoría: cambios registrados por los triggers, opcionalmente de una tabla. */
export async function listarAuditoria({ tabla }, paginacion) {
  const filtro = tabla ? 'WHERE TABLA = ?' : '';
  const parametros = tabla ? [tabla] : [];

  const [datos, [conteo]] = await Promise.all([
    consultar(
      `SELECT ID_AUDITORIA, TABLA, OPERACION, ID_REGISTRO,
              VALORES_ANTERIORES, VALORES_NUEVOS,
              USUARIO_BD, USUARIO_APP, IP_ORIGEN, FECHA
         FROM AUDITORIA ${filtro}
        ORDER BY ID_AUDITORIA DESC ${sqlPagina(paginacion)}`,
      parametros
    ),
    consultar(`SELECT COUNT(*) AS TOTAL FROM AUDITORIA ${filtro}`, parametros),
  ]);
  return { datos, total: Number(conteo.total) };
}
