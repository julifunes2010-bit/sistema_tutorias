<template>
  <div class="home">

    <!-- BARRA LATERAL -->
    <aside class="sidebar">

      <!-- Logo -->
      <div class="logo">
        <div class="logo-icon">T</div>
        <div>
          <h2>Tutorías</h2>
          <span>ProA</span>
        </div>
      </div>

      <!-- Menú -->
      <nav class="menu">

        <!-- Home -->
        <router-link to="/home" class="menu-item">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="m3 10 9-7 9 7" />
              <path d="M5 9v12h14V9M9 21v-7h6v7" />
            </svg>
          </span>
          <span>Inicio</span>
        </router-link>

        <router-link v-if="usuario?.rol === 'profesor'" to="/nueva-citacion" class="menu-item">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          </span>
          <span>Nueva citación</span>
        </router-link>

        <router-link v-if="usuario?.rol === 'profesor'" to="/horario-materias" class="menu-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h7" />
            </svg>
          </span>
          <span>Horario de materias</span>
        </router-link>

        <router-link to="/mis-citaciones" class="menu-item">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <rect x="5" y="4" width="14" height="17" rx="2" />
              <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
            </svg>
          </span>
          <span>{{ esEquipoGestion ? "Tutorías" : "Mis Tutorías" }}</span>
        </router-link>


        <router-link to="/cursos" class="menu-item">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
              <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h8" />
            </svg>
          </span>
          <span>Cursos</span>
        </router-link>

        <router-link v-if="esEquipoGestion" to="/profesores" class="menu-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5" />
            </svg>
          </span>
          <span>Cuentas y profesores</span>
        </router-link>

        <router-link v-if="esEquipoGestion" to="/horarios" class="menu-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          </span>
          <span>Horarios</span>
        </router-link>

        <router-link v-if="esEquipoGestion" to="/asistencias" class="menu-item">
          <span class="icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M9 11l2 2 4-4" />
              <rect x="4" y="3" width="16" height="18" rx="2" />
              <path d="M8 3v4h8V3" />
            </svg>
          </span>
          <span>Asistencias</span>
        </router-link>
        <router-link to="/setting" class="menu-item">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
              <circle cx="8" cy="6" r="2" fill="currentColor" />
              <circle cx="16" cy="12" r="2" fill="currentColor" />
              <circle cx="10" cy="18" r="2" fill="currentColor" />
            </svg>
          </span>
          <span>Configuración</span>
        </router-link>

      </nav>

    </aside>


    <!-- CONTENIDO DEL HOME -->
    <main class="main-content">

      <!-- ENCABEZADO -->
      <header class="header">

        <div>
          <h1>Inicio</h1>
          <p>Panel principal del sistema de tutorías</p>
        </div>

        <div class="user-area">
          <div class="user">
            <div class="avatar">
              <img v-if="perfil?.foto" :src="perfil.foto" alt="Foto de perfil">
              <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
            </div>

            <div>
              <strong>{{ perfil?.nombre || nombreCompleto }}</strong>
              <small>{{ etiquetaRol(usuario?.rol) }}</small>
            </div>
          </div>
          <button type="button" class="logout-button" :disabled="cerrandoSesion" @click="cerrarSesion">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" />
              <path d="M14 16l4-4-4-4M18 12H9" />
            </svg>
            {{ cerrandoSesion ? "Cerrando..." : "Cerrar sesión" }}
          </button>
        </div>

      </header>


      <!-- BIENVENIDA -->
      <section class="welcome">

        <div>
          <h2>¡Hola, {{ primerNombre }}!</h2>

          <p>
            Bienvenido al sistema de tutorías.
            {{ esEquipoGestion
              ? "Desde este panel podés gestionar cuentas, horarios, cursos y tutorías."
              : "Desde este panel podés consultar tus tutorías y los cursos asignados." }}
          </p>
        </div>

      </section>

      <section v-if="esEquipoGestion" class="dashboard-section">
        <h2>Resumen general</h2>
        <p v-if="cargandoResumen" class="dashboard-message">Cargando indicadores...</p>
        <p v-else-if="errorResumen" class="dashboard-message error-message" role="alert">{{ errorResumen }}</p>
        <div v-else class="summary-grid">
          <article class="summary-card"><span>Cursos</span><strong>{{ resumen.cursos }}</strong></article>
          <article class="summary-card"><span>Profesores</span><strong>{{ resumen.profesores }}</strong></article>
          <article class="summary-card"><span>Estudiantes</span><strong>{{ resumen.estudiantes }}</strong></article>
          <article class="summary-card"><span>Tutorías</span><strong>{{ resumen.tutorias }}</strong></article>
        </div>
      </section>

      <section v-if="usuario?.rol === 'profesor'" class="dashboard-section tutorias-pendientes">
        <h2>Tutorías pendientes de este mes</h2>
        <p v-if="cargandoTutorias" class="dashboard-message">Cargando tus tutorías...</p>
        <p v-else-if="errorTutorias" class="dashboard-message error-message" role="alert">
          {{ errorTutorias }}
        </p>
        <p v-else-if="!tutoriasPendientes.length" class="dashboard-message">
          No tenés tutorías pendientes para este mes.
        </p>
        <div v-else class="pending-tutoria-list">
          <router-link
            v-for="tutoria in tutoriasPendientes"
            :key="tutoria.id"
            :to="{ name: 'MisCitaciones', query: { tutoria: tutoria.id } }"
            class="pending-tutoria"
          >
            <span class="pending-tutoria-main">
              <strong>{{ tutoria.subject }}</strong>
              <small>{{ etiquetaCurso(tutoria.course_id) }}</small>
            </span>
            <span class="pending-tutoria-date">
              {{ formatearFechaTutoria(tutoria.scheduled_date) }} · {{ tutoria.scheduled_time.slice(0, 5) }}
            </span>
          </router-link>
        </div>
      </section>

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

function leerPerfilPersonalizado(email) {
  if (!email) return null

  try {
    const guardado = localStorage.getItem(`perfilPersonalizado:${email.toLowerCase()}`)
    if (!guardado) return null

    const perfil = JSON.parse(guardado)
    if (perfil.foto && !/^data:image\/(?:jpeg|png|webp);base64,/.test(perfil.foto)) {
      throw new Error("El formato de la foto de perfil no es válido.")
    }
    return perfil
  } catch (error) {
    console.error("No se pudo leer el perfil personalizado:", error)
    return null
  }
}

export default {

  name: "Home",

  data() {
    const usuario = leerUsuarioActual()
    return {
      usuario,
      perfil: leerPerfilPersonalizado(usuario?.email),
      cerrandoSesion: false,
      resumen: { cursos: 0, profesores: 0, estudiantes: 0, tutorias: 0 },
      cargandoResumen: false,
      errorResumen: "",
      tutorias: [],
      cargandoTutorias: false,
      errorTutorias: "",
      mesActual: new Date().toLocaleDateString("sv-SE").slice(0, 7)
    }
  },

  computed: {
    tutoriasPendientes() {
      const ahora = new Date()
      return this.tutorias
        .filter(tutoria => {
          if (!tutoria.scheduled_date.startsWith(`${this.mesActual}-`)) return false
          const [ano, mes, dia] = tutoria.scheduled_date.split("-").map(Number)
          const [hora, minuto] = tutoria.scheduled_time.split(":").map(Number)
          return new Date(ano, mes - 1, dia, hora, minuto) >= ahora
        })
        .sort((a, b) =>
          `${a.scheduled_date} ${a.scheduled_time}`.localeCompare(`${b.scheduled_date} ${b.scheduled_time}`)
        )
    },

    esEquipoGestion() {
      return ROLES_ADMINISTRATIVOS.includes(this.usuario?.rol)
    },

    nombreCompleto() {
      return [this.usuario?.nombre, this.usuario?.apellido].filter(Boolean).join(" ") || "Usuario"
    },

    primerNombre() {
      return this.perfil?.nombre || this.usuario?.nombre || "Usuario"
    }
  },

  created() {
    if (this.esEquipoGestion) this.cargarResumen()
    else if (this.usuario?.rol === "profesor") this.cargarTutorias()
  },

  methods: {
    async cargarTutorias() {
      this.cargandoTutorias = true
      this.errorTutorias = ""
      try {
        const datos = await solicitarApi("/tutorias")
        this.tutorias = datos.tutorias
      } catch (error) {
        this.errorTutorias = error.message || "No se pudieron cargar tus tutorías."
      } finally {
        this.cargandoTutorias = false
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

    formatearFechaTutoria(fecha) {
      const [ano, mes, dia] = fecha.split("-").map(Number)
      return new Date(ano, mes - 1, dia).toLocaleDateString("es-AR", {
        day: "numeric",
        month: "long"
      })
    },

    etiquetaRol(rol) {
      return {
        director: "Director",
        preceptor: "Preceptor",
        coordinador: "Coordinador",
        secretario: "Secretario",
        profesor: "Profesor"
      }[rol] || "Cuenta"
    },

    async cargarResumen() {
      this.cargandoResumen = true
      this.errorResumen = ""
      try {
        this.resumen = await solicitarApi("/dashboard/resumen")
      } catch (error) {
        this.errorResumen = error.message || "No se pudo cargar el resumen administrativo."
      } finally {
        this.cargandoResumen = false
      }
    },

    async cerrarSesion() {
      if (this.cerrandoSesion) return

      this.cerrandoSesion = true
      const sessionToken = localStorage.getItem("sessionToken")
      try {
        if (sessionToken) {
          await solicitarApi("/logout", { method: "POST" })
        }
      } catch (error) {
        console.error("No se pudo invalidar la sesión en el servidor:", error)
        window.alert("Se cerrará la sesión en este dispositivo, pero no se pudo invalidar en el servidor.")
      } finally {
        localStorage.removeItem("usuario")
        localStorage.removeItem("sessionToken")
        await this.$router.replace({ name: "Login" })
      }
    }
  }
}

</script>

<style scoped>

* {
  box-sizing: border-box;
}


/* =========================
   GENERAL
========================= */

.home {
  min-height: 100vh;
  display: flex;

  background: #f5f6fa;

  color: #252936;

  font-family:
    Arial,
    Helvetica,
    sans-serif;
}


/* =========================
   SIDEBAR
========================= */

.sidebar {
  width: 250px;
  min-height: 100vh;

  position: fixed;
  left: 0;
  top: 0;

  background: white;

  border-right: 1px solid #e5e7eb;

  padding: 20px 15px;
}


/* LOGO */

.logo {
  display: flex;
  align-items: center;

  gap: 10px;

  padding: 5px 10px 22px;

  border-bottom: 1px solid #eeeeee;
}

.logo-icon {
  width: 40px;
  height: 40px;

  display: flex;
  justify-content: center;
  align-items: center;

  background: #4f5bd5;

  color: white;

  border-radius: 9px;

  font-size: 20px;
  font-weight: bold;
}

.logo h2 {
  margin: 0;

  font-size: 17px;
}

.logo span {
  color: #777;

  font-size: 12px;
}


/* MENU */

.menu {
  margin-top: 20px;
}

.menu-item {
  height: 44px;

  display: flex;
  align-items: center;

  gap: 13px;

  padding: 0 13px;

  margin-bottom: 5px;

  border-radius: 8px;

  text-decoration: none;

  color: #555b67;

  font-size: 14px;

  transition: 0.2s;
}

.menu-item:hover {
  background: #f1f2f7;
}

.menu-item.active {
  background: #e9ebff;

  color: #4352c7;

  font-weight: bold;
}

.menu-item.router-link-active {
  background: #e9ebff;
  color: #4352c7;
  font-weight: bold;
}

.icon {
  width: 22px;

  text-align: center;

  font-size: 18px;
}


/* =========================
   MAIN
========================= */

.main-content {
  width: calc(100% - 250px);

  margin-left: 250px;

  padding: 30px 40px 50px;
}


/* =========================
   HEADER
========================= */

.header {
  display: flex;

  justify-content: space-between;
  align-items: center;

  margin-bottom: 25px;
}

.header h1 {
  margin: 0;

  font-size: 28px;
}

.header p {
  margin: 5px 0 0;

  color: #777;

  font-size: 14px;
}


/* USUARIO */

.user-area {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 25px;
}

.user {
  display: flex;

  align-items: center;

  gap: 10px;
}

.avatar {
  width: 40px;
  height: 40px;

  display: flex;
  justify-content: center;
  align-items: center;

  background: #e8e9ef;

  border-radius: 50%;
  overflow: hidden;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar > svg {
  width: 20px;
  height: 20px;
}

.avatar span {
  line-height: 1;
}

.user strong {
  display: block;

  font-size: 14px;
}

.user small {
  display: block;

  margin-top: 3px;

  color: #777;

  font-size: 12px;
}

.logout-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 8px 13px;
  border: 1px solid #dc3545;
  border-radius: 8px;
  background: #fff;
  color: #b42318;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.logout-button:hover:not(:disabled) {
  background: #fff1f0;
}

.logout-button:disabled {
  opacity: 0.6;
  cursor: wait;
}


/* =========================
   WELCOME
========================= */

.welcome {
  background: white;

  border: 1px solid #e4e6eb;

  border-radius: 12px;

  padding: 25px;

  margin-bottom: 25px;
}

.welcome h2 {
  margin: 0 0 8px;

  font-size: 21px;
}

.welcome p {
  margin: 0;

  color: #777;

  font-size: 14px;
}

.dashboard-section h2 {
  margin: 0 0 14px;
  font-size: 19px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 14px;
}

.summary-card {
  display: grid;
  gap: 8px;
  padding: 18px;
  border: 1px solid #e4e6eb;
  border-radius: 10px;
  background: white;
}

.summary-card span {
  color: #707783;
  font-size: 13px;
}

.summary-card strong {
  color: #4352c7;
  font-size: 25px;
}

.dashboard-message {
  padding: 14px;
  border-radius: 8px;
  background: white;
  color: #707783;
}

.tutorias-pendientes {
  margin-top: 24px;
}

.pending-tutoria-list {
  display: grid;
  gap: 10px;
}

.pending-tutoria {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border: 1px solid #e4e6eb;
  border-radius: 10px;
  background: white;
  color: inherit;
  text-decoration: none;
}

.pending-tutoria:hover {
  border-color: #a5b4fc;
  background: #f8f9ff;
}

.pending-tutoria-main {
  display: grid;
  gap: 4px;
}

.pending-tutoria-main small,
.pending-tutoria-date {
  color: #707783;
  font-size: 13px;
}

.error-message {
  color: #b42318;
}

@media (max-width: 600px) {
  .pending-tutoria {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }
}


/* =========================
   RESPONSIVE
========================= */

@media (max-width: 900px) {

  .sidebar {
    width: 70px;
  }

  .logo h2,
  .logo span,
  .menu-item span:not(.icon) {
    display: none;
  }

  .menu-item {
    justify-content: center;
  }

  .main-content {
    width: calc(100% - 70px);

    margin-left: 70px;

    padding: 25px;
  }

}

</style>