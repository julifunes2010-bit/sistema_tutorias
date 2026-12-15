const API_BASE = (
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:3000/api`
).replace(/\/+$/, "")

async function solicitar(ruta, opciones, autenticado) {
  const token = autenticado ? localStorage.getItem("sessionToken") : null
  if (autenticado && !token) throw new Error("Tu sesión no está activa. Volvé a iniciar sesión.")
  let respuesta
  try {
    respuesta = await fetch(`${API_BASE}${ruta}`, {
      ...opciones,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opciones.headers
      }
    })
  } catch {
    throw new Error("No se pudo conectar con el servidor.")
  }

  const contentType = respuesta.headers.get("content-type") || ""
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new Error("El servidor no devolvió datos de la API. Revisá que el backend esté iniciado y su URL configurada.")
  }

  let datos
  try {
    datos = await respuesta.json()
  } catch {
    throw new Error("El servidor devolvió una respuesta JSON inválida.")
  }

  if (!respuesta.ok) {
    if (respuesta.status === 404 && datos.mensaje === "No se encontró la ruta solicitada.") {
      throw new Error(`El backend no reconoce ${opciones.method || "GET"} ${ruta}. Reiniciá el servidor para cargar las rutas actualizadas.`)
    }
    throw new Error(datos.mensaje || "No se pudo completar la operación.")
  }
  return datos
}

export function solicitarApi(ruta, opciones = {}) {
  return solicitar(ruta, opciones, true)
}

export async function solicitarApiPublica(ruta, opciones = {}) {
  return solicitar(ruta, opciones, false)
}
