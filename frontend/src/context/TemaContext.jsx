import { createContext, useCallback, useContext, useState } from 'react'

const TemaContext = createContext(null)
const CLAVE = 'compunex_tema'

/** Guarda si el tema es claro u oscuro y lo recuerda en el navegador. */
export function TemaProvider({ children }) {
  const [oscuro, setOscuro] = useState(() => document.documentElement.classList.contains('dark'))

  const alternarTema = useCallback(() => {
    setOscuro((actual) => {
      const nuevo = !actual
      document.documentElement.classList.toggle('dark', nuevo)
      try {
        localStorage.setItem(CLAVE, nuevo ? 'oscuro' : 'claro')
      } catch {
        /* sin almacenamiento: el tema vale hasta recargar */
      }
      return nuevo
    })
  }, [])

  return <TemaContext.Provider value={{ oscuro, alternarTema }}>{children}</TemaContext.Provider>
}

export function useTema() {
  return useContext(TemaContext)
}
