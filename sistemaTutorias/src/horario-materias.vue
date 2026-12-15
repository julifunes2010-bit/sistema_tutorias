<template>
  <main class="subject-schedules-page">
    <header class="page-header">
      <div>
        <h1>Horario de materias</h1>
        <p>Consultá los días y horarios de tutoría de tus cursos y materias asignados.</p>
      </div>
      <router-link to="/home" class="back-link">Volver al inicio</router-link>
    </header>

    <p v-if="!esProfesor" class="empty-state">
      Este apartado está disponible solo para profesores.
    </p>
    <template v-else>
      <p v-if="mensajeError" class="message error" role="alert">{{ mensajeError }}</p>
      <section class="subject-schedules-card">
        <p v-if="cargando" class="empty-state">Cargando tus horarios...</p>
        <p v-else-if="!horarios.length" class="empty-state">
          No tenés horarios configurados para tus cursos y materias asignados.
        </p>
        <div v-else class="subject-schedules-list">
          <article
            v-for="horario in horariosOrdenados"
            :key="`${horario.cursoId}-${horario.materia}-${horario.dia}-${horario.hora}`"
            class="subject-schedule"
          >
            <div>
              <span class="schedule-label">Curso</span>
              <strong>{{ etiquetaCurso(horario.cursoId) }}</strong>
            </div>
            <div>
              <span class="schedule-label">Materia</span>
              <strong>{{ horario.materia }}</strong>
            </div>
            <div>
              <span class="schedule-label">Día y hora</span>
              <strong>{{ dias[horario.dia] }} · {{ horario.hora }}</strong>
            </div>
          </article>
        </div>
      </section>
    </template>
  </main>
</template>

<script>
import { solicitarApi } from "./api.js"

function leerUsuarioActual() {
  try {
    return JSON.parse(localStorage.getItem("usuario") || "null")
  } catch {
    return null
  }
}

export default {
  name: "HorarioMaterias",

  data() {
    return {
      usuario: leerUsuarioActual(),
      dias: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"],
      horarios: [],
      cargando: true,
      mensajeError: ""
    }
  },

  computed: {
    esProfesor() {
      return this.usuario?.rol === "profesor"
    },

    horariosOrdenados() {
      return [...this.horarios].sort((a, b) =>
        a.cursoId.localeCompare(b.cursoId, "es", { numeric: true }) ||
        a.dia - b.dia ||
        a.hora.localeCompare(b.hora) ||
        a.materia.localeCompare(b.materia, "es")
      )
    }
  },

  created() {
    if (this.esProfesor) this.cargarHorarios()
    else this.cargando = false
  },

  methods: {
    async cargarHorarios() {
      this.cargando = true
      this.mensajeError = ""
      try {
        const datos = await solicitarApi("/tutorias/opciones")
        this.horarios = datos.disponibilidades
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar tus horarios."
      } finally {
        this.cargando = false
      }
    },

    etiquetaCurso(cursoId) {
      return {
        "1ro": "1er año",
        "2do": "2do año",
        "3ro": "3er año",
        "4to": "4to año",
        "5to": "5to año"
      }[cursoId] || cursoId
    }
  }
}
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.subject-schedules-page {
  min-height: 100vh;
  padding: 36px max(24px, calc((100% - 1000px) / 2));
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

h1 {
  margin: 0 0 6px;
}

.page-header p,
.schedule-label {
  color: #707783;
}

.back-link {
  padding: 10px 14px;
  border-radius: 7px;
  background: #5159d8;
  color: white;
  text-decoration: none;
}

.subject-schedules-card {
  overflow: hidden;
  border: 1px solid #e1e4e8;
  border-radius: 12px;
  background: white;
}

.subject-schedules-list {
  display: grid;
}

.subject-schedule {
  display: grid;
  grid-template-columns: 1fr 1.5fr 1.5fr;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
}

.subject-schedule:last-child {
  border-bottom: 0;
}

.subject-schedule > div {
  display: grid;
  gap: 5px;
}

.schedule-label {
  font-size: 12px;
}

.empty-state,
.message {
  margin: 0;
  padding: 16px;
}

.error {
  margin-bottom: 16px;
  border-radius: 8px;
  background: #fef3f2;
  color: #b42318;
}

@media (max-width: 700px) {
  .subject-schedules-page {
    padding: 24px 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .subject-schedule {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
</style>
