<template>
  <main class="teachers-page">
    <header class="page-header">
      <div>
        <h1>Equipo de gestión y profesores</h1>
        <p>Administrá las cuentas, los roles y las asignaciones docentes.</p>
      </div>
      <div class="header-actions">
        <router-link to="/home" class="back-link">Inicio</router-link>
        <router-link to="/horarios" class="back-link">Horarios</router-link>
        <router-link to="/cursos" class="back-link">Cursos</router-link>
      </div>
    </header>

    <p v-if="mensajeError" class="message error" role="alert">{{ mensajeError }}</p>
    <p v-if="mensajeExito" class="message success" role="status">{{ mensajeExito }}</p>

    <section v-if="esEquipoGestion" class="create-card">
      <h2>Crear cuenta</h2>
      <form class="create-form" @submit.prevent="crearProfesor">
        <label>
          Nombre
          <input
            v-model="nuevoNombre"
            type="text"
            maxlength="100"
            pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]+"
            title="Solo podés ingresar letras y espacios"
            @input="soloLetras('nuevoNombre', $event)"
            required
          >
        </label>
        <label>
          Apellido
          <input
            v-model="nuevoApellido"
            type="text"
            maxlength="100"
            pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]+"
            title="Solo podés ingresar letras y espacios"
            @input="soloLetras('nuevoApellido', $event)"
            required
          >
        </label>
        <label>
          Correo institucional
          <input
            v-model="nuevoEmail"
            type="email"
            placeholder="Correo institucional del profesor"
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
        <label>
          Rol
          <select v-model="nuevoRol" required>
            <option v-for="rol in rolesDisponibles" :key="rol" :value="rol">{{ etiquetaRol(rol) }}</option>
          </select>
        </label>
        <button type="submit" :disabled="creandoProfesor">
          {{ creandoProfesor ? "Creando..." : "Crear cuenta" }}
        </button>
      </form>
    </section>

    <section v-if="esEquipoGestion" class="create-card subject-catalog-card">
      <h2>Materias</h2>
      <p class="hint">Creá materias y marcá en qué cursos se dictan. Una materia puede estar en varios años.</p>
      <form class="subject-create-form" @submit.prevent="crearMateria">
        <label>
          Nombre de la materia
          <input v-model="nuevaMateriaNombre" type="text" maxlength="100" required>
        </label>
        <fieldset class="course-checkboxes">
          <legend>Cursos</legend>
          <label v-for="curso in cursos" :key="curso">
            <input v-model="cursosNuevaMateria" type="checkbox" :value="curso">
            <span>{{ etiquetaCurso(curso) }}</span>
          </label>
        </fieldset>
        <button type="submit" :disabled="creandoMateria">
          {{ creandoMateria ? "Creando..." : "Crear materia" }}
        </button>
      </form>

      <p v-if="cargandoMaterias" class="hint">Cargando materias...</p>
      <p v-else-if="materias.length === 0" class="hint">Todavía no hay materias cargadas.</p>
      <div v-else class="subject-catalog-list">
        <article v-for="materia in materias" :key="materia.id" class="subject-catalog-item">
          <strong>{{ materia.nombre }}</strong>
          <div class="course-checkboxes">
            <label v-for="curso in cursos" :key="curso">
              <input
                type="checkbox"
                :checked="materia.cursos.includes(curso)"
                :disabled="guardandoMateria[materia.id]"
                @change="cambiarCursosMateria(materia, curso, $event)"
              >
              <span>{{ etiquetaCurso(curso) }}</span>
            </label>
          </div>
        </article>
      </div>
    </section>

    <section v-if="esEquipoGestion" class="requests-section">
      <h2>Solicitudes de registro</h2>
      <p v-if="cargandoSolicitudes" class="hint">Cargando solicitudes...</p>
      <p v-else-if="solicitudes.length === 0" class="hint">No hay solicitudes pendientes.</p>
      <article v-for="solicitud in solicitudes" :key="solicitud.email" class="request-card">
        <div class="request-details">
          <strong>{{ [solicitud.nombre, solicitud.apellido].filter(Boolean).join(" ") || "Nombre no indicado" }}</strong>
          <span>{{ solicitud.email }}</span>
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
    <p v-else-if="!esEquipoGestion" class="empty-state">
      Solo el Equipo de Gestión puede administrar cuentas.
    </p>
    <p v-else-if="usuarios.length === 0" class="empty-state">
      Todavía no hay cuentas registradas.
    </p>

    <section v-else class="teachers-list">
      <article v-for="profesor in usuariosOrdenados" :key="profesor.email" class="teacher-card">
        <header class="teacher-header">
          <div>
            <h2>{{ [profesor.nombre, profesor.apellido].filter(Boolean).join(" ") || "Nombre no configurado" }}</h2>
            <p>{{ profesor.email }}</p>
          </div>
          <button
            type="button"
            class="delete-button"
            :disabled="eliminando[profesor.email]"
            @click="eliminarUsuario(profesor)"
          >
            {{ eliminando[profesor.email] ? "Eliminando..." : "Eliminar cuenta" }}
          </button>
        </header>

        <div class="account-form">
          <label>
            Nombre
            <input v-model="profesor.nombre" type="text" maxlength="100" required>
          </label>
          <label>
            Apellido
            <input v-model="profesor.apellido" type="text" maxlength="100" required>
          </label>
          <label>
            Rol
            <select v-model="profesor.rol">
              <option v-for="rol in rolesDisponibles" :key="rol" :value="rol">{{ etiquetaRol(rol) }}</option>
            </select>
          </label>
          <button
            type="button"
            class="save-button"
            :disabled="guardandoCuenta[profesor.email]"
            @click="guardarCuenta(profesor)"
          >
            {{ guardandoCuenta[profesor.email] ? "Guardando..." : "Guardar cuenta" }}
          </button>
        </div>

        <template v-if="profesor.rol === 'profesor'">
        <fieldset>
          <legend>Materias asignadas por curso</legend>
          <p class="hint">Marcá las materias que puede dar en cada curso. Los cambios se guardan automáticamente.</p>
          <div class="assignment-filters">
            <label>
              Curso
              <select v-model="profesor.filtroCurso" @change="alCambiarCursoFiltro(profesor)">
                <option value="">Todos los cursos</option>
                <option v-for="curso in cursos" :key="curso" :value="curso">
                  {{ etiquetaCurso(curso) }}
                </option>
              </select>
            </label>
            <label>
              Materia
              <select v-model="profesor.filtroMateria">
                <option value="">Todas las materias</option>
                <option v-for="materia in materiasDisponiblesProfesor(profesor)" :key="materia" :value="materia">
                  {{ materia }}
                </option>
              </select>
            </label>
            <button
              v-if="profesor.filtroCurso || profesor.filtroMateria"
              type="button"
              class="clear-assignment-filters"
              @click="limpiarFiltrosAsignacion(profesor)"
            >
              Limpiar filtros
            </button>
          </div>
          <div v-for="curso in cursosFiltradosProfesor(profesor)" :key="curso" class="course-subjects">
            <h3>{{ etiquetaCurso(curso) }}</h3>
            <div v-if="materiasFiltradasDelCurso(profesor, curso).length" class="subject-options">
              <label
                v-for="opcion in materiasFiltradasDelCurso(profesor, curso)"
                :key="opcion.materia.toLocaleLowerCase('es')"
                class="subject-option"
              >
                <input
                  type="checkbox"
                  :checked="tieneAsignacion(profesor, curso, opcion.materia)"
                  :disabled="guardandoAsignaciones[profesor.email]"
                  @change="cambiarAsignacion(profesor, curso, opcion.materia, $event)"
                >
                <span>
                  {{ opcion.materia }}
                  <small v-if="!opcion.tieneCatalogo"> (sin catálogo)</small>
                  <small v-else-if="!opcion.tieneHorario"> (sin horario configurado)</small>
                </span>
              </label>
            </div>
            <p v-else class="hint">No hay materias configuradas para este curso.</p>
          </div>
        </fieldset>
        </template>
      </article>
    </section>
  </main>
</template>

<script>
import { solicitarApi } from "./api.js"
const ROLES_ADMINISTRATIVOS = ["director", "preceptor", "coordinador", "secretario"]
const ROLES_DISPONIBLES = [...ROLES_ADMINISTRATIVOS, "profesor"]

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
      usuarios: [],
      cuentaRecienteEmail: "",
      cursos: [],
      horarios: [],
      materias: [],
      solicitudes: [],
      nuevoEmail: "",
      nuevoNombre: "",
      nuevoApellido: "",
      nuevaContrasena: "",
      nuevoRol: "profesor",
      nuevaMateriaNombre: "",
      cursosNuevaMateria: [],
      guardandoAsignaciones: {},
      guardandoMateria: {},
      guardandoCuenta: {},
      eliminando: {},
      creandoProfesor: false,
      creandoMateria: false,
      cargando: true,
      cargandoMaterias: true,
      cargandoSolicitudes: true,
      solicitudEnProceso: {},
      mensajeError: "",
      mensajeExito: ""
    }
  },

  computed: {
    esEquipoGestion() {
      return ROLES_ADMINISTRATIVOS.includes(this.usuario?.rol)
    },

    rolesDisponibles() {
      return ROLES_DISPONIBLES
    },

    usuariosOrdenados() {
      if (!this.cuentaRecienteEmail) return this.usuarios

      const reciente = this.usuarios.find(
        usuario => usuario.email.toLocaleLowerCase("es") === this.cuentaRecienteEmail.toLocaleLowerCase("es")
      )
      if (!reciente) return this.usuarios

      return [
        reciente,
        ...this.usuarios.filter(usuario => usuario.email !== reciente.email)
      ]
    }
  },

  created() {
    if (this.esEquipoGestion) {
      this.cargarProfesores()
      this.cargarSolicitudes()
    } else {
      this.cargando = false
      this.cargandoSolicitudes = false
    }
  },

  methods: {
    soloLetras(campo, evento) {
      const limpio = evento.target.value
        .replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü ]/g, "")
        .replace(/ {2,}/g, " ")
      this[campo] = limpio
      evento.target.value = limpio
    },

    nombreValido(texto) {
      return /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?: [A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$/.test(texto.trim())
    },

    alCambiarCursoFiltro(profesor) {
      profesor.filtroMateria = ""
    },

    limpiarFiltrosAsignacion(profesor) {
      profesor.filtroCurso = ""
      profesor.filtroMateria = ""
    },

    cursosFiltradosProfesor(profesor) {
      return profesor.filtroCurso
        ? this.cursos.filter(curso => curso === profesor.filtroCurso)
        : this.cursos
    },

    materiasDisponiblesProfesor(profesor) {
      const cursosFiltrados = this.cursosFiltradosProfesor(profesor)
      return [...new Set(cursosFiltrados
        .flatMap(curso => this.materiasDelCurso(profesor, curso).map(opcion => opcion.materia)))]
        .sort((a, b) => a.localeCompare(b, "es"))
    },

    materiasFiltradasDelCurso(profesor, cursoId) {
      const materias = this.materiasDelCurso(profesor, cursoId)
      return profesor.filtroMateria
        ? materias.filter(opcion =>
          opcion.materia.toLocaleLowerCase("es") === profesor.filtroMateria.toLocaleLowerCase("es")
        )
        : materias
    },

    async cargarProfesores() {
      this.cargando = true
      this.mensajeError = ""
      try {
        const [cuentas, datosProfesores, datosHorarios, datosMaterias] = await Promise.all([
          solicitarApi("/usuarios"),
          solicitarApi("/profesores"),
          solicitarApi("/horarios"),
          solicitarApi("/materias")
        ])
        this.usuarios = cuentas.usuarios.map(cuenta => ({
          ...cuenta,
          asignacionesDocentes: Array.isArray(cuenta.asignacionesDocentes) ? cuenta.asignacionesDocentes : [],
          cursosAsignados: Array.isArray(cuenta.cursosAsignados) ? cuenta.cursosAsignados : [],
          materiasAsignadas: Array.isArray(cuenta.materiasAsignadas) ? cuenta.materiasAsignadas : [],
          filtroCurso: "",
          filtroMateria: ""
        }))
        this.cursos = datosProfesores.cursos
        this.horarios = datosHorarios.horarios
        this.materias = datosMaterias.materias
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron cargar los profesores."
      } finally {
        this.cargando = false
        this.cargandoMaterias = false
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

    etiquetaCurso(cursoId) {
      return {
        "1ro": "1er año",
        "2do": "2do año",
        "3ro": "3er año",
        "4to": "4to año",
        "5to": "5to año"
      }[cursoId] || cursoId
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
        if (aprobar) await this.cargarProfesores()
        this.mensajeExito = datos.mensaje
      } catch (error) {
        this.mensajeError = error.message || "No se pudo resolver la solicitud de registro."
      } finally {
        this.solicitudEnProceso[solicitud.email] = false
      }
    },

    async crearProfesor() {
      if (!this.nombreValido(this.nuevoNombre) || !this.nombreValido(this.nuevoApellido)) {
        this.mensajeError = "El nombre y el apellido solo pueden contener letras y espacios."
        return
      }

      this.creandoProfesor = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi("/usuarios", {
          method: "POST",
          body: JSON.stringify({
            email: this.nuevoEmail,
            nombre: this.nuevoNombre,
            apellido: this.nuevoApellido,
            password: this.nuevaContrasena,
            rol: this.nuevoRol
          })
        })
        const cuentaCreada = {
          ...datos.usuario,
          asignacionesDocentes: Array.isArray(datos.usuario.asignacionesDocentes)
            ? datos.usuario.asignacionesDocentes
            : [],
          cursosAsignados: Array.isArray(datos.usuario.cursosAsignados)
            ? datos.usuario.cursosAsignados
            : [],
          materiasAsignadas: Array.isArray(datos.usuario.materiasAsignadas)
            ? datos.usuario.materiasAsignadas
            : [],
          filtroCurso: "",
          filtroMateria: ""
        }
        this.usuarios = [
          cuentaCreada,
          ...this.usuarios.filter(usuario => usuario.email !== cuentaCreada.email)
        ]
        this.cuentaRecienteEmail = cuentaCreada.email
        this.nuevoEmail = ""
        this.nuevoNombre = ""
        this.nuevoApellido = ""
        this.nuevaContrasena = ""
        this.nuevoRol = "profesor"
        this.mensajeExito = "La cuenta se creó correctamente."
      } catch (error) {
        this.mensajeError = error.message || "No se pudo crear la cuenta."
      } finally {
        this.creandoProfesor = false
      }
    },

    async crearMateria() {
      const nombre = this.nuevaMateriaNombre.trim()
      if (this.cursosNuevaMateria.length === 0) {
        this.mensajeError = "Marcá al menos un curso para la materia."
        return
      }
      this.creandoMateria = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi("/materias", {
          method: "POST",
          body: JSON.stringify({ nombre, cursos: this.cursosNuevaMateria })
        })
        this.materias = [...this.materias, datos.materia]
          .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        this.nuevaMateriaNombre = ""
        this.cursosNuevaMateria = []
        this.mensajeExito = "La materia se creó correctamente."
      } catch (error) {
        this.mensajeError = error.message || "No se pudo crear la materia."
      } finally {
        this.creandoMateria = false
      }
    },

    async cambiarCursosMateria(materia, curso, evento) {
      if (this.guardandoMateria[materia.id]) return
      const cursosAnteriores = [...materia.cursos]
      const cursos = evento.target.checked
        ? [...cursosAnteriores, curso]
        : cursosAnteriores.filter(actual => actual !== curso)
      if (cursos.length === 0) {
        evento.target.checked = true
        this.mensajeError = "Cada materia debe estar asignada a por lo menos un curso."
        return
      }

      materia.cursos = cursos
      this.guardandoMateria[materia.id] = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi(`/materias/${encodeURIComponent(materia.id)}`, {
          method: "PUT",
          body: JSON.stringify({ cursos })
        })
        Object.assign(materia, datos.materia)
        this.mensajeExito = "Los cursos de la materia se actualizaron correctamente."
      } catch (error) {
        materia.cursos = cursosAnteriores
        evento.target.checked = cursosAnteriores.includes(curso)
        this.mensajeError = error.message || "No se pudieron actualizar los cursos de la materia."
      } finally {
        this.guardandoMateria[materia.id] = false
      }
    },

    async guardarCuenta(cuenta) {
      this.guardandoCuenta[cuenta.email] = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi(`/usuarios/${encodeURIComponent(cuenta.email)}`, {
          method: "PATCH",
          body: JSON.stringify({
            nombre: cuenta.nombre,
            apellido: cuenta.apellido,
            rol: cuenta.rol
          })
        })
        const cambioRolPropio = cuenta.email === this.usuario?.email && cuenta.rol !== datos.usuario.rol
        Object.assign(cuenta, datos.usuario)
        if (cuenta.email === this.usuario?.email && !cambioRolPropio) {
          this.usuario = { ...this.usuario, nombre: datos.usuario.nombre, apellido: datos.usuario.apellido, rol: datos.usuario.rol }
          localStorage.setItem("usuario", JSON.stringify(this.usuario))
        }
        this.mensajeExito = "Los datos y el rol de la cuenta se guardaron correctamente."
        if (cambioRolPropio) {
          localStorage.removeItem("usuario")
          localStorage.removeItem("sessionToken")
          await this.$router.replace({ name: "Login" })
        }
      } catch (error) {
        this.mensajeError = error.message || "No se pudo actualizar la cuenta."
      } finally {
        this.guardandoCuenta[cuenta.email] = false
      }
    },

    async eliminarUsuario(profesor) {
      this.eliminando[profesor.email] = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        await solicitarApi(`/usuarios/${encodeURIComponent(profesor.email)}`, { method: "DELETE" })
        this.usuarios = this.usuarios.filter(actual => actual.email !== profesor.email)
        this.mensajeExito = "La cuenta se eliminó correctamente."
      } catch (error) {
        this.mensajeError = error.message || "No se pudo eliminar la cuenta."
      } finally {
        this.eliminando[profesor.email] = false
      }
    },

    materiasDelCurso(profesor, cursoId) {
      const opciones = new Map()
      this.materias
        .filter(materia => materia.cursos.includes(cursoId))
        .forEach(materia => {
          const clave = materia.nombre.toLocaleLowerCase("es")
          opciones.set(clave, {
            materia: materia.nombre,
            tieneCatalogo: true,
            tieneHorario: this.horarios.some(horario =>
              horario.cursoId === cursoId &&
              horario.materia.toLocaleLowerCase("es") === clave
            )
          })
        })
      this.horarios
        .filter(horario => horario.cursoId === cursoId)
        .forEach(horario => {
          const clave = horario.materia.toLocaleLowerCase("es")
          if (!opciones.has(clave)) {
            opciones.set(clave, { materia: horario.materia, tieneCatalogo: false, tieneHorario: true })
          }
        })
      profesor.asignacionesDocentes
        .filter(asignacion => asignacion.cursoId === cursoId)
        .forEach(asignacion => {
          const clave = asignacion.materia.toLocaleLowerCase("es")
          if (!opciones.has(clave)) {
            opciones.set(clave, { materia: asignacion.materia, tieneCatalogo: false, tieneHorario: false })
          }
        })
      return [...opciones.values()].sort((a, b) => a.materia.localeCompare(b.materia, "es"))
    },

    tieneAsignacion(profesor, cursoId, materia) {
      return profesor.asignacionesDocentes.some(asignacion =>
        asignacion.cursoId === cursoId &&
        asignacion.materia.toLocaleLowerCase("es") === materia.toLocaleLowerCase("es")
      )
    },

    async cambiarAsignacion(profesor, cursoId, materia, evento) {
      if (this.guardandoAsignaciones[profesor.email]) return
      const marcada = evento.target.checked
      const asignacionesAnteriores = profesor.asignacionesDocentes
      const restantes = profesor.asignacionesDocentes.filter(asignacion =>
        asignacion.cursoId !== cursoId ||
        asignacion.materia.toLocaleLowerCase("es") !== materia.toLocaleLowerCase("es")
      )
      const asignacionesDocentes = marcada
        ? [...restantes, { cursoId, materia }]
        : restantes
      profesor.asignacionesDocentes = asignacionesDocentes
      if (!await this.guardarAsignaciones(profesor, asignacionesDocentes)) {
        profesor.asignacionesDocentes = asignacionesAnteriores
        evento.target.checked = !marcada
      }
    },

    async guardarAsignaciones(profesor, asignacionesDocentes) {
      this.guardandoAsignaciones[profesor.email] = true
      this.mensajeError = ""
      this.mensajeExito = ""
      try {
        const datos = await solicitarApi(`/profesores/${encodeURIComponent(profesor.email)}/asignaciones`, {
          method: "PUT",
          body: JSON.stringify({
            asignacionesDocentes
          })
        })
        Object.assign(profesor, datos.profesor)
        this.mensajeExito = "Las asignaciones del profesor se guardaron correctamente."
        return true
      } catch (error) {
        this.mensajeError = error.message || "No se pudieron guardar las asignaciones del profesor."
        return false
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

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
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

.subject-create-form {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) 2fr auto;
  align-items: end;
  gap: 14px;
  margin-bottom: 20px;
}

.subject-create-form > label {
  display: grid;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
}

.subject-create-form input[type="text"] {
  min-width: 0;
  height: 40px;
  padding: 0 11px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  font: inherit;
}

.course-checkboxes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
}

.course-checkboxes label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.course-checkboxes input {
  accent-color: #18794e;
}

.subject-catalog-list {
  display: grid;
  gap: 12px;
}

.subject-catalog-item {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 1px solid #e1e4e8;
  border-radius: 8px;
}

.create-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  align-items: end;
  gap: 14px;
}

.create-form label {
  display: grid;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
}

.create-form input,
.create-form select,
.account-form input,
.account-form select,
.subject-form input,
.subject-form select {
  min-width: 0;
  height: 40px;
  padding: 0 11px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  font: inherit;
}

.account-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  align-items: end;
  gap: 12px;
  margin-bottom: 20px;
}

.account-form label {
  display: grid;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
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

.assignment-filters {
  display: grid;
  grid-template-columns: repeat(2, minmax(160px, 220px)) auto;
  align-items: end;
  gap: 12px;
  margin: 16px 0;
  padding: 14px;
  border: 1px solid #e1e4e8;
  border-radius: 10px;
  background: #f8fafc;
}

.assignment-filters label {
  display: grid;
  gap: 6px;
  color: #4b5563;
  font-size: 13px;
  font-weight: 600;
}

.assignment-filters select {
  width: 100%;
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
  background: white;
  color: #333;
  font: inherit;
}

.clear-assignment-filters {
  min-height: 38px;
  border: 1px solid #5159d8;
  background: transparent;
  color: #5159d8;
}

.course-subjects + .course-subjects {
  margin-top: 16px;
}

.course-subjects h3 {
  margin: 0 0 8px;
  font-size: 15px;
}

.subject-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.subject-option {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid #e1e4e8;
  border-radius: 8px;
  cursor: pointer;
}

.subject-option input {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: #18794e;
}

.subject-option small {
  color: #707783;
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

  .assignment-filters {
    grid-template-columns: 1fr;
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

  .account-form {
    grid-template-columns: 1fr;
  }

  .subject-create-form {
    grid-template-columns: 1fr;
  }

  .subject-options {
    align-items: stretch;
    flex-direction: column;
  }

  .subject-option {
    width: 100%;
  }
}
</style>
