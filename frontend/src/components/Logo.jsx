/**
 * Logo de COMPUNEX: un monitor con un chip (computadoras + tecnología).
 * claro = ícono blanco, para fondos azules.
 */
export function IconoLogo({ tamano = 36, claro = false }) {
  const fondo = claro ? '#ffffff' : '#2563eb'
  const trazo = claro ? '#2563eb' : '#ffffff'
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill={fondo} />
      <rect x="8.5" y="9.5" width="23" height="16" rx="2.5" fill="none" stroke={trazo} strokeWidth="2.2" />
      <path d="M20 25.5v4.5M15 30.5h10" stroke={trazo} strokeWidth="2.2" strokeLinecap="round" />
      <rect x="16.5" y="14" width="7" height="7" rx="1.2" fill={trazo} />
      <path
        d="M18.5 12.3v1.4M21.5 12.3v1.4M18.5 21.3v1.4M21.5 21.3v1.4M14.8 16h1.4M14.8 19h1.4M23.8 16h1.4M23.8 19h1.4"
        stroke={trazo}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

const VARIANTES = {
  normal: { claro: false, nombre: 'text-texto', nex: 'text-blue-600 dark:text-blue-400', sub: 'text-texto-3' },
  sobreOscuro: { claro: false, nombre: 'text-white', nex: 'text-blue-400', sub: 'text-slate-400' },
  sobreAzul: { claro: true, nombre: 'text-white', nex: 'text-blue-200', sub: 'text-blue-100' },
}

/**
 * variante: "normal" (fondo claro), "sobreOscuro" (menú lateral) o "sobreAzul" (panel del login)
 */
export default function Logo({ tamano = 36, variante = 'normal', subtitulo = 'Tienda de computadoras' }) {
  const v = VARIANTES[variante]
  return (
    <div className="flex items-center gap-3">
      <IconoLogo tamano={tamano} claro={v.claro} />
      <div className="leading-tight">
        <p className={`text-lg font-extrabold tracking-wide ${v.nombre}`}>
          COMPU<span className={v.nex}>NEX</span>
        </p>
        {subtitulo && <p className={`text-xs ${v.sub}`}>{subtitulo}</p>}
      </div>
    </div>
  )
}
