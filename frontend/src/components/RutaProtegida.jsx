import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import { Alerta } from './ui.jsx'

/**
 * Protege una pantalla: sin sesión → al login; sin el rol necesario → aviso.
 * (El backend vuelve a verificar los permisos en cada petición.)
 */
export default function RutaProtegida({ roles, children }) {
  const { usuario } = useAuth()
  const ubicacion = useLocation()

  if (!usuario) {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />
  }
  if (roles && !roles.includes(usuario.rol)) {
    return <Alerta>No tiene permiso para ver esta pantalla.</Alerta>
  }
  return children
}
