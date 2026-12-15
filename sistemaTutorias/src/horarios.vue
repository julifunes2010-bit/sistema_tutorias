<template>
  <main class="schedules-page">
    <header class="page-header">
      <div>
        <h1>Horarios de tutorías</h1>
        <p>Definí una disponibilidad semanal para cada curso y materia.</p>
      </div>
      <div class="header-actions">
        <router-link to="/home" class="action-link">Inicio</router-link>
        <router-link to="/profesores" class="action-link">Cuentas</router-link>
        <router-link to="/cursos" class="action-link">Cursos</router-link>
      </div>
    </header>

    <p v-if="mensajeError" class="message error" role="alert">{{ mensajeError }}</p>
    <p v-if="mensajeExito" class="message success" role="status">{{ mensajeExito }}</p>

    <form v-if="esEquipoGestion" class="schedule-form" @submit.prevent="guardarHorario">
      <h2>{{ horarioEditando ? "Modificar disponibilidad" : "Agregar disponibilidad" }}</h2>
      <div class="form-grid">
        <label>
          Curso
          <select v-model="formulario.cursoId" required @change="alCambiarCurso">
            <option value="" disabled>Seleccioná un curso</option>
            <option v-for="curso in cursos" :key="curso.id" :value="curso.id">{{ etiquetaCurso(curso.id) }}</option>
          </select>
        </label>
        <label>
          Materia
          <select v-model="formulario.materia" :disabled="!materiasDisponibles.length" required>
            <option value="" disabled>Seleccioná una materia</option>
            <option v-for="materia in materiasDisponibles" :key="materia" :value="materia">
              {{ materia }}
            </option>
          </select>
        </label>
        <label>
          Día
          <select v-model.number="formulario.dia" required>
            <option v-for="(dia, indice) in dias" :key="dia" :value="indice">{{ dia }}</option>
          </select>
        </label>
        <label>
          Hora
          <input v-model="formulario.hora" type="time" required>
        </label>
      </div>
      <p v-if="formulario.cursoId && !materiasDisponibles.length" class="hint">
        Primero agregá materias para este curso en Cuentas y profesores.
      </p>
      <div class="form-actions">
        <button
          type="submit"
          :disabled="guardando || !formulario.cursoId || !materiasDisponibles.length || !formulario.materia"
        >
          {{ guardando ? "Guardando..." : horarioEditando ? "Guardar cambios" : "Agregar horario" }}
        </button>
        <button v-if="horarioEditando" type="button" class="cancel-button" @click="cancelarEdicion">
          Cancelar
        </button>
      </div>
    </form>

    <p v-else class="empty-state">Solo el Equipo de Gestión puede administrar los horarios.</p>
    <section class="schedule-list">
      <h2>Disponibilidades configuradas</h2>
      <p v-if="cargando" class="empty-state">Cargando horarios...</p>
      <p v-else-if="!horarios.length" class="empty-state">Todavía no hay horarios configurados.</p>
      <article v-for="horario in horarios" :key="horario.id" class="schedule-card">
        <div>
          <strong>{{ etiquetaCurso(horario.cursoId) }} · {{ horario.materia }}</strong>
          <span>{{ dias[horario.dia] }} · {{ horario.hora }}</span>
        </div>
        <div v-if="esEquipoGestion" class="card-actions">
          <button type="button" class="edit-button" @click="editarHorario(horario)">Modificar</button>
          <button
            type="button"
            class="delete-button"
            :disabled="eliminando[horario.id]"
            @click="eliminarHorario(horario)"
          >
            {{ eliminando[horario.id] ? "Eliminando..." : "Eliminar" }}
          </button>
        </div>
      </article>
    </section>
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

function formularioVacio() {
  return { cursoId: "", materia: "", dia: 0, hora: "07:30" }
}

export default {
  name: "Horarios",

  data() {
    return {
      usuario: leerUsuarioActual(),
      cursos: ["1ro", "2do", "3ro", "4to", "5to"].map(id => ({ id })),
      dias: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"],
      horarios: [],
      materias: [],
      formulario: formularioVacio(),
      horarioEditando: null,
      cargando: true,
      guardando: false,
      eliminando: {},
      mensajeError: "",
      mensajeExito: ""
    }
  },

  computed: {
    esEquipoGestion() {
      return ROLES_ADMINISTRATIVOS.includes(this.usuario?.rol)
    },

    materiasDisponibles() {
      return this.materiasDelCurso(this.formulario.cursoId)
    }
  },

  created() {
    if (this.esEquipoGestion) this.cargarHorarios()
    else this.cargando = false
  },

  methods: {
    etiquetaCurso(cursoId) {
      return {
        "1ro": "1er año",
        "2do": "2do año",
        "3ro": "3er año",
        "4to": "4to año",
        "5to": "5to año"
      }[cursoId] || cursoId
    },

    materiasDelCurso(cursoId) {
      if (!cursoId) return []
      const materias = this.materias
        .filter(materia => materia.cursos.includes(cursoId))
        .map(materia => materia.nombre)
      const materiaActual = this.formulario.materia
      if (
        this.horarioEditando &&
        this.formulario.cursoId === cursoId &&
        materiaActual &&
        !materias.some(materia => materia.toLocaleLowerCase("es") === materiaActual.toLocaleLowerCase("es"))
      ) {
        materias.push(materiaActual)
      }
      return [...new Set(materias)].sort((a, b) => a.localeCompare(b, "es"))
    },

    alCambiarCurso() {
      this.formulario.materia = ""
    },

    async cargarHorarios() {
      this.cargando = true
      this.mensajeError = ""
      try {
        const [datosHorarios, datosMaterias] = await Promise.all([
          solicitarApi("/horarios"),
          solicitarApi("/materias")
        ])
        this.horarios = datosHorarios.horarios
        this.materias = datosMaterias.materias
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar los horarios."
      } finally {
        this.cargando = false
      }
    },

    editarHorario(horario) {
      this.horarioEditando = horario.id
      this.formulario = {
        cursoId: horario.cursoId,
        materia: horario.materia,
        dia: horario.dia,
        hora: horario.hora
      }
      this.mensajeError = ""
      this.mensajeExito = ""
    },

    cancelarEdicion() {
      this.horarioEditando = null
      this.formulario = formularioVacio()
    },

    async guardarHorario() {
      this.guardando = true
      this.mensajeError = ""
      this.mensajeExito = ""
      const editando = this.horarioEditando
      try {
        const datos = await solicitarApi(
          editando ? `/horarios/${encodeURIComponent(editando)}` : "/horarios",
          {
            method: editando ? "PUT" : "POST",
            body: JSON.stringify(this.formulario)
          }
        )
        if (editando) {
          this.horarios = this.horarios.map(horario =>
            horario.id === editando ? datos.horario : horario
          )
        } else {
          this.horarios.push(datos.horario)
        }
        this.mensajeExito = "La disponibilidad se guardó correctamente."
        this.cancelarEdicion()
      } catch (error) {
        this.mensajeError = error.message || "No se pudo guardar la disponibilidad."
      } finally {
        this.guardando = false
      }
    },

    async eliminarHorario(horario) {
      this.eliminando[horario.id] = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi(`/horarios/${encodeURIComponent(horario.id)}`, { method: "DELETE" })
        this.horarios = this.horarios.filter(actual => actual.id !== horario.id)
        if (this.horarioEditando === horario.id) this.cancelarEdicion()
        this.mensajeExito = datos.mensaje
      } catch (error) {
        this.mensajeError = error.message || "No se pudo eliminar la disponibilidad."
      } finally {
        this.eliminando[horario.id] = false
      }
    }
  }
}
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.schedules-page {
  min-height: 100vh;
  padding: 36px max(24px, calc((100% - 1000px) / 2));
  background: #f4f7f9;
  color: #333;
  font-family: Arial, Helvetica, sans-serif;
}

.page-header,
.schedule-card,
.form-actions,
.card-actions,
.header-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.page-header {
  margin-bottom: 24px;
}

h1,
h2,
p {
  margin-top: 0;
}

.page-header p,
.schedule-card span {
  color: #707783;
}

.header-actions,
.card-actions {
  flex-wrap: wrap;
}

.action-link,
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

.schedule-form,
.schedule-list {
  margin-bottom: 22px;
  padding: 22px;
  border: 1px solid #e1e4e8;
  border-radius: 12px;
  background: white;
}

.schedule-form h2,
.schedule-list h2 {
  margin-bottom: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
}

.form-grid label {
  display: grid;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
}

.form-grid input,
.form-grid select {
  min-width: 0;
  height: 40px;
  padding: 0 11px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
  font: inherit;
}

.form-actions {
  justify-content: flex-start;
  margin-top: 16px;
}

.cancel-button,
.edit-button {
  background: #6b7280;
}

.delete-button {
  background: #b42318;
}

.schedule-card {
  padding: 14px 0;
  border-bottom: 1px solid #eee;
}

.schedule-card:last-child {
  border-bottom: 0;
}

.schedule-card > div:first-child {
  display: grid;
  gap: 5px;
}

.message,
.empty-state {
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

@media (max-width: 680px) {
  .schedules-page {
    padding: 24px 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .schedule-card {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
