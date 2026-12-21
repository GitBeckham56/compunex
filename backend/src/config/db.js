import 'dotenv/config';
import Firebird from 'node-firebird';

// Datos de conexión leídos desde .env (nunca escritos en el código)
const opciones = {
  host: process.env.FB_HOST,
  port: Number(process.env.FB_PORT),
  database: process.env.FB_DATABASE,
  user: process.env.FB_USER,
  password: process.env.FB_PASSWORD,
  encoding: 'UTF8',
  lowercase_keys: true, // columnas en minúscula en el JSON: "nombre" en vez de "NOMBRE"
};

// Pool: 10 conexiones abiertas que se reutilizan (BD-PER-04)
const pool = Firebird.pool(10, opciones);

// Indica a Firebird qué usuario de la página hace la operación.
// Lo leen los triggers de auditoría y el kardex (BD-SEG-04).
const SQL_CONTEXTO =
  "SELECT RDB$SET_CONTEXT('USER_SESSION', 'APP_USUARIO', ?) FROM RDB$DATABASE";

/**
 * Ejecuta UNA consulta con parámetros "?" (evita la inyección SQL, BD-SEG-02).
 * Ejemplo: consultar('SELECT * FROM PRODUCTOS WHERE SKU = ?', ['LAP-LEN-001'], 'admin')
 */
export function consultar(sql, parametros = [], usuarioApp = null) {
  return new Promise((resolve, reject) => {
    pool.get((err, db) => {
      if (err) return reject(err);

      // Se envía siempre porque las conexiones del pool se reutilizan
      db.query(SQL_CONTEXTO, [usuarioApp], (err) => {
        if (err) {
          db.detach();
          return reject(err);
        }
        db.query(sql, parametros, (err, resultado) => {
          db.detach(); // devolver la conexión al pool
          if (err) return reject(err);
          resolve(resultado);
        });
      });
    });
  });
}

/**
 * Ejecuta VARIAS consultas como una sola transacción (BD-PER-03):
 * o se guardan todas (COMMIT) o no se guarda ninguna (ROLLBACK).
 *
 * Ejemplo:
 *   await transaccion('vendedor1', async (ejecutar) => {
 *     const fila = await ejecutar('EXECUTE PROCEDURE SP_CREAR_VENTA(?, ?, ?, ?)', [...]);
 *     await ejecutar('EXECUTE PROCEDURE SP_AGREGAR_PRODUCTO_VENTA(?, ?, ?)', [...]);
 *   });
 */
export function transaccion(usuarioApp, trabajo) {
  return new Promise((resolve, reject) => {
    pool.get((err, db) => {
      if (err) return reject(err);

      db.transaction(Firebird.ISOLATION_READ_COMMITTED, async (err, tx) => {
        if (err) {
          db.detach();
          return reject(err);
        }

        const ejecutar = (sql, parametros = []) =>
          new Promise((ok, falla) => {
            tx.query(sql, parametros, (e, r) => (e ? falla(e) : ok(r)));
          });

        try {
          await ejecutar(SQL_CONTEXTO, [usuarioApp]);
          const resultado = await trabajo(ejecutar);

          tx.commit((e) => {
            db.detach();
            if (e) return reject(e);
            resolve(resultado);
          });
        } catch (error) {
          tx.rollback(() => {
            db.detach();
            reject(error);
          });
        }
      });
    });
  });
}

/** Devuelve la primera fila, venga como lista o como objeto suelto. */
export function primeraFila(resultado) {
  return Array.isArray(resultado) ? resultado[0] : resultado;
}
