import * as servicio from '../services/productos.service.js';
import { texto, entero, dinero, booleano } from '../utils/validar.js';

/** Valida los datos de un producto. "parcial" = edición (los campos son opcionales). */
function leerProducto(body = {}, parcial = false) {
  const req = !parcial;
  return {
    sku: texto(body.sku, 'sku', { requerido: req, max: 30 })?.toUpperCase(),
    nombre: texto(body.nombre, 'nombre', { requerido: req, max: 150 }),
    descripcion: body.descripcion === undefined && parcial
      ? undefined
      : texto(body.descripcion, 'descripcion', { requerido: false, max: 500 }),
    idCategoria: entero(body.idCategoria, 'idCategoria', { requerido: req }),
    idMarca: entero(body.idMarca, 'idMarca', { requerido: req }),
    precioVenta: dinero(body.precioVenta, 'precioVenta', { requerido: req, min: 0.01 }),
    stockMinimo: entero(body.stockMinimo, 'stockMinimo', { requerido: false, min: 0, max: 100000 }) ?? (parcial ? null : 0),
    garantiaMeses: entero(body.garantiaMeses, 'garantiaMeses', { requerido: false, min: 0, max: 60 }) ?? (parcial ? null : 12),
    activo: booleano(body.activo, 'activo'),
  };
}

// GET /api/productos?q=lap&inactivos=1
export async function getProductos(req, res) {
  const busqueda = String(req.query.q ?? '').trim().toUpperCase();
  const incluirInactivos = req.query.inactivos === '1';
  res.json(await servicio.listarProductos(busqueda, { incluirInactivos }));
}

// GET /api/productos/:id
export async function getProducto(req, res) {
  const id = entero(req.params.id, 'id');
  res.json(await servicio.obtenerProducto(id));
}

// POST /api/productos
export async function postProducto(req, res) {
  const datos = leerProducto(req.body);
  const producto = await servicio.crearProducto(datos, req.usuario.username);
  res.status(201).json(producto);
}

// PUT /api/productos/:id
export async function putProducto(req, res) {
  const id = entero(req.params.id, 'id');
  const datos = leerProducto(req.body, true);
  res.json(await servicio.actualizarProducto(id, datos, req.usuario.username));
}
