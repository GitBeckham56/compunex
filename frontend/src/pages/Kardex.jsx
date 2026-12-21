import { useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { api } from '../api/cliente.js'
import { useCarga } from '../hooks/useCarga.js'
import { fechaHora } from '../utils/formato.js'
import { Alerta, Cargando, EncabezadoPagina, Insignia, Paginacion, Selector, Tabla, Tarjeta, celda, celdaDerecha } from '../components/ui.jsx'

export default function Kardex() {
  const [idProducto, setIdProducto] = useState('')
  const [pagina, setPagina] = useState(1)
  const { datos: productos } = useCarga(() => api('/productos?inactivos=1'), [])
  const { datos, error, cargando } = useCarga(
    () => api(`/reportes/kardex?pagina=${pagina}${idProducto ? `&idProducto=${idProducto}` : ''}`),
    [pagina, idProducto]
  )

  return (
    <>
      <EncabezadoPagina titulo="Kardex" descripcion="Cada entrada y salida de stock, con su motivo" icono={ClipboardList} />
      <Tarjeta>
        <Selector etiqueta="Producto" className="mb-4 w-full sm:w-96" value={idProducto} onChange={(e) => { setIdProducto(e.target.value); setPagina(1) }}>
          <option value="">Todos los productos</option>
          {productos?.map((p) => <option key={p.id_producto} value={p.id_producto}>{p.sku} · {p.nombre}</option>)}
        </Selector>

        <Alerta>{error}</Alerta>
        {cargando && !datos ? (
          <Cargando />
        ) : (
          <>
            <Tabla
              columnas={['Fecha', 'Producto', 'Tipo', { texto: 'Cantidad', derecha: true }, { texto: 'Stock después', derecha: true }, 'Motivo', 'Usuario']}
              hayFilas={datos?.datos.length > 0}
              vacio="No hay movimientos."
            >
              {datos?.datos.map((m) => (
                <tr key={m.id_movimiento}>
                  <td className={`${celda} whitespace-nowrap`}>{fechaHora(m.fecha)}</td>
                  <td className={celda}>{m.producto}<span className="block text-xs text-texto-3">{m.sku}</span></td>
                  <td className={celda}><Insignia color={m.tipo === 'ENTRADA' ? 'verde' : 'rojo'}>{m.tipo}</Insignia></td>
                  <td className={celdaDerecha}>{m.tipo === 'ENTRADA' ? '+' : '−'}{m.cantidad}</td>
                  <td className={celdaDerecha}>{m.stock_resultante}</td>
                  <td className={celda}>{m.motivo}</td>
                  <td className={celda}>{m.usuario ?? '—'}</td>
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
