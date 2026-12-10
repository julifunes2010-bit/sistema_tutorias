<template>
  <main class="teachers-page">
    <header class="page-header">
      <div>
        <h1>Profesores</h1>
        <p>Creá cuentas docentes y asignales cursos y materias.</p>
      </div>
      <router-link to="/cursos" class="back-link">Volver a cursos</router-link>
    </header>

    <p v-if="mensajeError" class="message error" role="alert">{{ mensajeError }}</p>
    <p v-if="mensajeExito" class="message success" role="status">{{ mensajeExito }}</p>

    <section v-if="esDirector" class="create-card">
      <h2>Agregar profesor</h2>
      <form class="create-form" @submit.prevent="crearProfesor">
        <label>
          Correo institucional
          <input
            v-model="nuevoEmail"
            type="email"
            placeholder="docente@escuelasproa.edu.ar"
            required
          >
        </label>
        <label>
          Contraseña inicial
          <input
            v-model="nuevaContrasena"
            type="password"
            minlength="6"
            placeholder="Al menos 6 caracteres"
            required
          >
        </label>
        <button type="submit" :disabled="creandoProfesor">
          {{ creandoProfesor ? "Creando..." : "Crear cuenta" }}
        </button>
      </form>
    </section>

    <section v-if="esDirector" class="requests-section">
      <h2>Solicitudes de registro</h2>
      <p v-if="cargandoSolicitudes" class="hint">Cargando solicitudes...</p>
      <p v-else-if="solicitudes.length === 0" class="hint">No hay solicitudes pendientes.</p>
      <article v-for="solicitud in solicitudes" :key="solicitud.email" class="request-card">
        <div class="request-details">
          <strong>{{ solicitud.email }}</strong>
          <span>Rol solicitado: {{ etiquetaRol(solicitud.rol) }}</span>
          <time v-if="solicitud.fecha">{{ new Date(solicitud.fecha).toLocaleString("es-AR") }}</time>
        </div>
        <div class="request-actions">
          <button
            type="button"
            :disabled="cargando || solicitudEnProceso[solicitud.email]"
            @click="resolverSolicitud(solicitud, true)"
          >
            Aprobar
          </button>
          <button
            type="button"
            class="delete-button"
            :disabled="cargando || solicitudEnProceso[solicitud.email]"
            @click="resolverSolicitud(solicitud, false)"
          >
            Rechazar
          </button>
        </div>
      </article>
    </section>

    <p v-if="cargando" class="empty-state">Cargando profesores...</p>
    <p v-else-if="!esDirector" class="empty-state">
      Solo dirección puede administrar profesores.
    </p>
    <p v-else-if="profesores.length === 0" class="empty-state">
      Todavía no hay cuentas de profesores.
    </p>

    <section v-else class="teachers-list">
      <article v-for="profesor in profesores" :key="profesor.email" class="teacher-card">
        <header class="teacher-header">
          <div>
            <h2>{{ profesor.email }}</h2>
            <p>Asigná los cursos y las materias que dicta.</p>
          </div>
          <button
            type="button"
            class="delete-button"
            :disabled="eliminando[profesor.email]"
            @click="eliminarProfesor(profesor)"
          >
            {{ eliminando[profesor.email] ? "Eliminando..." : "Eliminar profesor" }}
          </button>
        </header>

        <fieldset>
          <legend>Cursos</legend>
          <div class="course-options">
            <label v-for="curso in cursos" :key="curso" class="course-option">
              <input v-model="profesor.cursosAsignados" type="checkbox" :value="curso">
              {{ curso }} año
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>Materias</legend>
          <ul v-if="profesor.materiasAsignadas.length" class="subject-list">
            <li v-for="materia in profesor.materiasAsignadas" :key="materia">
              <span>{{ materia }}</span>
              <button type="button" class="remove-subject" @click="quitarMateria(profesor, materia)">
                Quitar
              </button>
            </li>
          </ul>
          <p v-else class="hint">Todavía no tiene materias asignadas.</p>
          <form class="subject-form" @submit.prevent="agregarMateria(profesor)">
            <input
              v-model="materiaNueva[profesor.email]"
              type="text"
              maxlength="100"
              placeholder="Escribí una materia"
              :aria-label="`Nueva materia para ${profesor.email}`"
            >
            <button type="submit">Agregar materia</button>
          </form>
        </fieldset>

        <button
          type="button"
          class="save-button"
          :disabled="guardandoAsignaciones[profesor.email]"
          @click="guardarAsignaciones(profesor)"
        >
          {{ guardandoAsignaciones[profesor.email] ? "Guardando..." : "Guardar asignaciones" }}
        </button>
      </article>
    </section>
  </main>
</template>

<script>
const API = "http://localhost:3000/api"

async function solicitarApi(ruta, opciones = {}) {
  const sessionToken = localStorage.getItem("sessionToken")
  if (!sessionToken) throw new Error("Tu sesión no está activa. Volvé a iniciar sesión.")

  let respuesta
  try {
    respuesta = await fetch(`${API}${ruta}`, {
      ...opciones,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionToken}`,
        ...opciones.headers
      }
    })
  } catch {
    throw new Error("No se pudo conectar con el servidor.")
  }

  const datos = await respuesta.json()
  if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo completar la operación.")
  return datos
}

function leerUsuarioActual() {
  try {
    return JSON.parse(localStorage.getItem("usuario") || "null")
  } catch {
    return null
  }
}

export default {
  name: "Profesores",

  data() {
    return {
      usuario: leerUsuarioActual(),
      profesores: [],
      cursos: [],
      solicitudes: [],
      nuevoEmail: "",
      nuevaContrasena: "",
      materiaNueva: {},
      guardandoAsignaciones: {},
      eliminando: {},
      creandoProfesor: false,
      cargando: true,
      cargandoSolicitudes: true,
      solicitudEnProceso: {},
      mensajeError: "",
      mensajeExito: ""
    }
  },

  computed: {
    esDirector() {
      return this.usuario?.rol === "director"
    }
  },

  created() {
    this.cargarProfesores()
    this.cargarSolicitudes()
  },

  methods: {
    async cargarProfesores() {
      this.cargando = true
      this.mensajeError = ""
      try {
        const datos = await solicitarApi("/profesores")
        this.profesores = datos.profesores
        this.cursos = datos.cursos
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar los profesores."
      } finally {
        this.cargando = false
      }
    },

    async cargarSolicitudes() {
      this.cargandoSolicitudes = true
      try {
        const datos = await solicitarApi("/solicitudes-registro")
        this.solicitudes = datos.solicitudes
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar las solicitudes de registro."
      } finally {
        this.cargandoSolicitudes = false
      }
    },

    etiquetaRol(rol) {
      return {
        director: "Director",
        preceptor: "Preceptor",
        coordinador: "Coordinador",
        secretario: "Secretario",
        profesor: "Profesor"
      }[rol] || rol
    },

    async resolverSolicitud(solicitud, aprobar) {
      this.solicitudEnProceso[solicitud.email] = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const ruta = `/solicitudes-registro/${encodeURIComponent(solicitud.email)}`
        const datos = await solicitarApi(aprobar ? `${ruta}/aprobar` : ruta, {
          method: aprobar ? "POST" : "DELETE"
        })
        this.solicitudes = this.solicitudes.filter(actual => actual.email !== solicitud.email)
        if (aprobar && solicitud.rol === "profesor") {
          this.profesores.push({
            email: solicitud.email,
            cursosAsignados: [],
            materiasAsignadas: []
          })
        }
        this.mensajeExito = datos.mensaje
      } catch (error) {
        this.mensajeError = error.message || "No se pudo resolver la solicitud de registro."
      } finally {
        this.solicitudEnProceso[solicitud.email] = false
      }
    },

    async crearProfesor() {
      this.creandoProfesor = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi("/profesores", {
          method: "POST",
          body: JSON.stringify({ email: this.nuevoEmail, password: this.nuevaContrasena })
        })
        this.profesores.push(datos.profesor)
        this.nuevoEmail = ""
        this.nuevaContrasena = ""
        this.mensajeExito = "La cuenta del profesor se creó correctamente."
      } catch (error) {
        this.mensajeError = error.message || "No se pudo crear la cuenta del profesor."
      } finally {
        this.creandoProfesor = false
      }
    },

    async eliminarProfesor(profesor) {
      this.eliminando[profesor.email] = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        await solicitarApi(`/profesores/${encodeURIComponent(profesor.email)}`, { method: "DELETE" })
        this.profesores = this.profesores.filter(actual => actual.email !== profesor.email)
        this.mensajeExito = "La cuenta del profesor se eliminó correctamente."
      } catch (error) {
        this.mensajeError = error.message || "No se pudo eliminar la cuenta del profesor."
      } finally {
        this.eliminando[profesor.email] = false
      }
    },

    agregarMateria(profesor) {
      const materia = (this.materiaNueva[profesor.email] || "").trim()
      if (!materia) return
      if (!profesor.materiasAsignadas.some(actual => actual.toLocaleLowerCase("es") === materia.toLocaleLowerCase("es"))) {
        profesor.materiasAsignadas.push(materia)
      }
      this.materiaNueva[profesor.email] = ""
    },

    quitarMateria(profesor, materia) {
      profesor.materiasAsignadas = profesor.materiasAsignadas.filter(actual => actual !== materia)
    },

    async guardarAsignaciones(profesor) {
      this.guardandoAsignaciones[profesor.email] = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi(`/profesores/${encodeURIComponent(profesor.email)}/asignaciones`, {
          method: "PUT",
          body: JSON.stringify({
            cursosAsignados: profesor.cursosAsignados,
            materiasAsignadas: profesor.materiasAsignadas
          })
        })
        const cursosAsignados = datos.profesor.cursosAsignados
        for (const otroProfesor of this.profesores) {
          if (otroProfesor.email !== profesor.email) {
            otroProfesor.cursosAsignados = otroProfesor.cursosAsignados
              .filter(curso => !cursosAsignados.includes(curso))
          }
        }
        Object.assign(profesor, datos.profesor)
        this.mensajeExito = "Las asignaciones del profesor se guardaron correctamente."
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron guardar las asignaciones del profesor."
      } finally {
        this.guardandoAsignaciones[profesor.email] = false
      }
    }
  }
}
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.teachers-page {
  min-height: 100vh;
  padding: 36px max(24px, calc((100% - 1000px) / 2));
  background: #f4f7f9;
  color: #333;
  font-family: Arial, Helvetica, sans-serif;
}

.page-header,
.teacher-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.page-header {
  margin-bottom: 24px;
}

h1,
h2,
p {
  margin-top: 0;
}

h1 {
  margin-bottom: 6px;
}

.page-header p,
.teacher-header p,
.hint {
  margin-bottom: 0;
  color: #707783;
}

.back-link,
button {
  border: 0;
  border-radius: 7px;
  padding: 10px 14px;
  background: #5159d8;
  color: white;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.create-card,
.teacher-card {
  margin-bottom: 20px;
  padding: 22px;
  border: 1px solid #e1e4e8;
  border-radius: 12px;
  background: white;
}

.requests-section {
  margin-bottom: 24px;
}

.requests-section h2 {
  margin-bottom: 12px;
}

.request-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 10px;
  padding: 16px;
  border: 1px solid #e1e4e8;
  border-radius: 10px;
  background: white;
}

.request-details {
  display: grid;
  gap: 5px;
  overflow-wrap: anywhere;
}

.request-details span,
.request-details time {
  color: #707783;
  font-size: 13px;
}

.request-actions {
  display: flex;
  gap: 8px;
}

.create-card h2,
.teacher-header h2 {
  margin-bottom: 16px;
}

.create-form {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  align-items: end;
  gap: 14px;
}

.create-form label {
  display: grid;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
}

input[type="email"],
input[type="password"],
.subject-form input {
  min-width: 0;
  height: 40px;
  padding: 0 11px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  font: inherit;
}

.teacher-header {
  margin-bottom: 18px;
}

.teacher-header h2 {
  overflow-wrap: anywhere;
}

.delete-button {
  flex-shrink: 0;
  background: #b42318;
}

fieldset {
  margin: 0 0 18px;
  padding: 14px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

legend {
  padding: 0 6px;
  font-weight: 600;
}

.course-options {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.course-option {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.subject-list {
  max-width: 460px;
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
}

.subject-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 7px 0;
  border-bottom: 1px solid #eee;
}

.remove-subject {
  padding: 5px 9px;
  background: #6b7280;
  font-size: 12px;
}

.subject-form {
  display: flex;
  max-width: 460px;
  gap: 8px;
}

.subject-form input {
  flex: 1;
}

.save-button {
  background: #18794e;
}

.empty-state {
  padding: 24px;
  border-radius: 10px;
  background: white;
  color: #707783;
}

.message {
  padding: 12px 14px;
  border-radius: 8px;
}

.error {
  color: #b42318;
  background: #fef3f2;
}

.success {
  color: #18794e;
  background: #ecfdf3;
}

@media (max-width: 700px) {
  .teachers-page {
    padding: 24px 16px;
  }

  .page-header,
  .teacher-header,
  .request-card {
    align-items: flex-start;
    flex-direction: column;
  }

  .create-form {
    grid-template-columns: 1fr;
  }

  .subject-form {
    flex-direction: column;
  }
}
</style>
