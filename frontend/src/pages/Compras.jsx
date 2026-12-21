import { useState } from 'react'
import { Eye, Plus, Truck } from 'lucide-react'
import { useNotificar } from '../components/Notificaciones.jsx'
import { api } from '../api/cliente.js'
import { useCarga } from '../hooks/useCarga.js'
import { fechaHora, soles } from '../utils/formato.js'
import {
  Alerta, Boton, Cargando, Campo, EncabezadoPagina, Modal, Paginacion,
  Selector, Tabla, Tarjeta, celda, celdaDerecha,
} from '../components/ui.jsx'

export default function Compras() {
  const [pagina, setPagina] = useState(1)
  const { datos, error, cargando, recargar } = useCarga(() => api(`/compras?pagina=${pagina}`), [pagina])
  const [nueva, setNueva] = useState(false)
  const [idVer, setIdVer] = useState(null)

  return (
    <>
      <EncabezadoPagina titulo="Compras" descripcion="Ingreso de mercadería de proveedores" icono={Truck}>
        <Boton icono={Plus} onClick={() => setNueva(true)}>Registrar compra</Boton>
      </EncabezadoPagina>

      <Tarjeta>
        <Alerta>{error}</Alerta>
        {cargando && !datos ? (
          <Cargando />
        ) : (
          <>
            <Tabla columnas={['N°', 'Fecha', 'Documento', 'Proveedor', 'Registrado por', { texto: 'Total', derecha: true }, '']} hayFilas={datos?.datos.length > 0} vacio="No hay compras registradas.">
              {datos?.datos.map((c) => (
                <tr key={c.id_compra}>
                  <td className={`${celda} font-mono text-xs`}>{c.id_compra}</td>
                  <td className={`${celda} whitespace-nowrap`}>{fechaHora(c.fecha)}</td>
                  <td className={`${celda} font-mono text-xs`}>{c.num_documento}</td>
                  <td className={celda}>{c.proveedor}<span className="block text-xs text-texto-3">RUC {c.ruc}</span></td>
                  <td className={celda}>{c.registrado_por}</td>
                  <td className={celdaDerecha}>{soles(c.total)}</td>
                  <td className={celdaDerecha}><Boton variante="enlace" icono={Eye} onClick={() => setIdVer(c.id_compra)}>Ver</Boton></td>
                </tr>
              ))}
            </Tabla>
            <Paginacion pagina={datos?.pagina} totalPaginas={datos?.totalPaginas} total={datos?.total} onCambiar={setPagina} />
          </>
        )}
      </Tarjeta>

      {nueva && (
        <NuevaCompra
          onCerrar={() => setNueva(false)}
          onGuardada={() => {
            setNueva(false)
            setPagina(1)
            recargar()
          }}
        />
      )}
      {idVer && <DetalleCompra key={idVer} idCompra={idVer} onCerrar={() => setIdVer(null)} />}
    </>
  )
}

const lineaVacia = () => ({ idProducto: '', cantidad: 1, costoUnitario: '' })

function NuevaCompra({ onCerrar, onGuardada }) {
  const notificar = useNotificar()
  const { datos: proveedores } = useCarga(() => api('/catalogos/proveedores'), [])
  const { datos: productos } = useCarga(() => api('/productos'), [])

  const [idProveedor, setIdProveedor] = useState('')
  const [numDocumento, setNumDocumento] = useState('')
  const [lineas, setLineas] = useState([lineaVacia()])
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cambiarLinea = (i, campo, valor) =>
    setLineas(lineas.map((l, j) => (j === i ? { ...l, [campo]: valor } : l)))

  const total = lineas.reduce((s, l) => s + (Number(l.cantidad) || 0) * (Number(l.costoUnitario) || 0), 0)
  const precioDe = (id) => productos?.find((p) => p.id_producto === Number(id))?.precio_venta

  async function guardar(e) {
    e.preventDefault()
    // Validación en la página
    if (!idProveedor) return setError('Elija el proveedor.')
    if (!numDocumento.trim()) return setError('Escriba el número de documento del proveedor.')
    for (const [i, l] of lineas.entries()) {
      if (!l.idProducto) return setError(`Línea ${i + 1}: elija un producto.`)
      if (!(Number.isInteger(Number(l.cantidad)) && Number(l.cantidad) > 0)) return setError(`Línea ${i + 1}: la cantidad debe ser un entero mayor que 0.`)
      if (!(Number(l.costoUnitario) > 0)) return setError(`Línea ${i + 1}: el costo debe ser mayor que 0.`)
      if (Number(l.costoUnitario) > Number(precioDe(l.idProducto))) return setError(`Línea ${i + 1}: el costo supera el precio de venta (${soles(precioDe(l.idProducto))}).`)
    }

    setGuardando(true)
    setError('')
    try {
      await api('/compras', {
        metodo: 'POST',
        datos: {
          idProveedor: Number(idProveedor),
          numDocumento: numDocumento.trim(),
          items: lineas.map((l) => ({ idProducto: Number(l.idProducto), cantidad: Number(l.cantidad), costoUnitario: Number(l.costoUnitario) })),
        },
      })
      notificar.exito('Compra registrada', 'El stock de los productos fue actualizado.')
      onGuardada()
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal abierto titulo="Registrar compra" onCerrar={onCerrar} ancho="max-w-3xl">
      <form onSubmit={guardar} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Selector etiqueta="Proveedor" value={idProveedor} onChange={(e) => setIdProveedor(e.target.value)}>
            <option value="">— Elegir —</option>
            {proveedores?.map((p) => <option key={p.id_proveedor} value={p.id_proveedor}>{p.razon_social}</option>)}
          </Selector>
          <Campo etiqueta="N° de documento del proveedor" placeholder="F001-00001234" maxLength={20} value={numDocumento} onChange={(e) => setNumDocumento(e.target.value)} />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-texto-2">Productos</p>
          {lineas.map((l, i) => (
            <div key={i} className="grid grid-cols-12 items-end gap-2 rounded-lg bg-superficie-2 p-3">
              <Selector etiqueta="Producto" className="col-span-12 sm:col-span-6" value={l.idProducto} onChange={(e) => cambiarLinea(i, 'idProducto', e.target.value)}>
                <option value="">— Elegir —</option>
                {productos?.map((p) => <option key={p.id_producto} value={p.id_producto}>{p.sku} · {p.nombre}</option>)}
              </Selector>
              <Campo etiqueta="Cantidad" type="number" min="1" step="1" className="col-span-4 sm:col-span-2" value={l.cantidad} onChange={(e) => cambiarLinea(i, 'cantidad', e.target.value)} />
              <Campo etiqueta="Costo unit." type="number" min="0.01" step="0.01" className="col-span-5 sm:col-span-3"
                value={l.costoUnitario} onChange={(e) => cambiarLinea(i, 'costoUnitario', e.target.value)}
                ayuda={l.idProducto ? `Venta: ${soles(precioDe(l.idProducto))}` : undefined} />
              <button type="button" aria-label="Quitar línea" disabled={lineas.length === 1}
                className="col-span-3 mb-2 text-sm text-texto-3 hover:text-red-600 disabled:opacity-30 sm:col-span-1"
                onClick={() => setLineas(lineas.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          ))}
          <Boton variante="secundario" icono={Plus} onClick={() => setLineas([...lineas, lineaVacia()])}>Agregar producto</Boton>
        </div>

        <p className="text-right text-lg font-bold tabular-nums">Total: {soles(total)}</p>
        <Alerta>{error}</Alerta>

        <div className="flex justify-end gap-2">
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" disabled={guardando}>{guardando ? 'Registrando…' : 'Registrar compra'}</Boton>
        </div>
      </form>
    </Modal>
  )
}

function DetalleCompra({ idCompra, onCerrar }) {
  const { datos: compra, error, cargando } = useCarga(() => api(`/compras/${idCompra}`), [idCompra])
  return (
    <Modal abierto titulo={`Compra N° ${idCompra}`} onCerrar={onCerrar} ancho="max-w-2xl">
      {cargando && <Cargando />}
      <Alerta>{error}</Alerta>
      {compra && (
        <div className="space-y-4 text-sm">
          <dl className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            <div><dt className="inline text-texto-2">Proveedor: </dt><dd className="inline">{compra.proveedor}</dd></div>
            <div><dt className="inline text-texto-2">Documento: </dt><dd className="inline font-mono">{compra.num_documento}</dd></div>
            <div><dt className="inline text-texto-2">Fecha: </dt><dd className="inline">{fechaHora(compra.fecha)}</dd></div>
            <div><dt className="inline text-texto-2">Registrado por: </dt><dd className="inline">{compra.registrado_por}</dd></div>
          </dl>
          <Tabla columnas={['Producto', { texto: 'Cant.', derecha: true }, { texto: 'Costo', derecha: true }, { texto: 'Importe', derecha: true }]} hayFilas={compra.detalle.length > 0}>
            {compra.detalle.map((d) => (
              <tr key={d.id_producto}>
                <td className={celda}>{d.nombre}<span className="block text-xs text-texto-3">{d.sku}</span></td>
                <td className={celdaDerecha}>{d.cantidad}</td>
                <td className={celdaDerecha}>{soles(d.costo_unitario)}</td>
                <td className={celdaDerecha}>{soles(d.subtotal)}</td>
              </tr>
            ))}
          </Tabla>
          <p className="text-right text-base font-bold tabular-nums">Total: {soles(compra.total)}</p>
        </div>
      )}
    </Modal>
  )
}
