<template>
  <main class="attendance-page">
    <header class="page-header">
      <div>
        <h1>Asistencias</h1>
        <p>Consulta del registro de asistencia de las tutorías.</p>
      </div>
      <router-link to="/home" class="back-link">Volver al inicio</router-link>
    </header>

    <p v-if="!esEquipoGestion" class="empty-state">
      Solo el Equipo de Gestión puede consultar las asistencias.
    </p>

    <template v-else>
      <p v-if="mensajeError" class="message error" role="alert">{{ mensajeError }}</p>

      <section class="attendance-filters" aria-label="Filtros de asistencias">
        <label>
          Mes
          <input v-model="mesSeleccionado" type="month" aria-label="Filtrar asistencias por mes">
        </label>
        <label>
          Curso
          <select v-model="cursoSeleccionado">
            <option value="">Todos los cursos</option>
            <option v-for="curso in cursosDisponibles" :key="curso" :value="curso">
              {{ etiquetaCurso(curso) }}
            </option>
          </select>
        </label>
        <label>
          Materia
          <select v-model="materiaSeleccionada">
            <option value="">Todas las materias</option>
            <option v-for="materia in materiasDisponibles" :key="materia" :value="materia">
              {{ materia }}
            </option>
          </select>
        </label>
        <label>
          Estudiante
          <select v-model="estudianteSeleccionado">
            <option value="">Todos los estudiantes</option>
            <option v-for="estudiante in estudiantesDisponibles" :key="estudiante" :value="estudiante">
              {{ estudiante }}
            </option>
          </select>
        </label>
        <button
          v-if="mesSeleccionado || cursoSeleccionado || materiaSeleccionada || estudianteSeleccionado"
          type="button"
          class="clear-button"
          @click="limpiarFiltros"
        >
          Limpiar filtros
        </button>
      </section>

      <div class="export-toolbar">
        <span>{{ registrosFiltrados.length }} registros para exportar</span>
        <button
          type="button"
          class="export-button"
          :disabled="cargando || exportando || registrosFiltrados.length === 0"
          @click="exportarExcel"
        >
          {{ exportando ? "Preparando Excel..." : "Descargar Excel" }}
        </button>
      </div>

      <section class="attendance-content">
        <p v-if="cargando" class="empty-state">Cargando asistencias...</p>
        <p v-else-if="registrosFiltrados.length === 0" class="empty-state">
          No hay registros de asistencia con los filtros seleccionados.
        </p>

        <div v-else class="attendance-table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Curso</th>
                <th>Materia</th>
                <th>Profesor</th>
                <th>Estudiante</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="registro in registrosFiltrados" :key="registro.id">
                <td>{{ formatearFecha(registro.fecha) }}</td>
                <td>{{ etiquetaCurso(registro.cursoId) }}</td>
                <td>{{ registro.materia }}</td>
                <td>{{ registro.profesor }}</td>
                <td>{{ registro.estudiante }}</td>
                <td>
                  <span class="attendance-status" :class="`status-${registro.estado}`">
                    {{ etiquetaEstado(registro.estado) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </main>
</template>

<script>
import { solicitarApi } from "./api.js"
import { crearArchivoAsistenciasXlsx } from "./exportar-asistencias-xlsx.js"

const ROLES_ADMINISTRATIVOS = ["director", "preceptor", "coordinador", "secretario"]

function leerUsuarioActual() {
  try {
    return JSON.parse(localStorage.getItem("usuario") || "null")
  } catch {
    return null
  }
}

export default {
  name: "Asistencias",

  data() {
    return {
      usuario: leerUsuarioActual(),
      registros: [],
      mesSeleccionado: "",
      cursoSeleccionado: "",
      materiaSeleccionada: "",
      estudianteSeleccionado: "",
      cargando: true,
      exportando: false,
      mensajeError: ""
    }
  },

  computed: {
    esEquipoGestion() {
      return ROLES_ADMINISTRATIVOS.includes(this.usuario?.rol)
    },

    cursosDisponibles() {
      return [...new Set(this.registros.map(registro => registro.cursoId).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
    },

    materiasDisponibles() {
      return [...new Set(this.registros.map(registro => registro.materia).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es"))
    },

    estudiantesDisponibles() {
      return [...new Set(this.registros.map(registro => registro.estudiante).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es"))
    },

    registrosFiltrados() {
      return this.registros
        .filter(registro =>
          (!this.mesSeleccionado || registro.fecha.startsWith(`${this.mesSeleccionado}-`)) &&
          (!this.cursoSeleccionado || registro.cursoId === this.cursoSeleccionado) &&
          (!this.materiaSeleccionada || registro.materia === this.materiaSeleccionada) &&
          (!this.estudianteSeleccionado || registro.estudiante === this.estudianteSeleccionado)
        )
        .sort((a, b) =>
          `${b.fecha} ${b.hora}`.localeCompare(`${a.fecha} ${a.hora}`)
        )
    }
  },

  created() {
    if (this.esEquipoGestion) this.cargarAsistencias()
    else this.cargando = false
  },

  methods: {
    async exportarExcel() {
      if (!this.esEquipoGestion || this.registrosFiltrados.length === 0) return

      this.exportando = true
      this.mensajeError = ""
      try {
        const filas = [
          ["Fecha", "Hora", "Curso", "Materia", "Profesor", "Estudiante", "Estado"],
          ...this.registrosFiltrados.map(registro => [
            this.formatearFecha(registro.fecha),
            String(registro.hora).slice(0, 5),
            this.etiquetaCurso(registro.cursoId),
            registro.materia,
            registro.profesor,
            registro.estudiante,
            this.etiquetaEstado(registro.estado)
          ])
        ]
        const contenido = crearArchivoAsistenciasXlsx(filas)
        const archivo = new Blob([contenido], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        })
        const url = URL.createObjectURL(archivo)
        const enlace = document.createElement("a")
        const ahora = new Date()
        const fechaArchivo = [
          ahora.getFullYear(),
          String(ahora.getMonth() + 1).padStart(2, "0"),
          String(ahora.getDate()).padStart(2, "0")
        ].join("-")
        enlace.href = url
        enlace.download = `asistencias-${fechaArchivo}.xlsx`
        document.body.append(enlace)
        enlace.click()
        enlace.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      } catch (error) {
        console.error("Error exportando las asistencias a Excel:", error)
        this.mensajeError = "No se pudo generar el archivo Excel."
      } finally {
        this.exportando = false
      }
    },

    limpiarFiltros() {
      this.mesSeleccionado = ""
      this.cursoSeleccionado = ""
      this.materiaSeleccionada = ""
      this.estudianteSeleccionado = ""
    },

    async cargarAsistencias() {
      this.cargando = true
      this.mensajeError = ""
      try {
        const datos = await solicitarApi("/tutorias")
        const detalles = await Promise.all(
          datos.tutorias.map(tutoria =>
            solicitarApi(`/tutorias/${encodeURIComponent(tutoria.id)}`)
          )
        )

        this.registros = detalles.flatMap(({ tutoria, estudiantes }) =>
          estudiantes.map(estudiante => ({
            id: `${tutoria.id}-${estudiante.id}`,
            fecha: tutoria.scheduled_date,
            hora: tutoria.scheduled_time,
            cursoId: tutoria.course_id,
            materia: tutoria.subject,
            profesor: tutoria.teacher_name,
            estudiante: estudiante.student_name,
            estado: estudiante.attendance_status
          }))
        )
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar las asistencias."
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

    etiquetaEstado(estado) {
      return {
        pendiente: "Sin marcar",
        presente: "Presente",
        ausente: "Ausente"
      }[estado] || estado
    },

    formatearFecha(fecha) {
      const [ano, mes, dia] = fecha.split("-").map(Number)
      return new Date(ano, mes - 1, dia).toLocaleDateString("es-AR")
    }
  }
}
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.attendance-page {
  min-height: 100vh;
  padding: 36px max(24px, calc((100% - 1100px) / 2));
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

.back-link,
.export-button,
.clear-button {
  border: 0;
  border-radius: 7px;
  padding: 10px 14px;
  background: #5159d8;
  color: white;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
}

.export-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  margin-bottom: 18px;
  gap: 10px;
  color: #4b5563;
  font-size: 13px;
}

.export-toolbar button {
  min-height: 38px;
}

.export-button {
  background: #18794e;
}

.export-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.attendance-filters {
  display: grid;
  grid-template-columns: repeat(4, minmax(150px, 220px)) auto;
  align-items: end;
  gap: 12px;
  margin-bottom: 18px;
  padding: 16px;
  border: 1px solid #e1e4e8;
  border-radius: 10px;
  background: white;
}

.attendance-filters label {
  display: grid;
  gap: 6px;
  color: #4b5563;
  font-size: 13px;
  font-weight: 600;
}

.attendance-filters input,
.attendance-filters select {
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
  color: #333;
  font: inherit;
}

.clear-button {
  min-height: 38px;
  border: 1px solid #5159d8;
  background: transparent;
  color: #5159d8;
}

.attendance-content {
  border: 1px solid #e1e4e8;
  border-radius: 10px;
  background: white;
  overflow: hidden;
}

.attendance-table-wrapper {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 12px;
  border-bottom: 1px solid #e1e4e8;
  text-align: left;
  white-space: nowrap;
}

th {
  background: #f8fafc;
  color: #4b5563;
  font-size: 13px;
}

.attendance-status {
  display: inline-block;
  padding: 4px 8px;
  border-radius: 999px;
  background: #f3f4f6;
  color: #4b5563;
  font-size: 12px;
  font-weight: 700;
}

.status-presente {
  background: #ecfdf3;
  color: #18794e;
}

.status-ausente {
  background: #fef3f2;
  color: #b42318;
}

.status-pendiente {
  background: #fef7e6;
  color: #9a6700;
}

.message,
.empty-state {
  margin: 0;
  padding: 14px;
  color: #707783;
}

.error {
  color: #b42318;
  background: #fef3f2;
  border-radius: 8px;
  margin-bottom: 16px;
}

@media (max-width: 760px) {
  .attendance-page {
    padding: 24px 16px;
  }

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }

  .attendance-filters {
    grid-template-columns: 1fr;
  }
}
</style>
