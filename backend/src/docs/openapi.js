/*
 * Documentación de la API en formato OpenAPI 3 (ARQ-04).
 * Se ve en el navegador en: http://localhost:3000/api/docs
 */

const error = (descripcion) => ({
  description: descripcion,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

const errores = {
  400: error('Datos inválidos o regla de negocio incumplida'),
  401: error('Falta iniciar sesión o el token venció'),
  403: error('El rol no tiene permiso'),
};

const json = (schema) => ({ content: { 'application/json': { schema } } });
const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` });
const lista = (nombre) => ({ type: 'array', items: ref(nombre) });
const paginada = (nombre) => ({
  allOf: [ref('Paginacion'), { type: 'object', properties: { datos: lista(nombre) } }],
});

const paramId = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };
const paramPagina = { name: 'pagina', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } };
const paramLimite = { name: 'limite', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } };

const conSesion = [{ bearerAuth: [] }];

export const especificacion = {
  openapi: '3.0.3',
  info: {
    title: 'API COMPUNEX',
    version: '1.0.0',
    description:
      'API REST del sistema de ventas e inventario de COMPUNEX (tienda de computadoras). ' +
      'Base de datos Firebird 5. Para probar las rutas protegidas: ejecute **POST /auth/login**, ' +
      'copie el `token` y péguelo en el botón **Authorize**.\n\n' +
      '**Roles:** ADMIN (todo) · VENDEDOR (ventas y clientes) · ALMACEN (productos, compras y kardex).',
  },
  servers: [{ url: '/api' }],
  tags: [
    { name: 'Sistema' }, { name: 'Autenticación' }, { name: 'Catálogos' }, { name: 'Productos' },
    { name: 'Clientes' }, { name: 'Ventas' }, { name: 'Compras' }, { name: 'Reportes' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: { type: 'object', properties: { mensaje: { type: 'string', example: 'Stock insuficiente para Laptop ASUS. Disponible: 4' } } },
      Paginacion: {
        type: 'object',
        properties: {
          pagina: { type: 'integer', example: 1 }, limite: { type: 'integer', example: 20 },
          total: { type: 'integer', example: 57 }, totalPaginas: { type: 'integer', example: 3 },
        },
      },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer' }, username: { type: 'string', example: 'vendedor1' },
          rol: { type: 'string', enum: ['ADMIN', 'VENDEDOR', 'ALMACEN'] },
          idEmpleado: { type: 'integer' }, nombre: { type: 'string', example: 'Lucía Mendoza Quispe' },
        },
      },
      Producto: {
        type: 'object',
        properties: {
          id_producto: { type: 'integer' }, sku: { type: 'string', example: 'LAP-LEN-001' },
          nombre: { type: 'string' }, descripcion: { type: 'string', nullable: true },
          id_categoria: { type: 'integer' }, categoria: { type: 'string' },
          id_marca: { type: 'integer' }, marca: { type: 'string' },
          precio_compra: { type: 'number' }, precio_venta: { type: 'number', example: 2799 },
          stock: { type: 'integer' }, stock_minimo: { type: 'integer' },
          garantia_meses: { type: 'integer' }, activo: { type: 'boolean' },
        },
      },
      ProductoEntrada: {
        type: 'object',
        required: ['sku', 'nombre', 'idCategoria', 'idMarca', 'precioVenta'],
        properties: {
          sku: { type: 'string', maxLength: 30, example: 'MON-LG-001' },
          nombre: { type: 'string', maxLength: 150, example: 'Monitor LG 27" 4K' },
          descripcion: { type: 'string', maxLength: 500 },
          idCategoria: { type: 'integer', example: 3 }, idMarca: { type: 'integer', example: 2 },
          precioVenta: { type: 'number', minimum: 0.01, example: 1499 },
          stockMinimo: { type: 'integer', minimum: 0, default: 0 },
          garantiaMeses: { type: 'integer', minimum: 0, maximum: 60, default: 12 },
          activo: { type: 'boolean', description: 'Solo al editar' },
        },
      },
      Cliente: {
        type: 'object',
        properties: {
          id_cliente: { type: 'integer' }, tipo_doc: { type: 'string', enum: ['DNI', 'RUC'] },
          num_doc: { type: 'string' }, nombre: { type: 'string' }, telefono: { type: 'string', nullable: true },
          email: { type: 'string', nullable: true }, direccion: { type: 'string', nullable: true },
          fecha_registro: { type: 'string', format: 'date-time' }, activo: { type: 'boolean' },
        },
      },
      ClienteEntrada: {
        type: 'object',
        required: ['tipoDoc', 'numDoc', 'nombre'],
        properties: {
          tipoDoc: { type: 'string', enum: ['DNI', 'RUC'] },
          numDoc: { type: 'string', description: 'DNI: 8 dígitos · RUC: 11 dígitos que empiezan con 10 o 20', example: '72345678' },
          nombre: { type: 'string', maxLength: 150, example: 'Luis Torres Paz' },
          telefono: { type: 'string', example: '987654321' }, email: { type: 'string', example: 'luis@correo.com' },
          direccion: { type: 'string' }, activo: { type: 'boolean', description: 'Solo al editar' },
        },
      },
      VentaResumen: {
        type: 'object',
        properties: {
          id_venta: { type: 'integer' }, fecha: { type: 'string', format: 'date-time' },
          tipo_comprobante: { type: 'string', enum: ['BOLETA', 'FACTURA'] },
          tipo_doc: { type: 'string' }, num_doc: { type: 'string' }, cliente: { type: 'string' },
          vendedor: { type: 'string' }, metodo_pago: { type: 'string' },
          subtotal: { type: 'number' }, igv: { type: 'number' }, total: { type: 'number' },
          estado: { type: 'string', enum: ['REGISTRADA', 'ANULADA'] },
        },
      },
      Venta: {
        allOf: [
          ref('VentaResumen'),
          {
            type: 'object',
            properties: {
              fecha_anulacion: { type: 'string', format: 'date-time', nullable: true },
              motivo_anulacion: { type: 'string', nullable: true },
              detalle: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id_producto: { type: 'integer' }, sku: { type: 'string' }, nombre: { type: 'string' },
                    cantidad: { type: 'integer' }, precio_unitario: { type: 'number' }, subtotal: { type: 'number' },
                  },
                },
              },
            },
          },
        ],
      },
      VentaEntrada: {
        type: 'object',
        required: ['tipoComprobante', 'idCliente', 'idMetodoPago', 'items'],
        properties: {
          tipoComprobante: { type: 'string', enum: ['BOLETA', 'FACTURA'], description: 'FACTURA solo para clientes con RUC' },
          idCliente: { type: 'integer', example: 1 }, idMetodoPago: { type: 'integer', example: 1 },
          items: {
            type: 'array', minItems: 1,
            items: {
              type: 'object', required: ['idProducto', 'cantidad'],
              properties: { idProducto: { type: 'integer', example: 9 }, cantidad: { type: 'integer', minimum: 1, example: 2 } },
            },
          },
        },
      },
      Compra: {
        type: 'object',
        properties: {
          id_compra: { type: 'integer' }, fecha: { type: 'string', format: 'date-time' },
          num_documento: { type: 'string' }, ruc: { type: 'string' }, proveedor: { type: 'string' },
          registrado_por: { type: 'string' }, total: { type: 'number' },
        },
      },
      CompraEntrada: {
        type: 'object',
        required: ['idProveedor', 'numDocumento', 'items'],
        properties: {
          idProveedor: { type: 'integer', example: 1 },
          numDocumento: { type: 'string', example: 'F001-00000999' },
          items: {
            type: 'array', minItems: 1,
            items: {
              type: 'object', required: ['idProducto', 'cantidad', 'costoUnitario'],
              properties: {
                idProducto: { type: 'integer', example: 1 }, cantidad: { type: 'integer', example: 5 },
                costoUnitario: { type: 'number', example: 2100, description: 'No puede superar el precio de venta' },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    '/salud': {
      get: {
        tags: ['Sistema'], summary: 'Comprueba la conexión con Firebird',
        responses: { 200: { description: 'Conectado (muestra el usuario y el rol de Firebird)' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Autenticación'], summary: 'Iniciar sesión',
        description: 'Bloquea la cuenta tras 5 intentos fallidos y limita a 10 intentos fallidos cada 15 min por IP.',
        requestBody: {
          required: true,
          ...json({
            type: 'object', required: ['username', 'password'],
            properties: { username: { type: 'string', example: 'admin' }, password: { type: 'string', example: 'Tienda2026!' } },
          }),
        },
        responses: {
          200: { description: 'Sesión iniciada', ...json({ type: 'object', properties: { token: { type: 'string' }, usuario: ref('Usuario') } }) },
          400: errores[400], 401: error('Usuario o contraseña incorrectos'),
          423: error('Cuenta bloqueada'), 429: error('Demasiados intentos desde esta IP'),
        },
      },
    },
    '/auth/perfil': {
      get: { tags: ['Autenticación'], summary: 'Datos del usuario de la sesión', security: conSesion, responses: { 200: { description: 'OK' }, 401: errores[401] } },
    },
    '/catalogos/categorias': { get: { tags: ['Catálogos'], summary: 'Categorías activas', security: conSesion, responses: { 200: { description: 'OK' }, 401: errores[401] } } },
    '/catalogos/marcas': { get: { tags: ['Catálogos'], summary: 'Marcas activas', security: conSesion, responses: { 200: { description: 'OK' }, 401: errores[401] } } },
    '/catalogos/metodos-pago': { get: { tags: ['Catálogos'], summary: 'Métodos de pago', security: conSesion, responses: { 200: { description: 'OK' }, 401: errores[401] } } },
    '/catalogos/proveedores': { get: { tags: ['Catálogos'], summary: 'Proveedores activos', security: conSesion, responses: { 200: { description: 'OK' }, 401: errores[401] } } },
    '/productos': {
      get: {
        tags: ['Productos'], summary: 'Listar o buscar productos', security: conSesion,
        parameters: [
          { name: 'q', in: 'query', description: 'Inicio del nombre o del SKU', schema: { type: 'string' } },
          { name: 'inactivos', in: 'query', description: '1 = incluir inactivos', schema: { type: 'string', enum: ['1'] } },
        ],
        responses: { 200: { description: 'OK', ...json(lista('Producto')) }, 401: errores[401] },
      },
      post: {
        tags: ['Productos'], summary: 'Crear producto (ADMIN, ALMACEN)', security: conSesion,
        description: 'El stock empieza en 0 y solo aumenta con compras.',
        requestBody: { required: true, ...json(ref('ProductoEntrada')) },
        responses: { 201: { description: 'Creado', ...json(ref('Producto')) }, ...errores, 409: error('SKU repetido') },
      },
    },
    '/productos/{id}': {
      get: { tags: ['Productos'], summary: 'Ver un producto', security: conSesion, parameters: [paramId], responses: { 200: { description: 'OK', ...json(ref('Producto')) }, 401: errores[401], 404: error('No existe') } },
      put: {
        tags: ['Productos'], summary: 'Editar producto (ADMIN, ALMACEN)', security: conSesion, parameters: [paramId],
        description: 'No permite cambiar el stock ni el costo (solo cambian con compras y ventas).',
        requestBody: { required: true, ...json(ref('ProductoEntrada')) },
        responses: { 200: { description: 'Actualizado', ...json(ref('Producto')) }, ...errores, 404: error('No existe') },
      },
    },
    '/clientes': {
      get: {
        tags: ['Clientes'], summary: 'Listar o buscar clientes (ADMIN, VENDEDOR)', security: conSesion,
        parameters: [{ name: 'q', in: 'query', description: 'Inicio del nombre o del documento', schema: { type: 'string' } }, paramPagina, paramLimite],
        responses: { 200: { description: 'OK', ...json(paginada('Cliente')) }, 401: errores[401], 403: errores[403] },
      },
      post: {
        tags: ['Clientes'], summary: 'Registrar cliente (ADMIN, VENDEDOR)', security: conSesion,
        requestBody: { required: true, ...json(ref('ClienteEntrada')) },
        responses: { 201: { description: 'Creado', ...json(ref('Cliente')) }, ...errores, 409: error('Documento repetido') },
      },
    },
    '/clientes/{id}': {
      get: { tags: ['Clientes'], summary: 'Ver un cliente', security: conSesion, parameters: [paramId], responses: { 200: { description: 'OK', ...json(ref('Cliente')) }, 404: error('No existe') } },
      put: {
        tags: ['Clientes'], summary: 'Editar cliente', security: conSesion, parameters: [paramId],
        requestBody: { required: true, ...json(ref('ClienteEntrada')) },
        responses: { 200: { description: 'Actualizado', ...json(ref('Cliente')) }, ...errores, 404: error('No existe') },
      },
    },
    '/ventas': {
      get: {
        tags: ['Ventas'], summary: 'Historial de ventas (ADMIN, VENDEDOR)', security: conSesion,
        parameters: [{ name: 'estado', in: 'query', schema: { type: 'string', enum: ['REGISTRADA', 'ANULADA'] } }, paramPagina, paramLimite],
        responses: { 200: { description: 'OK', ...json(paginada('VentaResumen')) }, 401: errores[401], 403: errores[403] },
      },
      post: {
        tags: ['Ventas'], summary: 'Registrar una venta (ADMIN, VENDEDOR)', security: conSesion,
        description:
          'Se ejecuta en UNA transacción con los procedimientos SP_CREAR_VENTA y SP_AGREGAR_PRODUCTO_VENTA: ' +
          'valida el stock, lo descuenta, registra el kardex y calcula el IGV. Si un producto falla, no se guarda nada. ' +
          'El vendedor se toma del token.',
        requestBody: { required: true, ...json(ref('VentaEntrada')) },
        responses: { 201: { description: 'Venta registrada', ...json(ref('Venta')) }, ...errores },
      },
    },
    '/ventas/{id}': {
      get: { tags: ['Ventas'], summary: 'Ver una venta con su detalle', security: conSesion, parameters: [paramId], responses: { 200: { description: 'OK', ...json(ref('Venta')) }, 404: error('No existe') } },
    },
    '/ventas/{id}/anular': {
      post: {
        tags: ['Ventas'], summary: 'Anular una venta (solo ADMIN)', security: conSesion, parameters: [paramId],
        description: 'Ejecuta SP_ANULAR_VENTA: devuelve el stock y deja la venta como ANULADA.',
        requestBody: { required: true, ...json({ type: 'object', required: ['motivo'], properties: { motivo: { type: 'string', minLength: 5, example: 'El cliente desistió de la compra' } } }) },
        responses: { 200: { description: 'Anulada', ...json(ref('Venta')) }, ...errores },
      },
    },
    '/compras': {
      get: {
        tags: ['Compras'], summary: 'Historial de compras (ADMIN, ALMACEN)', security: conSesion, parameters: [paramPagina, paramLimite],
        responses: { 200: { description: 'OK', ...json(paginada('Compra')) }, 401: errores[401], 403: errores[403] },
      },
      post: {
        tags: ['Compras'], summary: 'Registrar compra a un proveedor (ADMIN, ALMACEN)', security: conSesion,
        description: 'Suma el stock, actualiza el costo y registra el kardex en una sola transacción.',
        requestBody: { required: true, ...json(ref('CompraEntrada')) },
        responses: { 201: { description: 'Compra registrada', ...json(ref('Compra')) }, ...errores, 409: error('Documento ya registrado') },
      },
    },
    '/compras/{id}': {
      get: { tags: ['Compras'], summary: 'Ver una compra con su detalle', security: conSesion, parameters: [paramId], responses: { 200: { description: 'OK' }, 404: error('No existe') } },
    },
    '/reportes/dashboard': {
      get: { tags: ['Reportes'], summary: 'Indicadores y gráficos del dashboard', security: conSesion, responses: { 200: { description: 'OK' }, 401: errores[401] } },
    },
    '/reportes/kardex': {
      get: {
        tags: ['Reportes'], summary: 'Movimientos de stock (ADMIN, ALMACEN)', security: conSesion,
        parameters: [{ name: 'idProducto', in: 'query', schema: { type: 'integer' } }, paramPagina, paramLimite],
        responses: { 200: { description: 'OK' }, 401: errores[401], 403: errores[403] },
      },
    },
    '/reportes/auditoria': {
      get: {
        tags: ['Reportes'], summary: 'Registro de auditoría (solo ADMIN)', security: conSesion,
        parameters: [{ name: 'tabla', in: 'query', schema: { type: 'string', enum: ['PRODUCTOS', 'CLIENTES', 'VENTAS'] } }, paramPagina, paramLimite],
        responses: { 200: { description: 'OK' }, 401: errores[401], 403: errores[403] },
      },
    },
  },
};
