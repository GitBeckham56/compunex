import { useState } from 'react'
import { Package, Pencil, Plus } from 'lucide-react'
import { useNotificar } from '../components/Notificaciones.jsx'
import { api } from '../api/cliente.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCarga, useRetraso } from '../hooks/useCarga.js'
import { soles } from '../utils/formato.js'
import {
  Alerta, AreaTexto, Boton, Cargando, Campo, Casilla, EncabezadoPagina, Insignia,
  Modal, Selector, Tabla, Tarjeta, celda, celdaDerecha,
} from '../components/ui.jsx'

export default function Productos() {
  const { puede } = useAuth()
  const editable = puede('ADMIN', 'ALMACEN')

  const [busqueda, setBusqueda] = useState('')
  const [verInactivos, setVerInactivos] = useState(false)
  const q = useRetraso(busqueda)

  const { datos: productos, error, cargando, recargar } = useCarga(
    () => api(`/productos?q=${encodeURIComponent(q)}${verInactivos ? '&inactivos=1' : ''}`),
    [q, verInactivos]
  )

  // null = cerrado · {} = nuevo · producto = editar
  const [editando, setEditando] = useState(null)

  return (
    <>
      <EncabezadoPagina titulo="Productos" descripcion="Catálogo, precios y stock" icono={Package}>
        {editable && <Boton icono={Plus} onClick={() => setEditando({})}>Nuevo producto</Boton>}
      </EncabezadoPagina>

      <Tarjeta>
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <Campo
            etiqueta="Buscar por nombre o SKU"
            placeholder="Ej.: laptop o LAP-LEN"
            className="w-full sm:w-80"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          {editable && (
            <Casilla etiqueta="Mostrar inactivos" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />
          )}
        </div>

        <Alerta>{error}</Alerta>
        {cargando && !productos ? (
          <Cargando />
        ) : (
          <Tabla
            columnas={[
              'SKU', 'Producto', 'Categoría', 'Marca',
              ...(editable ? [{ texto: 'Costo', derecha: true }] : []),
              { texto: 'Precio', derecha: true }, { texto: 'Stock', derecha: true }, '',
            ]}
            hayFilas={productos?.length > 0}
            vacio="No se encontraron productos."
          >
            {productos?.map((p) => (
              <tr key={p.id_producto} className={p.activo ? '' : 'opacity-50'}>
                <td className={`${celda} font-mono text-xs`}>{p.sku}</td>
                <td className={celda}>
                  {p.nombre}
                  {!p.activo && <span className="ml-2"><Insignia>Inactivo</Insignia></span>}
                </td>
                <td className={celda}>{p.categoria}</td>
                <td className={celda}>{p.marca}</td>
                {editable && <td className={celdaDerecha}>{soles(p.precio_compra)}</td>}
                <td className={celdaDerecha}>{soles(p.precio_venta)}</td>
                <td className={celdaDerecha}>
                  <Insignia color={p.stock === 0 ? 'rojo' : p.stock <= p.stock_minimo ? 'ambar' : 'verde'}>{p.stock}</Insignia>
                </td>
                <td className={celdaDerecha}>
                  {editable && <Boton variante="enlace" icono={Pencil} onClick={() => setEditando(p)}>Editar</Boton>}
                </td>
              </tr>
            ))}
          </Tabla>
        )}
      </Tarjeta>

      {editando && (
        <FormularioProducto
          key={editando.id_producto ?? 'nuevo'}
          producto={editando}
          onCerrar={() => setEditando(null)}
          onGuardado={() => {
            setEditando(null)
            recargar()
          }}
        />
      )}
    </>
  )
}

function FormularioProducto({ producto, onCerrar, onGuardado }) {
  const esNuevo = !producto.id_producto
  const notificar = useNotificar()
  const { datos: categorias } = useCarga(() => api('/catalogos/categorias'), [])
  const { datos: marcas } = useCarga(() => api('/catalogos/marcas'), [])

  const [form, setForm] = useState({
    sku: producto.sku ?? '',
    nombre: producto.nombre ?? '',
    descripcion: producto.descripcion ?? '',
    idCategoria: producto.id_categoria ?? '',
    idMarca: producto.id_marca ?? '',
    precioVenta: producto.precio_venta ?? '',
    stockMinimo: producto.stock_minimo ?? 0,
    garantiaMeses: producto.garantia_meses ?? 12,
    activo: producto.activo ?? true,
  })
  const [errores, setErrores] = useState({})
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cambiar = (campo) => (e) =>
    setForm({ ...form, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  // Validación en la página (FUN-02)
  function validar() {
    const e = {}
    if (!form.sku.trim()) e.sku = 'Obligatorio.'
    if (!form.nombre.trim()) e.nombre = 'Obligatorio.'
    if (!form.idCategoria) e.idCategoria = 'Elija una categoría.'
    if (!form.idMarca) e.idMarca = 'Elija una marca.'
    if (!(Number(form.precioVenta) > 0)) e.precioVenta = 'Debe ser mayor que 0.'
    if (!Number.isInteger(Number(form.stockMinimo)) || Number(form.stockMinimo) < 0) e.stockMinimo = 'Entero desde 0.'
    const g = Number(form.garantiaMeses)
    if (!Number.isInteger(g) || g < 0 || g > 60) e.garantiaMeses = 'Entre 0 y 60.'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  async function guardar(e) {
    e.preventDefault()
    if (!validar()) return
    setGuardando(true)
    setError('')
    try {
      const datos = {
        ...form,
        idCategoria: Number(form.idCategoria),
        idMarca: Number(form.idMarca),
        precioVenta: Number(form.precioVenta),
        stockMinimo: Number(form.stockMinimo),
        garantiaMeses: Number(form.garantiaMeses),
      }
      if (esNuevo) await api('/productos', { metodo: 'POST', datos })
      else await api(`/productos/${producto.id_producto}`, { metodo: 'PUT', datos })
      notificar.exito(esNuevo ? 'Producto creado' : 'Producto actualizado', form.nombre)
      onGuardado()
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal abierto titulo={esNuevo ? 'Nuevo producto' : `Editar ${producto.sku}`} onCerrar={onCerrar} ancho="max-w-2xl">
      <form onSubmit={guardar} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Campo etiqueta="SKU" maxLength={30} value={form.sku} onChange={cambiar('sku')} error={errores.sku} />
          <Campo etiqueta="Nombre" maxLength={150} className="sm:col-span-2" value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} />
        </div>
        <AreaTexto etiqueta="Descripción (opcional)" maxLength={500} value={form.descripcion} onChange={cambiar('descripcion')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Selector etiqueta="Categoría" value={form.idCategoria} onChange={cambiar('idCategoria')} error={errores.idCategoria}>
            <option value="">— Elegir —</option>
            {categorias?.map((c) => <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>)}
          </Selector>
          <Selector etiqueta="Marca" value={form.idMarca} onChange={cambiar('idMarca')} error={errores.idMarca}>
            <option value="">— Elegir —</option>
            {marcas?.map((m) => <option key={m.id_marca} value={m.id_marca}>{m.nombre}</option>)}
          </Selector>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Campo etiqueta="Precio de venta (S/)" type="number" min="0.01" step="0.01" value={form.precioVenta} onChange={cambiar('precioVenta')} error={errores.precioVenta} ayuda="IGV incluido" />
          <Campo etiqueta="Stock mínimo" type="number" min="0" step="1" value={form.stockMinimo} onChange={cambiar('stockMinimo')} error={errores.stockMinimo} />
          <Campo etiqueta="Garantía (meses)" type="number" min="0" max="60" step="1" value={form.garantiaMeses} onChange={cambiar('garantiaMeses')} error={errores.garantiaMeses} />
        </div>

        {esNuevo ? (
          <Alerta tipo="info">El stock empieza en 0. Se suma al registrar una compra.</Alerta>
        ) : (
          <Casilla etiqueta="Producto activo (se puede vender)" checked={form.activo} onChange={cambiar('activo')} />
        )}

        <Alerta>{error}</Alerta>

        <div className="flex justify-end gap-2">
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Boton>
        </div>
      </form>
    </Modal>
  )
}
