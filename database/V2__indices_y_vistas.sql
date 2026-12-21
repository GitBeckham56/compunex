/* =====================================================================
   

/* ---------------------------------------------------------------------
   1. ÍNDICES
   --------------------------------------------------------------------- */

-- Buscador de productos sin importar mayúsculas/minúsculas.
-- Uso: WHERE UPPER(NOMBRE) STARTING WITH UPPER(?)
CREATE INDEX IDX_PRODUCTOS_NOMBRE ON PRODUCTOS COMPUTED BY (UPPER(NOMBRE));

-- Buscador de clientes por nombre.
CREATE INDEX IDX_CLIENTES_NOMBRE ON CLIENTES COMPUTED BY (UPPER(NOMBRE));

-- Reportes de ventas: casi siempre se filtra por ESTADO = 'REGISTRADA'
-- y un rango de fechas. Primero va la columna de igualdad (ESTADO) y
-- después la de rango (FECHA).
CREATE INDEX IDX_VENTAS_ESTADO_FECHA ON VENTAS (ESTADO, FECHA);

-- Reporte de compras por fecha.
CREATE INDEX IDX_COMPRAS_FECHA ON COMPRAS (FECHA);

-- Pantalla de auditoría: filtrar por tabla y fecha.
CREATE INDEX IDX_AUDITORIA_TABLA_FECHA ON AUDITORIA (TABLA, FECHA);


/* ---------------------------------------------------------------------
   2. VISTAS (consultas listas para la página y los reportes)
   --------------------------------------------------------------------- */

-- Productos con stock igual o menor al mínimo (alerta del dashboard)
CREATE VIEW V_STOCK_BAJO AS
SELECT p.ID_PRODUCTO,
       p.SKU,
       p.NOMBRE,
       c.NOMBRE AS CATEGORIA,
       m.NOMBRE AS MARCA,
       p.STOCK,
       p.STOCK_MINIMO
  FROM PRODUCTOS p
  JOIN CATEGORIAS c ON c.ID_CATEGORIA = p.ID_CATEGORIA
  JOIN MARCAS     m ON m.ID_MARCA     = p.ID_MARCA
 WHERE p.ACTIVO = TRUE
   AND p.STOCK <= p.STOCK_MINIMO;

-- Lista de ventas con los nombres ya unidos (pantalla "Ventas")
CREATE VIEW V_VENTAS_RESUMEN AS
SELECT v.ID_VENTA,
       v.FECHA,
       v.TIPO_COMPROBANTE,
       c.TIPO_DOC,
       c.NUM_DOC,
       c.NOMBRE                          AS CLIENTE,
       e.NOMBRES || ' ' || e.APELLIDOS   AS VENDEDOR,
       mp.NOMBRE                         AS METODO_PAGO,
       v.SUBTOTAL,
       v.IGV,
       v.TOTAL,
       v.ESTADO
  FROM VENTAS v
  JOIN CLIENTES     c  ON c.ID_CLIENTE      = v.ID_CLIENTE
  JOIN EMPLEADOS    e  ON e.ID_EMPLEADO     = v.ID_EMPLEADO
  JOIN METODOS_PAGO mp ON mp.ID_METODO_PAGO = v.ID_METODO_PAGO;

-- Ranking de productos más vendidos (no cuenta ventas anuladas)
CREATE VIEW V_PRODUCTOS_MAS_VENDIDOS AS
SELECT p.ID_PRODUCTO,
       p.NOMBRE,
       SUM(d.CANTIDAD)                     AS UNIDADES_VENDIDAS,
       SUM(d.CANTIDAD * d.PRECIO_UNITARIO) AS IMPORTE_VENDIDO
  FROM DETALLE_VENTA d
  JOIN VENTAS    v ON v.ID_VENTA    = d.ID_VENTA
  JOIN PRODUCTOS p ON p.ID_PRODUCTO = d.ID_PRODUCTO
 WHERE v.ESTADO = 'REGISTRADA'
 GROUP BY p.ID_PRODUCTO, p.NOMBRE;

-- Total vendido por día (gráfico del dashboard)
CREATE VIEW V_VENTAS_POR_DIA AS
SELECT CAST(v.FECHA AS DATE) AS DIA,
       COUNT(*)              AS CANTIDAD_VENTAS,
       SUM(v.TOTAL)          AS TOTAL_VENDIDO
  FROM VENTAS v
 WHERE v.ESTADO = 'REGISTRADA'
 GROUP BY CAST(v.FECHA AS DATE);

-- Kardex con el nombre del producto
CREATE VIEW V_KARDEX AS
SELECT m.ID_MOVIMIENTO,
       m.FECHA,
       p.SKU,
       p.NOMBRE AS PRODUCTO,
       m.TIPO,
       m.CANTIDAD,
       m.STOCK_RESULTANTE,
       m.MOTIVO,
       m.USUARIO
  FROM MOVIMIENTOS_INVENTARIO m
  JOIN PRODUCTOS p ON p.ID_PRODUCTO = m.ID_PRODUCTO;

COMMIT;
