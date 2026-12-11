<template>
  <main class="appointments-page">
    <header class="page-header">
      <div>
        <h1>Mis tutorías</h1>
        <p>Tutorías creadas y registro de asistencia de estudiantes citados.</p>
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

    <div class="appointments-layout">
      <section class="appointments-list">
        <p v-if="cargando" class="empty-state">Cargando tutorías...</p>
        <p v-else-if="!mensajeError && tutorias.length === 0" class="empty-state">
          Todavía no hay tutorías creadas.
        </p>
        <button
          v-for="tutoria in tutorias"
          :key="tutoria.id"
          type="button"
          class="appointment-card"
          :class="{ selected: tutoriaSeleccionada?.id === tutoria.id }"
          @click="seleccionarTutoria(tutoria)"
        >
          <strong>{{ tutoria.subject }}</strong>
          <span>{{ tutoria.course_id }} año · {{ tutoria.teacher_email }}</span>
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
              {{ tutoriaSeleccionada.course_id }} año ·
              {{ formatearFecha(tutoriaSeleccionada.scheduled_date) }} ·
              {{ tutoriaSeleccionada.scheduled_time.slice(0, 5) }}
            </p>
            <p>Profesor: {{ tutoriaSeleccionada.teacher_email }}</p>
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
          Solo el profesor responsable o dirección pueden registrar la asistencia.
        </p>
      </section>

      <section v-else-if="!cargando" class="details-card empty-state">
        Elegí una tutoría para ver sus detalles y registrar la asistencia.
      </section>
    </div>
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

export default {
  name: "MisCitaciones",

  data() {
    return {
      usuario: leerUsuarioActual(),
      tutorias: [],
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
      return this.usuario?.rol === "director" ||
        (this.usuario?.rol === "profesor" && this.usuario.email === this.tutoriaSeleccionada?.teacher_email)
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
    async cargarTutorias() {
      this.cargando = true
      this.mensajeError = ""
      try {
        const datos = await solicitarApi("/tutorias")
        this.tutorias = datos.tutorias
        const idSolicitado = this.$route.query.tutoria
        if (idSolicitado) await this.cargarDetalle(idSolicitado)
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
