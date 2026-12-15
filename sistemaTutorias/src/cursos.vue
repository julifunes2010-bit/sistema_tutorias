<template>

  <div class="courses-page">

    <!-- =========================================
         BARRA LATERAL
    ========================================== -->

    <aside class="sidebar">

      <!-- LOGO -->
      <div class="sidebar-header">

        <div class="logo">
          T
        </div>

        <div class="brand">

          <span class="brand-title">
            Tutorías
          </span>

          <span class="brand-subtitle">
            ProA
          </span>

        </div>

      </div>


      <div class="separator"></div>


      <!-- MENÚ -->
      <nav class="menu">

        <!-- INICIO -->
        <router-link
          to="/home"
          class="menu-item"
        >
          <span class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="m3 10 9-7 9 7" />
              <path d="M5 9v12h14V9M9 21v-7h6v7" />
            </svg>
          </span>
          <span>Inicio</span>
        </router-link>


        <!-- NUEVA CITACIÓN -->
        <router-link
          to="/nueva-citacion"
          class="menu-item"
        >
          <span class="menu-icon plus">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          </span>
          <span>Nueva citación</span>
        </router-link>


        <!-- MIS CITACIONES -->
        <router-link
          to="/mis-citaciones"
          class="menu-item"
        >
          <span class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <rect x="5" y="4" width="14" height="17" rx="2" />
              <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
            </svg>
          </span>
          <span>{{ puedeAdministrarAlumnos ? "Tutorías" : "Mis Tutorías" }}</span>
        </router-link>


        <!-- CURSOS ACTIVO -->
        <router-link
          to="/cursos"
          class="menu-item active"
        >
          <span class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
              <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h8" />
            </svg>
          </span>
          <span>Cursos</span>
        </router-link>

        <router-link
          v-if="puedeAdministrarAlumnos"
          to="/profesores"
          class="menu-item"
        >
          <span class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5" />
            </svg>
          </span>
          <span>Profesores</span>
        </router-link>

        <router-link
          v-if="puedeAdministrarAlumnos"
          to="/horarios"
          class="menu-item"
        >
          <span class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          </span>
          <span>Horarios</span>
        </router-link>
        <!-- ESTUDIANTES -->
        


      </nav>


      <!-- MENÚ INFERIOR -->
      <div class="bottom-menu">

        <!-- CONFIGURACIÓN -->
        <router-link
          to="/setting"
          class="menu-item"
        >
          <span class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
              <circle cx="8" cy="6" r="2" fill="currentColor" />
              <circle cx="16" cy="12" r="2" fill="currentColor" />
              <circle cx="10" cy="18" r="2" fill="currentColor" />
            </svg>
          </span>
          <span>Configuración</span>
        </router-link>

      </div>

    </aside>


    <!-- =========================================
         CONTENIDO PRINCIPAL
    ========================================== -->

    <main class="courses-content">


      <!-- ENCABEZADO -->

      <div class="page-header">

        <div>

          <h1>{{ cursoAbierto ? etiquetaCurso(cursoAbierto.id) : "CURSOS" }}</h1>

          <p>
            {{ cursoAbierto ? "Consultá y administrá los estudiantes del curso." : "Consultá los cursos disponibles en el sistema." }}
          </p>

        </div>

        <button v-if="cursoAbierto" type="button" class="back-button" @click="cursoAbierto = null">
          Volver a cursos
        </button>

      </div>

      <div v-if="mensajeError" class="courses-error" role="alert">
        <span>{{ mensajeError }}</span>
        <button v-if="errorCargaAlumnos" type="button" @click="cargarDatos">
          Reintentar
        </button>
      </div>


      <!-- =========================================
           FILTROS
      ========================================== -->

      <section v-if="!cursoAbierto" class="filters-card">

        <div class="filter">

          <label>
            Curso
          </label>

          <select v-model="cursoSeleccionado">

            <option value="Todos">
              Todos
            </option>

            <option value="5to">
              5to año
            </option>

            <option value="4to">
              4to año
            </option>

            <option value="3ro">
              3er año
            </option>

            <option value="2do">
              2do año
            </option>

            <option value="1ro">
              1er año
            </option>

          </select>

        </div>


        <div class="filter">

          <label>
            Año
          </label>

          <select v-model="anoSeleccionado">

            <option value="Todos">
              Todos
            </option>

            <option value="2026">
              2026
            </option>

          </select>

        </div>

      </section>


      <!-- =========================================
           TABLA
      ========================================== -->

      <section v-if="!cursoAbierto" class="courses-card">

        <div class="table-container">

          <table>

            <thead>

              <tr>

                <th>
                  Curso
                </th>

                <th>
                  Año
                </th>

              </tr>

            </thead>


            <tbody>

              <tr
                v-for="curso in cursosFiltrados"
                :key="curso.id"
              >

                <td>
                  <button
                    type="button"
                    class="course-open-button"
                    :aria-label="`Abrir ${etiquetaCurso(curso.id)}`"
                    @click="abrirCurso(curso)"
                  >
                    <span class="course-icon">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
                        <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h8" />
                      </svg>
                    </span>
                    <span>{{ etiquetaCurso(curso.id) }}</span>
                  </button>
                </td>

                <td>
                  {{ curso.ano }}
                </td>

              </tr>


              <!-- SI NO HAY RESULTADOS -->

              <tr v-if="cursosFiltrados.length === 0">

                <td
                  colspan="2"
                  class="empty"
                >

                  No se encontraron cursos.

                </td>

              </tr>

            </tbody>

          </table>

        </div>

      </section>

      <section v-else class="courses-card course-detail-card">
        <h2>Estudiantes de {{ etiquetaCurso(cursoAbierto.id) }}</h2>
        <p v-if="cargandoAlumnos" class="no-students">Cargando estudiantes...</p>
        <p v-else-if="errorCargaAlumnos" class="no-students">No se pudo cargar la lista de estudiantes.</p>
        <p v-else-if="!alumnosPorCurso[cursoAbierto.id]?.length" class="no-students">
          Todavía no hay estudiantes en este curso.
        </p>
        <ul v-else class="student-list">
          <li v-for="alumno in alumnosPorCurso[cursoAbierto.id]" :key="alumno.id">
            <span class="student-details">
              <strong>{{ [alumno.nombre, alumno.apellido].filter(Boolean).join(" ") }}</strong>
              <small v-if="puedeAdministrarAlumnos && (alumno.correo || alumno.telefono)" class="student-contact">
                {{ [alumno.correo, alumno.telefono].filter(Boolean).join(" · ") }}
              </small>
              <details
                v-if="!cargandoAsistencias[cursoAbierto.id] && !errorAsistencias[cursoAbierto.id]"
                class="attendance-details"
              >
                <summary>
                  Asistencia ({{ asistenciaPorCurso[cursoAbierto.id]?.[alumno.id]?.length || 0 }})
                </summary>
                <p
                  v-if="!asistenciaPorCurso[cursoAbierto.id]?.[alumno.id]?.length"
                  class="attendance-empty"
                >
                  No hay registros de asistencia.
                </p>
                <ul v-else class="attendance-list">
                  <li
                    v-for="registro in asistenciaPorCurso[cursoAbierto.id][alumno.id]"
                    :key="registro.id"
                  >
                    <span>{{ formatearFechaAsistencia(registro.fecha) }} · {{ registro.hora }} · {{ registro.materia }}</span>
                    <strong :class="`attendance-${registro.estado}`">{{ etiquetaAsistencia(registro.estado) }}</strong>
                  </li>
                </ul>
              </details>
            </span>
            <button
              v-if="puedeAdministrarAlumnos"
              type="button"
              class="remove-student"
              :disabled="eliminandoAlumno[alumno.id]"
              @click="eliminarAlumno(alumno)"
            >
              {{ eliminandoAlumno[alumno.id] ? "Eliminando..." : "Eliminar" }}
            </button>
          </li>
        </ul>

        <p v-if="cargandoAsistencias[cursoAbierto.id]" class="no-students">
          Cargando asistencias...
        </p>
        <p v-else-if="errorAsistencias[cursoAbierto.id]" class="courses-error" role="alert">
          {{ errorAsistencias[cursoAbierto.id] }}
        </p>

        <form
          v-if="puedeAdministrarAlumnos && !errorCargaAlumnos"
          class="student-form"
          @submit.prevent="agregarAlumno(cursoAbierto)"
        >
          <label>
            Nombre
            <input
              v-model="nuevoAlumnoPorCurso[cursoAbierto.id].nombre"
              type="text"
              :aria-label="`Nombre del estudiante para ${cursoAbierto.nombre}`"
              placeholder="Nombre"
              maxlength="100"
              pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]+"
              title="Solo podés ingresar letras y espacios"
              required
              @input="sanitizarNombreEstudiante(cursoAbierto.id, 'nombre', $event)"
            >
          </label>
          <label>
            Apellido
            <input
              v-model="nuevoAlumnoPorCurso[cursoAbierto.id].apellido"
              type="text"
              :aria-label="`Apellido del estudiante para ${cursoAbierto.nombre}`"
              placeholder="Apellido"
              maxlength="100"
              pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]+"
              title="Solo podés ingresar letras y espacios"
              required
              @input="sanitizarNombreEstudiante(cursoAbierto.id, 'apellido', $event)"
            >
          </label>
          <label>
            Correo electrónico
            <input
              v-model="nuevoAlumnoPorCurso[cursoAbierto.id].correo"
              type="email"
              :aria-label="`Correo del estudiante para ${cursoAbierto.nombre}`"
              pattern="[A-Za-z0-9._%+-]+@escuelasproa\.edu\.ar"
              maxlength="254"
              required
              @input="mensajeError = ''"
            >
          </label>
          <label class="phone-field">
            Teléfono
            <span class="phone-input">
              <span aria-hidden="true">+54</span>
              <input
                v-model="nuevoAlumnoPorCurso[cursoAbierto.id].telefono"
                type="text"
                inputmode="numeric"
                pattern="[0-9]{10}"
                minlength="10"
                maxlength="10"
                :aria-label="`Teléfono argentino de 10 dígitos para ${cursoAbierto.nombre}`"
                required
                @input="sanitizarTelefono(cursoAbierto.id)"
              >
            </span>
          </label>
          <button type="submit" :disabled="guardandoAlumnoPorCurso[cursoAbierto.id]">
            {{ guardandoAlumnoPorCurso[cursoAbierto.id] ? "Guardando..." : "Agregar estudiante" }}
          </button>
        </form>
      </section>


      <!-- =========================================
           FOOTER
      ========================================== -->

      <footer class="footer">

        <p class="contact-title">
          Comunicate con nosotros
        </p>


        <div class="contact-info">

          <span>
            <svg class="contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M6.6 3.5h3l1.5 4-2 1.6a15 15 0 0 0 5.8 5.8l1.6-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7 2 2 0 0 1 6.6 3.5Z" />
            </svg>
            +54 9 3548 32-0643
          </span>

          <span>
            <svg class="contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m4 7 8 6 8-6" />
            </svg>
            jfqmw@esc.edu.ar
          </span>

        </div>


        <p class="copyright">
          © 2026 Tutorías ProA · Sistema de tutorías
        </p>

      </footer>

    </main>

  </div>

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
  name: "Cursos",

  data() {
    return {
      cursoSeleccionado: "Todos",
      anoSeleccionado: "Todos",
      cursos: [],
      cursoAbierto: null,
      usuario: leerUsuarioActual(),
      alumnosPorCurso: {},
      asistenciaPorCurso: {},
      cargandoAsistencias: {},
      errorAsistencias: {},
      nuevoAlumnoPorCurso: {},
      guardandoAlumnoPorCurso: {},
      eliminandoAlumno: {},
      mensajeError: "",
      cargandoAlumnos: true,
      errorCargaAlumnos: false
    }
  },

  created() {
    this.cargarDatos()
  },

  computed: {
    puedeAdministrarAlumnos() {
      return ROLES_ADMINISTRATIVOS.includes(this.usuario?.rol)
    },

    cursosFiltrados() {
      return this.cursos.filter(curso => {
        const coincideCurso =
          this.cursoSeleccionado === "Todos" ||
          curso.nombre.toLowerCase() === this.cursoSeleccionado.toLowerCase()
        const coincideAno =
          this.anoSeleccionado === "Todos" ||
          curso.ano === this.anoSeleccionado

        return coincideCurso && coincideAno
      })
    }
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

    async cargarDatos() {
      this.mensajeError = ""
      this.errorCargaAlumnos = false

      try {
        const datos = await solicitarApi("/cursos")
        this.cursos = datos.cursos
        await this.cargarAlumnos()
      } catch (error) {
        this.errorCargaAlumnos = true
        this.cargandoAlumnos = false
        this.mensajeError = error.message || "No se pudieron cargar los cursos."
      }
    },

    async cargarAlumnos() {
      this.cargandoAlumnos = true
      this.errorCargaAlumnos = false

      try {
        const datos = await solicitarApi("/cursos/alumnos")
        this.alumnosPorCurso = {
          ...Object.fromEntries(this.cursos.map(curso => [curso.id, []])),
          ...datos.alumnos
        }
      } catch (error) {
        this.errorCargaAlumnos = true
        this.mensajeError = error.message || "No se pudieron cargar los alumnos desde Supabase."
      } finally {
        this.cargandoAlumnos = false
      }
    },

    abrirCurso(curso) {
      if (!this.nuevoAlumnoPorCurso[curso.id]) {
        this.nuevoAlumnoPorCurso[curso.id] = {
          nombre: "",
          apellido: "",
          correo: "",
          telefono: ""
        }
      }
      this.cursoAbierto = curso
      this.mensajeError = ""
      this.cargarAsistencias(curso)
    },

    async cargarAsistencias(curso) {
      this.cargandoAsistencias[curso.id] = true
      this.errorAsistencias[curso.id] = ""
      try {
        const datos = await solicitarApi(`/cursos/${curso.id}/asistencias`)
        this.asistenciaPorCurso[curso.id] = datos.asistenciaPorAlumno
      } catch (error) {
        this.errorAsistencias[curso.id] = error.message || "No se pudieron cargar las asistencias del curso."
      } finally {
        this.cargandoAsistencias[curso.id] = false
      }
    },

    formatearFechaAsistencia(fecha) {
      const [ano, mes, dia] = fecha.split("-").map(Number)
      return new Date(ano, mes - 1, dia).toLocaleDateString("es-AR")
    },

    etiquetaAsistencia(estado) {
      return {
        pendiente: "Pendiente",
        presente: "Presente",
        ausente: "Ausente"
      }[estado] || estado
    },

    sanitizarTelefono(cursoId) {
      const alumno = this.nuevoAlumnoPorCurso[cursoId]
      alumno.telefono = alumno.telefono.replace(/\D/g, "").slice(0, 10)
      this.mensajeError = ""
    },

    sanitizarNombreEstudiante(cursoId, campo, evento) {
      const alumno = this.nuevoAlumnoPorCurso[cursoId]
      alumno[campo] = evento.target.value
        .replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü ]/g, "")
        .replace(/ {2,}/g, " ")
      evento.target.value = alumno[campo]
      this.mensajeError = ""
    },

    async agregarAlumno(curso) {
      if (!this.puedeAdministrarAlumnos) return

      const formulario = this.nuevoAlumnoPorCurso[curso.id]
      const nombre = (formulario?.nombre || "").trim()
      const apellido = (formulario?.apellido || "").trim()
      const correo = (formulario?.correo || "").trim().toLowerCase()
      const telefono = formulario?.telefono || ""
      if (!nombre || !apellido || !correo || !telefono) {
        this.mensajeError = "Completá nombre, apellido, correo electrónico y teléfono."
        return
      }
      if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?: [A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$/.test(nombre)) {
        this.mensajeError = "El nombre solo puede contener letras y espacios."
        return
      }
      if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?: [A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$/.test(apellido)) {
        this.mensajeError = "El apellido solo puede contener letras y espacios."
        return
      }
      if (!/^[a-zA-Z0-9._%+-]+@escuelasproa\.edu\.ar$/.test(correo)) {
        this.mensajeError = "El correo debe ser institucional y terminar en @escuelasproa.edu.ar."
        return
      }
      if (!/^\d{10}$/.test(telefono)) {
        this.mensajeError = "El teléfono debe tener exactamente 10 dígitos, además del prefijo +54."
        return
      }

      const listaActual = this.alumnosPorCurso[curso.id] || []
      const nombreCompleto = `${nombre} ${apellido}`.toLocaleLowerCase("es")
      if (listaActual.some(alumno =>
        `${alumno.nombre} ${alumno.apellido || ""}`.trim().toLocaleLowerCase("es") === nombreCompleto
      )) {
        this.mensajeError = "Ese alumno ya está agregado a este curso."
        return
      }

      this.guardandoAlumnoPorCurso[curso.id] = true
      this.mensajeError = ""
      try {
        const datos = await solicitarApi(`/cursos/${curso.id}/alumnos`, {
          method: "POST",
          body: JSON.stringify({ nombre, apellido, correo, telefono: `+54${telefono}` })
        })
        this.alumnosPorCurso[curso.id] = [...listaActual, datos.alumno]
        this.nuevoAlumnoPorCurso[curso.id] = { nombre: "", apellido: "", correo: "", telefono: "" }
      } catch (error) {
        this.mensajeError = error.message || "No se pudo guardar el alumno en Supabase."
      } finally {
        this.guardandoAlumnoPorCurso[curso.id] = false
      }
    },

    async eliminarAlumno(alumno) {
      if (!this.puedeAdministrarAlumnos || !this.cursoAbierto) return

      this.eliminandoAlumno[alumno.id] = true
      this.mensajeError = ""
      try {
        await solicitarApi(`/cursos/${this.cursoAbierto.id}/alumnos/${encodeURIComponent(alumno.id)}`, {
          method: "DELETE"
        })
        this.alumnosPorCurso[this.cursoAbierto.id] =
          this.alumnosPorCurso[this.cursoAbierto.id].filter(actual => actual.id !== alumno.id)
      } catch (error) {
        this.mensajeError = error.message || "No se pudo eliminar el estudiante de Supabase."
      } finally {
        this.eliminandoAlumno[alumno.id] = false
      }
    }
  }
}
</script>


<style scoped>

/* =========================================
   GENERAL
========================================= */

* {
  box-sizing: border-box;
}


.courses-page {

  min-height: 100vh;

  width: 100%;

  display: flex;

  background: #f4f7f9;

  font-family:
    Arial,
    Helvetica,
    sans-serif;

  color: #333;

}


/* =========================================
   BARRA LATERAL
========================================= */

.sidebar {

  width: 250px;

  min-width: 250px;

  height: 100vh;

  background: #ffffff;

  border-right: 1px solid #e1e4e8;

  padding: 30px 15px;

  display: flex;

  flex-direction: column;

}


.sidebar-header {

  display: flex;

  align-items: center;

  padding: 0 10px;

  margin-bottom: 25px;

}


.logo {

  width: 40px;

  height: 40px;

  border-radius: 8px;

  background: #5159d8;

  color: white;

  display: flex;

  align-items: center;

  justify-content: center;

  font-size: 20px;

  font-weight: bold;

}


.brand {

  display: flex;

  flex-direction: column;

  margin-left: 10px;

}


.brand-title {

  font-size: 16px;

  color: #333;

  font-weight: 500;

}


.brand-subtitle {

  margin-top: 3px;

  font-size: 13px;

  color: #888;

}


/* =========================================
   SEPARADOR
========================================= */

.separator {

  height: 1px;

  background: #e5e5e5;

  margin: 0 0 18px;

}


/* =========================================
   MENÚ
========================================= */

.menu {

  display: flex;

  flex-direction: column;

  gap: 5px;

}


.menu-item {

  min-height: 44px;

  padding: 0 14px;

  border-radius: 8px;

  display: flex;

  align-items: center;

  gap: 15px;

  color: #5f6470;

  text-decoration: none;

  font-size: 14px;

  transition: all 0.2s ease;

}


.menu-item:hover {

  background: #f1f3ff;

  color: #5159d8;

}


.menu-icon {

  width: 20px;

  min-width: 20px;

  display: flex;

  align-items: center;

  justify-content: center;

  font-size: 17px;

}

.menu-icon svg {
  width: 18px;
  height: 18px;
}


.menu-icon.plus {

  font-size: 24px;

}


/* =========================================
   ACTIVO
========================================= */

.menu-item.active {

  background: #e9eaff;

  color: #5159d8;

  font-weight: 500;

}


/* =========================================
   MENÚ INFERIOR
========================================= */

.bottom-menu {

  margin-top: auto;

  display: flex;

  flex-direction: column;

  gap: 5px;

}


/* =========================================
   CONTENIDO
========================================= */

.courses-content {

  flex: 1;

  min-height: 100vh;

  padding: 45px 50px 0;

  display: flex;

  flex-direction: column;

}


/* =========================================
   ENCABEZADO
========================================= */

.page-header {

  margin-bottom: 30px;

}


.page-header h1 {

  margin: 0 0 8px;

  font-size: 32px;

  font-weight: 500;

  letter-spacing: 2px;

  color: #333;

}


.page-header p {

  margin: 0;

  font-size: 14px;

  color: #888;

}

.courses-error {

  margin: -15px 0 20px;

  color: #b42318;

  font-size: 14px;

}

.back-button,
.remove-student {
  border: 0;
  border-radius: 7px;
  padding: 9px 13px;
  background: #5159d8;
  color: #fff;
  cursor: pointer;
}

.back-button:hover {
  background: #4149c4;
}

.course-detail-card {
  padding: 24px;
}

.course-detail-card h2 {
  margin: 0 0 18px;
  color: #333;
}

.course-detail-card .student-list {
  max-width: 620px;
}

.course-detail-card .student-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
}

.remove-student {
  background: #b42318;
}

.remove-student:disabled,
.student-form button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.courses-card td select {
  max-width: 220px;
  padding: 8px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
}

/* =========================================
   FILTROS
========================================= */

.filters-card {

  background: #ffffff;

  border: 1px solid #e1e1e1;

  border-radius: 12px;

  padding: 22px 25px;

  margin-bottom: 20px;

  display: flex;

  gap: 30px;

  box-shadow:
    0 4px 15px
    rgba(0, 0, 0, 0.03);

}


.filter {

  display: flex;

  flex-direction: column;

  gap: 7px;

  min-width: 180px;

}


.filter label {

  font-size: 13px;

  color: #555;

  font-weight: 500;

}


.filter select {

  height: 38px;

  padding: 0 12px;

  border: 1px solid #d6d9df;

  border-radius: 7px;

  background: white;

  color: #555;

  outline: none;

  cursor: pointer;

}


.filter select:focus {

  border-color: #5159d8;

}


/* =========================================
   TABLA
========================================= */

.courses-card {

  width: 100%;

  background: white;

  border: 1px solid #e1e1e1;

  border-radius: 12px;

  overflow: hidden;

  box-shadow:
    0 4px 15px
    rgba(0, 0, 0, 0.03);

}


.table-container {

  width: 100%;

  overflow-x: auto;

}


table {

  width: 100%;

  border-collapse: collapse;

  min-width: 520px;

}


thead {

  background: #f7f8fb;

}


th {

  padding: 16px 20px;

  text-align: left;

  font-size: 12px;

  font-weight: 600;

  color: #707783;

  text-transform: uppercase;

  border-bottom: 1px solid #e5e7eb;

}


td {

  padding: 17px 20px;

  font-size: 13px;

  color: #666;

  border-bottom: 1px solid #eeeeee;

}


tbody tr:last-child td {

  border-bottom: none;

}


tbody tr:hover {

  background: #fafbff;

}


/* =========================================
   NOMBRE DEL CURSO
========================================= */

.course-open-button {

  display: flex;

  align-items: center;

  gap: 12px;

  padding: 0;
  border: 0;
  background: transparent;
  color: #444;
  font: inherit;
  font-weight: 500;
  text-align: left;
  cursor: pointer;

}

.course-open-button:hover {
  color: #5159d8;
}

.course-open-button:focus-visible {
  outline: 2px solid #5159d8;
  outline-offset: 4px;
  border-radius: 4px;
}


.course-icon {

  width: 34px;

  height: 34px;

  border-radius: 7px;

  background: #eef0ff;

  display: flex;

  align-items: center;

  justify-content: center;

  font-size: 16px;

}

.course-icon svg {
  width: 22px;
  height: 22px;
}


/* =========================================
   CONTACTO
========================================= */

.students-cell {

  min-width: 260px;

}

.student-list {

  margin: 0 0 10px;

  padding-left: 18px;

}

.student-details {
  display: grid;
  gap: 3px;
}

.attendance-details {
  margin-top: 8px;
}

.attendance-details summary {
  color: #5159d8;
  cursor: pointer;
  font-size: 13px;
}

.attendance-empty {
  margin: 8px 0 0;
  color: #777;
  font-size: 12px;
}

.attendance-list {
  display: grid;
  gap: 7px;
  max-height: 180px;
  overflow-y: auto;
  margin: 8px 0 0;
  padding: 8px 0 0;
  list-style: none;
}

.attendance-list li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
}

.attendance-presente {
  color: #18794e;
}

.attendance-ausente {
  color: #b42318;
}

.attendance-pendiente {
  color: #8a6700;
}

.student-contact {
  color: #777;
  font-size: 12px;
}

.no-students {

  display: inline-block;

  margin-bottom: 10px;

  color: #888;

}

.student-form {

  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  align-items: end;
  gap: 12px;

}

.student-form label {
  display: grid;
  gap: 6px;
  font-size: 13px;
}

.student-form input {

  width: 100%;
  min-width: 0;

  height: 36px;

  padding: 0 10px;

  border: 1px solid #d6d9df;

  border-radius: 7px;

}

.phone-input {
  display: flex;
  align-items: center;
  height: 36px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  overflow: hidden;
}

.phone-input > span {
  padding: 0 10px;
  color: #555;
}

.phone-input input {
  border: 0;
  border-left: 1px solid #d6d9df;
  border-radius: 0;
}

.student-form button {

  min-height: 36px;
  padding: 0 12px;

  border: 0;

  border-radius: 7px;

  background: #5159d8;

  color: white;

  cursor: pointer;

}

.student-form button:hover {

  background: #4149c4;

}


/* =========================================
   SIN RESULTADOS
========================================= */

.empty {

  text-align: center;

  padding: 40px;

  color: #999;

}


/* =========================================
   FOOTER
========================================= */

.footer {

  margin-top: auto;

  border-top: 1px solid #dcdcdc;

  padding: 25px 0 20px;

  text-align: center;

}


.contact-title {

  margin: 0 0 15px;

  color: #777;

  font-size: 15px;

}


.contact-info {

  display: flex;

  justify-content: center;

  align-items: center;

  gap: 40px;

  color: #888;

  font-size: 13px;

}

.contact-info span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.contact-info .contact-icon {
  width: 16px;
  height: 16px;
}


.copyright {

  margin: 15px 0 0;

  color: #aaa;

  font-size: 12px;

}


/* =========================================
   TABLET
========================================= */

@media (max-width: 800px) {

  .sidebar {

    width: 210px;

    min-width: 210px;

  }


  .courses-content {

    padding: 35px 25px 0;

  }


  .filters-card {

    gap: 15px;

  }

}


/* =========================================
   CELULAR
========================================= */

@media (max-width: 600px) {

  .courses-page {

    flex-direction: column;

  }


  .sidebar {

    width: 100%;

    min-width: 100%;

    height: auto;

    min-height: auto;

    padding: 15px;

    border-right: none;

    border-bottom: 1px solid #e1e4e8;

  }


  .sidebar-header {

    margin-bottom: 15px;

  }


  .menu {

    flex-direction: row;

    overflow-x: auto;

  }


  .menu-item {

    min-width: max-content;

    padding: 10px 13px;

  }


  .bottom-menu {

    margin-top: 10px;

    flex-direction: row;

    overflow-x: auto;

  }


  .courses-content {

    padding: 25px 15px 0;

  }


  .page-header h1 {

    font-size: 27px;

  }


  .filters-card {

    flex-direction: column;

    gap: 15px;

  }


  .filter {

    width: 100%;

  }


  .contact-info {

    flex-direction: column;

    gap: 10px;

  }

}

</style>