/* =====================================================================
   V4 - SEGURIDAD: ROLES, PERMISOS Y USUARIOS  (BD-SEG-01)
   Proyecto : Tienda de Computadoras
   Motor    : Firebird 5.0

   Principio de mínimo privilegio:
   - SYSDBA ........... solo para crear o cambiar la estructura (migraciones).
   - APP_TIENDA ....... usuario con el que se conecta el backend (rol R_APLICACION).
                        No puede borrar registros, ni cambiar el stock a mano,
                        ni modificar la auditoría.
   - REPORTES_TIENDA .. solo puede leer las vistas de reportes (rol R_REPORTES).

   IMPORTANTE: cambia las contraseñas antes de ejecutar y no subas a
   GitHub una copia con las contraseñas reales.
   ===================================================================== */


/* ---------------------------------------------------------------------
   1. ROLES
   --------------------------------------------------------------------- */

CREATE ROLE R_APLICACION;
CREATE ROLE R_REPORTES;


/* ---------------------------------------------------------------------
   2. PERMISOS DEL ROL DE LA APLICACIÓN
   --------------------------------------------------------------------- */

-- Lectura de todas las tablas y vistas
GRANT SELECT ON CATEGORIAS             TO R_APLICACION;
GRANT SELECT ON MARCAS                 TO R_APLICACION;
GRANT SELECT ON METODOS_PAGO           TO R_APLICACION;
GRANT SELECT ON CLIENTES               TO R_APLICACION;
GRANT SELECT ON PROVEEDORES            TO R_APLICACION;
GRANT SELECT ON EMPLEADOS              TO R_APLICACION;
GRANT SELECT ON USUARIOS               TO R_APLICACION;
GRANT SELECT ON PRODUCTOS              TO R_APLICACION;
GRANT SELECT ON VENTAS                 TO R_APLICACION;
GRANT SELECT ON DETALLE_VENTA          TO R_APLICACION;
GRANT SELECT ON COMPRAS                TO R_APLICACION;
GRANT SELECT ON DETALLE_COMPRA         TO R_APLICACION;
GRANT SELECT ON MOVIMIENTOS_INVENTARIO TO R_APLICACION;
GRANT SELECT ON AUDITORIA              TO R_APLICACION;
GRANT SELECT ON V_STOCK_BAJO             TO R_APLICACION;
GRANT SELECT ON V_VENTAS_RESUMEN         TO R_APLICACION;
GRANT SELECT ON V_PRODUCTOS_MAS_VENDIDOS TO R_APLICACION;
GRANT SELECT ON V_VENTAS_POR_DIA         TO R_APLICACION;
GRANT SELECT ON V_KARDEX                 TO R_APLICACION;

-- Registrar y editar catálogos y personas.
-- No hay permiso DELETE: para dar de baja se usa ACTIVO = FALSE.
GRANT INSERT, UPDATE ON CATEGORIAS   TO R_APLICACION;
GRANT INSERT, UPDATE ON MARCAS       TO R_APLICACION;
GRANT INSERT, UPDATE ON METODOS_PAGO TO R_APLICACION;
GRANT INSERT, UPDATE ON CLIENTES     TO R_APLICACION;
GRANT INSERT, UPDATE ON PROVEEDORES  TO R_APLICACION;
GRANT INSERT, UPDATE ON EMPLEADOS    TO R_APLICACION;
GRANT INSERT, UPDATE ON USUARIOS     TO R_APLICACION;

-- Productos: puede crearlos y editarlos, pero NO puede tocar las
-- columnas STOCK ni PRECIO_COMPRA (solo cambian con compras y ventas).
GRANT INSERT ON PRODUCTOS TO R_APLICACION;
GRANT UPDATE (SKU, NOMBRE, DESCRIPCION, ID_CATEGORIA, ID_MARCA,
              PRECIO_VENTA, STOCK_MINIMO, GARANTIA_MESES, ACTIVO)
   ON PRODUCTOS TO R_APLICACION;

-- Ventas y compras: solo a través de los procedimientos
GRANT EXECUTE ON PROCEDURE SP_CREAR_VENTA             TO R_APLICACION;
GRANT EXECUTE ON PROCEDURE SP_AGREGAR_PRODUCTO_VENTA  TO R_APLICACION;
GRANT EXECUTE ON PROCEDURE SP_ANULAR_VENTA            TO R_APLICACION;
GRANT EXECUTE ON PROCEDURE SP_CREAR_COMPRA            TO R_APLICACION;
GRANT EXECUTE ON PROCEDURE SP_AGREGAR_PRODUCTO_COMPRA TO R_APLICACION;


/* ---------------------------------------------------------------------
   3. PERMISOS DEL ROL DE REPORTES (solo lectura de vistas)
   --------------------------------------------------------------------- */

GRANT SELECT ON V_STOCK_BAJO             TO R_REPORTES;
GRANT SELECT ON V_VENTAS_RESUMEN         TO R_REPORTES;
GRANT SELECT ON V_PRODUCTOS_MAS_VENDIDOS TO R_REPORTES;
GRANT SELECT ON V_VENTAS_POR_DIA         TO R_REPORTES;
GRANT SELECT ON V_KARDEX                 TO R_REPORTES;


/* ---------------------------------------------------------------------
   4. PERMISOS DE LOS TRIGGERS DE AUDITORÍA
   Solo los triggers pueden escribir en AUDITORIA; ningún usuario de la
   aplicación puede insertar, cambiar ni borrar sus registros.
   --------------------------------------------------------------------- */

GRANT INSERT ON AUDITORIA TO TRIGGER TRG_AUDITORIA_PRODUCTOS;
GRANT INSERT ON AUDITORIA TO TRIGGER TRG_AUDITORIA_CLIENTES;
GRANT INSERT ON AUDITORIA TO TRIGGER TRG_AUDITORIA_VENTAS;


/* ---------------------------------------------------------------------
   5. USUARIOS DE FIREBIRD
   Los usuarios se guardan en el servidor (security5.fdb), no dentro de
   TIENDA.FDB. Si ya existen, estas dos líneas darán error: es normal.
   GRANT DEFAULT hace que el rol se active solo al conectarse.
   --------------------------------------------------------------------- */

CREATE USER APP_TIENDA      PASSWORD 'Compunex2026App';
CREATE USER REPORTES_TIENDA PASSWORD 'Compunex2026Rep';

GRANT DEFAULT R_APLICACION TO USER APP_TIENDA;
GRANT DEFAULT R_REPORTES   TO USER REPORTES_TIENDA;

COMMIT;
