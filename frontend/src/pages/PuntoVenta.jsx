import { useEffect, useRef, useState } from 'react'
import {
  Cpu, HardDrive, Keyboard, Laptop, Minus, Monitor, Mouse, Package, PcCase, Plus, Printer,
  Search, ShoppingCart, Trash2, UserPlus,
} from 'lucide-react'
import { api } from '../api/cliente.js'
import { useCarga, useRetraso } from '../hooks/useCarga.js'
import { calcularIgv, numeroComprobante, soles } from '../utils/formato.js'
import Comprobante from '../components/Comprobante.jsx'
import { useNotificar } from '../components/Notificaciones.jsx'
import { FormularioCliente } from './Clientes.jsx'
import { Alerta, Boton, Campo, EncabezadoPagina, Insignia, Modal, Selector, Tarjeta, estiloEntrada } from '../components/ui.jsx'

// Ícono según la categoría del producto
const ICONOS_CATEGORIA = {
  Laptops: Laptop,
  'Computadoras de escritorio': PcCase,
  Monitores: Monitor,
  Componentes: Cpu,
  Periféricos: Mouse,
  Almacenamiento: HardDrive,
}
const iconoDe = (categoria) => ICONOS_CATEGORIA[categoria] ?? Package

const colorStock = (p) => (p.stock === 0 ? 'rojo' : p.stock <= p.stock_minimo ? 'ambar' : 'verde')

export default function PuntoVenta() {
  const notificar = useNotificar()

  // ---------- Productos y filtros ----------
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('')
  const q = useRetraso(busqueda.trim().toUpperCase(), 250)
  const { datos: productos, recargar: recargarProductos } = useCarga(
    () => api(`/productos?q=${encodeURIComponent(q)}`),
    [q]
  )
  const { datos: categorias } = useCarga(() => api('/catalogos/categorias'), [])
  const visibles = (productos ?? []).filter((p) => !categoria || p.categoria === categoria)
  const campoBusqueda = useRef(null)

  // ---------- Carrito ----------
  const [carrito, setCarrito] = useState([])
  const cantidadEnCarrito = (id) => carrito.find((l) => l.id_producto === id)?.cantidad ?? 0

  function agregar(p) {
    if (p.stock - cantidadEnCarrito(p.id_producto) <= 0) return
    setCarrito((actual) => {
      const linea = actual.find((l) => l.id_producto === p.id_producto)
      if (linea) return actual.map((l) => (l.id_producto === p.id_producto ? { ...l, cantidad: l.cantidad + 1 } : l))
      return [...actual, {
        id_producto: p.id_producto, sku: p.sku, nombre: p.nombre, categoria: p.categoria,
        precio: Number(p.precio_venta), stock: p.stock, cantidad: 1,
      }]
    })
  }

  function cambiarCantidad(id, nueva) {
    setCarrito((actual) =>
      actual.map((l) => (l.id_producto === id ? { ...l, cantidad: Math.max(1, Math.min(nueva, l.stock)) } : l))
    )
  }

  const quitar = (id) => setCarrito((actual) => actual.filter((l) => l.id_producto !== id))
  const unidades = carrito.reduce((s, l) => s + l.cantidad, 0)
  const { subtotal, igv, total } = calcularIgv(carrito.reduce((s, l) => s + l.precio * l.cantidad, 0))

  // ---------- Cliente ----------
  const [cliente, setCliente] = useState(null)
  const [buscaCliente, setBuscaCliente] = useState('')
  const qc = useRetraso(buscaCliente.trim())
  const { datos: sugerencias } = useCarga(
    () => (qc.length >= 2 ? api(`/clientes?q=${encodeURIComponent(qc)}&limite=5`) : Promise.resolve({ datos: [] })),
    [qc]
  )
  const [nuevoCliente, setNuevoCliente] = useState(false)

  // Por defecto: "CLIENTE VARIOS" (DNI 00000000)
  useEffect(() => {
    api('/clientes?q=00000000&limite=1')
      .then((r) => setCliente((actual) => actual ?? r.datos[0] ?? null))
      .catch(() => {})
  }, [])

  function elegirCliente(c) {
    setCliente(c)
    setBuscaCliente('')
    setTipo(c.tipo_doc === 'RUC' ? 'FACTURA' : 'BOLETA')
  }

  // ---------- Comprobante y pago ----------
  const [tipo, setTipo] = useState('BOLETA')
  const [idMetodoPago, setIdMetodoPago] = useState('')
  const [recibido, setRecibido] = useState('')
  const { datos: metodos } = useCarga(() => api('/catalogos/metodos-pago'), [])

  const metodo = metodos?.find((m) => String(m.id_metodo_pago) === String(idMetodoPago))
  const esEfectivo = metodo?.nombre?.toLowerCase() === 'efectivo'
  const vuelto = Number(recibido) - total
  const facturaSinRuc = tipo === 'FACTURA' && cliente?.tipo_doc !== 'RUC'

  // ---------- Cobrar ----------
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [ventaRegistrada, setVentaRegistrada] = useState(null)

  async function cobrar() {
    if (enviando) return
    if (!carrito.length) return setError('Agregue al menos un producto.')
    if (!cliente) return setError('Elija un cliente.')
    if (!idMetodoPago) return setError('Elija el método de pago.')
    if (facturaSinRuc) return setError('Para emitir FACTURA el cliente debe tener RUC.')
    if (esEfectivo && recibido !== '' && Number(recibido) < total) return setError('El monto recibido es menor que el total.')

    setEnviando(true)
    setError('')
    try {
      const venta = await api('/ventas', {
        metodo: 'POST',
        datos: {
          tipoComprobante: tipo,
          idCliente: cliente.id_cliente,
          idMetodoPago: Number(idMetodoPago),
          items: carrito.map((l) => ({ idProducto: l.id_producto, cantidad: l.cantidad })),
        },
      })
      setVentaRegistrada({ ...venta, recibido: esEfectivo && recibido !== '' ? Number(recibido) : null })
      notificar.exito('Venta registrada', `${venta.tipo_comprobante} N° ${numeroComprobante(venta.id_venta)} · ${soles(venta.total)}`)
      setCarrito([])
      setRecibido('')
      recargarProductos() // el stock cambió
    } catch (err) {
      setError(err.message) // por ejemplo: "Stock insuficiente para..."
      notificar.error('No se pudo registrar la venta', err.message)
    } finally {
      setEnviando(false)
    }
  }

  // ---------- Atajos de teclado: F2 buscar · F9 cobrar ----------
  const cobrarRef = useRef(cobrar)
  cobrarRef.current = cobrar
  useEffect(() => {
    function alPresionar(e) {
      if (e.key === 'F2') {
        e.preventDefault()
        campoBusqueda.current?.focus()
        campoBusqueda.current?.select()
      } else if (e.key === 'F9') {
        e.preventDefault()
        cobrarRef.current()
      }
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [])

  // Enter en el buscador: agrega el primer producto disponible
  function alPresionarEnBusqueda(e) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const primero = visibles.find((p) => p.stock - cantidadEnCarrito(p.id_producto) > 0)
    if (primero) {
      agregar(primero)
      setBusqueda('')
    }
  }

  return (
    <>
      <EncabezadoPagina titulo="Punto de venta" descripcion="Busque productos, arme el carrito y cobre" icono={ShoppingCart}>
        <span className="hidden items-center gap-3 rounded-lg border border-borde bg-superficie px-3 py-2 text-xs text-texto-2 md:inline-flex">
          <Keyboard className="h-4 w-4" aria-hidden="true" />
          <span><kbd className="rounded border border-borde-fuerte px-1.5 font-mono">F2</kbd> buscar</span>
          <span><kbd className="rounded border border-borde-fuerte px-1.5 font-mono">Enter</kbd> agregar</span>
          <span><kbd className="rounded border border-borde-fuerte px-1.5 font-mono">F9</kbd> cobrar</span>
        </span>
      </EncabezadoPagina>

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[1fr_420px] xl:grid-cols-[1fr_380px]">
        {/* ================= Productos ================= */}
        <section className="min-w-0 space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-texto-3" aria-hidden="true" />
            <input
              ref={campoBusqueda}
              aria-label="Buscar producto por nombre o SKU"
              placeholder="Buscar por nombre o SKU…  (F2)"
              className={`${estiloEntrada(false)} py-3 pl-11 text-base`}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyDown={alPresionarEnBusqueda}
            />
          </div>

          {/* Filtros por categoría */}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
            {[{ nombre: '' }, ...(categorias ?? [])].map((c) => {
              const activo = categoria === c.nombre
              const Icono = c.nombre ? iconoDe(c.nombre) : Package
              return (
                <button
                  key={c.nombre || 'todas'}
                  type="button"
                  onClick={() => setCategoria(c.nombre)}
                  aria-pressed={activo}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    activo
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-borde-fuerte bg-superficie text-texto-2 hover:border-blue-400 hover:text-texto'
                  }`}
                >
                  <Icono className="h-4 w-4" aria-hidden="true" />
                  {c.nombre || 'Todas'}
                </button>
              )
            })}
          </div>

          {/* Tarjetas de productos */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {visibles.map((p) => {
              const enCarrito = cantidadEnCarrito(p.id_producto)
              const disponible = p.stock - enCarrito
              const Icono = iconoDe(p.categoria)
              return (
                <button
                  key={p.id_producto}
                  type="button"
                  disabled={disponible <= 0}
                  onClick={() => agregar(p)}
                  className="group relative flex flex-col rounded-2xl border border-borde bg-superficie p-4 text-left shadow-sm transition
                    hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                >
                  {enCarrito > 0 && (
                    <span className="absolute right-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-bold text-white">
                      {enCarrito}
                    </span>
                  )}
                  <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400">
                    <Icono className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="line-clamp-2 min-h-10 text-sm font-semibold text-texto">{p.nombre}</span>
                  <span className="mt-1 text-xs text-texto-3">{p.marca} · {p.sku}</span>
                  <span className="mt-auto flex items-end justify-between gap-2 pt-3">
                    <span className="text-lg font-bold tabular-nums text-texto">{soles(p.precio_venta)}</span>
                    <Insignia color={colorStock(p)}>{p.stock === 0 ? 'Agotado' : `Stock ${p.stock}`}</Insignia>
                  </span>
                </button>
              )
            })}
          </div>
          {productos && visibles.length === 0 && (
            <p className="rounded-2xl border border-dashed border-borde-fuerte py-12 text-center text-sm text-texto-2">
              No se encontraron productos.
            </p>
          )}
        </section>

        {/* ================= Venta ================= */}
        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          {/* Cliente */}
          <Tarjeta titulo="Cliente" acciones={
            <Boton variante="enlace" icono={UserPlus} onClick={() => setNuevoCliente(true)}>Nuevo</Boton>
          }>
            {cliente && (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-superficie-2 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium text-texto">{cliente.nombre}</p>
                  <p className="text-xs text-texto-3">{cliente.tipo_doc} {cliente.num_doc}</p>
                </div>
                <Insignia color={cliente.tipo_doc === 'RUC' ? 'azul' : 'gris'}>{cliente.tipo_doc}</Insignia>
              </div>
            )}
            <Campo placeholder="Buscar otro cliente (nombre o documento)" aria-label="Buscar cliente" value={buscaCliente} onChange={(e) => setBuscaCliente(e.target.value)} />
            {sugerencias?.datos?.length > 0 && (
              <ul className="mt-2 divide-y divide-borde overflow-hidden rounded-xl border border-borde">
                {sugerencias.datos.map((c) => (
                  <li key={c.id_cliente}>
                    <button type="button" className="w-full px-3 py-2 text-left text-sm text-texto hover:bg-blue-600/10" onClick={() => elegirCliente(c)}>
                      {c.nombre} <span className="text-xs text-texto-3">· {c.tipo_doc} {c.num_doc}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          {/* Carrito */}
          <Tarjeta titulo={`Carrito · ${unidades} und.`} icono={ShoppingCart} acciones={
            carrito.length > 0 && <Boton variante="enlace" onClick={() => setCarrito([])}>Vaciar</Boton>
          }>
            {carrito.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-texto-3">
                <ShoppingCart className="h-8 w-8" aria-hidden="true" />
                Haga clic en un producto para agregarlo.
              </div>
            ) : (
              <ul className="divide-y divide-borde">
                {carrito.map((l) => (
                  <li key={l.id_producto} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-texto">{l.nombre}</p>
                      <p className="text-xs text-texto-3">{soles(l.precio)} c/u</p>
                    </div>
                    <div className="flex items-center rounded-lg border border-borde-fuerte">
                      <button type="button" aria-label={`Quitar una unidad de ${l.nombre}`} className="p-1.5 text-texto-2 hover:text-texto disabled:opacity-30" disabled={l.cantidad <= 1} onClick={() => cambiarCantidad(l.id_producto, l.cantidad - 1)}>
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums text-texto">{l.cantidad}</span>
                      <button type="button" aria-label={`Agregar una unidad de ${l.nombre}`} className="p-1.5 text-texto-2 hover:text-texto disabled:opacity-30" disabled={l.cantidad >= l.stock} onClick={() => cambiarCantidad(l.id_producto, l.cantidad + 1)}>
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="w-20 text-right text-sm font-semibold tabular-nums text-texto">{soles(l.precio * l.cantidad)}</span>
                    <button type="button" aria-label={`Quitar ${l.nombre}`} className="text-texto-3 hover:text-red-600" onClick={() => quitar(l.id_producto)}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          {/* Pago */}
          <Tarjeta titulo="Pago">
            <div className="grid grid-cols-2 gap-3">
              <Selector etiqueta="Comprobante" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                <option value="BOLETA">Boleta</option>
                <option value="FACTURA">Factura</option>
              </Selector>
              <Selector etiqueta="Método de pago" value={idMetodoPago} onChange={(e) => setIdMetodoPago(e.target.value)}>
                <option value="">— Elegir —</option>
                {metodos?.map((m) => <option key={m.id_metodo_pago} value={m.id_metodo_pago}>{m.nombre}</option>)}
              </Selector>
            </div>
            {facturaSinRuc && <Alerta tipo="aviso" className="mt-3">La factura requiere un cliente con RUC.</Alerta>}

            {esEfectivo && (
              <div className="mt-3 grid grid-cols-2 items-end gap-3">
                <Campo etiqueta="Monto recibido (S/)" type="number" min="0" step="0.10" value={recibido} onChange={(e) => setRecibido(e.target.value)} />
                <div className="rounded-lg bg-superficie-2 px-3 py-2">
                  <p className="text-xs text-texto-3">Vuelto</p>
                  <p className={`text-lg font-bold tabular-nums ${recibido !== '' && vuelto < 0 ? 'text-red-600' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {recibido === '' ? '—' : vuelto < 0 ? `Faltan ${soles(-vuelto)}` : soles(vuelto)}
                  </p>
                </div>
              </div>
            )}

            <dl className="mt-4 space-y-1.5 border-t border-borde pt-4 text-sm tabular-nums">
              <div className="flex justify-between"><dt className="text-texto-2">Op. gravada</dt><dd className="text-texto">{soles(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-texto-2">IGV (18 %)</dt><dd className="text-texto">{soles(igv)}</dd></div>
              <div className="flex items-baseline justify-between pt-1"><dt className="font-semibold text-texto">Total</dt><dd className="text-2xl font-bold text-texto">{soles(total)}</dd></div>
            </dl>

            <Alerta className="mt-3">{error}</Alerta>

            <Boton variante="exito" className="mt-4 w-full py-3 text-base" disabled={enviando || !carrito.length} onClick={cobrar}>
              {enviando ? 'Registrando…' : `Cobrar ${soles(total)}`}
              {!enviando && <kbd className="rounded bg-white/20 px-1.5 font-mono text-xs">F9</kbd>}
            </Boton>
          </Tarjeta>
        </aside>
      </div>

      {nuevoCliente && (
        <FormularioCliente
          onCerrar={() => setNuevoCliente(false)}
          onGuardado={(c) => {
            setNuevoCliente(false)
            notificar.exito('Cliente registrado', c.nombre)
            elegirCliente(c)
          }}
        />
      )}

      <Modal abierto={Boolean(ventaRegistrada)} titulo="Venta registrada" onCerrar={() => setVentaRegistrada(null)} ancho="max-w-2xl">
        {ventaRegistrada && (
          <>
            {ventaRegistrada.recibido !== null && (
              <div className="mb-4 grid grid-cols-2 gap-3 no-imprimir">
                <div className="rounded-xl bg-superficie-2 p-3"><p className="text-xs text-texto-3">Recibido</p><p className="text-lg font-bold text-texto">{soles(ventaRegistrada.recibido)}</p></div>
                <div className="rounded-xl bg-emerald-500/10 p-3"><p className="text-xs text-emerald-700 dark:text-emerald-300">Vuelto</p><p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{soles(ventaRegistrada.recibido - ventaRegistrada.total)}</p></div>
              </div>
            )}
            <Comprobante venta={ventaRegistrada} />
            <div className="mt-6 flex justify-end gap-2 no-imprimir">
              <Boton variante="secundario" icono={Printer} onClick={() => window.print()}>Imprimir</Boton>
              <Boton icono={ShoppingCart} onClick={() => { setVentaRegistrada(null); campoBusqueda.current?.focus() }}>Nueva venta</Boton>
            </div>
          </>
        )}
      </Modal>
    </>
  )
}
