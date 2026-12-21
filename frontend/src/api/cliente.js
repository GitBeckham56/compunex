/*
 * Cliente HTTP: todas las llamadas al backend pasan por aquí.
 * Agrega el token de sesión y convierte los errores en mensajes claros.
 */

const CLAVE_TOKEN = 'compunex_token'
const CLAVE_USUARIO = 'compunex_usuario'

// localStorage puede fallar (modo privado, permisos), por eso try/catch
export function leerSesion() {
  try {
    const token = localStorage.getItem(CLAVE_TOKEN)
    const usuario = JSON.parse(localStorage.getItem(CLAVE_USUARIO) ?? 'null')
    return { token, usuario }
  } catch {
    return { token: null, usuario: null }
  }
}

export function guardarSesion(token, usuario) {
  try {
    if (token) {
      localStorage.setItem(CLAVE_TOKEN, token)
      localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario))
    } else {
      localStorage.removeItem(CLAVE_TOKEN)
      localStorage.removeItem(CLAVE_USUARIO)
    }
  } catch {
    /* sin almacenamiento: la sesión dura hasta recargar la página */
  }
}

/**
 * Llama a la API.  Ejemplo: await api('/ventas', { metodo: 'POST', datos: {...} })
 */
export async function api(ruta, { metodo = 'GET', datos } = {}) {
  const { token } = leerSesion()

  let respuesta
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: datos ? JSON.stringify(datos) : undefined,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verifique que el backend esté encendido.')
  }

  const cuerpo = await respuesta.json().catch(() => ({}))

  if (!respuesta.ok) {
    // Token vencido o inválido: cerrar la sesión
    if (respuesta.status === 401 && token) {
      window.dispatchEvent(new Event('sesion-expirada'))
    }
    throw new Error(cuerpo.mensaje || `Error ${respuesta.status}`)
  }
  return cuerpo
}
