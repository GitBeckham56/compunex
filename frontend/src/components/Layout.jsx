import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { MENU, NOMBRE_ROL } from '../config/menu.js'
import Logo from './Logo.jsx'
import { BotonTema } from './ui.jsx'

const iniciales = (nombre = '') =>
  nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()

/** Estructura común: menú lateral + barra superior + contenido de la pantalla. */
export default function Layout() {
  const { usuario, logout } = useAuth()
  const [menuAbierto, setMenuAbierto] = useState(false)

  // Solo se muestran las opciones que el rol puede usar
  const opciones = MENU.filter((o) => o.roles.includes(usuario.rol))

  return (
    <div className="min-h-screen lg:flex">
      {/* ---------- Menú lateral ---------- */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col bg-slate-900 text-slate-300 transition-transform
          dark:bg-slate-950 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menuAbierto ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Logo variante="sobreOscuro" tamano={34} subtitulo="Tienda de computadoras" />
          <button type="button" className="rounded-md p-1 text-slate-400 hover:text-white lg:hidden" onClick={() => setMenuAbierto(false)} aria-label="Cerrar menú">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Menú principal">
          <p className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Menú</p>
          {opciones.map(({ ruta, texto, icono: Icono }) => (
            <NavLink
              key={ruta}
              to={ruta}
              end={ruta === '/'}
              onClick={() => setMenuAbierto(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icono className="h-[18px] w-[18px]" aria-hidden="true" />
              {texto}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
              {iniciales(usuario.nombre)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{usuario.nombre}</p>
              <p className="text-xs text-slate-400">{NOMBRE_ROL[usuario.rol]}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Fondo oscuro detrás del menú en celulares */}
      {menuAbierto && <div className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden" onClick={() => setMenuAbierto(false)} />}

      <div className="min-w-0 flex-1">
        {/* ---------- Barra superior ---------- */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-borde bg-superficie/80 px-4 backdrop-blur lg:px-8 no-imprimir">
          <button type="button" className="rounded-lg p-2 text-texto-2 hover:bg-superficie-2 lg:hidden" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú">
            <Menu className="h-5 w-5" />
          </button>
          <p className="hidden text-sm text-texto-3 lg:block">
            {new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>

          <div className="flex items-center gap-2">
            <BotonTema />
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-semibold text-texto">{usuario.username}</span>
              <span className="block text-xs text-texto-3">{NOMBRE_ROL[usuario.rol]}</span>
            </span>
            <button
              type="button"
              onClick={logout}
              className="ml-2 inline-flex items-center gap-2 rounded-lg border border-borde-fuerte px-3 py-1.5 text-sm text-texto-2 hover:bg-superficie-2 hover:text-texto"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
