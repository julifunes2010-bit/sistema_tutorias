import express from "express"
import cors from "cors"
import dotenv from "dotenv"
import nodemailer from "nodemailer"
import crypto from "crypto"
import { createLocalStorage } from "./local-storage.js"

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000
const LOCAL_MODE = process.argv.includes("--local")
const almacenamientoLocal = createLocalStorage()
const codigos = new Map()
const sesiones = new Map()
const DURACION_SESION_MS = 12 * 60 * 60 * 1000
const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, "")
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const CURSOS_VALIDOS = ["1ro", "2do", "3ro", "4to"]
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
      cursosAsignados: Array.isArray(fila.courses_assigned) ? fila.courses_assigned : [],
      materiasAsignadas: Array.isArray(fila.subjects_assigned) ? fila.subjects_assigned : []
    }]))
  }

  const query = new URLSearchParams({
    select: "email,salt,password_hash,role,courses_assigned,subjects_assigned"
  })
  const filas = await solicitarSupabase(`app_users?${query}`)
  if (!Array.isArray(filas)) throw new Error("Supabase devolvió una lista de cuentas inválida.")

  return Object.fromEntries(filas.map(fila => [fila.email, {
    salt: fila.salt,
    passwordHash: fila.password_hash,
    rol: fila.role,
    cursosAsignados: Array.isArray(fila.courses_assigned) ? fila.courses_assigned : [],
    materiasAsignadas: Array.isArray(fila.subjects_assigned) ? fila.subjects_assigned : []
  }]))
}

async function guardarUsuarios(usuarios) {
  const filas = Object.entries(usuarios).map(([email, datos]) => ({
    email,
    salt: datos.salt,
    password_hash: datos.passwordHash,
    role: datos.rol,
    courses_assigned: cursosAsignadosPara(datos),
    subjects_assigned: materiasAsignadasPara(datos)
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
      fecha: fila.created_at
    }]))
  }

  const query = new URLSearchParams({ select: "email,salt,password_hash,role,created_at" })
  const filas = await solicitarSupabase(`registration_requests?${query}`)
  if (!Array.isArray(filas)) throw new Error("Supabase devolvió una lista de solicitudes inválida.")

  return Object.fromEntries(filas.map(fila => [fila.email, {
    salt: fila.salt,
    passwordHash: fila.password_hash,
    rol: fila.role,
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
      courses_assigned: cursosAsignadosPara(datos),
      subjects_assigned: materiasAsignadasPara(datos)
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
      courses_assigned: cursosAsignadosPara(datos),
      subjects_assigned: materiasAsignadasPara(datos)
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
    if (cambios.cursosAsignados !== undefined) actualizacion.courses_assigned = cambios.cursosAsignados
    if (cambios.materiasAsignadas !== undefined) actualizacion.subjects_assigned = cambios.materiasAsignadas
    await almacenamientoLocal.updateRows("app_users", fila => fila.email === email, actualizacion)
    return
  }

  const query = new URLSearchParams({ email: `eq.${email}` })
  const fila = {}
  if (cambios.salt !== undefined) fila.salt = cambios.salt
  if (cambios.passwordHash !== undefined) fila.password_hash = cambios.passwordHash
  if (cambios.rol !== undefined) fila.role = cambios.rol
  if (cambios.cursosAsignados !== undefined) fila.courses_assigned = cambios.cursosAsignados
  if (cambios.materiasAsignadas !== undefined) fila.subjects_assigned = cambios.materiasAsignadas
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
      role: solicitud.rol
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

  return { email: sesion.email, rol: usuario.rol }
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
  return usuario.rol === "director"
}

function puedeAdministrarAlumnos(usuario) {
  return ROLES_ADMINISTRATIVOS.includes(usuario.rol)
}

async function cursosAsignadosA(usuario) {
  const usuarios = await leerUsuarios()
  return cursosAsignadosPara(usuarios[usuario.email])
}

function cursosAsignadosPara(usuario) {
  return Array.isArray(usuario?.cursosAsignados) ? usuario.cursosAsignados : []
}

function materiasAsignadasPara(usuario) {
  return Array.isArray(usuario?.materiasAsignadas) ? usuario.materiasAsignadas : []
}

function puedeGestionarTutoria(usuario, tutoria) {
  return usuario.rol === "director" ||
    (usuario.rol === "profesor" && usuario.email === tutoria.teacher_email)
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
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
})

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

  if (!esCorreoInstitucional(email)) return res.status(400).json({ mensaje: "Debes utilizar un correo institucional (@escuelasproa.edu.ar)." })
  if (password.length < 6) return res.status(400).json({ mensaje: "La contraseña debe tener al menos 6 caracteres." })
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

  const solicitud = { ...crearHash(password), rol, fecha: new Date().toISOString() }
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

  res.status(201).json({ mensaje: "Solicitud enviada por correo. La cuenta estará disponible cuando dirección la apruebe." })
})

app.get("/api/solicitudes-registro", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo dirección puede revisar solicitudes de registro." })
  }

  try {
    const solicitudes = await leerSolicitudesRegistro()
    res.json({
      solicitudes: Object.entries(solicitudes).map(([email, solicitud]) => ({
        email,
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
    return res.status(403).json({ mensaje: "Solo dirección puede aprobar solicitudes de registro." })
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
    return res.status(403).json({ mensaje: "Solo dirección puede rechazar solicitudes de registro." })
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
    usuario: { email, rol: usuario.rol },
    sessionToken: crearSesion(email)
  })
})

app.get("/api/profesores", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo dirección puede administrar profesores." })
  }

  const usuarios = await leerUsuarios()
  const profesores = Object.entries(usuarios)
    .filter(([, datos]) => datos.rol === "profesor")
    .map(([email, datos]) => ({
      email,
      cursosAsignados: cursosAsignadosPara(datos),
      materiasAsignadas: materiasAsignadasPara(datos)
    }))

  res.json({ profesores, cursos: CURSOS_VALIDOS })
})

app.post("/api/profesores", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo dirección puede crear cuentas de profesores." })
  }

  const email = String(req.body?.email || "").trim().toLowerCase()
  const password = String(req.body?.password || "")
  if (!esCorreoInstitucional(email)) {
    return res.status(400).json({ mensaje: "Ingresá un correo institucional (@escuelasproa.edu.ar)." })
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
      cursosAsignados: [],
      materiasAsignadas: []
    })
    res.status(201).json({
      profesor: { email, cursosAsignados: [], materiasAsignadas: [] }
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
    return res.status(403).json({ mensaje: "Solo dirección puede asignar cursos y materias." })
  }

  const email = req.params.email.trim().toLowerCase()
  const usuarios = await leerUsuarios()
  const profesor = usuarios[email]
  if (!profesor || profesor.rol !== "profesor") {
    return res.status(404).json({ mensaje: "No se encontró ese profesor." })
  }

  const { cursosAsignados, materiasAsignadas } = req.body || {}
  if (!Array.isArray(cursosAsignados) || cursosAsignados.some(curso => !CURSOS_VALIDOS.includes(curso))) {
    return res.status(400).json({ mensaje: "La lista de cursos contiene valores inválidos." })
  }
  if (
    !Array.isArray(materiasAsignadas) ||
    materiasAsignadas.some(materia => typeof materia !== "string" || !materia.trim() || materia.trim().length > 100)
  ) {
    return res.status(400).json({ mensaje: "Ingresá nombres de materias de hasta 100 caracteres." })
  }

  const cursosUnicos = [...new Set(cursosAsignados)]
  const materiasUnicas = [...new Set(materiasAsignadas.map(materia => materia.trim()))]
  profesor.cursosAsignados = cursosUnicos
  profesor.materiasAsignadas = materiasUnicas

  try {
    await guardarUsuarios(usuarios)
    res.json({ profesor: { email, cursosAsignados: cursosUnicos, materiasAsignadas: materiasUnicas } })
  } catch (error) {
    console.error("Error guardando asignaciones del profesor:", error)
    res.status(500).json({ mensaje: "No se pudieron guardar las asignaciones del profesor." })
  }
})

app.delete("/api/profesores/:email", async (req, res) => {
  const usuario = await usuarioAutenticado(req)
  if (!usuario) return res.status(401).json({ mensaje: "Tu sesión venció. Volvé a iniciar sesión." })
  if (!puedeAdministrarAsignaciones(usuario)) {
    return res.status(403).json({ mensaje: "Solo dirección puede eliminar profesores." })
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
    res.json({
      cursos: cursosAsignadosPara(datosProfesor).filter(curso => CURSOS_VALIDOS.includes(curso)),
      materias: materiasAsignadasPara(datosProfesor)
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
    res.json({ tutorias })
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
    if (!cursosAsignadosPara(datosProfesor).includes(cursoId)) {
      return res.status(403).json({ mensaje: "Solo podés elegir cursos asignados por dirección." })
    }
    if (!materiasAsignadasPara(datosProfesor).includes(materia)) {
      return res.status(403).json({ mensaje: "Solo podés elegir materias asignadas por dirección." })
    }

    const alumnosQuery = new URLSearchParams({
      select: "id,name,last_name",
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

    res.status(201).json({ tutoria })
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
    if (!puedeGestionarTutoria(usuario, tutoria)) {
      return res.status(403).json({ mensaje: "Solo el profesor responsable o dirección pueden registrar asistencia." })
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
