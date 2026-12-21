import { fechaHora, numeroComprobante, soles } from '../utils/formato.js'
import { Insignia } from './ui.jsx'
import Logo from './Logo.jsx'

/** Boleta o factura lista para ver o imprimir. */
export default function Comprobante({ venta }) {
  const anulada = venta.estado === 'ANULADA'

  return (
    <div className="zona-impresion space-y-4 text-sm">
      <div className="flex items-start justify-between gap-4 border-b border-dashed border-borde-fuerte pb-4">
        <Logo tamano={40} />
        <div className="rounded-lg border border-borde-fuerte px-4 py-2 text-center">
          <p className="font-semibold">{venta.tipo_comprobante} ELECTRÓNICA</p>
          <p className="font-mono">N° {numeroComprobante(venta.id_venta)}</p>
        </div>
      </div>

      {anulada && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-red-800 dark:bg-red-500/10 dark:text-red-300">
          <Insignia color="rojo">ANULADA</Insignia>{' '}
          {fechaHora(venta.fecha_anulacion)} · {venta.motivo_anulacion}
        </div>
      )}

      <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
        <div><dt className="inline text-texto-2">Fecha: </dt><dd className="inline">{fechaHora(venta.fecha)}</dd></div>
        <div><dt className="inline text-texto-2">Pago: </dt><dd className="inline">{venta.metodo_pago}</dd></div>
        <div><dt className="inline text-texto-2">Cliente: </dt><dd className="inline">{venta.cliente}</dd></div>
        <div><dt className="inline text-texto-2">{venta.tipo_doc}: </dt><dd className="inline">{venta.num_doc}</dd></div>
        <div className="sm:col-span-2"><dt className="inline text-texto-2">Vendedor: </dt><dd className="inline">{venta.vendedor}</dd></div>
      </dl>

      <table className="w-full text-sm">
        <thead className="border-y border-borde text-xs uppercase text-texto-2">
          <tr>
            <th className="py-2 text-left">Cant.</th>
            <th className="py-2 text-left">Producto</th>
            <th className="py-2 text-right">P. unit.</th>
            <th className="py-2 text-right">Importe</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-borde">
          {venta.detalle?.map((d) => (
            <tr key={d.id_producto}>
              <td className="py-2 tabular-nums">{d.cantidad}</td>
              <td className="py-2">{d.nombre}<span className="block text-xs text-texto-3">{d.sku}</span></td>
              <td className="py-2 text-right tabular-nums">{soles(d.precio_unitario)}</td>
              <td className="py-2 text-right tabular-nums">{soles(d.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ml-auto w-full max-w-xs space-y-1 border-t border-borde pt-3 tabular-nums">
        <div className="flex justify-between"><span className="text-texto-2">Op. gravada</span><span>{soles(venta.subtotal)}</span></div>
        <div className="flex justify-between"><span className="text-texto-2">IGV (18 %)</span><span>{soles(venta.igv)}</span></div>
        <div className="flex justify-between text-base font-bold"><span>TOTAL</span><span>{soles(venta.total)}</span></div>
      </div>
    </div>
  )
}
