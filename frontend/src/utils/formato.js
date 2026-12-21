const formatoSoles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })

/** 2858 → "S/ 2,858.00" */
export const soles = (monto) => formatoSoles.format(Number(monto ?? 0))

/** Fecha y hora: "20/12/26, 17:30" */
export const fechaHora = (valor) =>
  valor ? new Date(valor).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }) : '—'

/** Fecha corta para el gráfico: "20 dic" */
export const fechaCorta = (valor) =>
  valor ? new Date(valor).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }) : ''

/** Número de comprobante: 5 → "000005" */
export const numeroComprobante = (n) => String(n ?? '').padStart(6, '0')

/**
 * Mismo cálculo que el procedimiento SP_RECALCULAR_VENTA:
 * el precio incluye IGV, así que subtotal = total / 1.18 e IGV = total − subtotal.
 */
export function calcularIgv(total) {
  const subtotal = Math.round((total / 1.18) * 100) / 100
  const igv = Math.round((total - subtotal) * 100) / 100
  return { subtotal, igv, total: Math.round(total * 100) / 100 }
}
