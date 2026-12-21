import { useState } from 'react'
import { Pencil, Plus, Users } from 'lucide-react'
import { useNotificar } from '../components/Notificaciones.jsx'
import { api } from '../api/cliente.js'
import { useCarga, useRetraso } from '../hooks/useCarga.js'
import { fechaHora } from '../utils/formato.js'
import {
  Alerta, Boton, Cargando, Campo, Casilla, EncabezadoPagina, Insignia, Modal,
  Paginacion, Selector, Tabla, Tarjeta, celda, celdaDerecha,
} from '../components/ui.jsx'

export default function Clientes() {
  const notificar = useNotificar()
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const q = useRetraso(busqueda)

  const { datos, error, cargando, recargar } = useCarga(
    () => api(`/clientes?q=${encodeURIComponent(q)}&pagina=${pagina}`),
    [q, pagina]
  )
  const [editando, setEditando] = useState(null)

  return (
    <>
      <EncabezadoPagina titulo="Clientes" descripcion="Personas y empresas que compran en la tienda" icono={Users}>
        <Boton icono={Plus} onClick={() => setEditando({})}>Nuevo cliente</Boton>
      </EncabezadoPagina>

      <Tarjeta>
        <Campo
          etiqueta="Buscar por nombre o documento"
          placeholder="Ej.: María o 71234567"
          className="mb-4 w-full sm:w-80"
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value)
            setPagina(1)
          }}
        />

        <Alerta>{error}</Alerta>
        {cargando && !datos ? (
          <Cargando />
        ) : (
          <>
            <Tabla columnas={['Documento', 'Nombre', 'Teléfono', 'Correo', 'Registrado', '']} hayFilas={datos?.datos.length > 0} vacio="No se encontraron clientes.">
              {datos?.datos.map((c) => (
                <tr key={c.id_cliente}>
                  <td className={celda}>
                    <Insignia color={c.tipo_doc === 'RUC' ? 'azul' : 'gris'}>{c.tipo_doc}</Insignia>
                    <span className="ml-2 font-mono text-xs">{c.num_doc}</span>
                  </td>
                  <td className={celda}>{c.nombre}</td>
                  <td className={celda}>{c.telefono ?? '—'}</td>
                  <td className={celda}>{c.email ?? '—'}</td>
                  <td className={celda}>{fechaHora(c.fecha_registro)}</td>
                  <td className={celdaDerecha}>
                    <Boton variante="enlace" icono={Pencil} onClick={() => setEditando(c)}>Editar</Boton>
                  </td>
                </tr>
              ))}
            </Tabla>
            <Paginacion pagina={datos?.pagina} totalPaginas={datos?.totalPaginas} total={datos?.total} onCambiar={setPagina} />
          </>
        )}
      </Tarjeta>

      {editando && (
        <FormularioCliente
          key={editando.id_cliente ?? 'nuevo'}
          cliente={editando}
          onCerrar={() => setEditando(null)}
          onGuardado={(c) => {
            notificar.exito(editando.id_cliente ? 'Cliente actualizado' : 'Cliente registrado', c.nombre)
            setEditando(null)
            recargar()
          }}
        />
      )}
    </>
  )
}

/** Formulario reutilizable (también lo usa el punto de venta). */
export function FormularioCliente({ cliente = {}, onCerrar, onGuardado }) {
  const esNuevo = !cliente.id_cliente
  const [form, setForm] = useState({
    tipoDoc: cliente.tipo_doc ?? 'DNI',
    numDoc: cliente.num_doc ?? '',
    nombre: cliente.nombre ?? '',
    telefono: cliente.telefono ?? '',
    email: cliente.email ?? '',
    direccion: cliente.direccion ?? '',
    activo: cliente.activo ?? true,
  })
  const [errores, setErrores] = useState({})
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cambiar = (campo) => (e) =>
    setForm({ ...form, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  // Mismas reglas que la base de datos (CHK_CLIENTES_NUM_DOC, D_EMAIL, D_TELEFONO)
  function validar() {
    const e = {}
    if (form.tipoDoc === 'DNI' && !/^\d{8}$/.test(form.numDoc)) e.numDoc = 'El DNI debe tener 8 dígitos.'
    if (form.tipoDoc === 'RUC' && !/^(10|20)\d{9}$/.test(form.numDoc)) e.numDoc = 'El RUC tiene 11 dígitos y empieza con 10 o 20.'
    if (!form.nombre.trim()) e.nombre = 'Obligatorio.'
    if (form.telefono && !/^[0-9+ ]{6,15}$/.test(form.telefono)) e.telefono = 'Solo números, espacios o "+" (6 a 15).'
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = 'Correo no válido.'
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
        telefono: form.telefono || null,
        email: form.email || null,
        direccion: form.direccion || null,
      }
      const guardado = esNuevo
        ? await api('/clientes', { metodo: 'POST', datos })
        : await api(`/clientes/${cliente.id_cliente}`, { metodo: 'PUT', datos })
      onGuardado(guardado)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal abierto titulo={esNuevo ? 'Nuevo cliente' : 'Editar cliente'} onCerrar={onCerrar}>
      <form onSubmit={guardar} className="space-y-4" noValidate>
        <div className="grid grid-cols-3 gap-4">
          <Selector etiqueta="Tipo" value={form.tipoDoc} onChange={cambiar('tipoDoc')}>
            <option value="DNI">DNI</option>
            <option value="RUC">RUC</option>
          </Selector>
          <Campo
            etiqueta="Número"
            className="col-span-2"
            inputMode="numeric"
            maxLength={form.tipoDoc === 'DNI' ? 8 : 11}
            value={form.numDoc}
            onChange={(e) => setForm({ ...form, numDoc: e.target.value.replace(/\D/g, '') })}
            error={errores.numDoc}
          />
        </div>
        <Campo etiqueta={form.tipoDoc === 'RUC' ? 'Razón social' : 'Nombre completo'} maxLength={150} value={form.nombre} onChange={cambiar('nombre')} error={errores.nombre} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo etiqueta="Teléfono (opcional)" maxLength={15} value={form.telefono} onChange={cambiar('telefono')} error={errores.telefono} />
          <Campo etiqueta="Correo (opcional)" type="email" maxLength={100} value={form.email} onChange={cambiar('email')} error={errores.email} />
        </div>
        <Campo etiqueta="Dirección (opcional)" maxLength={200} value={form.direccion} onChange={cambiar('direccion')} />
        {!esNuevo && <Casilla etiqueta="Cliente activo" checked={form.activo} onChange={cambiar('activo')} />}

        <Alerta>{error}</Alerta>

        <div className="flex justify-end gap-2">
          <Boton variante="secundario" onClick={onCerrar}>Cancelar</Boton>
          <Boton type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Boton>
        </div>
      </form>
    </Modal>
  )
}
