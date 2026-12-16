<template>
  <main class="appointment-page">
    <header class="page-header">
      <div>
        <h1>Nueva tutoría</h1>
        <p>Programá una tutoría dentro de los horarios definidos por el Equipo de Gestión.</p>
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
          Mis Tutorías
        </router-link>
      </div>
    </header>

    <p v-if="mensajeError" class="message error" role="alert">{{ mensajeError }}</p>
    <p v-if="cargando" class="message">Cargando tus asignaciones...</p>
    <p v-else-if="usuario?.rol !== 'profesor'" class="message error">
      Solo los profesores pueden crear tutorías.
    </p>
    <p v-else-if="!disponibilidades.length" class="message">
      El Equipo de Gestión todavía no configuró horarios para tus cursos y materias.
    </p>

    <form v-else-if="usuario?.rol === 'profesor' && disponibilidades.length" class="appointment-form" @submit.prevent="crearTutoria">
      <label>
        Curso disponible
        <select v-model="cursoId" required @change="alCambiarCurso">
          <option value="" disabled>Seleccioná un curso</option>
          <option v-for="curso in cursosDisponibles" :key="curso" :value="curso">{{ etiquetaCurso(curso) }}</option>
        </select>
      </label>

      <label>
        Materia disponible
        <select v-model="materia" required @change="alCambiarMateria">
          <option value="" disabled>Seleccioná una materia</option>
          <option v-for="asignada in materiasDisponibles" :key="asignada" :value="asignada">{{ asignada }}</option>
        </select>
      </label>

      <div class="date-time">
        <label>
          Fecha (DD/MM/AAAA, {{ diaDisponible }})
          <span class="week-date-control">
            <button
              type="button"
              class="week-arrow"
              aria-label="Semana anterior"
              :disabled="!puedeSemanaAnterior"
              @click="cambiarSemana(-1)"
            >
              ←
            </button>
            <input
              :value="fechaIngresada"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              maxlength="10"
              placeholder="DD/MM/AAAA"
              :aria-label="`Fecha de tutoría, formato día mes año, ${diaDisponible}`"
              :disabled="!horarioSeleccionado"
              required
              @input="sanitizarFecha"
            >
            <button
              type="button"
              class="week-arrow"
              aria-label="Semana siguiente"
              :disabled="!fechaValida"
              @click="cambiarSemana(1)"
            >
              →
            </button>
          </span>
        </label>
        <label>
          Hora establecida
          <input :value="horarioSeleccionado?.hora || ''" type="time" readonly required>
        </label>
      </div>
      <p v-if="fechaIngresada.length === 10 && mensajeFecha" class="hint" role="status">
        {{ mensajeFecha }}
      </p>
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
      <button
        type="submit"
        :disabled="guardando || !cursoId || !materia || !fechaValida || !horarioSeleccionado || estudianteIds.length === 0"
      >
        {{ guardando ? "Guardando..." : "Crear tutoría" }}
      </button>
    </form>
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
      disponibilidades: [],
      alumnosPorCurso: {},
      cursoId: "",
      materia: "",
      fechaIngresada: "",
      fechaActual: obtenerFechaActual(),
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
    },

    cursosDisponibles() {
      return [...new Set(this.disponibilidades.map(horario => horario.cursoId))]
    },

    materiasDisponibles() {
      return [...new Set(this.disponibilidades
        .filter(horario => horario.cursoId === this.cursoId)
        .map(horario => horario.materia))]
    },

    horarioSeleccionado() {
      return this.disponibilidades.find(horario =>
        horario.cursoId === this.cursoId && horario.materia === this.materia
      ) || null
    },

    diaDisponible() {
      return this.horarioSeleccionado
        ? ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"][this.horarioSeleccionado.dia]
        : "sin disponibilidad"
    },

    fechaISO() {
      const partes = this.fechaIngresada.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (!partes) return ""

      const dia = Number(partes[1])
      const mes = Number(partes[2])
      const ano = Number(partes[3])
      if (ano < 1000) return ""

      const fecha = new Date(Date.UTC(ano, mes - 1, dia))
      if (
        fecha.getUTCFullYear() !== ano ||
        fecha.getUTCMonth() !== mes - 1 ||
        fecha.getUTCDate() !== dia
      ) return ""

      return `${partes[3]}-${partes[2]}-${partes[1]}`
    },

    mensajeFecha() {
      if (!this.fechaISO) return "Ingresá una fecha válida con formato DD/MM/AAAA."
      if (this.fechaISO < this.fechaActual) return "La fecha debe ser hoy o posterior."
      if (!this.horarioSeleccionado) return ""

      const diaFecha = new Date(`${this.fechaISO}T00:00:00Z`).getUTCDay()
      return diaFecha === this.horarioSeleccionado.dia
        ? ""
        : `La fecha debe coincidir con el día ${this.diaDisponible}.`
    },

    fechaValida() {
      return Boolean(
        this.horarioSeleccionado &&
        this.fechaISO &&
        this.fechaISO >= this.fechaActual &&
        !this.mensajeFecha
      )
    },

    puedeSemanaAnterior() {
      if (!this.fechaValida) return false
      const fechaAnterior = new Date(`${this.fechaISO}T00:00:00Z`)
      fechaAnterior.setUTCDate(fechaAnterior.getUTCDate() - 7)
      return fechaAnterior.toISOString().slice(0, 10) >= this.fechaActual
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
        this.disponibilidades = opciones.disponibilidades
        this.alumnosPorCurso = alumnos.alumnos
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar tus asignaciones."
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
    },

    alCambiarCurso() {
      this.materia = ""
      this.fechaIngresada = ""
      this.estudianteIds = []
    },

    alCambiarMateria() {
      this.estudianteIds = []
      const fechaProxima = this.horarioSeleccionado
        ? this.proximaFecha(this.horarioSeleccionado.dia)
        : ""
      this.fechaIngresada = fechaProxima ? this.formatearFechaEntrada(fechaProxima) : ""
    },

    proximaFecha(dia, desde = this.fechaActual) {
      const fecha = new Date(`${desde}T00:00:00Z`)
      const diferencia = (dia - fecha.getUTCDay() + 7) % 7
      fecha.setUTCDate(fecha.getUTCDate() + diferencia)
      return fecha.toISOString().slice(0, 10)
    },

    formatearFechaEntrada(fechaISO) {
      const [ano, mes, dia] = fechaISO.split("-")
      return `${dia}/${mes}/${ano}`
    },

    sanitizarFecha(evento) {
      const digitos = evento.target.value.replace(/\D/g, "").slice(0, 8)
      let fecha = digitos.slice(0, 2)
      if (digitos.length > 2) fecha += `/${digitos.slice(2, 4)}`
      if (digitos.length > 4) fecha += `/${digitos.slice(4, 8)}`
      this.fechaIngresada = fecha
      evento.target.value = fecha
      this.mensajeError = ""
    },

    cambiarSemana(semanas) {
      if (!this.fechaValida) return
      const fecha = new Date(`${this.fechaISO}T00:00:00Z`)
      fecha.setUTCDate(fecha.getUTCDate() + semanas * 7)
      const nuevaFecha = fecha.toISOString().slice(0, 10)
      if (nuevaFecha < this.fechaActual) return
      this.fechaIngresada = this.formatearFechaEntrada(nuevaFecha)
      this.mensajeError = ""
    },

    async crearTutoria() {
      if (!this.fechaValida) {
        this.mensajeError = this.mensajeFecha || "Ingresá una fecha válida con formato DD/MM/AAAA."
        return
      }
      this.guardando = true
      this.mensajeError = ""
      try {
        const datos = await solicitarApi("/tutorias", {
          method: "POST",
          body: JSON.stringify({
            cursoId: this.cursoId,
            materia: this.materia,
            fecha: this.fechaISO,
            hora: this.horarioSeleccionado.hora,
            estudianteIds: this.estudianteIds
          })
        })
        const notificaciones = datos.notificaciones
        const avisoCorreo = !notificaciones
          ? "sin_confirmacion"
          : !notificaciones.gmailConfigurado
            ? "sin_configuracion"
            : notificaciones.sinCorreo
              ? "correo_faltante"
              : notificaciones.fallidos
                ? "fallo_envio"
                : "ok"
        await this.$router.push({
          name: "MisCitaciones",
          query: { tutoria: datos.tutoria.id, avisoCorreo }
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
input[type="text"],
input[type="time"] {
  min-width: 0;
  height: 42px;
  padding: 0 11px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
  font: inherit;
}

.week-date-control {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr) 42px;
  align-items: center;
  gap: 8px;
}

.week-date-control .week-arrow {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  padding: 0;
  border: 1px solid #d6d9df;
  background: #f8fafc;
  color: #5159d8;
  font-size: 20px;
}

.week-date-control .week-arrow:disabled {
  opacity: 0.45;
  cursor: not-allowed;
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
