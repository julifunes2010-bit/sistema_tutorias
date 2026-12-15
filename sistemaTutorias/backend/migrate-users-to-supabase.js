import dotenv from "dotenv"
import fs from "fs/promises"
import path from "path"
import { fileURLToPath } from "url"

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const SERVICE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, "")
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

async function leerArchivoOpcional(ruta) {
  try {
    return JSON.parse(await fs.readFile(ruta, "utf8"))
  } catch (error) {
    if (error.code === "ENOENT") return {}
    throw error
  }
}

async function importarFilas(tabla, filas) {
  if (filas.length === 0) return

  const respuesta = await fetch(`${SERVICE_URL}/rest/v1/${tabla}?on_conflict=email`, {
    method: "POST",
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal"
    },
    body: JSON.stringify(filas)
  })

  if (!respuesta.ok) {
    const detalle = await respuesta.text()
    throw new Error(`No se pudieron importar filas a ${tabla} (HTTP ${respuesta.status}): ${detalle}`)
  }
}

if (!SERVICE_URL || !SERVICE_KEY) {
  throw new Error("Configurá SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en backend/.env antes de importar.")
}

const usuariosLocales = await leerArchivoOpcional(path.join(__dirname, "users-db.json"))
const solicitudesLocales = await leerArchivoOpcional(path.join(__dirname, "registration-requests.json"))
const usuarios = Object.entries(usuariosLocales).map(([email, datos]) => ({
  email,
  salt: datos.salt,
  password_hash: datos.passwordHash,
  role: datos.rol,
  courses_assigned: Array.isArray(datos.cursosAsignados) ? datos.cursosAsignados : [],
  subjects_assigned: Array.isArray(datos.materiasAsignadas) ? datos.materiasAsignadas : [],
  course_subject_assignments: Array.isArray(datos.asignacionesDocentes) ? datos.asignacionesDocentes : []
}))
const solicitudes = Object.entries(solicitudesLocales).map(([email, datos]) => ({
  email,
  salt: datos.salt,
  password_hash: datos.passwordHash,
  role: datos.rol,
  created_at: datos.fecha
}))

await importarFilas("app_users", usuarios)
await importarFilas("registration_requests", solicitudes)

console.log(`Importación completada: ${usuarios.length} cuentas y ${solicitudes.length} solicitudes.`)
