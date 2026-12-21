import * as servicio from '../services/compras.service.js';
import { texto, entero, dinero, lista } from '../utils/validar.js';
import { leerPaginacion, respuestaPaginada } from '../utils/paginacion.js';

// GET /api/compras?pagina=1
export async function getCompras(req, res) {
  const paginacion = leerPaginacion(req.query);
  const { datos, total } = await servicio.listarCompras(paginacion);
  res.json(respuestaPaginada(datos, total, paginacion));
}

// GET /api/compras/:id
export async function getCompra(req, res) {
  res.json(await servicio.obtenerCompra(entero(req.params.id, 'id')));
}

// POST /api/compras
// { "idProveedor": 1, "numDocumento": "F001-00000999",
//   "items": [ { "idProducto": 1, "cantidad": 5, "costoUnitario": 2100 } ] }
export async function postCompra(req, res) {
  const b = req.body ?? {};
  const datos = {
    idProveedor: entero(b.idProveedor, 'idProveedor'),
    numDocumento: texto(b.numDocumento, 'numDocumento', { max: 20 })?.toUpperCase(),
    items: lista(b.items, 'items').map((item, i) => ({
      idProducto: entero(item?.idProducto, `items[${i}].idProducto`),
      cantidad: entero(item?.cantidad, `items[${i}].cantidad`, { max: 100000 }),
      costoUnitario: dinero(item?.costoUnitario, `items[${i}].costoUnitario`, { min: 0.01 }),
    })),
  };
  const compra = await servicio.registrarCompra(datos, req.usuario);
  res.status(201).json(compra);
}
