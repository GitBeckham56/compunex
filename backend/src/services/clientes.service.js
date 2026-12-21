import { consultar, primeraFila } from '../config/db.js';
import { ErrorApp } from '../utils/ErrorApp.js';
import { sqlPagina } from '../utils/paginacion.js';

const COLUMNAS = `ID_CLIENTE, TIPO_DOC, NUM_DOC, NOMBRE, TELEFONO, EMAIL,
                  DIRECCION, FECHA_REGISTRO, ACTIVO`;

/** Busca por nombre (empieza con...) o por número de documento. */
export async function listarClientes(busqueda, paginacion) {
  const filtro = `WHERE ACTIVO = TRUE
                    AND (UPPER(NOMBRE) STARTING WITH ? OR NUM_DOC STARTING WITH ?)`;
  const parametros = [busqueda.toUpperCase(), busqueda];

  const [datos, [conteo]] = await Promise.all([
    consultar(`SELECT ${COLUMNAS} FROM CLIENTES ${filtro} ORDER BY NOMBRE ${sqlPagina(paginacion)}`, parametros),
    consultar(`SELECT COUNT(*) AS TOTAL FROM CLIENTES ${filtro}`, parametros),
  ]);
  return { datos, total: Number(conteo.total) };
}

export async function obtenerCliente(id) {
  const [cliente] = await consultar(`SELECT ${COLUMNAS} FROM CLIENTES WHERE ID_CLIENTE = ?`, [id]);
  if (!cliente) throw new ErrorApp(404, 'El cliente no existe.');
  return cliente;
}

export async function crearCliente(d, usuarioApp) {
  const fila = primeraFila(
    await consultar(
      `INSERT INTO CLIENTES (TIPO_DOC, NUM_DOC, NOMBRE, TELEFONO, EMAIL, DIRECCION)
       VALUES (?, ?, ?, ?, ?, ?)
       RETURNING ID_CLIENTE`,
      [d.tipoDoc, d.numDoc, d.nombre, d.telefono, d.email, d.direccion],
      usuarioApp
    )
  );
  return obtenerCliente(fila.id_cliente);
}

export async function actualizarCliente(id, d, usuarioApp) {
  const actual = await obtenerCliente(id);

  await consultar(
    `UPDATE CLIENTES
        SET TIPO_DOC = ?, NUM_DOC = ?, NOMBRE = ?, TELEFONO = ?, EMAIL = ?,
            DIRECCION = ?, ACTIVO = (? = 1)
      WHERE ID_CLIENTE = ?`,
    [
      d.tipoDoc ?? actual.tipo_doc,
      d.numDoc ?? actual.num_doc,
      d.nombre ?? actual.nombre,
      d.telefono !== undefined ? d.telefono : actual.telefono,
      d.email !== undefined ? d.email : actual.email,
      d.direccion !== undefined ? d.direccion : actual.direccion,
      (d.activo ?? Boolean(actual.activo)) ? 1 : 0,
      id,
    ],
    usuarioApp
  );
  return obtenerCliente(id);
}
