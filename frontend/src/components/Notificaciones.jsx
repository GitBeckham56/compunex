import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'

/*
 * Avisos emergentes ("toasts") que aparecen en la esquina y se cierran solos.
 * Uso:  const notificar = useNotificar()
 *       notificar.exito('Venta registrada', 'Boleta N° 000006')
 */

const NotificacionesContext = createContext(null)

const ESTILOS = {
  exito: { icono: CircleCheck, color: 'text-emerald-500', barra: 'bg-emerald-500' },
  error: { icono: CircleAlert, color: 'text-red-500', barra: 'bg-red-500' },
  info: { icono: Info, color: 'text-blue-500', barra: 'bg-blue-500' },
}

export function NotificacionesProvider({ children }) {
  const [avisos, setAvisos] = useState([])
  const contador = useRef(0)

  const cerrar = useCallback((id) => setAvisos((lista) => lista.filter((a) => a.id !== id)), [])

  const agregar = useCallback(
    (tipo, titulo, mensaje) => {
      const id = ++contador.current
      setAvisos((lista) => [...lista.slice(-3), { id, tipo, titulo, mensaje }]) // máximo 4 a la vez
      setTimeout(() => cerrar(id), tipo === 'error' ? 6000 : 4000)
    },
    [cerrar]
  )

  const notificar = useMemo(
    () => ({
      exito: (titulo, mensaje) => agregar('exito', titulo, mensaje),
      error: (titulo, mensaje) => agregar('error', titulo, mensaje),
      info: (titulo, mensaje) => agregar('info', titulo, mensaje),
    }),
    [agregar]
  )

  return (
    <NotificacionesContext.Provider value={notificar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-3 no-imprimir">
        {avisos.map((a) => {
          const { icono: Icono, color, barra } = ESTILOS[a.tipo]
          return (
            <div
              key={a.id}
              role={a.tipo === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex animate-entrar overflow-hidden rounded-xl border border-borde bg-superficie shadow-lg"
            >
              <span className={`w-1.5 shrink-0 ${barra}`} />
              <div className="flex flex-1 items-start gap-3 p-4">
                <Icono className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-texto">{a.titulo}</p>
                  {a.mensaje && <p className="mt-0.5 text-sm text-texto-2">{a.mensaje}</p>}
                </div>
                <button type="button" onClick={() => cerrar(a.id)} aria-label="Cerrar aviso" className="text-texto-3 hover:text-texto">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </NotificacionesContext.Provider>
  )
}

export function useNotificar() {
  return useContext(NotificacionesContext)
}
