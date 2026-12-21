import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, guardarSesion, leerSesion } from '../api/cliente.js'

const AuthContext = createContext(null)

// ¿El token todavía no vence? (se lee la fecha "exp" que trae el JWT)
function tokenVigente(token) {
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const datos = JSON.parse(atob(parte))
    return datos.exp * 1000 > Date.now()
  } catch {
    return false
  }
}

function sesionInicial() {
  const { token, usuario } = leerSesion()
  if (token && usuario && tokenVigente(token)) return usuario
  guardarSesion(null)
  return null
}

/** Guarda quién inició sesión y lo comparte con todas las pantallas. */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(sesionInicial)

  const login = useCallback(async (username, password) => {
    const respuesta = await api('/auth/login', { metodo: 'POST', datos: { username, password } })
    guardarSesion(respuesta.token, respuesta.usuario)
    setUsuario(respuesta.usuario)
  }, [])

  const logout = useCallback(() => {
    guardarSesion(null)
    setUsuario(null)
  }, [])

  // Si el backend responde 401 (sesión vencida), se cierra la sesión
  useEffect(() => {
    window.addEventListener('sesion-expirada', logout)
    return () => window.removeEventListener('sesion-expirada', logout)
  }, [logout])

  // ¿El usuario tiene alguno de estos roles?
  const puede = useCallback((...roles) => Boolean(usuario && roles.includes(usuario.rol)), [usuario])

  return (
    <AuthContext.Provider value={{ usuario, login, logout, puede }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
