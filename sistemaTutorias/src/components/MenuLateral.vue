<template>
  <aside class="persistent-menu">
    <div class="menu-brand">
      <span class="menu-logo">T</span>
      <span>
        <strong>Tutorías</strong>
        <small>ProA</small>
      </span>
    </div>

    <nav aria-label="Navegación principal">
      <router-link to="/home" class="menu-link">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v12h14V9M9 21v-7h6v7" />
        </svg>
        <span>Inicio</span>
      </router-link>
      <router-link v-if="esProfesor" to="/nueva-citacion" class="menu-link">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
        <span>Nueva citación</span>
      </router-link>
      <router-link to="/mis-citaciones" class="menu-link">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
        </svg>
        {{ esEquipoGestion ? "Tutorías" : "Mis Tutorías" }}
      </router-link>
      <router-link to="/cursos" class="menu-link">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
          <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h8" />
        </svg>
        <span>Cursos</span>
      </router-link>
      <router-link v-if="esProfesor" to="/horario-materias" class="menu-link">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h7" />
        </svg>
        <span>Horario de materias</span>
      </router-link>
      <template v-if="esEquipoGestion">
        <router-link to="/profesores" class="menu-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="9" cy="8" r="3" />
            <path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5" />
          </svg>
          <span>Cuentas y profesores</span>
        </router-link>
        <router-link to="/horarios" class="menu-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span>Horarios</span>
        </router-link>
        <router-link to="/asistencias" class="menu-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M9 11l2 2 4-4" />
            <rect x="4" y="3" width="16" height="18" rx="2" />
            <path d="M8 3v4h8V3" />
          </svg>
          <span>Asistencias</span>
        </router-link>
      </template>
      <router-link to="/setting" class="menu-link">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
          <circle cx="8" cy="6" r="2" fill="currentColor" />
          <circle cx="16" cy="12" r="2" fill="currentColor" />
          <circle cx="10" cy="18" r="2" fill="currentColor" />
        </svg>
        <span>Configuración</span>
      </router-link>
    </nav>
  </aside>
</template>

<script>
const ROLES_ADMINISTRATIVOS = ["director", "preceptor", "coordinador", "secretario"]

function leerUsuarioActual() {
  try {
    return JSON.parse(localStorage.getItem("usuario") || "null")
  } catch {
    return null
  }
}

export default {
  name: "MenuLateral",

  data() {
    return {
      usuario: leerUsuarioActual()
    }
  },

  computed: {
    esProfesor() {
      return this.usuario?.rol === "profesor"
    },

    esEquipoGestion() {
      return ROLES_ADMINISTRATIVOS.includes(this.usuario?.rol)
    }
  }
}
</script>

<style scoped>
.persistent-menu {
  position: sticky;
  align-self: start;
  top: 0;
  display: flex;
  flex-direction: column;
  width: 250px;
  min-width: 250px;
  height: 100vh;
  padding: 20px 15px;
  border-right: 1px solid #e5e7eb;
  background: white;
  color: #252936;
  overflow-y: auto;
}

.menu-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 10px 22px;
  border-bottom: 1px solid #eeeeee;
}

.menu-logo {
  display: grid;
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
  place-items: center;
  border-radius: 9px;
  background: #4f5bd5;
  color: white;
  font-size: 20px;
  font-weight: 700;
}

.menu-brand strong,
.menu-brand small {
  display: block;
}

.menu-brand strong {
  font-size: 17px;
}

.menu-brand small {
  margin-top: 3px;
  color: #777;
  font-size: 12px;
}

nav {
  margin-top: 20px;
  display: grid;
  gap: 0;
}

.menu-link {
  display: flex;
  align-items: center;
  gap: 13px;
  min-height: 44px;
  margin-bottom: 5px;
  padding: 0 13px;
  border-radius: 8px;
  color: #555b67;
  font-size: 14px;
  transition: background-color 0.2s, color 0.2s;
  text-decoration: none;
}

.menu-link svg {
  flex: 0 0 22px;
  width: 22px;
  height: 22px;
}

.menu-link:hover,
.menu-link.router-link-active {
  background: #e9ebff;
  color: #4352c7;
}

@media (max-width: 700px) {
  .persistent-menu {
    position: sticky;
    z-index: 10;
    width: 100%;
    min-width: 0;
    height: auto;
    padding: 8px 10px;
    border-right: 0;
    border-bottom: 1px solid #e5e7eb;
  }

  .menu-brand {
    display: none;
  }

  nav {
    display: flex;
    gap: 5px;
    overflow-x: auto;
    margin-top: 0;
  }

  .menu-link {
    flex: 0 0 auto;
    gap: 8px;
    padding: 0 10px;
    font-size: 13px;
    white-space: nowrap;
  }
}
</style>
