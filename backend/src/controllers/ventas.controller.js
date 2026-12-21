import * as servicio from '../services/ventas.service.js';
import { texto, entero, opcion, lista } from '../utils/validar.js';
import { leerPaginacion, respuestaPaginada } from '../utils/paginacion.js';

// GET /api/ventas?estado=REGISTRADA&pagina=1
export async function getVentas(req, res) {
  const estado = req.query.estado ? opcion(req.query.estado, 'estado', ['REGISTRADA', 'ANULADA']) : null;
  const paginacion = leerPaginacion(req.query);
  const { datos, total } = await servicio.listarVentas({ estado }, paginacion);
  res.json(respuestaPaginada(datos, total, paginacion));
}

// GET /api/ventas/:id
export async function getVenta(req, res) {
  res.json(await servicio.obtenerVenta(entero(req.params.id, 'id')));
}

// POST /api/ventas
// { "tipoComprobante": "BOLETA", "idCliente": 2, "idMetodoPago": 1,
//   "items": [ { "idProducto": 1, "cantidad": 2 } ] }
export async function postVenta(req, res) {
  const b = req.body ?? {};
  const datos = {
    tipoComprobante: opcion(b.tipoComprobante, 'tipoComprobante', ['BOLETA', 'FACTURA']),
    idCliente: entero(b.idCliente, 'idCliente'),
    idMetodoPago: entero(b.idMetodoPago, 'idMetodoPago'),
    items: lista(b.items, 'items').map((item, i) => ({
      idProducto: entero(item?.idProducto, `items[${i}].idProducto`),
      cantidad: entero(item?.cantidad, `items[${i}].cantidad`, { max: 10000 }),
    })),
  };
  const venta = await servicio.registrarVenta(datos, req.usuario);
  res.status(201).json(venta);
}

// POST /api/ventas/:id/anular   { "motivo": "..." }
export async function postAnularVenta(req, res) {
  const id = entero(req.params.id, 'id');
  const motivo = texto(req.body?.motivo, 'motivo', { min: 5, max: 200 });
  res.json(await servicio.anularVenta(id, motivo, req.usuario));
}
