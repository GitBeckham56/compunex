import { Link } from 'react-router'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  ArrowRight, Banknote, Receipt, TrendingDown, TrendingUp, TriangleAlert, Wallet,
} from 'lucide-react'
import { api } from '../api/cliente.js'
import { useCarga } from '../hooks/useCarga.js'
import { useAuth } from '../context/AuthContext.jsx'
import { fechaCorta, fechaHora, numeroComprobante, soles } from '../utils/formato.js'
import { Alerta, Cargando, Insignia, Tabla, Tarjeta, celda, celdaDerecha, textoSecundario } from '../components/ui.jsx'

const COLORES = ['#2563eb', '#0ea5e9', '#6366f1', '#14b8a6', '#f59e0b', '#ec4899', '#64748b']

// Estilo de los gráficos usando las variables del tema (claro u oscuro)
const ejes = { fill: 'var(--texto-3)', fontSize: 12 }
const estiloTooltip = {
  contentStyle: {
    background: 'var(--superficie)', border: '1px solid var(--borde)', borderRadius: 12, color: 'var(--texto)',
  },
  labelStyle: { color: 'var(--texto-2)' },
}

function saludo() {
  const hora = new Date().getHours()
  if (hora < 12) return 'Buenos días'
  if (hora < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

/** Variación porcentual frente al período anterior. */
function variacion(actual, anterior) {
  if (!anterior) return actual > 0 ? null : 0
  return ((actual - anterior) / anterior) * 100
}

function Indicador({ titulo, valor, detalle, icono: Icono, colorIcono, cambio }) {
  return (
    <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-texto-2">{titulo}</p>
          <p className="mt-2 truncate text-2xl font-bold text-texto">{valor}</p>
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colorIcono}`}>
          <Icono className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs">
        {cambio !== undefined && cambio !== null && (
          <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 font-semibold ${
            cambio >= 0 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/15 text-red-700 dark:text-red-300'
          }`}>
            {cambio >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {Math.abs(cambio).toFixed(1)} %
          </span>
        )}
        <span className="truncate text-texto-3">{detalle}</span>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { usuario, puede } = useAuth()
  const { datos, error, cargando } = useCarga(() => api('/reportes/dashboard'), [])

  if (cargando) return <Cargando />
  if (error) return <Alerta>{error}</Alerta>

  // Los 30 días completos: los días sin ventas aparecen con 0
  const clave = (fecha) => new Date(fecha).toLocaleDateString('en-CA') // "2026-12-20"
  const porDia = new Map(datos.ventasPorDia.map((d) => [clave(d.dia), Number(d.total_vendido)]))
  const grafico = Array.from({ length: 30 }, (_, i) => {
    const fecha = new Date()
    fecha.setDate(fecha.getDate() - 29 + i)
    return { dia: fechaCorta(fecha), total: porDia.get(clave(fecha)) ?? 0 }
  })
  const hayVentas = datos.ventasPorDia.length > 0
  const categorias = datos.porCategoria.map((c) => ({ nombre: c.categoria, total: Number(c.total) }))
  const totalCategorias = categorias.reduce((s, c) => s + c.total, 0)
  const metodos = datos.porMetodoPago.map((m) => ({ nombre: m.metodo, total: Number(m.total), cantidad: Number(m.cantidad) }))

  const { ventasHoy, ventasMes, ventasMesAnterior } = datos
  const ticketPromedio = ventasMes.cantidad ? ventasMes.total / ventasMes.cantidad : 0
  const verVentas = puede('ADMIN', 'VENDEDOR')

  return (
    <div className="space-y-6">
      {/* ---------- Saludo ---------- */}
      <div>
        <h1 className="text-2xl font-bold text-texto">
          {saludo()}, {usuario.nombre.split(' ')[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-texto-2">Este es el resumen de COMPUNEX.</p>
      </div>

      {/* ---------- Indicadores ---------- */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          titulo="Ventas de hoy"
          valor={soles(ventasHoy.total)}
          detalle={`${ventasHoy.cantidad} venta(s) registradas`}
          icono={Wallet}
          colorIcono="bg-blue-500/15 text-blue-600 dark:text-blue-400"
        />
        <Indicador
          titulo="Ventas del mes"
          valor={soles(ventasMes.total)}
          detalle="vs. mes anterior (mismo período)"
          cambio={variacion(ventasMes.total, ventasMesAnterior.total)}
          icono={Banknote}
          colorIcono="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
        />
        <Indicador
          titulo="Ticket promedio"
          valor={soles(ticketPromedio)}
          detalle={`${ventasMes.cantidad} venta(s) este mes`}
          icono={Receipt}
          colorIcono="bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
        />
        <Indicador
          titulo="Stock bajo"
          valor={`${datos.stockBajo.length} producto(s)`}
          detalle={datos.stockBajo.length ? 'Requieren reposición' : 'Todo en orden'}
          icono={TriangleAlert}
          colorIcono={datos.stockBajo.length ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}
        />
      </div>

      {/* ---------- Gráfico principal + categorías ---------- */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Tarjeta titulo="Ventas de los últimos 30 días" className="xl:col-span-2">
          {!hayVentas ? (
            <p className="py-16 text-center text-sm text-texto-2">Todavía no hay ventas en este período.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={grafico} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="relleno" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--borde)" />
                  <XAxis dataKey="dia" tick={ejes} axisLine={false} tickLine={false} interval={4} />
                  <YAxis tick={ejes} axisLine={false} tickLine={false} width={80} tickFormatter={(v) => `S/ ${v.toLocaleString('es-PE')}`} />
                  <Tooltip {...estiloTooltip} formatter={(v) => [soles(v), 'Vendido']} />
                  <Area type="monotone" dataKey="total" stroke="#2563eb" strokeWidth={2.5} fill="url(#relleno)" dot={false} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Tarjeta>

        <Tarjeta titulo="Ventas por categoría" acciones={<span className="text-xs text-texto-3">Últimos 30 días</span>}>
          {categorias.length === 0 ? (
            <p className="py-16 text-center text-sm text-texto-2">Sin datos.</p>
          ) : (
            <>
              <div className="relative h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categorias} dataKey="total" nameKey="nombre" innerRadius={55} outerRadius={80} paddingAngle={2} stroke="none">
                      {categorias.map((c, i) => <Cell key={c.nombre} fill={COLORES[i % COLORES.length]} />)}
                    </Pie>
                    <Tooltip {...estiloTooltip} formatter={(v, n) => [soles(v), n]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-texto-3">Total</span>
                  <span className="text-sm font-bold text-texto">{soles(totalCategorias)}</span>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {categorias.map((c, i) => (
                  <li key={c.nombre} className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORES[i % COLORES.length] }} />
                      <span className="truncate text-texto-2">{c.nombre}</span>
                    </span>
                    <span className="font-medium tabular-nums text-texto">{((c.total / totalCategorias) * 100).toFixed(0)} %</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Tarjeta>
      </div>

      {/* ---------- Métodos de pago + últimas ventas ---------- */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Tarjeta titulo="Ventas por método de pago" acciones={<span className="text-xs text-texto-3">Últimos 30 días</span>}>
          {metodos.length === 0 ? (
            <p className="py-16 text-center text-sm text-texto-2">Sin datos.</p>
          ) : (
            <div style={{ height: Math.max(160, metodos.length * 52) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metodos} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="nombre" tick={ejes} axisLine={false} tickLine={false} width={130} />
                  <Tooltip {...estiloTooltip} cursor={{ fill: 'var(--superficie-2)' }} formatter={(v) => [soles(v), 'Total']} />
                  <Bar dataKey="total" radius={[0, 6, 6, 0]} maxBarSize={26}>
                    {metodos.map((m, i) => <Cell key={m.nombre} fill={COLORES[i % COLORES.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Tarjeta>

        <Tarjeta
          titulo="Últimas ventas"
          className="xl:col-span-2"
          acciones={verVentas && (
            <Link to="/ventas" className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
              Ver todas <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        >
          <ul className="divide-y divide-borde">
            {datos.ultimasVentas.length === 0 && <li className="py-8 text-center text-sm text-texto-2">Todavía no hay ventas.</li>}
            {datos.ultimasVentas.map((v) => (
              <li key={v.id_venta} className="flex items-center justify-between gap-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-superficie-2 text-texto-2">
                    <Receipt className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-texto">{v.cliente}</p>
                    <p className="text-xs text-texto-3">
                      {v.tipo_comprobante} N° {numeroComprobante(v.id_venta)} · {fechaHora(v.fecha)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-semibold tabular-nums ${v.estado === 'ANULADA' ? 'text-texto-3 line-through' : 'text-texto'}`}>{soles(v.total)}</p>
                  {v.estado === 'ANULADA' && <Insignia color="rojo">Anulada</Insignia>}
                </div>
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>

      {/* ---------- Stock bajo + más vendidos ---------- */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Tarjeta titulo="Stock bajo" icono={TriangleAlert}>
          <Tabla columnas={['Producto', { texto: 'Stock', derecha: true }, { texto: 'Mínimo', derecha: true }]} hayFilas={datos.stockBajo.length > 0} vacio="Ningún producto está por debajo del mínimo.">
            {datos.stockBajo.map((p) => (
              <tr key={p.id_producto}>
                <td className={celda}>{p.nombre}<span className={textoSecundario}>{p.sku}</span></td>
                <td className={celdaDerecha}><Insignia color={p.stock === 0 ? 'rojo' : 'ambar'}>{p.stock}</Insignia></td>
                <td className={celdaDerecha}>{p.stock_minimo}</td>
              </tr>
            ))}
          </Tabla>
        </Tarjeta>

        <Tarjeta titulo="Top 5 más vendidos" icono={TrendingUp}>
          <Tabla columnas={['#', 'Producto', { texto: 'Unidades', derecha: true }, { texto: 'Importe', derecha: true }]} hayFilas={datos.masVendidos.length > 0} vacio="Todavía no hay ventas.">
            {datos.masVendidos.map((p, i) => (
              <tr key={p.id_producto}>
                <td className={`${celda} font-semibold text-texto-3`}>{i + 1}</td>
                <td className={celda}>{p.nombre}</td>
                <td className={celdaDerecha}>{p.unidades_vendidas}</td>
                <td className={celdaDerecha}>{soles(p.importe_vendido)}</td>
              </tr>
            ))}
          </Tabla>
        </Tarjeta>
      </div>
    </div>
  )
}
