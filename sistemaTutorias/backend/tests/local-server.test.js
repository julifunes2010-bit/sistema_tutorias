import assert from "node:assert/strict"
import crypto from "node:crypto"
import { spawn } from "node:child_process"
import { mkdtemp, rm } from "node:fs/promises"
import net from "node:net"
import os from "node:os"
import path from "node:path"
import { setTimeout as delay } from "node:timers/promises"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { createLocalStorage } from "../local-storage.js"

const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

async function availablePort() {
  const listener = net.createServer()
  await new Promise((resolve, reject) => {
    listener.once("error", reject)
    listener.listen(0, "127.0.0.1", resolve)
  })
  const { port } = listener.address()
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()))
  return port
}

async function startServer(dataFile) {
  const port = await availablePort()
  const child = spawn(process.execPath, ["backend/server.js", "--local"], {
    cwd: projectDirectory,
    env: {
      ...process.env,
      PORT: String(port),
      LOCAL_DATA_FILE: dataFile,
      GMAIL_USER: "",
      GMAIL_APP_PASSWORD: "",
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: ""
    },
    stdio: ["ignore", "pipe", "pipe"]
  })

  let output = ""
  child.stdout.on("data", chunk => { output += chunk.toString() })
  child.stderr.on("data", chunk => { output += chunk.toString() })
  const exited = new Promise(resolve => child.once("exit", (code, signal) => resolve({ code, signal })))
  const baseUrl = `http://127.0.0.1:${port}/api`
  let lastProbeError = ""

  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`El servidor terminó al iniciar:\n${output}`)
    try {
      const response = await fetch(`${baseUrl}/health`)
      if (response.ok) return { child, exited, baseUrl, output: () => output }
      lastProbeError = `HTTP ${response.status}`
    } catch (error) {
      lastProbeError = error.message
    }
    await delay(50)
  }

  child.kill()
  throw new Error(`El servidor local no inició en el puerto ${port} (PID ${child.pid}; ${lastProbeError}):\n${output}`)
}

async function stopServer(server) {
  if (server.child.exitCode !== null) return
  server.child.kill()
  await Promise.race([server.exited, delay(3000)])
}

async function request(baseUrl, route, { method = "GET", token, body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  })
  const data = await response.json()
  assert.equal(response.ok, true, `${method} ${route} failed (${response.status}): ${data.mensaje || ""}`)
  return data
}

test("local server persists registration, tutoring, and attendance without external services", { timeout: 20000 }, async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tutorias-local-server-"))
  const dataFile = path.join(directory, "local-data.json")
  const salt = crypto.randomBytes(16)
  const storage = createLocalStorage(dataFile)
  await storage.insertRows("app_users", [{
    email: "director@escuelasproa.edu.ar",
    salt: salt.toString("base64"),
    password_hash: crypto.scryptSync("director123", salt, 64).toString("base64"),
    role: "director",
    courses_assigned: [],
    subjects_assigned: []
  }])

  let server
  try {
    server = await startServer(dataFile)
    const rutaInexistente = await fetch(`${server.baseUrl}/ruta-inexistente`)
    assert.equal(rutaInexistente.status, 404)
    assert.match(rutaInexistente.headers.get("content-type"), /application\/json/)
    assert.deepEqual(await rutaInexistente.json(), { mensaje: "No se encontró la ruta solicitada." })

    let director = await request(server.baseUrl, "/login", {
      method: "POST",
      body: { email: "director@escuelasproa.edu.ar", password: "director123" }
    })

    const registro = await request(server.baseUrl, "/registro", {
      method: "POST",
      body: {
        email: "profesor@escuelasproa.edu.ar",
        password: "profesor123",
        rol: "profesor"
      }
    })

    assert.equal(registro.mensaje, "Cuenta creada. Ya podés iniciar sesión.")
    const solicitudes = await request(server.baseUrl, "/solicitudes-registro", { token: director.sessionToken })
    assert.deepEqual(solicitudes.solicitudes, [])

    const registroAdministrativo = await fetch(`${server.baseUrl}/registro`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "nuevo.director@escuelasproa.edu.ar",
        password: "director456",
        rol: "director"
      })
    })
    assert.equal(registroAdministrativo.status, 403)

    await request(server.baseUrl, "/profesores/profesor%40escuelasproa.edu.ar/asignaciones", {
      method: "PUT",
      token: director.sessionToken,
      body: { cursosAsignados: ["1ro"], materiasAsignadas: ["Matemática"] }
    })

    await request(server.baseUrl, "/registro", {
      method: "POST",
      body: {
        email: "segunda.prof@escuelasproa.edu.ar",
        password: "profesor123",
        rol: "profesor"
      }
    })
    await request(server.baseUrl, "/profesores/segunda.prof%40escuelasproa.edu.ar/asignaciones", {
      method: "PUT",
      token: director.sessionToken,
      body: { cursosAsignados: ["1ro"], materiasAsignadas: ["Lengua"] }
    })
    let cursos = await request(server.baseUrl, "/cursos", { token: director.sessionToken })
    assert.deepEqual(
      cursos.cursos.find(curso => curso.id === "1ro").docentesEmails.sort(),
      ["profesor@escuelasproa.edu.ar", "segunda.prof@escuelasproa.edu.ar"].sort()
    )

    for (const telefono of ["+54123456789", "+541234567a00"]) {
      const alumnoInvalido = await fetch(`${server.baseUrl}/cursos/1ro/alumnos`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${director.sessionToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          nombre: "Estudiante de prueba",
          apellido: "Apellido de prueba",
          correo: "estudiante@escuelasproa.edu.ar",
          telefono
        })
      })
      assert.equal(alumnoInvalido.status, 400)
    }

    const correoNoInstitucional = await fetch(`${server.baseUrl}/cursos/1ro/alumnos`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${director.sessionToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        nombre: "Estudiante de prueba",
        apellido: "Apellido de prueba",
        correo: "estudiante@gmail.com",
        telefono: "+541234567890"
      })
    })
    assert.equal(correoNoInstitucional.status, 400)

    const alumno = await request(server.baseUrl, "/cursos/1ro/alumnos", {
      method: "POST",
      token: director.sessionToken,
      body: {
        nombre: "Estudiante de prueba",
        apellido: "Apellido de prueba",
        correo: "estudiante@escuelasproa.edu.ar",
        telefono: "+541234567890"
      }
    })
    assert.equal(alumno.alumno.apellido, "Apellido de prueba")
    assert.equal(alumno.alumno.correo, "estudiante@escuelasproa.edu.ar")
    assert.equal(alumno.alumno.telefono, "+541234567890")
    const estudiantesGuardados = await request(server.baseUrl, "/cursos/alumnos", {
      token: director.sessionToken
    })
    assert.deepEqual(estudiantesGuardados.alumnos["1ro"], [{
      id: alumno.alumno.id,
      nombre: "Estudiante de prueba",
      apellido: "Apellido de prueba",
      correo: "estudiante@escuelasproa.edu.ar",
      telefono: "+541234567890"
    }])
    const alumnoPersistido = (await createLocalStorage(dataFile).readTable("course_students"))
      .find(actual => actual.id === alumno.alumno.id)
    assert.equal(alumnoPersistido.phone, "+541234567890")
    assert.equal(alumnoPersistido.last_name, "Apellido de prueba")
    let profesor = await request(server.baseUrl, "/login", {
      method: "POST",
      body: { email: "profesor@escuelasproa.edu.ar", password: "profesor123" }
    })
    const creada = await request(server.baseUrl, "/tutorias", {
      method: "POST",
      token: profesor.sessionToken,
      body: {
        cursoId: "1ro",
        materia: "Matemática",
        fecha: "2030-01-02",
        hora: "10:30",
        estudianteIds: [alumno.alumno.id]
      }
    })
    const detalle = await request(server.baseUrl, `/tutorias/${creada.tutoria.id}`, {
      token: profesor.sessionToken
    })
    const asistenciaId = detalle.estudiantes[0].id
    await request(server.baseUrl, `/tutorias/${creada.tutoria.id}/asistencia`, {
      method: "PATCH",
      token: profesor.sessionToken,
      body: { asistencias: [{ id: asistenciaId, estado: "presente" }] }
    })
    const asistenciaPorCurso = await request(server.baseUrl, "/cursos/1ro/asistencias", {
      token: director.sessionToken
    })
    assert.deepEqual(asistenciaPorCurso.asistenciaPorAlumno[alumno.alumno.id], [{
      id: asistenciaId,
      fecha: "2030-01-02",
      hora: "10:30",
      materia: "Matemática",
      estado: "presente"
    }])
    const asistenciaVisibleParaProfesor = await request(server.baseUrl, "/cursos/1ro/asistencias", {
      token: profesor.sessionToken
    })
    assert.deepEqual(
      asistenciaVisibleParaProfesor.asistenciaPorAlumno[alumno.alumno.id],
      asistenciaPorCurso.asistenciaPorAlumno[alumno.alumno.id]
    )
    const asistenciaDeCursoNoAsignado = await fetch(`${server.baseUrl}/cursos/2do/asistencias`, {
      headers: { Authorization: `Bearer ${profesor.sessionToken}` }
    })
    assert.equal(asistenciaDeCursoNoAsignado.status, 403)

    await stopServer(server)
    server = await startServer(dataFile)
    profesor = await request(server.baseUrl, "/login", {
      method: "POST",
      body: { email: "profesor@escuelasproa.edu.ar", password: "profesor123" }
    })
    const detallePersistido = await request(server.baseUrl, `/tutorias/${creada.tutoria.id}`, {
      token: profesor.sessionToken
    })

    assert.equal(detallePersistido.estudiantes[0].attendance_status, "presente")
    assert.equal(detallePersistido.tutoria.teacher_email, "profesor@escuelasproa.edu.ar")
  } finally {
    if (server) await stopServer(server)
    await rm(directory, { recursive: true, force: true })
  }
})

test("tutoria creation reports student email notification status", { timeout: 20000 }, async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tutorias-email-notification-"))
  const dataFile = path.join(directory, "local-data.json")
  const storage = createLocalStorage(dataFile)
  const salt = crypto.randomBytes(16)
  const teacherEmail = "profesor@escuelasproa.edu.ar"
  const studentId = crypto.randomUUID()

  await storage.insertRows("app_users", [{
    email: teacherEmail,
    salt: salt.toString("base64"),
    password_hash: crypto.scryptSync("profesor123", salt, 64).toString("base64"),
    role: "profesor",
    course_subject_assignments: [{ cursoId: "1ro", materia: "Matemática" }]
  }])
  await storage.insertRows("course_students", [{
    id: studentId,
    course_id: "1ro",
    name: "Estudiante",
    last_name: "Prueba",
    email: "estudiante@escuelasproa.edu.ar"
  }])
  await storage.insertRows("tutoring_schedules", [{
    id: crypto.randomUUID(),
    course_id: "1ro",
    subject: "Matemática",
    weekday: 3,
    start_time: "10:30"
  }])

  let server
  try {
    server = await startServer(dataFile)
    const profesor = await request(server.baseUrl, "/login", {
      method: "POST",
      body: { email: teacherEmail, password: "profesor123" }
    })
    const creada = await request(server.baseUrl, "/tutorias", {
      method: "POST",
      token: profesor.sessionToken,
      body: {
        cursoId: "1ro",
        materia: "Matemática",
        fecha: "2030-01-02",
        hora: "10:30",
        estudianteIds: [studentId]
      }
    })

    assert.deepEqual(creada.notificaciones, {
      enviados: 0,
      fallidos: 1,
      sinCorreo: 0,
      gmailConfigurado: false
    })
    const participantes = await storage.readTable("tutoria_students")
    assert.equal(participantes.length, 1)
    assert.equal(participantes[0].tutoria_id, creada.tutoria.id)
  } finally {
    if (server) await stopServer(server)
    await rm(directory, { recursive: true, force: true })
  }
})

test("only the responsible teacher can modify attendance", { timeout: 20000 }, async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tutorias-attendance-permissions-"))
  const dataFile = path.join(directory, "local-data.json")
  const storage = createLocalStorage(dataFile)
  const tutoriaId = crypto.randomUUID()
  const asistenciaId = crypto.randomUUID()
  const createUser = (email, role) => {
    const salt = crypto.randomBytes(16)
    return {
      email,
      salt: salt.toString("base64"),
      password_hash: crypto.scryptSync("clave123", salt, 64).toString("base64"),
      role,
      first_name: "Usuario",
      last_name: "Prueba"
    }
  }
  await storage.insertRows("app_users", [
    createUser("director@escuelasproa.edu.ar", "director"),
    createUser("profesor@escuelasproa.edu.ar", "profesor")
  ])
  await storage.insertRows("tutorias", [{
    id: tutoriaId,
    teacher_email: "profesor@escuelasproa.edu.ar"
  }])
  await storage.insertRows("tutoria_students", [{
    id: asistenciaId,
    tutoria_id: tutoriaId,
    attendance_status: "pendiente"
  }])

  let server
  try {
    server = await startServer(dataFile)
    const director = await request(server.baseUrl, "/login", {
      method: "POST",
      body: { email: "director@escuelasproa.edu.ar", password: "clave123" }
    })
    const profesor = await request(server.baseUrl, "/login", {
      method: "POST",
      body: { email: "profesor@escuelasproa.edu.ar", password: "clave123" }
    })
    const gestionRespuesta = await fetch(`${server.baseUrl}/tutorias/${tutoriaId}/asistencia`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${director.sessionToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ asistencias: [{ id: asistenciaId, estado: "ausente" }] })
    })
    assert.equal(gestionRespuesta.status, 403)
    assert.equal((await storage.readTable("tutoria_students"))[0].attendance_status, "pendiente")

    await request(server.baseUrl, `/tutorias/${tutoriaId}/asistencia`, {
      method: "PATCH",
      token: profesor.sessionToken,
      body: { asistencias: [{ id: asistenciaId, estado: "presente" }] }
    })
    assert.equal((await storage.readTable("tutoria_students"))[0].attendance_status, "presente")
  } finally {
    if (server) await stopServer(server)
    await rm(directory, { recursive: true, force: true })
  }
})
