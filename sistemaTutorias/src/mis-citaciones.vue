<template>
  <main class="appointments-page">
    <header class="page-header">
      <div>
        <h1>{{ esAdministrador ? "Tutorías" : "Mis Tutorías" }}</h1>
        <p>Consultá las tutorías y el registro de asistencia de estudiantes citados.</p>
      </div>
      <div class="header-actions">
        <router-link
          v-if="esAdministrador || usuario?.rol === 'profesor'"
          to="/home"
          class="primary-link"
        >
          Volver al inicio
        </router-link>
        <router-link
          v-if="usuario?.rol === 'profesor'"
          :to="{ name: 'NuevaCitacion' }"
          class="primary-link"
        >
          Nueva tutoría
        </router-link>
      </div>
    </header>

    <p v-if="mensajeError" class="message error" role="alert">{{ mensajeError }}</p>
    <p v-if="mensajeExito" class="message success" role="status">{{ mensajeExito }}</p>

    <section v-if="esAdministrador" class="tutoria-filters" aria-label="Filtros de tutorías">
      <label class="filter-field">
        Curso
        <select v-model="cursoSeleccionado">
          <option value="">Todos los cursos</option>
          <option v-for="curso in cursosDisponibles" :key="curso" :value="curso">
            {{ etiquetaCurso(curso) }}
          </option>
        </select>
      </label>

      <label class="filter-field">
        Materia
        <select v-model="materiaSeleccionada">
          <option value="">Todas las materias</option>
          <option v-for="materia in materiasDisponibles" :key="materia" :value="materia">
            {{ materia }}
          </option>
        </select>
      </label>

      <label class="filter-field">
        Mes
        <input v-model="mesSeleccionado" type="month" aria-label="Filtrar tutorías por mes">
      </label>

      <button
        v-if="cursoSeleccionado || materiaSeleccionada || mesSeleccionado"
        type="button"
        class="clear-filters"
        @click="limpiarFiltros"
      >
        Limpiar filtros
      </button>
    </section>

    <label v-else class="month-filter">
      Filtrar por mes
      <input v-model="mesSeleccionado" type="month" aria-label="Filtrar tutorías por mes">
    </label>

    <div class="appointments-layout">
      <section class="appointments-list">
        <p v-if="cargando" class="empty-state">Cargando tutorías...</p>
        <p v-else-if="!mensajeError && tutoriasFiltradas.length === 0" class="empty-state">
          Todavía no hay tutorías creadas.
        </p>
        <button
          v-for="tutoria in tutoriasFiltradas"
          :key="tutoria.id"
          type="button"
          class="appointment-card"
          :class="{ selected: tutoriaSeleccionada?.id === tutoria.id }"
          @click="seleccionarTutoria(tutoria)"
        >
          <strong>{{ tutoria.subject }}</strong>
          <span>{{ etiquetaCurso(tutoria.course_id) }} · {{ tutoria.teacher_name }}</span>
          <span>{{ formatearFecha(tutoria.scheduled_date) }} · {{ tutoria.scheduled_time.slice(0, 5) }}</span>
        </button>
      </section>

      <section v-if="cargandoDetalle" class="details-card">
        <p class="empty-state">Cargando detalle...</p>
      </section>

      <section v-else-if="tutoriaSeleccionada" class="details-card">
        <div class="details-header">
          <div>
            <h2>{{ tutoriaSeleccionada.subject }}</h2>
            <p>
              {{ etiquetaCurso(tutoriaSeleccionada.course_id) }} ·
              {{ formatearFecha(tutoriaSeleccionada.scheduled_date) }} ·
              {{ tutoriaSeleccionada.scheduled_time.slice(0, 5) }}
            </p>
            <p>Profesor: {{ tutoriaSeleccionada.teacher_name }}</p>
          </div>
          <button type="button" class="back-button" @click="cerrarDetalle">Volver a la lista</button>
        </div>

        <h3>Asistencia de estudiantes citados</h3>
        <p v-if="!estudiantes.length" class="empty-state">No hay estudiantes asociados a esta tutoría.</p>
        <div v-else class="attendance-list">
          <label v-for="estudiante in estudiantes" :key="estudiante.id" class="attendance-row">
            <span>{{ estudiante.student_name }}</span>
            <select v-model="estudiante.attendance_status" :disabled="!puedeMarcarAsistencia">
              <option value="pendiente">Sin marcar</option>
              <option value="presente">Presente</option>
              <option value="ausente">Ausente</option>
            </select>
          </label>
        </div>

        <button
          v-if="puedeMarcarAsistencia && estudiantes.length"
          type="button"
          class="save-button"
          :disabled="guardandoAsistencia"
          @click="guardarAsistencia"
        >
          {{ guardandoAsistencia ? "Guardando..." : "Guardar asistencia" }}
        </button>
        <p v-else-if="estudiantes.length" class="hint">
          Solo el profesor responsable puede registrar la asistencia. El Equipo de Gestión puede consultarla.
        </p>
      </section>

      <section v-else-if="!cargando" class="details-card empty-state">
        Elegí una tutoría para ver sus detalles y registrar la asistencia.
      </section>
    </div>
  </main>
</template>

<script>
import { solicitarApi } from "./api.js"
const ROLES_ADMINISTRATIVOS = ["director", "preceptor", "coordinador", "secretario"]

function leerUsuarioActual() {
  try {
    return JSON.parse(localStorage.getItem("usuario") || "null")
  } catch {
    return null
  }
}

export default {
  name: "MisCitaciones",

  data() {
    return {
      usuario: leerUsuarioActual(),
      tutorias: [],
      mesSeleccionado: "",
      cursoSeleccionado: "",
      materiaSeleccionada: "",
      tutoriaSeleccionada: null,
      estudiantes: [],
      cargando: true,
      cargandoDetalle: false,
      guardandoAsistencia: false,
      mensajeError: "",
      mensajeExito: ""
    }
  },

  computed: {
    esAdministrador() {
      return ROLES_ADMINISTRATIVOS.includes(this.usuario?.rol)
    },

    puedeMarcarAsistencia() {
      return this.usuario?.rol === "profesor" &&
        this.usuario.email === this.tutoriaSeleccionada?.teacher_email
    },

    cursosDisponibles() {
      return [...new Set(this.tutorias
        .map(tutoria => tutoria.course_id)
        .filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
    },

    materiasDisponibles() {
      return [...new Set(this.tutorias
        .map(tutoria => tutoria.subject)
        .filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es"))
    },

    tutoriasFiltradas() {
      return this.tutorias.filter(tutoria => {
        const coincideCurso = !this.esAdministrador ||
          !this.cursoSeleccionado ||
          tutoria.course_id === this.cursoSeleccionado
        const coincideMateria = !this.esAdministrador ||
          !this.materiaSeleccionada ||
          tutoria.subject === this.materiaSeleccionada
        const coincideMes = !this.mesSeleccionado ||
          tutoria.scheduled_date.startsWith(`${this.mesSeleccionado}-`)

        return coincideCurso && coincideMateria && coincideMes
      })
    }
  },

  watch: {
    "$route.query.tutoria"(id) {
      if (id) this.cargarDetalle(id)
      else {
        this.tutoriaSeleccionada = null
        this.estudiantes = []
      }
    }
  },

  created() {
    this.cargarTutorias()
  },

  methods: {
    limpiarFiltros() {
      this.cursoSeleccionado = ""
      this.materiaSeleccionada = ""
      this.mesSeleccionado = ""
    },

    async cargarTutorias() {
      this.cargando = true
      this.mensajeError = ""
      try {
        const datos = await solicitarApi("/tutorias")
        this.tutorias = datos.tutorias
        const idSolicitado = this.$route.query.tutoria
        if (idSolicitado) await this.cargarDetalle(idSolicitado)
        const avisoCorreo = this.$route.query.avisoCorreo
        if (avisoCorreo === "sin_confirmacion") {
          this.mensajeError = "La tutoría se creó, pero el backend no confirmó el envío. Reiniciá el servidor para aplicar los cambios."
        } else if (avisoCorreo === "sin_configuracion") {
          this.mensajeError = "La tutoría se creó, pero Gmail no está configurado para el backend."
        } else if (avisoCorreo === "correo_faltante") {
          this.mensajeError = "La tutoría se creó, pero uno o más estudiantes no tienen un correo institucional válido cargado."
        } else if (avisoCorreo === "fallo_envio") {
          this.mensajeError = "La tutoría se creó, pero Gmail rechazó uno o más envíos. Revisá el registro del backend y las credenciales de aplicación."
        } else if (avisoCorreo === "ok") {
          this.mensajeExito = "Tutoría creada y notificación enviada a los estudiantes."
        }
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar las tutorías."
      } finally {
        this.cargando = false
      }
    },

    async seleccionarTutoria(tutoria) {
      this.mensajeError = ""
      this.mensajeExito = ""
      await this.$router.push({ name: "MisCitaciones", query: { tutoria: tutoria.id } })
    },

    async cargarDetalle(id) {
      this.cargandoDetalle = true
      this.tutoriaSeleccionada = null
      this.estudiantes = []
      this.mensajeError = ""
      try {
        const datos = await solicitarApi(`/tutorias/${encodeURIComponent(id)}`)
        this.tutoriaSeleccionada = datos.tutoria
        this.estudiantes = datos.estudiantes
      } catch (error) {
        this.mensajeError = error.message || "No se pudo cargar el detalle de la tutoría."
      } finally {
        this.cargandoDetalle = false
      }
    },

    async cerrarDetalle() {
      await this.$router.push({ name: "MisCitaciones" })
    },

    etiquetaCurso(cursoId) {
      return {
        "1ro": "1er año",
        "2do": "2do año",
        "3ro": "3er año",
        "4to": "4to año",
        "5to": "5to año"
      }[cursoId] || cursoId
    },

    async guardarAsistencia() {
      if (!this.tutoriaSeleccionada || !this.puedeMarcarAsistencia) return
      this.guardandoAsistencia = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi(
          `/tutorias/${encodeURIComponent(this.tutoriaSeleccionada.id)}/asistencia`,
          {
            method: "PATCH",
            body: JSON.stringify({
              asistencias: this.estudiantes.map(estudiante => ({
                id: estudiante.id,
                estado: estudiante.attendance_status
              }))
            })
          }
        )
        this.mensajeExito = datos.mensaje
      } catch (error) {
        this.mensajeError = error.message || "No se pudo guardar la asistencia."
      } finally {
        this.guardandoAsistencia = false
      }
    },

    formatearFecha(fecha) {
      const [ano, mes, dia] = fecha.split("-").map(Number)
      return new Date(ano, mes - 1, dia).toLocaleDateString("es-AR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    }
  }
}
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.appointments-page {
  min-height: 100vh;
  padding: 36px max(24px, calc((100% - 1100px) / 2));
  background: #f4f7f9;
  color: #333;
  font-family: Arial, Helvetica, sans-serif;
}

.page-header,
.details-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.page-header {
  margin-bottom: 24px;
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.month-filter {
  display: inline-grid;
  gap: 6px;
  margin-bottom: 18px;
  color: #4b5563;
  font-size: 13px;
  font-weight: 600;
}

.month-filter input {
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
  font: inherit;
}

.tutoria-filters {
  display: grid;
  grid-template-columns: repeat(3, minmax(150px, 220px)) auto;
  align-items: end;
  gap: 12px;
  margin-bottom: 18px;
  padding: 16px;
  border: 1px solid #e1e4e8;
  border-radius: 10px;
  background: white;
}

.filter-field {
  display: grid;
  gap: 6px;
  color: #4b5563;
  font-size: 13px;
  font-weight: 600;
}

.filter-field select,
.filter-field input {
  width: 100%;
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
  color: #333;
  font: inherit;
}

.clear-filters {
  min-height: 38px;
  border: 1px solid #5159d8;
  border-radius: 7px;
  background: transparent;
  color: #5159d8;
  font: inherit;
  cursor: pointer;
}

h1,
h2,
h3,
p {
  margin-top: 0;
}

.page-header p,
.details-header p,
.hint {
  color: #707783;
}

.primary-link,
.save-button,
.back-button {
  border: 0;
  border-radius: 7px;
  padding: 10px 14px;
  background: #5159d8;
  color: white;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
}

.appointments-layout {
  display: grid;
  grid-template-columns: minmax(260px, 0.8fr) minmax(360px, 1.4fr);
  align-items: start;
  gap: 20px;
}

.appointments-list {
  display: grid;
  gap: 10px;
}

.appointment-card,
.details-card,
.empty-state {
  padding: 20px;
  border: 1px solid #e1e4e8;
  border-radius: 10px;
  background: white;
}

.appointment-card {
  display: grid;
  gap: 7px;
  width: 100%;
  color: #333;
  text-align: left;
  font: inherit;
  cursor: pointer;
}

.appointment-card span,
.hint {
  color: #707783;
  font-size: 13px;
}

.appointment-card.selected {
  border-color: #5159d8;
  box-shadow: 0 0 0 2px rgba(81, 89, 216, 0.12);
}

.details-card h3 {
  margin: 24px 0 12px;
}

.attendance-list {
  margin-bottom: 18px;
}

.attendance-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}

.attendance-row select {
  min-width: 140px;
  padding: 8px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
}

.save-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.message {
  margin-bottom: 16px;
  padding: 12px 14px;
  border-radius: 8px;
  background: white;
}

.error {
  color: #b42318;
  background: #fef3f2;
}

.success {
  color: #18794e;
  background: #ecfdf3;
}

.empty-state {
  margin: 0;
  color: #707783;
}

@media (max-width: 760px) {
  .appointments-page {
    padding: 24px 16px;
  }

  .tutoria-filters {
    grid-template-columns: 1fr;
  }

  .appointments-layout {
    grid-template-columns: 1fr;
  }

  .page-header,
  .details-header {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
