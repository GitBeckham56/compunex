import { useEffect, useId } from 'react'
import { ChevronLeft, ChevronRight, Moon, Sun, X } from 'lucide-react'
import { useTema } from '../context/TemaContext.jsx'

/*
 * Componentes de interfaz reutilizables.
 * Usan los colores "fondo, superficie, borde, texto…" de index.css,
 * por eso funcionan igual en modo claro y oscuro.
 */

const VARIANTES = {
  primario: 'bg-blue-600 text-white shadow-sm hover:bg-blue-700 disabled:bg-blue-400/60',
  secundario: 'bg-superficie text-texto border border-borde-fuerte hover:bg-superficie-2 disabled:text-texto-3',
  peligro: 'bg-red-600 text-white shadow-sm hover:bg-red-700 disabled:bg-red-400/60',
  exito: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 disabled:bg-emerald-500/40',
  fantasma: 'text-texto-2 hover:bg-superficie-2 hover:text-texto',
  enlace: 'text-blue-600 hover:text-blue-800 hover:underline dark:text-blue-400 dark:hover:text-blue-300',
}

export function Boton({ variante = 'primario', icono: Icono, className = '', type = 'button', children, ...props }) {
  const tamano = variante === 'enlace' ? 'px-1 py-1' : 'rounded-lg px-4 py-2'
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 text-sm font-medium transition
        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-fondo
        disabled:cursor-not-allowed ${tamano} ${VARIANTES[variante]} ${className}`}
      {...props}
    >
      {Icono && <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />}
      {children}
    </button>
  )
}

export const estiloEntrada = (error) =>
  `w-full rounded-lg border bg-superficie px-3 py-2 text-sm text-texto placeholder:text-texto-3
   focus:outline-none focus:ring-2 focus:ring-blue-500 ${error ? 'border-red-400' : 'border-borde-fuerte'}`

function Etiqueta({ id, children }) {
  return (
    <label htmlFor={id} className="mb-1 block text-sm font-medium text-texto-2">
      {children}
    </label>
  )
}

function MensajeCampo({ error, ayuda }) {
  if (error) return <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
  if (ayuda) return <p className="mt-1 text-xs text-texto-3">{ayuda}</p>
  return null
}

export function Campo({ etiqueta, error, ayuda, className = '', ...props }) {
  const id = useId()
  return (
    <div className={className}>
      {etiqueta && <Etiqueta id={id}>{etiqueta}</Etiqueta>}
      <input id={id} aria-invalid={Boolean(error)} className={estiloEntrada(error)} {...props} />
      <MensajeCampo error={error} ayuda={ayuda} />
    </div>
  )
}

export function Selector({ etiqueta, error, ayuda, className = '', children, ...props }) {
  const id = useId()
  return (
    <div className={className}>
      {etiqueta && <Etiqueta id={id}>{etiqueta}</Etiqueta>}
      <select id={id} aria-invalid={Boolean(error)} className={estiloEntrada(error)} {...props}>
        {children}
      </select>
      <MensajeCampo error={error} ayuda={ayuda} />
    </div>
  )
}

export function AreaTexto({ etiqueta, error, ayuda, className = '', ...props }) {
  const id = useId()
  return (
    <div className={className}>
      {etiqueta && <Etiqueta id={id}>{etiqueta}</Etiqueta>}
      <textarea id={id} rows={3} aria-invalid={Boolean(error)} className={estiloEntrada(error)} {...props} />
      <MensajeCampo error={error} ayuda={ayuda} />
    </div>
  )
}

export function Casilla({ etiqueta, ...props }) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <input id={id} type="checkbox" className="h-4 w-4 rounded border-borde-fuerte accent-blue-600" {...props} />
      <label htmlFor={id} className="text-sm text-texto-2">{etiqueta}</label>
    </div>
  )
}

export function Tarjeta({ titulo, icono: Icono, acciones, children, className = '', sinRelleno = false }) {
  return (
    <section className={`rounded-2xl border border-borde bg-superficie shadow-sm ${className}`}>
      {(titulo || acciones) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borde px-5 py-3.5">
          {titulo && (
            <h2 className="flex items-center gap-2 text-base font-semibold text-texto">
              {Icono && <Icono className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />}
              {titulo}
            </h2>
          )}
          {acciones}
        </div>
      )}
      <div className={sinRelleno ? '' : 'p-5'}>{children}</div>
    </section>
  )
}

export function EncabezadoPagina({ titulo, descripcion, icono: Icono, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-3">
        {Icono && (
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400">
            <Icono className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-bold text-texto">{titulo}</h1>
          {descripcion && <p className="mt-0.5 text-sm text-texto-2">{descripcion}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

const ESTILO_ALERTA = {
  error: 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300',
  exito: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
  aviso: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
  info: 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300',
}

export function Alerta({ tipo = 'error', children, className = '' }) {
  if (!children) return null
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${ESTILO_ALERTA[tipo]} ${className}`}>
      {children}
    </div>
  )
}

const COLORES_INSIGNIA = {
  gris: 'bg-slate-500/10 text-texto-2',
  verde: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  rojo: 'bg-red-500/15 text-red-700 dark:text-red-300',
  azul: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
  ambar: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
}

export function Insignia({ color = 'gris', children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLORES_INSIGNIA[color]}`}>
      {children}
    </span>
  )
}

export function Cargando({ texto = 'Cargando…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-sm text-texto-2" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-borde-fuerte border-t-blue-600" />
      {texto}
    </div>
  )
}

/** Tabla con encabezados; muestra un mensaje cuando no hay filas. */
export function Tabla({ columnas, hayFilas, vacio = 'No hay registros.', children }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-borde">
      <table className="min-w-full divide-y divide-borde text-sm">
        <thead className="bg-superficie-2">
          <tr>
            {columnas.map((c) => {
              const col = typeof c === 'string' ? { texto: c } : c
              return (
                <th
                  key={col.texto}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-texto-3 ${col.derecha ? 'text-right' : 'text-left'}`}
                >
                  {col.texto}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-borde bg-superficie text-texto">
          {hayFilas ? (
            children
          ) : (
            <tr>
              <td colSpan={columnas.length} className="px-4 py-10 text-center text-texto-2">
                {vacio}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export const celda = 'px-4 py-3 align-top'
export const celdaDerecha = 'px-4 py-3 align-top text-right tabular-nums'
export const textoSecundario = 'block text-xs text-texto-3'

export function Paginacion({ pagina, totalPaginas, total, onCambiar }) {
  if (!totalPaginas) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-4 text-sm text-texto-2">
      <span>{total} registro(s) · Página {pagina} de {totalPaginas}</span>
      <div className="flex gap-2">
        <Boton variante="secundario" icono={ChevronLeft} disabled={pagina <= 1} onClick={() => onCambiar(pagina - 1)}>
          Anterior
        </Boton>
        <Boton variante="secundario" disabled={pagina >= totalPaginas} onClick={() => onCambiar(pagina + 1)}>
          Siguiente <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Boton>
      </div>
    </div>
  )
}

/** Ventana emergente. Se cierra con Escape o con el botón ✕. */
export function Modal({ abierto, titulo, onCerrar, children, ancho = 'max-w-lg' }) {
  useEffect(() => {
    if (!abierto) return
    const alPresionar = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [abierto, onCerrar])

  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-[2px] sm:items-center">
      <div role="dialog" aria-modal="true" aria-label={titulo} className={`w-full ${ancho} animate-entrar rounded-2xl border border-borde bg-superficie shadow-2xl`}>
        <div className="flex items-center justify-between border-b border-borde px-5 py-3.5 no-imprimir">
          <h2 className="text-lg font-semibold text-texto">{titulo}</h2>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-texto-3 hover:bg-superficie-2 hover:text-texto"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}

/** Botón para cambiar entre modo claro y oscuro. */
export function BotonTema({ className = '' }) {
  const { oscuro, alternarTema } = useTema()
  const Icono = oscuro ? Sun : Moon
  return (
    <button
      type="button"
      onClick={alternarTema}
      aria-label={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      title={oscuro ? 'Modo claro' : 'Modo oscuro'}
      className={`rounded-lg p-2 text-texto-2 transition hover:bg-superficie-2 hover:text-texto ${className}`}
    >
      <Icono className="h-5 w-5" />
    </button>
  )
}
