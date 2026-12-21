import { useState } from 'react'
import { Ban, Eye, Printer, Receipt } from 'lucide-react'
import { useNotificar } from '../components/Notificaciones.jsx'
import { api } from '../api/cliente.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCarga } from '../hooks/useCarga.js'
import { fechaHora, numeroComprobante, soles } from '../utils/formato.js'
import Comprobante from '../components/Comprobante.jsx'
import {
  Alerta, AreaTexto, Boton, Cargando, EncabezadoPagina, Insignia, Modal,
  Paginacion, Selector, Tabla, Tarjeta, celda, celdaDerecha,
} from '../components/ui.jsx'

export default function Ventas() {
  const [estado, setEstado] = useState('')
  const [pagina, setPagina] = useState(1)
  const { datos, error, cargando, recargar } = useCarga(
    () => api(`/ventas?pagina=${pagina}${estado ? `&estado=${estado}` : ''}`),
    [pagina, estado]
  )
  const [idVer, setIdVer] = useState(null)

  return (
    <>
      <EncabezadoPagina titulo="Ventas" descripcion="Historial de boletas y facturas" icono={Receipt} />

      <Tarjeta>
        <Selector etiqueta="Estado" className="mb-4 w-full sm:w-56" value={estado} onChange={(e) => { setEstado(e.target.value); setPagina(1) }}>
          <option value="">Todas</option>
          <option value="REGISTRADA">Registradas</option>
          <option value="ANULADA">Anuladas</option>
        </Selector>

        <Alerta>{error}</Alerta>
        {cargando && !datos ? (
          <Cargando />
        ) : (
          <>
            <Tabla
              columnas={['N°', 'Fecha', 'Comprobante', 'Cliente', 'Vendedor', 'Pago', { texto: 'Total', derecha: true }, 'Estado', '']}
              hayFilas={datos?.datos.length > 0}
              vacio="No hay ventas."
            >
              {datos?.datos.map((v) => (
                <tr key={v.id_venta}>
                  <td className={`${celda} font-mono text-xs`}>{numeroComprobante(v.id_venta)}</td>
                  <td className={`${celda} whitespace-nowrap`}>{fechaHora(v.fecha)}</td>
                  <td className={celda}>{v.tipo_comprobante}</td>
                  <td className={celda}>{v.cliente}<span className="block text-xs text-texto-3">{v.tipo_doc} {v.num_doc}</span></td>
                  <td className={celda}>{v.vendedor}</td>
                  <td className={celda}>{v.metodo_pago}</td>
                  <td className={celdaDerecha}>{soles(v.total)}</td>
                  <td className={celda}><Insignia color={v.estado === 'ANULADA' ? 'rojo' : 'verde'}>{v.estado}</Insignia></td>
                  <td className={celdaDerecha}><Boton variante="enlace" icono={Eye} onClick={() => setIdVer(v.id_venta)}>Ver</Boton></td>
                </tr>
              ))}
            </Tabla>
            <Paginacion pagina={datos?.pagina} totalPaginas={datos?.totalPaginas} total={datos?.total} onCambiar={setPagina} />
          </>
        )}
      </Tarjeta>

      {idVer && <DetalleVenta key={idVer} idVenta={idVer} onCerrar={() => setIdVer(null)} onAnulada={recargar} />}
    </>
  )
}

function DetalleVenta({ idVenta, onCerrar, onAnulada }) {
  const { puede } = useAuth()
  const notificar = useNotificar()
  const { datos: venta, error, cargando, recargar } = useCarga(() => api(`/ventas/${idVenta}`), [idVenta])

  const [motivo, setMotivo] = useState('')
  const [errorAnular, setErrorAnular] = useState('')
  const [anulando, setAnulando] = useState(false)
  const [confirmar, setConfirmar] = useState(false)

  async function anular() {
    if (motivo.trim().length < 5) {
      setErrorAnular('Escriba el motivo (mínimo 5 caracteres).')
      return
    }
    setAnulando(true)
    setErrorAnular('')
    try {
      await api(`/ventas/${idVenta}/anular`, { metodo: 'POST', datos: { motivo: motivo.trim() } })
      setConfirmar(false)
      notificar.exito('Venta anulada', 'Los productos volvieron al stock.')
      await recargar()
      onAnulada()
    } catch (err) {
      setErrorAnular(err.message)
    } finally {
      setAnulando(false)
    }
  }

  return (
    <Modal abierto titulo={`Venta N° ${numeroComprobante(idVenta)}`} onCerrar={onCerrar} ancho="max-w-2xl">
      {cargando && !venta && <Cargando />}
      <Alerta>{error}</Alerta>
      {venta && (
        <>
          <Comprobante venta={venta} />

          <div className="mt-6 flex flex-wrap justify-end gap-2 no-imprimir">
            <Boton variante="secundario" icono={Printer} onClick={() => window.print()}>Imprimir</Boton>
            {puede('ADMIN') && venta.estado === 'REGISTRADA' && !confirmar && (
              <Boton variante="peligro" icono={Ban} onClick={() => setConfirmar(true)}>Anular venta</Boton>
            )}
          </div>

          {confirmar && (
            <div className="mt-4 space-y-3 rounded-lg border border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10 p-4 no-imprimir">
              <p className="text-sm text-red-800 dark:text-red-300">
                Al anular, los productos <strong>vuelven al stock</strong> y la venta queda marcada como ANULADA. No se puede deshacer.
              </p>
              <AreaTexto etiqueta="Motivo de la anulación" maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
              <Alerta>{errorAnular}</Alerta>
              <div className="flex justify-end gap-2">
                <Boton variante="secundario" onClick={() => setConfirmar(false)}>Cancelar</Boton>
                <Boton variante="peligro" disabled={anulando} onClick={anular}>{anulando ? 'Anulando…' : 'Confirmar anulación'}</Boton>
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  )
}
