import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Carga datos de la API y maneja los estados "cargando" y "error".
 * Ejemplo: const { datos, cargando, error, recargar } = useCarga(() => api('/productos'), [])
 */
export function useCarga(funcion, dependencias = []) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const ultimaPeticion = useRef(0)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cargar = useCallback(async () => {
    const numero = ++ultimaPeticion.current
    setCargando(true)
    setError('')
    try {
      const resultado = await funcion()
      // Si mientras tanto se pidió otra cosa (por ejemplo, al escribir), se ignora esta respuesta
      if (numero === ultimaPeticion.current) setDatos(resultado)
    } catch (e) {
      if (numero === ultimaPeticion.current) setError(e.message)
    } finally {
      if (numero === ultimaPeticion.current) setCargando(false)
    }
  }, dependencias)

  useEffect(() => {
    cargar()
  }, [cargar])

  return { datos, error, cargando, recargar: cargar }
}

/** Espera a que el usuario deje de escribir antes de buscar. */
export function useRetraso(valor, ms = 300) {
  const [retrasado, setRetrasado] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setRetrasado(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return retrasado
}
