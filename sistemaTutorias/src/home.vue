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
        <a href="#" class="menu-item active">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="m3 10 9-7 9 7" />
              <path d="M5 9v12h14V9M9 21v-7h6v7" />
            </svg>
          </span>
          <span>Inicio</span>
        </a>

        <router-link to="/nueva-citacion" class="menu-item">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          </span>
          <span>Nueva citación</span>
        </router-link>

        <router-link to="/mis-citaciones" class="menu-item">
          <span class="icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <rect x="5" y="4" width="14" height="17" rx="2" />
              <path d="M9 4V2h6v2M8 10h8M8 14h8M8 18h5" />
            </svg>
          </span>
          <span>Mis citaciones</span>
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
              <strong>{{ perfil?.nombre || usuario?.email || "Usuario" }}</strong>
              <small>{{ perfil?.nombre ? `${usuario?.email} · ${usuario?.rol}` : usuario?.rol || "Cuenta" }}</small>
            </div>
          </div>
        </div>

      </header>


      <!-- BIENVENIDA -->
      <section class="welcome">

        <div>
          <h2>¡Hola!</h2>

          <p>
            Bienvenido al sistema de tutorías.
            Desde aquí podés administrar tus tutorías y estudiantes.
          </p>
        </div>

      </section>


    </main>

  </div>

</template>

<script>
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
      perfil: leerPerfilPersonalizado(usuario?.email)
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

  align-items: center;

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