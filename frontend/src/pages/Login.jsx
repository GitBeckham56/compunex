import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Eye, EyeOff, Lock, PackageCheck, ShieldCheck, ShoppingCart, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useNotificar } from '../components/Notificaciones.jsx'
import Logo from '../components/Logo.jsx'
import { Alerta, BotonTema, Boton } from '../components/ui.jsx'

const VENTAJAS = [
  { icono: ShoppingCart, titulo: 'Punto de venta ágil', texto: 'Boletas y facturas con el IGV calculado al instante.' },
  { icono: PackageCheck, titulo: 'Stock siempre al día', texto: 'Cada compra y venta queda registrada en el kardex.' },
  { icono: ShieldCheck, titulo: 'Acceso por roles', texto: 'Cada empleado ve solo lo que necesita, y todo queda auditado.' },
]

/** Ilustración simple de una laptop con un gráfico de ventas (dibujada con SVG). */
function Ilustracion() {
  return (
    <svg viewBox="0 0 320 200" className="w-full max-w-sm" aria-hidden="true">
      <rect x="40" y="10" width="240" height="150" rx="12" fill="#1e40af" stroke="#93c5fd" strokeOpacity=".4" />
      <rect x="52" y="22" width="216" height="126" rx="6" fill="#0f172a" fillOpacity=".55" />
      {[40, 70, 55, 95, 80, 110].map((alto, i) => (
        <rect key={i} x={72 + i * 32} y={130 - alto} width="18" height={alto} rx="4" fill="#60a5fa" fillOpacity={0.45 + i * 0.09} />
      ))}
      <polyline points="81,95 113,70 145,82 177,48 209,58 241,30" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="241" cy="30" r="4.5" fill="#fff" />
      <path d="M14 160h292l-16 22a10 10 0 0 1-8 4H38a10 10 0 0 1-8-4z" fill="#1d4ed8" stroke="#93c5fd" strokeOpacity=".4" />
      <rect x="135" y="163" width="50" height="5" rx="2.5" fill="#93c5fd" fillOpacity=".5" />
    </svg>
  )
}

export default function Login() {
  const { usuario, login } = useAuth()
  const notificar = useNotificar()
  const navegar = useNavigate()
  const ubicacion = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [verClave, setVerClave] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Si ya inició sesión, no tiene sentido mostrar el login
  if (usuario) return <Navigate to="/" replace />

  async function enviar(e) {
    e.preventDefault()
    // Validación en la página (el backend vuelve a validar)
    if (!username.trim() || !password) {
      setError('Ingrese usuario y contraseña.')
      return
    }
    setEnviando(true)
    setError('')
    try {
      await login(username.trim(), password)
      notificar.exito('¡Bienvenido!', 'Sesión iniciada correctamente.')
      navegar(ubicacion.state?.desde || '/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* ---------- Panel de marca (solo en pantallas grandes) ---------- */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-blue-400/10" />

        <Logo variante="sobreAzul" tamano={44} />

        <div className="relative space-y-8">
          <div>
            <h1 className="text-4xl font-bold leading-tight">
              Ventas e inventario
              <br />
              <span className="text-blue-200">bajo control.</span>
            </h1>
            <p className="mt-3 max-w-md text-blue-100">
              El sistema de gestión de COMPUNEX para atender, vender y controlar el stock de la tienda.
            </p>
          </div>
          <Ilustracion />
          <ul className="space-y-4">
            {VENTAJAS.map(({ icono: Icono, titulo, texto }) => (
              <li key={titulo} className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icono className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">{titulo}</p>
                  <p className="text-sm text-blue-100">{texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-blue-200">© {new Date().getFullYear()} COMPUNEX · Lima, Perú</p>
      </aside>

      {/* ---------- Formulario ---------- */}
      <main className="relative flex items-center justify-center bg-fondo p-6">
        <BotonTema className="absolute right-4 top-4" />

        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo tamano={44} />
          </div>

          <h2 className="text-2xl font-bold text-texto">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-texto-2">Ingrese con su usuario de empleado.</p>

          <form onSubmit={enviar} className="mt-8 space-y-5" noValidate>
            <div>
              <label htmlFor="usuario" className="mb-1 block text-sm font-medium text-texto-2">Usuario</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-texto-3" aria-hidden="true" />
                <input
                  id="usuario"
                  autoComplete="username"
                  autoFocus
                  maxLength={30}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-borde-fuerte bg-superficie py-2.5 pl-10 pr-3 text-sm text-texto focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="clave" className="mb-1 block text-sm font-medium text-texto-2">Contraseña</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-texto-3" aria-hidden="true" />
                <input
                  id="clave"
                  type={verClave ? 'text' : 'password'}
                  autoComplete="current-password"
                  maxLength={100}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-borde-fuerte bg-superficie py-2.5 pl-10 pr-10 text-sm text-texto focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setVerClave(!verClave)}
                  aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-texto-3 hover:text-texto"
                >
                  {verClave ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Alerta>{error}</Alerta>

            <Boton type="submit" className="w-full py-2.5" disabled={enviando}>
              {enviando ? 'Ingresando…' : 'Ingresar'}
            </Boton>
          </form>

          <p className="mt-8 text-center text-xs text-texto-3">
            ¿Olvidó su contraseña? Solicite el desbloqueo al administrador.
          </p>
        </div>
      </main>
    </div>
  )
}
