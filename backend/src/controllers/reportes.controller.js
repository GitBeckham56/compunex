import * as servicio from '../services/reportes.service.js';
import { entero, opcion } from '../utils/validar.js';
import { leerPaginacion, respuestaPaginada } from '../utils/paginacion.js';

// GET /api/reportes/dashboard
export async function getDashboard(req, res) {
  res.json(await servicio.datosDashboard());
}

// GET /api/reportes/kardex?idProducto=1&pagina=1
export async function getKardex(req, res) {
  const idProducto = entero(req.query.idProducto, 'idProducto', { requerido: false });
  const paginacion = leerPaginacion(req.query, { limitePorDefecto: 50 });
  const { datos, total } = await servicio.listarKardex({ idProducto }, paginacion);
  res.json(respuestaPaginada(datos, total, paginacion));
}

// GET /api/reportes/auditoria?tabla=PRODUCTOS&pagina=1
export async function getAuditoria(req, res) {
  const tabla = req.query.tabla ? opcion(req.query.tabla, 'tabla', ['PRODUCTOS', 'CLIENTES', 'VENTAS']) : null;
  const paginacion = leerPaginacion(req.query, { limitePorDefecto: 50 });
  const { datos, total } = await servicio.listarAuditoria({ tabla }, paginacion);
  res.json(respuestaPaginada(datos, total, paginacion));
}
