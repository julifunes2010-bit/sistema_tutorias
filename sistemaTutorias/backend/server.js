import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import nodemailer from "nodemailer"
import crypto from "crypto"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createLocalStorage } from "./local-storage.js"

const BACKEND_DIRECTORY = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(BACKEND_DIRECTORY, "..", ".env") })

const app = express()
const PORT = process.env.PORT || 3000
const LOCAL_MODE = process.argv.includes("--local")
const almacenamientoLocal = createLocalStorage()
const codigos = new Map()
const sesiones = new Map()
const DURACION_SESION_MS = 12 * 60 * 60 * 1000
const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, "")
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const CURSOS_VALIDOS = ["1ro", "2do", "3ro", "4to", "5to"]
const ROLES_ADMINISTRATIVOS = ["director", "preceptor", "coordinador", "secretario"]
const ROLES_REGISTRABLES = [...ROLES_ADMINISTRATIVOS, "profesor"]
const CORREO_APROBACIONES = "escuelaproa1@gmail.com"
const UUID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const CATALOGO_CURSOS = CURSOS_VALIDOS.map(id => ({
  id,
  nombre: id,
  ano: "2026",
  contacto: "3548 32-0643"
}))

app.use(cors())
app.use(express.json())

const esCorreoInstitucional = (email) => /^[a-zA-Z0-9._%+-]+@escuelasproa\.edu\.ar$/.test(email.trim())

async function leerUsuarios() {
  if (LOCAL_MODE) {
    const filas = await almacenamientoLocal.readTable("app_users")
    return Object.fromEntries(filas.map(fila => [fila.email, {
      salt: fila.salt,
      passwordHash: fila.password_hash,
      rol: fila.role,
      nombre: fila.first_name || "",
      apellido: fila.last_name || "",
      cursosAsignados: Array.isArray(fila.courses_assigned) ? fila.courses_assigned : [],
      materiasAsignadas: Array.isArray(fila.subjects_assigned) ? fila.subjects_assigned : [],
      asignacionesDocentes: Array.isArray(fila.course_subject_assignments) ? fila.course_subject_assignments : []
    }]))
  }

  const query = new URLSearchParams({
    select: "email,salt,password_hash,role,first_name,last_name,courses_assigned,subjects_assigned,course_subject_assignments"
  })
  const filas = await solicitarSupabase(`app_users?${query}`)
  if (!Array.isArray(filas)) throw new Error("Supabase devolvió una lista de cuentas inválida.")

  return Object.fromEntries(filas.map(fila => [fila.email, {
    salt: fila.salt,
    passwordHash: fila.password_hash,
    rol: fila.role,
    nombre: fila.first_name || "",
    apellido: fila.last_name || "",
    cursosAsignados: Array.isArray(fila.courses_assigned) ? fila.courses_assigned : [],
    materiasAsignadas: Array.isArray(fila.subjects_assigned) ? fila.subjects_assigned : [],
    asignacionesDocentes: Array.isArray(fila.course_subject_assignments) ? fila.course_subject_assignments : []
  }]))
}

async function guardarUsuarios(usuarios) {
  const filas = Object.entries(usuarios).map(([email, datos]) => ({
    email,
    salt: datos.salt,
    password_hash: datos.passwordHash,
    role: datos.rol,
    first_name: datos.nombre || "",
    last_name: datos.apellido || "",
    courses_assigned: cursosAsignadosPara(datos),
    subjects_assigned: materiasAsignadasPara(datos),
    course_subject_assignments: asignacionesDocentesPara(datos)
  }))
  if (LOCAL_MODE) {
    await almacenamientoLocal.replaceTable("app_users", filas)
    return
  }
  if (filas.length === 0) return

  await solicitarSupabase("app_users?on_conflict=email", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(filas)
  })
}

async function leerSolicitudesRegistro() {
  if (LOCAL_MODE) {
    const filas = await almacenamientoLocal.readTable("registration_requests")
    return Object.fromEntries(filas.map(fila => [fila.email, {
      salt: fila.salt,
      passwordHash: fila.password_hash,
      rol: fila.role,
      nombre: fila.first_name || "",
      apellido: fila.last_name || "",
      fecha: fila.created_at
    }]))
  }

  const query = new URLSearchParams({ select: "email,salt,password_hash,role,first_name,last_name,created_at" })
  const filas = await solicitarSupabase(`registration_requests?${query}`)
  if (!Array.isArray(filas)) throw new Error("Supabase devolvió una lista de solicitudes inválida.")

  return Object.fromEntries(filas.map(fila => [fila.email, {
    salt: fila.salt,
    passwordHash: fila.password_hash,
    rol: fila.role,
    nombre: fila.first_name || "",
    apellido: fila.last_name || "",
    fecha: fila.created_at
  }]))
}

async function crearUsuario(email, datos) {
  if (LOCAL_MODE) {
    await almacenamientoLocal.insertRows("app_users", [{
      email,
      salt: datos.salt,
      password_hash: datos.passwordHash,
      role: datos.rol,
      first_name: datos.nombre || "",
      last_name: datos.apellido || "",
      courses_assigned: cursosAsignadosPara(datos),
      subjects_assigned: materiasAsignadasPara(datos),
      course_subject_assignments: asignacionesDocentesPara(datos)
    }])
    return
  }

  await solicitarSupabase("app_users", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      email,
      salt: datos.salt,
      password_hash: datos.passwordHash,
      role: datos.rol,
      first_name: datos.nombre || "",
      last_name: datos.apellido || "",
      courses_assigned: cursosAsignadosPara(datos),
      subjects_assigned: materiasAsignadasPara(datos),
      course_subject_assignments: asignacionesDocentesPara(datos)
    })
  })
}

async function eliminarUsuario(email) {
  if (LOCAL_MODE) {
    await almacenamientoLocal.deleteRows("app_users", fila => fila.email === email)
    return
  }

  const query = new URLSearchParams({ email: `eq.${email}` })
  await solicitarSupabase(`app_users?${query}`, { method: "DELETE" })
}

async function actualizarUsuario(email, cambios) {
  if (LOCAL_MODE) {
    const actualizacion = {}
    if (cambios.salt !== undefined) actualizacion.salt = cambios.salt
    if (cambios.passwordHash !== undefined) actualizacion.password_hash = cambios.passwordHash
    if (cambios.rol !== undefined) actualizacion.role = cambios.rol
    if (cambios.nombre !== undefined) actualizacion.first_name = cambios.nombre
    if (cambios.apellido !== undefined) actualizacion.last_name = cambios.apellido
    if (cambios.cursosAsignados !== undefined) actualizacion.courses_assigned = cambios.cursosAsignados
    if (cambios.materiasAsignadas !== undefined) actualizacion.subjects_assigned = cambios.materiasAsignadas
    if (cambios.asignacionesDocentes !== undefined) actualizacion.course_subject_assignments = cambios.asignacionesDocentes
    await almacenamientoLocal.updateRows("app_users", fila => fila.email === email, actualizacion)
    return
  }

  const query = new URLSearchParams({ email: `eq.${email}` })
  const fila = {}
  if (cambios.salt !== undefined) fila.salt = cambios.salt
  if (cambios.passwordHash !== undefined) fila.password_hash = cambios.passwordHash
  if (cambios.rol !== undefined) fila.role = cambios.rol
  if (cambios.nombre !== undefined) fila.first_name = cambios.nombre
  if (cambios.apellido !== undefined) fila.last_name = cambios.apellido
  if (cambios.cursosAsignados !== undefined) fila.courses_assigned = cambios.cursosAsignados
  if (cambios.materiasAsignadas !== undefined) fila.subjects_assigned = cambios.materiasAsignadas
  if (cambios.asignacionesDocentes !== undefined) fila.course_subject_assignments = cambios.asignacionesDocentes
  await solicitarSupabase(`app_users?${query}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(fila)
  })
}

async function crearSolicitudRegistro(email, solicitud) {
  if (LOCAL_MODE) {
    await almacenamientoLocal.insertRows("registration_requests", [{
      email,
      salt: solicitud.salt,
      password_hash: solicitud.passwordHash,
      role: solicitud.rol,
      first_name: solicitud.nombre || "",
      last_name: solicitud.apellido || "",
      created_at: solicitud.fecha
    }])
    return
  }

  await solicitarSupabase("registration_requests", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      email,
      salt: solicitud.salt,
      password_hash: solicitud.passwordHash,
      role: solicitud.rol,
      first_name: solicitud.nombre || "",
      last_name: solicitud.apellido || ""
    })
  })
}

async function eliminarSolicitudRegistro(email) {
  if (LOCAL_MODE) {
    await almacenamientoLocal.deleteRows("registration_requests", fila => fila.email === email)
    return
  }

  const query = new URLSearchParams({ email: `eq.${email}` })
  await solicitarSupabase(`registration_requests?${query}`, { method: "DELETE" })
}

function crearHash(password) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.scryptSync(password, salt, 64)
  return { salt: salt.toString("base64"), passwordHash: hash.toString("base64") }
}

function comprobarPassword(password, usuario) {
  const salt = Buffer.from(usuario.salt, "base64")
  const esperado = Buffer.from(usuario.passwordHash, "base64")
  const actual = crypto.scryptSync(password, salt, 64)
  return crypto.timingSafeEqual(actual, esperado)
}

function crearSesion(email) {
  const ahora = Date.now()
  for (const [token, sesion] of sesiones) {
    if (sesion.expiraEn <= ahora) sesiones.delete(token)
  }

  const token = crypto.randomBytes(32).toString("hex")
  sesiones.set(token, { email, expiraEn: ahora + DURACION_SESION_MS })
  return token
}

async function usuarioAutenticado(req) {
  const autorizacion = req.get("authorization") || ""
  const [tipo, token] = autorizacion.split(" ")
  if (tipo !== "Bearer" || !token) return null

  const sesion = sesiones.get(token)
  if (!sesion || sesion.expiraEn <= Date.now()) {
    sesiones.delete(token)
    return null
  }

  const usuarios = await leerUsuarios()
  const usuario = usuarios[sesion.email]
  if (!usuario) {
    sesiones.delete(token)
    return null
  }

  return {
    email: sesion.email,
    rol: usuario.rol,
    nombre: usuario.nombre || "",
    apellido: usuario.apellido || ""
  }
}

function supabaseConfigurado(res) {
  if (LOCAL_MODE) return true
  if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) return true
  res.status(503).json({
    mensaje: "Configurá SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el archivo .env del servidor."
  })
  return false
}

function puedeAdministrarAsignaciones(usuario) {
  return ROLES_ADMINISTRATIVOS.includes(usuario.rol)
}

function puedeAdministrarAlumnos(usuario) {
  return ROLES_ADMINISTRATIVOS.includes(usuario.rol)
}

async function cursosAsignadosA(usuario) {
  const usuarios = await leerUsuarios()
  return cursosAsignadosPara(usuarios[usuario.email])
}

function cursosAsignadosPara(usuario) {
  const asignaciones = asignacionesDocentesPara(usuario)
  if (asignaciones.length) return [...new Set(asignaciones.map(asignacion => asignacion.cursoId))]
  return Array.isArray(usuario?.cursosAsignados) ? usuario.cursosAsignados : []
}

function materiasAsignadasPara(usuario) {
  const asignaciones = asignacionesDocentesPara(usuario)
  if (asignaciones.length) {
    return [...new Set(asignaciones.map(asignacion => asignacion.materia))]
  }
  return Array.isArray(usuario?.materiasAsignadas) ? usuario.materiasAsignadas : []
}

function asignacionesDocentesPara(usuario) {
  return Array.isArray(usuario?.asignacionesDocentes)
    ? usuario.asignacionesDocentes.filter(asignacion =>
        asignacion &&
        typeof asignacion.cursoId === "string" &&
        typeof asignacion.materia === "string"
      )
    : []
}

function puedeMarcarAsistencia(usuario, tutoria) {
  return usuario.rol === "profesor" && usuario.email === tutoria.teacher_email
}

async function solicitarSupabase(endpoint, opciones = {}) {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    const error = new Error("Configurá SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el archivo .env del servidor.")
    error.status = 503
    throw error
  }

  const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
    ...opciones,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...opciones.headers
    }
  })

  const texto = await respuesta.text()
  let datos = null
  if (texto) {
    try {
      datos = JSON.parse(texto)
    } catch {
      throw new Error("Supabase devolvió una respuesta inválida.")
    }
  }

  if (!respuesta.ok) {
    const error = new Error(datos?.message || "La solicitud a Supabase falló.")
    error.status = respuesta.status
    error.code = datos?.code
    throw error
  }

  return datos
}

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER?.trim(),
    pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "")
  }
})

console.info(
  `Notificaciones por Gmail: ${process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD ? "configuradas" : "no configuradas"}`
)

app.get("/api/health", (req, res) => {
  res.json({ ok: true, modo: LOCAL_MODE ? "local" : "supabase", mensaje: "Servidor funcionando" })
})

app.post("/api/logout", (req, res) => {
  const autorizacion = req.get("authorization") || ""
  const [tipo, token] = autorizacion.split(" ")
  if (tipo === "Bearer" && token) sesiones.delete(token)
  res.json({ mensaje: "Sesión cerrada correctamente." })
})

app.post("/api/registro", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase()
  const password = String(req.body.password || "")
  const rol = String(req.body.rol || "")
  const nombre = typeof req.body.nombre === "string" ? req.body.nombre.trim() : ""
  const apellido = typeof req.body.apellido === "string" ? req.body.apellido.trim() : ""

  if (!esCorreoInstitucional(email)) return res.status(400).json({ mensaje: "Debes utilizar un correo institucional (@escuelasproa.edu.ar)." })
  if (password.length < 6) return res.status(400).json({ mensaje: "La contraseña debe tener al menos 6 caracteres." })
  if (!nombre || nombre.length > 100 || !apellido || apellido.length > 100) {
    return res.status(400).json({ mensaje: "Ingresá nombre y apellido, con un máximo de 100 caracteres cada uno." })
  }
  if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?: [A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$/.test(nombre)) {
    return res.status(400).json({ mensaje: "El nombre solo puede contener letras y espacios." })
  }
  if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?: [A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$/.test(apellido)) {
    return res.status(400).json({ mensaje: "El apellido solo puede contener letras y espacios." })
  }
  if (!ROLES_REGISTRABLES.includes(rol)) return res.status(400).json({ mensaje: "El rol seleccionado no es válido." })
  if (LOCAL_MODE && rol !== "profesor") {
    return res.status(403).json({ mensaje: "En modo local, el registro instantáneo está habilitado solo para profesores. Dirección debe crear las cuentas administrativas." })
  }
  if (!LOCAL_MODE && (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD)) {
    return res.status(503).json({ mensaje: "El servidor de correo todavía no está configurado." })
  }

  const usuarios = await leerUsuarios()
  if (usuarios[email]) return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo." })

  if (LOCAL_MODE) {
    try {
      await crearUsuario(email, {
        ...crearHash(password),
        rol,
        nombre,
        apellido,
        cursosAsignados: [],
        materiasAsignadas: []
      })
      return res.status(201).json({ mensaje: "Cuenta creada. Ya podés iniciar sesión." })
    } catch (error) {
      if (error.code === "23505" || error.status === 409) {
        return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo." })
      }
      console.error("Error creando cuenta local:", error)
      return res.status(500).json({ mensaje: "No se pudo crear la cuenta local." })
    }
  }

  const solicitud = { ...crearHash(password), rol, nombre, apellido, fecha: new Date().toISOString() }
  try {
    const solicitudes = await leerSolicitudesRegistro()
    if (solicitudes[email]) return res.status(409).json({ mensaje: "Ya existe una solicitud pendiente para ese correo." })
    await crearSolicitudRegistro(email, solicitud)
  } catch (error) {
    if (error.code === "23505" || error.status === 409) {
      return res.status(409).json({ mensaje: "Ya existe una solicitud pendiente para ese correo." })
    }
    console.error("Error guardando solicitud de registro:", error)
    return res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo enviar la solicitud de registro." })
  }

  try {
    await transporter.sendMail({
      from: `Tutorías PROA <${process.env.GMAIL_USER}>`,
      to: CORREO_APROBACIONES,
      subject: "Nueva solicitud de registro - Tutorías PROA",
      text: [
        "Se recibió una nueva solicitud de registro.",
        `Correo: ${email}`,
        `Rol solicitado: ${rol}`,
        `Fecha: ${solicitud.fecha}`,
        "Revisá la solicitud desde el apartado Profesores del sistema."
      ].join("\n")
    })
  } catch (error) {
    console.error("Error notificando solicitud de registro:", error.message)
    return res.status(502).json({
      mensaje: "La solicitud quedó guardada, pero no se pudo enviar el correo de aprobación. Dirección puede revisarla desde Profesores."
    })
  }

  res.status(201).json({ mensaje: "Solicitud enviada por correo. El Equipo de Gestión deberá aprobarla antes de activar la cuenta." })
})

app.get("/api/solicitudes-registro", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede revisar solicitudes de registro." })
  }

  try {
    const solicitudes = await leerSolicitudesRegistro()
    res.json({
      solicitudes: Object.entries(solicitudes).map(([email, solicitud]) => ({
        email,
        nombre: solicitud.nombre,
        apellido: solicitud.apellido,
        rol: solicitud.rol,
        fecha: solicitud.fecha
      }))
    })
  } catch (error) {
    console.error("Error leyendo solicitudes de registro:", error)
    res.status(500).json({ mensaje: "No se pudieron cargar las solicitudes de registro." })
  }
})

app.post("/api/solicitudes-registro/:email/aprobar", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede aprobar solicitudes de registro." })
  }

  const email = req.params.email.trim().toLowerCase()
  try {
    const solicitudes = await leerSolicitudesRegistro()
    const solicitud = solicitudes[email]
    if (!solicitud) return res.status(404).json({ mensaje: "No se encontró esa solicitud de registro." })

    const cuentas = await leerUsuarios()
    if (cuentas[email]) return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo." })

    await crearUsuario(email, {
      salt: solicitud.salt,
      passwordHash: solicitud.passwordHash,
      rol: solicitud.rol,
      nombre: solicitud.nombre,
      apellido: solicitud.apellido,
      cursosAsignados: [],
      materiasAsignadas: []
    })
    await eliminarSolicitudRegistro(email)
    res.json({ mensaje: "La solicitud fue aprobada y la cuenta quedó creada." })
  } catch (error) {
    if (error.code === "23505" || error.status === 409) {
      return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo." })
    }
    console.error("Error aprobando solicitud de registro:", error)
    res.status(500).json({ mensaje: "No se pudo aprobar la solicitud de registro." })
  }
})

app.delete("/api/solicitudes-registro/:email", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede rechazar solicitudes de registro." })
  }

  const email = req.params.email.trim().toLowerCase()
  try {
    const solicitudes = await leerSolicitudesRegistro()
    if (!solicitudes[email]) return res.status(404).json({ mensaje: "No se encontró esa solicitud de registro." })
    await eliminarSolicitudRegistro(email)
    res.json({ mensaje: "La solicitud de registro fue rechazada." })
  } catch (error) {
    console.error("Error rechazando solicitud de registro:", error)
    res.status(500).json({ mensaje: "No se pudo rechazar la solicitud de registro." })
  }
})

app.post("/api/login", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase()
  const password = String(req.body.password || "")
  const usuarios = await leerUsuarios()
  const usuario = usuarios[email]

  if (!usuario) {
    const solicitudes = await leerSolicitudesRegistro()
    const solicitud = solicitudes[email]
    if (solicitud && comprobarPassword(password, solicitud)) {
      return res.status(403).json({ mensaje: "Tu solicitud de registro todavía está pendiente de aprobación." })
    }
  }
  if (!usuario || !comprobarPassword(password, usuario)) {
    return res.status(401).json({ mensaje: "El correo o la contraseña son incorrectos." })
  }

  res.json({
    mensaje: "Inicio de sesión correcto.",
    usuario: {
      email,
      rol: usuario.rol,
      nombre: usuario.nombre || "",
      apellido: usuario.apellido || ""
    },
    sessionToken: crearSesion(email)
  })
})

app.get("/api/usuarios", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede administrar cuentas." })
  }

  const usuarios = await leerUsuarios()
  res.json({
    usuarios: Object.entries(usuarios).map(([email, datos]) => ({
      email,
      nombre: datos.nombre || "",
      apellido: datos.apellido || "",
      rol: datos.rol,
      cursosAsignados: cursosAsignadosPara(datos),
      materiasAsignadas: materiasAsignadasPara(datos),
      asignacionesDocentes: asignacionesDocentesPara(datos)
    }))
  })
})

app.post("/api/usuarios", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede crear cuentas." })
  }

  const email = String(req.body?.email || "").trim().toLowerCase()
  const nombre = typeof req.body?.nombre === "string" ? req.body.nombre.trim() : ""
  const apellido = typeof req.body?.apellido === "string" ? req.body.apellido.trim() : ""
  const password = String(req.body?.password || "")
  const rol = String(req.body?.rol || "")
  if (!esCorreoInstitucional(email)) {
    return res.status(400).json({ mensaje: "Ingresá un correo institucional (@escuelasproa.edu.ar)." })
  }
  if (!nombre || nombre.length > 100 || !apellido || apellido.length > 100) {
    return res.status(400).json({ mensaje: "Ingresá nombre y apellido, con un máximo de 100 caracteres cada uno." })
  }
  if (password.length < 6) {
    return res.status(400).json({ mensaje: "La contraseña inicial debe tener al menos 6 caracteres." })
  }
  if (!ROLES_REGISTRABLES.includes(rol)) {
    return res.status(400).json({ mensaje: "El rol seleccionado no es válido." })
  }

  const usuarios = await leerUsuarios()
  if (usuarios[email]) return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo." })

  try {
    await crearUsuario(email, {
      ...crearHash(password),
      nombre,
      apellido,
      rol,
      cursosAsignados: [],
      materiasAsignadas: [],
      asignacionesDocentes: []
    })
    res.status(201).json({
      usuario: { email, nombre, apellido, rol, cursosAsignados: [], materiasAsignadas: [], asignacionesDocentes: [] }
    })
  } catch (error) {
    if (error.code === "23505" || error.status === 409) {
      return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo." })
    }
    console.error("Error creando cuenta:", error)
    res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo crear la cuenta." })
  }
})

app.patch("/api/usuarios/:email", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede modificar cuentas." })
  }

  const email = req.params.email.trim().toLowerCase()
  const usuarios = await leerUsuarios()
  const cuenta = usuarios[email]
  if (!cuenta) return res.status(404).json({ mensaje: "No se encontró esa cuenta." })

  const nombre = typeof req.body?.nombre === "string" ? req.body.nombre.trim() : cuenta.nombre || ""
  const apellido = typeof req.body?.apellido === "string" ? req.body.apellido.trim() : cuenta.apellido || ""
  const rol = req.body?.rol === undefined ? cuenta.rol : String(req.body.rol)
  if (!nombre || nombre.length > 100 || !apellido || apellido.length > 100) {
    return res.status(400).json({ mensaje: "Ingresá nombre y apellido, con un máximo de 100 caracteres cada uno." })
  }
  if (!ROLES_REGISTRABLES.includes(rol)) {
    return res.status(400).json({ mensaje: "El rol seleccionado no es válido." })
  }
  if (ROLES_ADMINISTRATIVOS.includes(cuenta.rol) && !ROLES_ADMINISTRATIVOS.includes(rol)) {
    const otrosAdministradores = Object.entries(usuarios)
      .filter(([otroEmail, datos]) => otroEmail !== email && ROLES_ADMINISTRATIVOS.includes(datos.rol))
    if (otrosAdministradores.length === 0) {
      return res.status(409).json({ mensaje: "No se puede quitar el rol del último integrante del Equipo de Gestión." })
    }
  }

  const actualizacion = { nombre, apellido, rol }
  if (rol !== "profesor") {
    actualizacion.cursosAsignados = []
    actualizacion.materiasAsignadas = []
    actualizacion.asignacionesDocentes = []
  }

  try {
    await actualizarUsuario(email, actualizacion)
    if (cuenta.rol !== rol) {
      for (const [token, sesion] of sesiones) {
        if (sesion.email === email) sesiones.delete(token)
      }
    }
    res.json({
      usuario: {
        email,
        nombre,
        apellido,
        rol,
        cursosAsignados: actualizacion.cursosAsignados || cursosAsignadosPara(cuenta),
        materiasAsignadas: actualizacion.materiasAsignadas || materiasAsignadasPara(cuenta),
        asignacionesDocentes: actualizacion.asignacionesDocentes || asignacionesDocentesPara(cuenta)
      }
    })
  } catch (error) {
    console.error("Error actualizando cuenta:", error)
    res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo actualizar la cuenta." })
  }
})

app.delete("/api/usuarios/:email", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede eliminar cuentas." })
  }

  const email = req.params.email.trim().toLowerCase()
  if (email === usuario.email) {
    return res.status(400).json({ mensaje: "No podés eliminar la cuenta con la que iniciaste sesión." })
  }

  const usuarios = await leerUsuarios()
  const cuenta = usuarios[email]
  if (!cuenta) return res.status(404).json({ mensaje: "No se encontró esa cuenta." })
  if (ROLES_ADMINISTRATIVOS.includes(cuenta.rol)) {
    const otrosAdministradores = Object.entries(usuarios)
      .filter(([otroEmail, datos]) => otroEmail !== email && ROLES_ADMINISTRATIVOS.includes(datos.rol))
    if (otrosAdministradores.length === 0) {
      return res.status(409).json({ mensaje: "No se puede eliminar al último integrante del Equipo de Gestión." })
    }
  }

  try {
    await eliminarUsuario(email)
    for (const [token, sesion] of sesiones) {
      if (sesion.email === email) sesiones.delete(token)
    }
    res.json({ mensaje: "La cuenta se eliminó correctamente." })
  } catch (error) {
    console.error("Error eliminando cuenta:", error)
    res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo eliminar la cuenta." })
  }
})

app.get("/api/profesores", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede administrar profesores." })
  }

  const usuarios = await leerUsuarios()
  const profesores = Object.entries(usuarios)
    .filter(([, datos]) => datos.rol === "profesor")
    .map(([email, datos]) => ({
      email,
      nombre: datos.nombre || "",
      apellido: datos.apellido || "",
      cursosAsignados: cursosAsignadosPara(datos),
      materiasAsignadas: materiasAsignadasPara(datos),
      asignacionesDocentes: asignacionesDocentesPara(datos)
    }))

  res.json({ profesores, cursos: CURSOS_VALIDOS })
})

app.post("/api/profesores", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede crear cuentas de profesores." })
  }

  const email = String(req.body?.email || "").trim().toLowerCase()
  const nombre = typeof req.body?.nombre === "string" ? req.body.nombre.trim() : ""
  const apellido = typeof req.body?.apellido === "string" ? req.body.apellido.trim() : ""
  const password = String(req.body?.password || "")
  if (!esCorreoInstitucional(email)) {
    return res.status(400).json({ mensaje: "Ingresá un correo institucional (@escuelasproa.edu.ar)." })
  }
  if (!nombre || nombre.length > 100 || !apellido || apellido.length > 100) {
    return res.status(400).json({ mensaje: "Ingresá nombre y apellido, con un máximo de 100 caracteres cada uno." })
  }
  if (password.length < 6) {
    return res.status(400).json({ mensaje: "La contraseña inicial debe tener al menos 6 caracteres." })
  }

  const usuarios = await leerUsuarios()
  if (usuarios[email]) return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo." })

  const credenciales = crearHash(password)
  try {
    await crearUsuario(email, {
      ...credenciales,
      rol: "profesor",
      nombre,
      apellido,
      cursosAsignados: [],
      materiasAsignadas: [],
      asignacionesDocentes: []
    })
    res.status(201).json({
      profesor: { email, nombre, apellido, cursosAsignados: [], materiasAsignadas: [], asignacionesDocentes: [] }
    })
  } catch (error) {
    if (error.code === "23505" || error.status === 409) {
      return res.status(409).json({ mensaje: "Ya existe una cuenta con ese correo." })
    }
    console.error("Error creando cuenta de profesor:", error)
    res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo crear la cuenta del profesor." })
  }
})

app.put("/api/profesores/:email/asignaciones", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede asignar cursos y materias." })
  }

  const email = req.params.email.trim().toLowerCase()
  const usuarios = await leerUsuarios()
  const profesor = usuarios[email]
  if (!profesor || profesor.rol !== "profesor") {
    return res.status(404).json({ mensaje: "No se encontró ese profesor." })
  }

  const { asignacionesDocentes } = req.body || {}
  if (
    !Array.isArray(asignacionesDocentes) ||
    asignacionesDocentes.some(asignacion =>
      !asignacion ||
      typeof asignacion !== "object" ||
      !CURSOS_VALIDOS.includes(asignacion.cursoId) ||
      typeof asignacion.materia !== "string" ||
      !asignacion.materia.trim() ||
      asignacion.materia.trim().length > 100
    )
  ) {
    return res.status(400).json({ mensaje: "Cada asignación debe incluir un curso válido y una materia de hasta 100 caracteres." })
  }

  const asignacionesUnicas = []
  const clavesAsignaciones = new Set()
  for (const asignacion of asignacionesDocentes) {
    const normalizada = {
      cursoId: asignacion.cursoId,
      materia: asignacion.materia.trim()
    }
    const clave = `${normalizada.cursoId}\0${normalizada.materia.toLocaleLowerCase("es")}`
    if (!clavesAsignaciones.has(clave)) {
      clavesAsignaciones.add(clave)
      asignacionesUnicas.push(normalizada)
    }
  }
  profesor.asignacionesDocentes = asignacionesUnicas
  profesor.cursosAsignados = [...new Set(asignacionesUnicas.map(asignacion => asignacion.cursoId))]
  profesor.materiasAsignadas = [...new Set(asignacionesUnicas.map(asignacion => asignacion.materia))]

  try {
    await guardarUsuarios(usuarios)
    res.json({
      profesor: {
        email,
        cursosAsignados: profesor.cursosAsignados,
        materiasAsignadas: profesor.materiasAsignadas,
        asignacionesDocentes: asignacionesUnicas
      }
    })
  } catch (error) {
    console.error("Error guardando asignaciones del profesor:", error)
    res.status(500).json({ mensaje: "No se pudieron guardar las asignaciones del profesor." })
  }
})

app.delete("/api/profesores/:email", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede eliminar profesores." })
  }

  const email = req.params.email.trim().toLowerCase()
  const usuarios = await leerUsuarios()
  if (!usuarios[email] || usuarios[email].rol !== "profesor") {
    return res.status(404).json({ mensaje: "No se encontró ese profesor." })
  }

  try {
    await eliminarUsuario(email)
    for (const [token, sesion] of sesiones) {
      if (sesion.email === email) sesiones.delete(token)
    }
    res.json({ mensaje: "Profesor eliminado correctamente." })
  } catch (error) {
    console.error("Error eliminando profesor:", error)
    res.status(500).json({ mensaje: "No se pudo eliminar el profesor." })
  }
})

function validarHorarioTutoria(datos) {
  const cursoId = typeof datos?.cursoId === "string" ? datos.cursoId : ""
  const materia = typeof datos?.materia === "string" ? datos.materia.trim() : ""
  const dia = Number(datos?.dia)
  const hora = typeof datos?.hora === "string" ? datos.hora : ""
  if (!CURSOS_VALIDOS.includes(cursoId)) return { error: "Seleccioná un curso válido." }
  if (!materia || materia.length > 100) return { error: "Ingresá una materia de hasta 100 caracteres." }
  if (!Number.isInteger(dia) || dia < 0 || dia > 6) return { error: "Seleccioná un día válido." }
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) return { error: "Ingresá un horario válido." }
  return { cursoId, materia, dia, hora }
}

function validarMateriaCatalogo(datos) {
  const nombre = typeof datos?.nombre === "string" ? datos.nombre.trim() : ""
  const cursos = Array.isArray(datos?.cursos) ? [...new Set(datos.cursos)] : []
  if (!nombre || nombre.length > 100) {
    return { error: "Ingresá un nombre de materia de hasta 100 caracteres." }
  }
  if (cursos.length === 0 || cursos.some(curso => !CURSOS_VALIDOS.includes(curso))) {
    return { error: "Seleccioná al menos un curso válido para la materia." }
  }
  return { nombre, cursos }
}

function materiaCatalogoPara(fila) {
  return {
    id: fila.id,
    nombre: fila.name,
    cursos: Array.isArray(fila.course_ids) ? fila.course_ids : []
  }
}

app.get("/api/materias", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede administrar materias." })
  }

  try {
    const filas = LOCAL_MODE
      ? await almacenamientoLocal.readTable("course_subject_catalog")
      : await solicitarSupabase("course_subject_catalog?select=id,name,course_ids&order=name.asc")
    if (!Array.isArray(filas)) throw new Error("Supabase devolvió una lista de materias inválida.")
    res.json({
      materias: filas.map(materiaCatalogoPara).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    })
  } catch (error) {
    console.error("Error cargando el catálogo de materias:", error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudieron cargar las materias."
    })
  }
})

app.post("/api/materias", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede crear materias." })
  }
  const validacion = validarMateriaCatalogo(req.body)
  if (validacion.error) return res.status(400).json({ mensaje: validacion.error })

  try {
    const fila = {
      id: crypto.randomUUID(),
      name: validacion.nombre,
      course_ids: validacion.cursos,
      created_at: new Date().toISOString()
    }
    if (LOCAL_MODE) {
      await almacenamientoLocal.insertRows("course_subject_catalog", [fila])
    } else {
      await solicitarSupabase("course_subject_catalog", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(fila)
      })
    }
    res.status(201).json({ materia: materiaCatalogoPara(fila) })
  } catch (error) {
    if (error.code === "23505" || error.status === 409) {
      return res.status(409).json({ mensaje: "Ya existe una materia con ese nombre." })
    }
    console.error("Error creando materia:", error)
    res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo crear la materia." })
  }
})

app.put("/api/materias/:id", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede asignar materias a cursos." })
  }
  if (!UUID_VALIDO.test(req.params.id)) return res.status(400).json({ mensaje: "La materia seleccionada no es válida." })
  const cursosRecibidos = Array.isArray(req.body?.cursos) ? req.body.cursos : []
  const cursos = [...new Set(cursosRecibidos)]
  if (cursos.length === 0 || cursos.some(curso => !CURSOS_VALIDOS.includes(curso))) {
    return res.status(400).json({ mensaje: "Seleccioná al menos un curso válido para la materia." })
  }

  try {
    let fila
    if (LOCAL_MODE) {
      const existentes = await almacenamientoLocal.readTable("course_subject_catalog")
      fila = existentes.find(materia => materia.id === req.params.id)
      if (fila) {
        await almacenamientoLocal.updateRows(
          "course_subject_catalog",
          materia => materia.id === req.params.id,
          { course_ids: cursos }
        )
        fila = { ...fila, course_ids: cursos }
      }
    } else {
      const query = new URLSearchParams({
        id: `eq.${req.params.id}`,
        select: "id,name,course_ids"
      })
      const filas = await solicitarSupabase(`course_subject_catalog?${query}`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ course_ids: cursos })
      })
      fila = Array.isArray(filas) ? filas[0] : null
    }
    if (!fila) return res.status(404).json({ mensaje: "No se encontró esa materia." })
    res.json({ materia: materiaCatalogoPara(fila) })
  } catch (error) {
    console.error("Error actualizando cursos de la materia:", error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudieron actualizar los cursos de la materia."
    })
  }
})

app.get("/api/horarios", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede administrar horarios." })
  }

  try {
    const horarios = LOCAL_MODE
      ? await almacenamientoLocal.readTable("tutoring_schedules")
      : await solicitarSupabase("tutoring_schedules?select=id,course_id,subject,weekday,start_time&order=course_id.asc,subject.asc")
    if (!Array.isArray(horarios)) throw new Error("Supabase devolvió una lista de horarios inválida.")
    res.json({
      horarios: horarios.map(horario => ({
        id: horario.id,
        cursoId: horario.course_id,
        materia: horario.subject,
        dia: horario.weekday,
        hora: String(horario.start_time).slice(0, 5)
      }))
    })
  } catch (error) {
    console.error("Error cargando los horarios de tutoría:", error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudieron cargar los horarios de tutoría."
    })
  }
})

app.post("/api/horarios", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede administrar horarios." })
  }
  const validacion = validarHorarioTutoria(req.body)
  if (validacion.error) return res.status(400).json({ mensaje: validacion.error })

  try {
    const fila = {
      id: crypto.randomUUID(),
      course_id: validacion.cursoId,
      subject: validacion.materia,
      weekday: validacion.dia,
      start_time: validacion.hora,
      updated_by: usuario.email,
      updated_at: new Date().toISOString()
    }
    if (LOCAL_MODE) {
      await almacenamientoLocal.insertRows("tutoring_schedules", [fila])
    } else {
      await solicitarSupabase("tutoring_schedules", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(fila)
      })
    }
    res.status(201).json({
      horario: { id: fila.id, cursoId: fila.course_id, materia: fila.subject, dia: fila.weekday, hora: fila.start_time }
    })
  } catch (error) {
    if (error.code === "23505" || error.status === 409) {
      return res.status(409).json({ mensaje: "Ya existe un horario para ese curso y materia." })
    }
    console.error("Error guardando el horario de tutoría:", error)
    res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo guardar el horario de tutoría." })
  }
})

app.put("/api/horarios/:id", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede administrar horarios." })
  }
  if (!UUID_VALIDO.test(req.params.id)) return res.status(400).json({ mensaje: "El horario seleccionado no es válido." })
  const validacion = validarHorarioTutoria(req.body)
  if (validacion.error) return res.status(400).json({ mensaje: validacion.error })

  try {
    const cambio = {
      course_id: validacion.cursoId,
      subject: validacion.materia,
      weekday: validacion.dia,
      start_time: validacion.hora,
      updated_by: usuario.email,
      updated_at: new Date().toISOString()
    }
    let existe
    if (LOCAL_MODE) {
      const horarios = await almacenamientoLocal.readTable("tutoring_schedules")
      existe = horarios.some(horario => horario.id === req.params.id)
      if (existe) {
        await almacenamientoLocal.updateRows("tutoring_schedules", horario => horario.id === req.params.id, cambio)
      }
    } else {
      const query = new URLSearchParams({ select: "id", id: `eq.${req.params.id}` })
      const filas = await solicitarSupabase(`tutoring_schedules?${query}`)
      existe = Array.isArray(filas) && filas.length > 0
      if (existe) {
        const updateQuery = new URLSearchParams({ id: `eq.${req.params.id}` })
        await solicitarSupabase(`tutoring_schedules?${updateQuery}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify(cambio)
        })
      }
    }
    if (!existe) return res.status(404).json({ mensaje: "No se encontró ese horario." })
    res.json({
      horario: {
        id: req.params.id,
        cursoId: cambio.course_id,
        materia: cambio.subject,
        dia: cambio.weekday,
        hora: cambio.start_time
      }
    })
  } catch (error) {
    if (error.code === "23505" || error.status === 409) {
      return res.status(409).json({ mensaje: "Ya existe un horario para ese curso y materia." })
    }
    console.error("Error actualizando el horario de tutoría:", error)
    res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo actualizar el horario." })
  }
})

app.delete("/api/horarios/:id", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede administrar horarios." })
  }
  if (!UUID_VALIDO.test(req.params.id)) return res.status(400).json({ mensaje: "El horario seleccionado no es válido." })

  try {
    if (LOCAL_MODE) {
      await almacenamientoLocal.deleteRows("tutoring_schedules", horario => horario.id === req.params.id)
    } else {
      const query = new URLSearchParams({ id: `eq.${req.params.id}` })
      await solicitarSupabase(`tutoring_schedules?${query}`, { method: "DELETE" })
    }
    res.json({ mensaje: "El horario se eliminó correctamente." })
  } catch (error) {
    console.error("Error eliminando el horario de tutoría:", error)
    res.status(error.status === 503 ? 503 : 500).json({ mensaje: "No se pudo eliminar el horario." })
  }
})

app.get("/api/dashboard/resumen", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo el Equipo de Gestión puede ver el resumen administrativo." })
  }
  if (!supabaseConfigurado(res)) return

  try {
    const [usuarios, estudiantes, tutorias] = await Promise.all([
      leerUsuarios(),
      LOCAL_MODE
        ? almacenamientoLocal.readTable("course_students")
        : solicitarSupabase("course_students?select=id"),
      LOCAL_MODE
        ? almacenamientoLocal.readTable("tutorias")
        : solicitarSupabase("tutorias?select=id")
    ])
    res.json({
      cursos: CURSOS_VALIDOS.length,
      profesores: Object.values(usuarios).filter(cuenta => cuenta.rol === "profesor").length,
      estudiantes: estudiantes.length,
      tutorias: tutorias.length
    })
  } catch (error) {
    console.error("Error cargando el resumen administrativo:", error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudo cargar el resumen administrativo."
    })
  }
})

app.get("/api/cursos", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })

  const usuarios = await leerUsuarios()
  const cursos = CATALOGO_CURSOS.map(curso => {
    const docentesEmails = Object.entries(usuarios)
      .filter(([, datos]) => datos.rol === "profesor" && cursosAsignadosPara(datos).includes(curso.id))
      .map(([email]) => email)
    return {
      ...curso,
      docente: docentesEmails.join(", ") || "Sin asignar",
      docenteEmail: docentesEmails[0] || "",
      docentesEmails
    }
  }).filter(curso =>
    puedeAdministrarAlumnos(usuario) ||
    (usuario.rol === "profesor" && cursosAsignadosPara(usuarios[usuario.email]).includes(curso.id))
  )

  res.json({ cursos })
})

app.get("/api/cursos/alumnos", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!supabaseConfigurado(res)) return

  try {
    const cursosPermitidos = puedeAdministrarAlumnos(usuario)
      ? CURSOS_VALIDOS
      : await cursosAsignadosA(usuario)
    const query = new URLSearchParams({
      select: "id,course_id,name,last_name,email,phone,created_at",
      order: "created_at.asc"
    })
    const filas = LOCAL_MODE
      ? await almacenamientoLocal.readTable("course_students")
      : await solicitarSupabase(`course_students?${query}`)
    if (!Array.isArray(filas)) throw new Error("Supabase devolvió una lista de alumnos inválida.")

    const alumnos = Object.fromEntries(cursosPermitidos.map(cursoId => [cursoId, []]))
    for (const fila of filas) {
      if (Object.hasOwn(alumnos, fila.course_id)) {
        const alumno = {
          id: fila.id,
          nombre: fila.name,
          apellido: fila.last_name || ""
        }
        if (puedeAdministrarAlumnos(usuario)) {
          alumno.correo = fila.email || ""
          alumno.telefono = fila.phone || ""
        }
        alumnos[fila.course_id].push(alumno)
      }
    }

    res.json({ alumnos })
  } catch (error) {
    console.error(`Error cargando alumnos${LOCAL_MODE ? " localmente" : " desde Supabase"}:`, error)
    res.status(500).json({
      mensaje: LOCAL_MODE
        ? "No se pudieron cargar los alumnos del almacenamiento local."
        : "No se pudieron cargar los alumnos. Verificá la conexión y que exista la tabla course_students."
    })
  }
})

app.get("/api/cursos/:cursoId/asistencias", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!CURSOS_VALIDOS.includes(req.params.cursoId)) {
    return res.status(400).json({ mensaje: "El curso seleccionado no es válido." })
  }
  if (!supabaseConfigurado(res)) return

  try {
    const cursosPermitidos = puedeAdministrarAlumnos(usuario)
      ? CURSOS_VALIDOS
      : usuario.rol === "profesor" ? await cursosAsignadosA(usuario) : []
    if (!cursosPermitidos.includes(req.params.cursoId)) {
      return res.status(403).json({ mensaje: "No tenés permiso para ver la asistencia de este curso." })
    }

    const tutoriasQuery = new URLSearchParams({
      select: "id,subject,scheduled_date,scheduled_time",
      course_id: `eq.${req.params.cursoId}`,
      order: "scheduled_date.desc,scheduled_time.desc"
    })
    const tutorias = LOCAL_MODE
      ? (await almacenamientoLocal.readTable("tutorias"))
        .filter(tutoria => tutoria.course_id === req.params.cursoId)
      : await solicitarSupabase(`tutorias?${tutoriasQuery}`)
    if (!Array.isArray(tutorias)) throw new Error("Supabase devolvió una lista de tutorías inválida.")
    if (tutorias.length === 0) return res.json({ asistenciaPorAlumno: {} })

    const tutoriaIds = tutorias.map(tutoria => tutoria.id)
    const asistenciasQuery = new URLSearchParams({
      select: "id,tutoria_id,student_id,attendance_status",
      tutoria_id: `in.(${tutoriaIds.join(",")})`
    })
    const asistencias = LOCAL_MODE
      ? (await almacenamientoLocal.readTable("tutoria_students"))
        .filter(asistencia => tutoriaIds.includes(asistencia.tutoria_id))
      : await solicitarSupabase(`tutoria_students?${asistenciasQuery}`)
    if (!Array.isArray(asistencias)) throw new Error("Supabase devolvió una lista de asistencias inválida.")

    const tutoriasPorId = new Map(tutorias.map(tutoria => [tutoria.id, tutoria]))
    const asistenciaPorAlumno = {}
    for (const asistencia of asistencias) {
      if (!asistencia.student_id) continue
      const tutoria = tutoriasPorId.get(asistencia.tutoria_id)
      if (!tutoria) continue

      if (!asistenciaPorAlumno[asistencia.student_id]) {
        asistenciaPorAlumno[asistencia.student_id] = []
      }
      asistenciaPorAlumno[asistencia.student_id].push({
        id: asistencia.id,
        fecha: tutoria.scheduled_date,
        hora: String(tutoria.scheduled_time).slice(0, 5),
        materia: tutoria.subject,
        estado: asistencia.attendance_status
      })
    }

    for (const historial of Object.values(asistenciaPorAlumno)) {
      historial.sort((a, b) => `${b.fecha} ${b.hora}`.localeCompare(`${a.fecha} ${a.hora}`))
    }
    res.json({ asistenciaPorAlumno })
  } catch (error) {
    console.error(`Error cargando asistencias del curso${LOCAL_MODE ? " localmente" : " desde Supabase"}:`, error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudieron cargar las asistencias del curso."
    })
  }
})

app.post("/api/cursos/:cursoId/alumnos", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAlumnos(usuario)) {
    return res.status(403).json({ mensaje: "Solo los administradores pueden agregar alumnos a los cursos." })
  }
  if (!CURSOS_VALIDOS.includes(req.params.cursoId)) {
    return res.status(400).json({ mensaje: "El curso seleccionado no es válido." })
  }
  if (!supabaseConfigurado(res)) return

  const nombre = typeof req.body?.nombre === "string" ? req.body.nombre.trim() : ""
  const apellido = typeof req.body?.apellido === "string" ? req.body.apellido.trim() : ""
  const correo = typeof req.body?.correo === "string" ? req.body.correo.trim().toLowerCase() : ""
  const telefono = typeof req.body?.telefono === "string" ? req.body.telefono.trim() : ""
  if (!nombre || nombre.length > 100 || !apellido || apellido.length > 100) {
    return res.status(400).json({ mensaje: "Ingresá nombre y apellido, con un máximo de 100 caracteres cada uno." })
  }
  if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?: [A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$/.test(nombre)) {
    return res.status(400).json({ mensaje: "El nombre solo puede contener letras y espacios." })
  }
  if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?: [A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$/.test(apellido)) {
    return res.status(400).json({ mensaje: "El apellido solo puede contener letras y espacios." })
  }
  if (correo.length > 254 || !esCorreoInstitucional(correo)) {
    return res.status(400).json({ mensaje: "El correo debe ser institucional y terminar en @escuelasproa.edu.ar." })
  }
  if (!/^\+54\d{10}$/.test(telefono)) {
    return res.status(400).json({ mensaje: "El teléfono debe incluir +54 seguido de exactamente 10 dígitos." })
  }

  try {
    const fila = LOCAL_MODE
      ? {
          id: crypto.randomUUID(),
          course_id: req.params.cursoId,
          name: nombre,
          last_name: apellido,
          email: correo,
          phone: telefono,
          created_at: new Date().toISOString(),
          created_by: usuario.email
        }
      : (await solicitarSupabase("course_students", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            course_id: req.params.cursoId,
            name: nombre,
            last_name: apellido,
            email: correo,
            phone: telefono,
            created_by: usuario.email
          })
        }))[0]
    if (LOCAL_MODE) await almacenamientoLocal.insertRows("course_students", [fila])
    if (!fila) throw new Error("Supabase no devolvió el alumno guardado.")

    res.status(201).json({
      alumno: {
        id: fila.id,
        nombre: fila.name,
        apellido: fila.last_name,
        correo: fila.email,
        telefono: fila.phone
      }
    })
  } catch (error) {
    if (error.code === "23505" || error.status === 409) {
      return res.status(409).json({ mensaje: "Ese alumno ya está agregado a este curso." })
    }

    console.error(`Error guardando alumno${LOCAL_MODE ? " localmente" : " en Supabase"}:`, error)
    res.status(500).json({
      mensaje: LOCAL_MODE ? "No se pudo guardar el alumno localmente." : "No se pudo guardar el alumno en Supabase."
    })
  }
})

app.delete("/api/cursos/:cursoId/alumnos/:alumnoId", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAlumnos(usuario)) {
    return res.status(403).json({ mensaje: "Solo los administradores pueden eliminar alumnos de los cursos." })
  }
  if (!CURSOS_VALIDOS.includes(req.params.cursoId)) {
    return res.status(400).json({ mensaje: "El curso seleccionado no es válido." })
  }
  if (!supabaseConfigurado(res)) return

  try {
    const query = new URLSearchParams({
      id: `eq.${req.params.alumnoId}`,
      course_id: `eq.${req.params.cursoId}`
    })
    if (LOCAL_MODE) {
      await almacenamientoLocal.deleteRows(
        "course_students",
        fila => fila.id === req.params.alumnoId && fila.course_id === req.params.cursoId
      )
    } else {
      await solicitarSupabase(`course_students?${query}`, { method: "DELETE" })
    }
    res.json({ mensaje: "Estudiante eliminado correctamente." })
  } catch (error) {
    console.error(`Error eliminando alumno${LOCAL_MODE ? " localmente" : " de Supabase"}:`, error)
    res.status(500).json({
      mensaje: LOCAL_MODE ? "No se pudo eliminar el alumno localmente." : "No se pudo eliminar el alumno de Supabase."
    })
  }
})

app.get("/api/tutorias/opciones", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (usuario.rol !== "profesor") {
    return res.status(403).json({ mensaje: "Solo los profesores pueden crear tutorías." })
  }

  try {
    const usuarios = await leerUsuarios()
    const datosProfesor = usuarios[usuario.email]
    const horarios = LOCAL_MODE
      ? await almacenamientoLocal.readTable("tutoring_schedules")
      : await solicitarSupabase("tutoring_schedules?select=id,course_id,subject,weekday,start_time")
    const disponibilidades = horarios
      .filter(horario => asignacionesDocentesPara(datosProfesor).some(asignacion =>
        asignacion.cursoId === horario.course_id &&
        asignacion.materia.toLocaleLowerCase("es") === horario.subject.toLocaleLowerCase("es")
      ))
      .map(horario => ({
        cursoId: horario.course_id,
        materia: horario.subject,
        dia: horario.weekday,
        hora: String(horario.start_time).slice(0, 5)
      }))
    res.json({
      disponibilidades
    })
  } catch (error) {
    console.error("Error cargando cursos y materias del profesor:", error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudieron cargar los cursos y materias asignados."
    })
  }
})

app.get("/api/tutorias", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })

  try {
    const query = new URLSearchParams({
      select: "id,teacher_email,course_id,subject,scheduled_date,scheduled_time,created_at",
      order: "scheduled_date.asc,scheduled_time.asc"
    })
    if (usuario.rol === "profesor") query.set("teacher_email", `eq.${usuario.email}`)
    else if (!ROLES_ADMINISTRATIVOS.includes(usuario.rol)) {
      return res.status(403).json({ mensaje: "No tenés permiso para consultar las tutorías." })
    }

    const tutorias = LOCAL_MODE
      ? (await almacenamientoLocal.readTable("tutorias"))
        .filter(tutoria => usuario.rol !== "profesor" || tutoria.teacher_email === usuario.email)
        .sort((a, b) => `${a.scheduled_date} ${a.scheduled_time}`.localeCompare(`${b.scheduled_date} ${b.scheduled_time}`))
      : await solicitarSupabase(`tutorias?${query}`)
    if (!Array.isArray(tutorias)) throw new Error("Supabase devolvió una lista de tutorías inválida.")
    const usuarios = await leerUsuarios()
    res.json({
      tutorias: tutorias.map(tutoria => ({
        ...tutoria,
        teacher_name: [usuarios[tutoria.teacher_email]?.nombre, usuarios[tutoria.teacher_email]?.apellido]
          .filter(Boolean)
          .join(" ") || "Nombre no configurado"
      }))
    })
  } catch (error) {
    console.error(`Error cargando tutorías${LOCAL_MODE ? " localmente" : " desde Supabase"}:`, error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudieron cargar las tutorías."
    })
  }
})

app.post("/api/tutorias", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (usuario.rol !== "profesor") {
    return res.status(403).json({ mensaje: "Solo los profesores pueden crear tutorías." })
  }
  if (!supabaseConfigurado(res)) return

  const cursoId = typeof req.body?.cursoId === "string" ? req.body.cursoId : ""
  const materia = typeof req.body?.materia === "string" ? req.body.materia.trim() : ""
  const fecha = typeof req.body?.fecha === "string" ? req.body.fecha : ""
  const hora = typeof req.body?.hora === "string" ? req.body.hora : ""
  const estudianteIds = req.body?.estudianteIds
  const fechaParseada = /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ? new Date(`${fecha}T00:00:00Z`)
    : null

  if (!CURSOS_VALIDOS.includes(cursoId)) {
    return res.status(400).json({ mensaje: "Seleccioná un curso válido." })
  }
  if (!fechaParseada || Number.isNaN(fechaParseada.getTime()) || fechaParseada.toISOString().slice(0, 10) !== fecha) {
    return res.status(400).json({ mensaje: "Ingresá una fecha válida." })
  }
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    return res.status(400).json({ mensaje: "Ingresá un horario válido." })
  }
  if (!Array.isArray(estudianteIds) || estudianteIds.length === 0) {
    return res.status(400).json({ mensaje: "Seleccioná al menos un estudiante citado." })
  }
  const idsUnicos = [...new Set(estudianteIds)]
  if (idsUnicos.some(id => typeof id !== "string" || !UUID_VALIDO.test(id))) {
    return res.status(400).json({ mensaje: "La lista de estudiantes contiene identificadores inválidos." })
  }

  try {
    const usuarios = await leerUsuarios()
    const datosProfesor = usuarios[usuario.email]
    const asignacionPermitida = asignacionesDocentesPara(datosProfesor).some(asignacion =>
      asignacion.cursoId === cursoId &&
      asignacion.materia.toLocaleLowerCase("es") === materia.toLocaleLowerCase("es")
    )
    if (!asignacionPermitida) {
      return res.status(403).json({ mensaje: "El Equipo de Gestión no te asignó esa materia para el curso seleccionado." })
    }
    const horarioQuery = new URLSearchParams({
      select: "weekday,start_time",
      course_id: `eq.${cursoId}`,
      subject: `eq.${materia}`
    })
    const horarios = LOCAL_MODE
      ? (await almacenamientoLocal.readTable("tutoring_schedules"))
        .filter(horario => horario.course_id === cursoId && horario.subject === materia)
      : await solicitarSupabase(`tutoring_schedules?${horarioQuery}`)
    const horarioPermitido = Array.isArray(horarios) ? horarios[0] : null
    if (!horarioPermitido) {
      return res.status(403).json({ mensaje: "El Equipo de Gestión todavía no configuró un horario para ese curso y materia." })
    }
    if (
      fechaParseada.getUTCDay() !== Number(horarioPermitido.weekday) ||
      String(horarioPermitido.start_time).slice(0, 5) !== hora
    ) {
      return res.status(400).json({
        mensaje: "La fecha y la hora deben coincidir con la disponibilidad definida por el Equipo de Gestión."
      })
    }

    const alumnosQuery = new URLSearchParams({
      select: "id,name,last_name,email",
      course_id: `eq.${cursoId}`,
      id: `in.(${idsUnicos.join(",")})`
    })
    const alumnos = LOCAL_MODE
      ? (await almacenamientoLocal.readTable("course_students"))
        .filter(alumno => alumno.course_id === cursoId && idsUnicos.includes(alumno.id))
      : await solicitarSupabase(`course_students?${alumnosQuery}`)
    if (!Array.isArray(alumnos) || alumnos.length !== idsUnicos.length) {
      return res.status(400).json({ mensaje: "Todos los estudiantes citados deben pertenecer al curso seleccionado." })
    }

    const tutoria = LOCAL_MODE
      ? {
          id: crypto.randomUUID(),
          teacher_email: usuario.email,
          course_id: cursoId,
          subject: materia,
          scheduled_date: fecha,
          scheduled_time: hora,
          created_at: new Date().toISOString()
        }
      : (await solicitarSupabase("tutorias", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            teacher_email: usuario.email,
            course_id: cursoId,
            subject: materia,
            scheduled_date: fecha,
            scheduled_time: hora
          })
        }))[0]
    if (LOCAL_MODE) await almacenamientoLocal.insertRows("tutorias", [tutoria])
    if (!tutoria?.id) throw new Error("Supabase no devolvió la tutoría guardada.")

    try {
      if (LOCAL_MODE) {
        await almacenamientoLocal.insertRows("tutoria_students", alumnos.map(alumno => ({
          id: crypto.randomUUID(),
          tutoria_id: tutoria.id,
          student_id: alumno.id,
          student_name: `${alumno.name} ${alumno.last_name || ""}`.trim(),
          attendance_status: "pendiente"
        })))
      } else {
        await solicitarSupabase("tutoria_students", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify(alumnos.map(alumno => ({
            tutoria_id: tutoria.id,
            student_id: alumno.id,
            student_name: `${alumno.name} ${alumno.last_name || ""}`.trim()
          })))
        })
      }
    } catch (error) {
      try {
        if (LOCAL_MODE) {
          await almacenamientoLocal.deleteRows("tutorias", fila => fila.id === tutoria.id)
        } else {
          const rollback = new URLSearchParams({ id: `eq.${tutoria.id}` })
          await solicitarSupabase(`tutorias?${rollback}`, { method: "DELETE" })
        }
      } catch (rollbackError) {
        console.error("No se pudo revertir la tutoría incompleta:", rollbackError)
      }
      throw error
    }

    const correosConfigurados = Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)
    const destinatarios = alumnos.filter(alumno =>
      typeof alumno.email === "string" && esCorreoInstitucional(alumno.email.trim().toLowerCase())
    )
    let correosEnviados = 0
    if (correosConfigurados) {
      const [ano, mes, dia] = fecha.split("-")
      const resultados = await Promise.allSettled(destinatarios.map(alumno =>
        transporter.sendMail({
          from: `Tutorías PROA <${process.env.GMAIL_USER}>`,
          to: alumno.email.trim().toLowerCase(),
          subject: `¡Te esperamos en tu tutoría de ${materia}!`,
          text: [
            `¡Hola ${[alumno.name, alumno.last_name].filter(Boolean).join(" ")}!`,
            "",
            "¡Ya está programada tu tutoría! Te compartimos los datos para que puedas organizarte:",
            "",
            `Curso: ${cursoId}`,
            `Materia: ${materia}`,
            `Fecha: ${dia}/${mes}/${ano}`,
            `Hora: ${hora}`,
            "",
            "Si no podés asistir, avisale a tu profesor/a con anticipación.",
            "",
            "¡Nos vemos pronto!",
            "Equipo de Tutorías PROA"
          ].join("\n")
        })
      ))
      correosEnviados = resultados.filter(resultado => resultado.status === "fulfilled").length
      for (const resultado of resultados) {
        if (resultado.status === "rejected") {
          console.error("No se pudo enviar una notificación de tutoría:", resultado.reason?.message || "Error de correo.")
        }
      }
    }

    res.status(201).json({
      tutoria,
      notificaciones: {
        enviados: correosEnviados,
        fallidos: destinatarios.length - correosEnviados,
        sinCorreo: alumnos.length - destinatarios.length,
        gmailConfigurado: correosConfigurados
      }
    })
  } catch (error) {
    console.error(`Error creando tutoría${LOCAL_MODE ? " localmente" : " en Supabase"}:`, error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503
        ? error.message
        : LOCAL_MODE
          ? "No se pudo guardar la tutoría localmente."
          : "No se pudo guardar la tutoría. Verificá la conexión y las tablas de Supabase."
    })
  }
})

app.get("/api/tutorias/:tutoriaId", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!UUID_VALIDO.test(req.params.tutoriaId)) {
    return res.status(400).json({ mensaje: "La tutoría seleccionada no es válida." })
  }

  try {
    const query = new URLSearchParams({
      select: "id,teacher_email,course_id,subject,scheduled_date,scheduled_time,created_at",
      id: `eq.${req.params.tutoriaId}`
    })
    const filas = LOCAL_MODE
      ? await almacenamientoLocal.readTable("tutorias")
      : await solicitarSupabase(`tutorias?${query}`)
    const tutoria = LOCAL_MODE
      ? filas.find(fila => fila.id === req.params.tutoriaId)
      : Array.isArray(filas) ? filas[0] : null
    if (!tutoria) return res.status(404).json({ mensaje: "No se encontró esa tutoría." })
    if (
      !ROLES_ADMINISTRATIVOS.includes(usuario.rol) &&
      !(usuario.rol === "profesor" && usuario.email === tutoria.teacher_email)
    ) {
      return res.status(403).json({ mensaje: "No tenés permiso para ver esta tutoría." })
    }
    const usuarios = await leerUsuarios()
    tutoria.teacher_name = [usuarios[tutoria.teacher_email]?.nombre, usuarios[tutoria.teacher_email]?.apellido]
      .filter(Boolean)
      .join(" ") || "Nombre no configurado"

    const asistentesQuery = new URLSearchParams({
      select: "id,student_id,student_name,attendance_status",
      tutoria_id: `eq.${tutoria.id}`,
      order: "student_name.asc"
    })
    const estudiantes = LOCAL_MODE
      ? (await almacenamientoLocal.readTable("tutoria_students"))
        .filter(estudiante => estudiante.tutoria_id === tutoria.id)
        .sort((a, b) => a.student_name.localeCompare(b.student_name))
      : await solicitarSupabase(`tutoria_students?${asistentesQuery}`)
    if (!Array.isArray(estudiantes)) throw new Error("Supabase devolvió una lista de estudiantes inválida.")
    res.json({ tutoria, estudiantes })
  } catch (error) {
    console.error("Error cargando el detalle de la tutoría:", error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudo cargar el detalle de la tutoría."
    })
  }
})

app.patch("/api/tutorias/:tutoriaId/asistencia", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!UUID_VALIDO.test(req.params.tutoriaId)) {
    return res.status(400).json({ mensaje: "La tutoría seleccionada no es válida." })
  }
  if (!Array.isArray(req.body?.asistencias) || req.body.asistencias.length === 0) {
    return res.status(400).json({ mensaje: "No se recibieron asistencias para guardar." })
  }
  if (req.body.asistencias.some(asistencia =>
    !asistencia ||
    typeof asistencia.id !== "string" ||
    !UUID_VALIDO.test(asistencia.id) ||
    !["pendiente", "presente", "ausente"].includes(asistencia.estado)
  )) {
    return res.status(400).json({ mensaje: "La lista contiene estados de asistencia inválidos." })
  }

  try {
    const tutoriaQuery = new URLSearchParams({
      select: "id,teacher_email",
      id: `eq.${req.params.tutoriaId}`
    })
    const tutorias = LOCAL_MODE
      ? await almacenamientoLocal.readTable("tutorias")
      : await solicitarSupabase(`tutorias?${tutoriaQuery}`)
    const tutoria = LOCAL_MODE
      ? tutorias.find(fila => fila.id === req.params.tutoriaId)
      : Array.isArray(tutorias) ? tutorias[0] : null
    if (!tutoria) return res.status(404).json({ mensaje: "No se encontró esa tutoría." })
    if (!puedeMarcarAsistencia(usuario, tutoria)) {
      return res.status(403).json({ mensaje: "Solo el profesor responsable puede registrar la asistencia." })
    }

    const ids = [...new Set(req.body.asistencias.map(asistencia => asistencia.id))]
    if (ids.length !== req.body.asistencias.length) {
      return res.status(400).json({ mensaje: "La lista contiene estudiantes repetidos." })
    }
    const participantesQuery = new URLSearchParams({
      select: "id",
      tutoria_id: `eq.${tutoria.id}`,
      id: `in.(${ids.join(",")})`
    })
    const participantes = LOCAL_MODE
      ? (await almacenamientoLocal.readTable("tutoria_students"))
        .filter(fila => fila.tutoria_id === tutoria.id && ids.includes(fila.id))
      : await solicitarSupabase(`tutoria_students?${participantesQuery}`)
    if (!Array.isArray(participantes) || participantes.length !== ids.length) {
      return res.status(400).json({ mensaje: "La lista incluye estudiantes que no pertenecen a esta tutoría." })
    }

    await Promise.all(req.body.asistencias.map(asistencia => {
      const query = new URLSearchParams({
        id: `eq.${asistencia.id}`,
        tutoria_id: `eq.${tutoria.id}`
      })
      return LOCAL_MODE
        ? almacenamientoLocal.updateRows(
          "tutoria_students",
          fila => fila.id === asistencia.id && fila.tutoria_id === tutoria.id,
          { attendance_status: asistencia.estado }
        )
        : solicitarSupabase(`tutoria_students?${query}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ attendance_status: asistencia.estado })
        })
    }))
    res.json({ mensaje: "La asistencia se guardó correctamente." })
  } catch (error) {
    console.error(`Error guardando asistencia${LOCAL_MODE ? " localmente" : " en Supabase"}:`, error)
    res.status(error.status === 503 ? 503 : 500).json({
      mensaje: error.status === 503 ? error.message : "No se pudo guardar la asistencia."
    })
  }
})

app.post("/api/enviar-codigo", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase()
  if (!esCorreoInstitucional(email)) return res.status(400).json({ mensaje: "Debes utilizar un correo institucional (@escuelasproa.edu.ar)." })

  const usuarios = await leerUsuarios()
  if (!usuarios[email]) return res.status(404).json({ mensaje: "No existe una cuenta registrada con ese correo." })

  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    return res.status(500).json({ mensaje: "El servidor de correo todavía no está configurado." })
  }

  const ahora = Date.now()
  const anterior = codigos.get(email)
  if (anterior && ahora - anterior.enviadoEn < 60000) return res.status(429).json({ mensaje: "Espera un minuto antes de solicitar otro código." })

  const codigo = crypto.randomInt(100000, 1000000).toString()
  codigos.set(email, { codigo, expiraEn: ahora + 10 * 60 * 1000, enviadoEn: ahora, intentos: 0, verificado: false })

  try {
    await transporter.sendMail({
      from: `Tutorías PROA <${process.env.GMAIL_USER}>`,
      to: email,
      subject: "Código para recuperar tu contraseña - Tutorías PROA",
      text: `Tu código de recuperación es: ${codigo}. Este código vence en 10 minutos.`,
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #ddd;border-radius:12px"><h2 style="color:#2d7ff9">Tutorías PROA</h2><p>Recibimos una solicitud para recuperar tu contraseña.</p><p>Tu código de recuperación es:</p><div style="font-size:32px;font-weight:bold;letter-spacing:8px;text-align:center;padding:20px;background:#f4f7f9;border-radius:10px">${codigo}</div><p>El código vence en <strong>10 minutos</strong>.</p><p>Si no solicitaste este cambio, ignora este correo.</p></div>`
    })
    res.json({ mensaje: "Código enviado correctamente." })
  } catch (error) {
    codigos.delete(email)
    console.error("Error enviando correo:", error.message)
    res.status(500).json({ mensaje: "No se pudo enviar el correo. Revisa la configuración de Gmail." })
  }
})

app.post("/api/verificar-codigo", (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase()
  const codigo = String(req.body.codigo || "").trim()
  const registro = codigos.get(email)

  if (!registro) return res.status(400).json({ mensaje: "No existe un código activo para este correo." })
  if (Date.now() > registro.expiraEn) { codigos.delete(email); return res.status(400).json({ mensaje: "El código expiró. Solicita uno nuevo." }) }
  if (registro.intentos >= 5) { codigos.delete(email); return res.status(429).json({ mensaje: "Demasiados intentos. Solicita un código nuevo." }) }
  if (codigo !== registro.codigo) { registro.intentos++; return res.status(400).json({ mensaje: "El código ingresado es incorrecto." }) }

  registro.verificado = true
  res.json({ mensaje: "Código verificado correctamente." })
})

app.post("/api/cambiar-contrasena", async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase()
  const nuevaContrasena = String(req.body.nuevaContrasena || "")
  const registro = codigos.get(email)

  if (!registro || !registro.verificado || Date.now() > registro.expiraEn) return res.status(400).json({ mensaje: "Primero debes verificar un código válido." })
  if (nuevaContrasena.length < 6) return res.status(400).json({ mensaje: "La contraseña debe tener al menos 6 caracteres." })

  const usuarios = await leerUsuarios()
  if (!usuarios[email]) return res.status(404).json({ mensaje: "La cuenta no existe." })

  const credenciales = crearHash(nuevaContrasena)
  await actualizarUsuario(email, credenciales)
  codigos.delete(email)

  res.json({ mensaje: "Contraseña actualizada correctamente." })
})

app.use((req, res) => {
  res.status(404).json({ mensaje: "No se encontró la ruta solicitada." })
})

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)

  const status = Number.isInteger(error.status) ? error.status : 500
  console.error("Error procesando solicitud:", error)
  res.status(status).json({
    mensaje: status === 503
      ? error.message
      : "Ocurrió un error interno del servidor."
  })
})

app.listen(PORT, () => {
  const modo = LOCAL_MODE ? "local" : "Supabase"
  console.log(`Servidor (${modo}) ejecutándose en http://localhost:${PORT}`)
})
