import * as servicio from '../services/clientes.service.js';
import { texto, entero, opcion, booleano } from '../utils/validar.js';
import { ErrorApp } from '../utils/ErrorApp.js';
import { leerPaginacion, respuestaPaginada } from '../utils/paginacion.js';

/** Valida los datos de un cliente (mismas reglas que la base de datos). */
function leerCliente(body = {}, parcial = false) {
  const req = !parcial;
  const tipoDoc = body.tipoDoc === undefined && parcial ? undefined : opcion(body.tipoDoc, 'tipoDoc', ['DNI', 'RUC']);
  const numDoc = texto(body.numDoc, 'numDoc', { requerido: req, max: 11 });

  if (tipoDoc && numDoc) {
    if (tipoDoc === 'DNI' && !/^\d{8}$/.test(numDoc)) {
      throw new ErrorApp(400, 'El DNI debe tener exactamente 8 dígitos.');
    }
    if (tipoDoc === 'RUC' && !/^(10|20)\d{9}$/.test(numDoc)) {
      throw new ErrorApp(400, 'El RUC debe tener 11 dígitos y empezar con 10 o 20.');
    }
  }

  const email = texto(body.email, 'email', { requerido: false, max: 100 });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new ErrorApp(400, 'El correo electrónico no es válido.');
  }

  const telefono = texto(body.telefono, 'telefono', { requerido: false, min: 6, max: 15 });
  if (telefono && !/^[0-9+ ]{6,15}$/.test(telefono)) {
    throw new ErrorApp(400, 'El teléfono solo puede tener números, espacios o "+".');
  }

  const opcional = (campo, valor) => (body[campo] === undefined && parcial ? undefined : valor);

  return {
    tipoDoc,
    numDoc,
    nombre: texto(body.nombre, 'nombre', { requerido: req, max: 150 }),
    telefono: opcional('telefono', telefono),
    email: opcional('email', email),
    direccion: opcional('direccion', texto(body.direccion, 'direccion', { requerido: false, max: 200 })),
    activo: booleano(body.activo, 'activo'),
  };
}

// GET /api/clientes?q=mar&pagina=1&limite=20
export async function getClientes(req, res) {
  const busqueda = String(req.query.q ?? '').trim();
  const paginacion = leerPaginacion(req.query);
  const { datos, total } = await servicio.listarClientes(busqueda, paginacion);
  res.json(respuestaPaginada(datos, total, paginacion));
}

// GET /api/clientes/:id
export async function getCliente(req, res) {
  res.json(await servicio.obtenerCliente(entero(req.params.id, 'id')));
}

// POST /api/clientes
export async function postCliente(req, res) {
  const cliente = await servicio.crearCliente(leerCliente(req.body), req.usuario.username);
  res.status(201).json(cliente);
}

// PUT /api/clientes/:id
export async function putCliente(req, res) {
  const id = entero(req.params.id, 'id');
  res.json(await servicio.actualizarCliente(id, leerCliente(req.body, true), req.usuario.username));
}
