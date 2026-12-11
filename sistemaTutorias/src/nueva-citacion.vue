<template>
  <main class="appointment-page">
    <header class="page-header">
      <div>
        <h1>Nueva tutoría</h1>
        <p>Creá una tutoría usando solo tus cursos y materias asignados.</p>
      </div>
      <div class="header-actions">
        <router-link
          v-if="esAdministrador || usuario?.rol === 'profesor'"
          to="/home"
          class="secondary-link"
        >
          Volver al inicio
        </router-link>
        <router-link
          v-if="usuario?.rol === 'profesor'"
          :to="{ name: 'MisCitaciones' }"
          class="secondary-link"
        >
          Mis tutorías
        </router-link>
      </div>
    </header>

    <p v-if="mensajeError" class="message error" role="alert">{{ mensajeError }}</p>
    <p v-if="cargando" class="message">Cargando tus asignaciones...</p>
    <p v-else-if="usuario?.rol !== 'profesor'" class="message error">
      Solo los profesores pueden crear tutorías.
    </p>
    <p v-else-if="!cursos.length || !materias.length" class="message">
      Dirección todavía no te asignó cursos y materias. Consultá con dirección para poder crear tutorías.
    </p>

    <form v-else class="appointment-form" @submit.prevent="crearTutoria">
      <label>
        Curso asignado
        <select v-model="cursoId" required @change="estudianteIds = []">
          <option value="" disabled>Seleccioná un curso</option>
          <option v-for="curso in cursos" :key="curso" :value="curso">{{ curso }} año</option>
        </select>
      </label>

      <label>
        Materia asignada
        <select v-model="materia" required>
          <option value="" disabled>Seleccioná una materia</option>
          <option v-for="asignada in materias" :key="asignada" :value="asignada">{{ asignada }}</option>
        </select>
      </label>

      <div class="date-time">
        <label>
          Fecha
          <input v-model="fecha" type="date" :min="fechaActual" required>
        </label>
        <label>
          Hora
          <input v-model="hora" type="time" required>
        </label>
      </div>

      <fieldset :disabled="!cursoId || cargandoAlumnos">
        <legend>Estudiantes citados</legend>
        <p v-if="cargandoAlumnos" class="hint">Cargando estudiantes del curso...</p>
        <p v-else-if="!cursoId" class="hint">Primero seleccioná un curso.</p>
        <p v-else-if="estudiantesDisponibles.length === 0" class="hint">
          Este curso no tiene estudiantes cargados.
        </p>
        <div v-else class="student-options">
          <label v-for="estudiante in estudiantesDisponibles" :key="estudiante.id">
            <input v-model="estudianteIds" type="checkbox" :value="estudiante.id">
            {{ [estudiante.nombre, estudiante.apellido].filter(Boolean).join(" ") }}
          </label>
        </div>
      </fieldset>

      <p class="hint">Seleccioná uno o más estudiantes para esta tutoría.</p>
      <button type="submit" :disabled="guardando || !cursoId || !materia || estudianteIds.length === 0">
        {{ guardando ? "Guardando..." : "Crear tutoría" }}
      </button>
    </form>
  </main>
</template>

<script>
const API = "http://localhost:3000/api"
const ROLES_ADMINISTRATIVOS = ["director", "preceptor", "coordinador", "secretario"]

async function solicitarApi(ruta, opciones = {}) {
  const token = localStorage.getItem("sessionToken")
  if (!token) throw new Error("Tu sesión no está activa. Volvé a iniciar sesión.")

  let respuesta
  try {
    respuesta = await fetch(`${API}${ruta}`, {
      ...opciones,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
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

function obtenerFechaActual() {
  const ahora = new Date()
  ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset())
  return ahora.toISOString().slice(0, 10)
}

export default {
  name: "NuevaCitacion",

  data() {
    return {
      usuario: leerUsuarioActual(),
      cursos: [],
      materias: [],
      alumnosPorCurso: {},
      cursoId: "",
      materia: "",
      fecha: obtenerFechaActual(),
      fechaActual: obtenerFechaActual(),
      hora: "07:30",
      estudianteIds: [],
      cargando: true,
      cargandoAlumnos: false,
      guardando: false,
      mensajeError: ""
    }
  },

  computed: {
    esAdministrador() {
      return ROLES_ADMINISTRATIVOS.includes(this.usuario?.rol)
    },

    estudiantesDisponibles() {
      return this.alumnosPorCurso[this.cursoId] || []
    }
  },

  created() {
    this.cargarOpciones()
  },

  methods: {
    async cargarOpciones() {
      this.cargando = true
      this.mensajeError = ""
      try {
        const [opciones, alumnos] = await Promise.all([
          solicitarApi("/tutorias/opciones"),
          solicitarApi("/cursos/alumnos")
        ])
        this.cursos = opciones.cursos
        this.materias = opciones.materias
        this.alumnosPorCurso = alumnos.alumnos
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar tus asignaciones."
      } finally {
        this.cargando = false
      }
    },

    async crearTutoria() {
      this.guardando = true
      this.mensajeError = ""
      try {
        const datos = await solicitarApi("/tutorias", {
          method: "POST",
          body: JSON.stringify({
            cursoId: this.cursoId,
            materia: this.materia,
            fecha: this.fecha,
            hora: this.hora,
            estudianteIds: this.estudianteIds
          })
        })
        await this.$router.push({
          name: "MisCitaciones",
          query: { tutoria: datos.tutoria.id }
        })
      } catch (error) {
        this.mensajeError = error.message || "No se pudo crear la tutoría."
      } finally {
        this.guardando = false
      }
    }
  }
}
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.appointment-page {
  min-height: 100vh;
  padding: 36px max(24px, calc((100% - 900px) / 2));
  background: #f4f7f9;
  color: #333;
  font-family: Arial, Helvetica, sans-serif;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

h1 {
  margin: 0 0 6px;
}

.page-header p,
.hint {
  color: #707783;
}

.appointment-form {
  display: grid;
  gap: 18px;
  max-width: 720px;
  padding: 24px;
  border: 1px solid #e1e4e8;
  border-radius: 12px;
  background: white;
}

.appointment-form > label,
.date-time label {
  display: grid;
  gap: 7px;
  font-size: 14px;
  font-weight: 600;
}

select,
input[type="date"],
input[type="time"] {
  min-width: 0;
  height: 42px;
  padding: 0 11px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
  font: inherit;
}

.date-time {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

fieldset {
  margin: 0;
  padding: 15px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

legend {
  padding: 0 6px;
  font-weight: 600;
}

.student-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}

.student-options label {
  display: flex;
  align-items: center;
  gap: 8px;
}

button,
.secondary-link {
  justify-self: start;
  border: 0;
  border-radius: 7px;
  padding: 11px 15px;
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

.message {
  padding: 14px;
  border-radius: 8px;
  background: white;
}

.error {
  color: #b42318;
  background: #fef3f2;
}

.hint {
  margin: 0;
  font-size: 13px;
}

@media (max-width: 600px) {
  .appointment-page {
    padding: 24px 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .date-time {
    grid-template-columns: 1fr;
  }
}
</style>
