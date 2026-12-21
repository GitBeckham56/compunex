/**
 * Lee ?pagina=2&limite=20 de la URL (ARQ-04: paginación).
 * Siempre devuelve enteros seguros, por eso pueden ir dentro del SQL.
 */
export function leerPaginacion(query, { limitePorDefecto = 20, limiteMaximo = 100 } = {}) {
  const pagina = Math.max(1, parseInt(query.pagina, 10) || 1);
  const limite = Math.min(limiteMaximo, Math.max(1, parseInt(query.limite, 10) || limitePorDefecto));
  return { pagina, limite, desde: (pagina - 1) * limite };
}

/** Texto SQL para traer solo una página de resultados. */
export function sqlPagina({ desde, limite }) {
  return `OFFSET ${desde} ROWS FETCH NEXT ${limite} ROWS ONLY`;
}

/** Forma estándar de responder una lista paginada. */
export function respuestaPaginada(datos, total, { pagina, limite }) {
  return {
    datos,
    pagina,
    limite,
    total,
    totalPaginas: Math.max(1, Math.ceil(total / limite)),
  };
}
