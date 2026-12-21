import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { api } from '../api/cliente.js'
import { useCarga } from '../hooks/useCarga.js'
import { fechaHora } from '../utils/formato.js'
import { Alerta, Cargando, EncabezadoPagina, Insignia, Paginacion, Selector, Tabla, Tarjeta, celda } from '../components/ui.jsx'

const COLOR_OPERACION = { INSERT: 'verde', UPDATE: 'ambar', DELETE: 'rojo' }

/** Muestra "CAMPO=valor; CAMPO=valor" como una lista legible. */
function Valores({ texto }) {
  if (!texto) return <span className="text-texto-3">—</span>
  return (
    <ul className="space-y-0.5 font-mono text-xs">
      {texto.split('; ').map((par) => <li key={par} className="break-all">{par}</li>)}
    </ul>
  )
}

export default function Auditoria() {
  const [tabla, setTabla] = useState('')
  const [pagina, setPagina] = useState(1)
  const { datos, error, cargando } = useCarga(
    () => api(`/reportes/auditoria?pagina=${pagina}${tabla ? `&tabla=${tabla}` : ''}`),
    [pagina, tabla]
  )

  return (
    <>
      <EncabezadoPagina titulo="Auditoría" descripcion="Cambios registrados automáticamente por los triggers de Firebird" icono={ShieldCheck} />
      <Tarjeta>
        <Selector etiqueta="Tabla" className="mb-4 w-full sm:w-56" value={tabla} onChange={(e) => { setTabla(e.target.value); setPagina(1) }}>
          <option value="">Todas</option>
          <option value="PRODUCTOS">Productos</option>
          <option value="CLIENTES">Clientes</option>
          <option value="VENTAS">Ventas</option>
        </Selector>

        <Alerta>{error}</Alerta>
        {cargando && !datos ? (
          <Cargando />
        ) : (
          <>
            <Tabla columnas={['Fecha', 'Tabla', 'Operación', 'Registro', 'Usuario', 'Antes', 'Después']} hayFilas={datos?.datos.length > 0} vacio="No hay registros de auditoría.">
              {datos?.datos.map((a) => (
                <tr key={a.id_auditoria}>
                  <td className={`${celda} whitespace-nowrap`}>{fechaHora(a.fecha)}</td>
                  <td className={celda}>{a.tabla}</td>
                  <td className={celda}><Insignia color={COLOR_OPERACION[a.operacion]}>{a.operacion}</Insignia></td>
                  <td className={`${celda} tabular-nums`}>#{a.id_registro}</td>
                  <td className={celda}>
                    {a.usuario_app ?? '—'}
                    <span className="block text-xs text-texto-3">BD: {a.usuario_bd}{a.ip_origen ? ` · ${a.ip_origen}` : ''}</span>
                  </td>
                  <td className={`${celda} min-w-56`}><Valores texto={a.valores_anteriores} /></td>
                  <td className={`${celda} min-w-56`}><Valores texto={a.valores_nuevos} /></td>
                </tr>
              ))}
            </Tabla>
            <Paginacion pagina={datos?.pagina} totalPaginas={datos?.totalPaginas} total={datos?.total} onCambiar={setPagina} />
          </>
        )}
      </Tarjeta>
    </>
  )
}
