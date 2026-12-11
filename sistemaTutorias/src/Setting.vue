<template>

  <div class="settings-page">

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


      <!-- SEPARADOR -->
      <div class="separator"></div>


      <!-- =========================================
           MENÚ PRINCIPAL
      ========================================== -->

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

          <span>
            Inicio
          </span>

        </router-link>


        <!-- NUEVA CITACIÓN -->
        <router-link
          to="/nueva-citacion"
          class="menu-item"
        >

          <span class="menu-icon plus">
            +
          </span>

          <span>
            Nueva citación
          </span>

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

          <span>
            Mis citaciones
          </span>

        </router-link>


        <!-- CURSOS -->
        <router-link
          to="/cursos"
          class="menu-item"
        >

          <span class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
              <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h8" />
            </svg>
          </span>

          <span>
            Cursos
          </span>

        </router-link>
      </nav>


      <!-- =========================================
           MENÚ INFERIOR
      ========================================== -->

      <div class="bottom-menu">

        <!-- CONFIGURACIÓN ACTIVA -->
        <router-link
          to="/setting"
          class="menu-item active"
        >

          <span class="menu-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
              <circle cx="8" cy="6" r="2" fill="currentColor" />
              <circle cx="16" cy="12" r="2" fill="currentColor" />
              <circle cx="10" cy="18" r="2" fill="currentColor" />
            </svg>
          </span>

          <span>
            Configuración
          </span>

        </router-link>

      </div>

    </aside>


    <!-- =========================================
         CONTENIDO PRINCIPAL
    ========================================== -->

    <main class="settings-content">


      <!-- ENCABEZADO -->

      <div class="page-header">

        <div>

          <h1>
            CONFIGURACIÓN
          </h1>

          <p>
            Administrá las opciones generales de tu cuenta.
          </p>

        </div>

      </div>

      <section class="profile-card" aria-labelledby="profile-title">
        <div class="profile-preview">
          <img v-if="fotoPerfil" :src="fotoPerfil" alt="Foto de perfil">
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        </div>

        <div class="profile-editor">
          <div class="setting-info">
            <h2 id="profile-title">Mi perfil</h2>
            <p>Personalizá el nombre y la foto que aparecen en Inicio.</p>
          </div>

          <form class="profile-form" @submit.prevent="guardarPerfil">
            <label>
              Nombre
              <input
                v-model="nombrePerfil"
                type="text"
                maxlength="60"
                autocomplete="name"
                required
              >
            </label>

            <label>
              Foto de perfil
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                @change="seleccionarFoto"
              >
            </label>

            <div class="profile-actions">
              <button type="submit" class="save-profile">Guardar perfil</button>
              <button
                v-if="fotoPerfil"
                type="button"
                class="remove-profile-photo"
                @click="fotoPerfil = ''"
              >
                Quitar foto
              </button>
            </div>
          </form>

          <p v-if="errorPerfil" class="profile-message error" role="alert">{{ errorPerfil }}</p>
          <p v-if="mensajePerfil" class="profile-message success" role="status">{{ mensajePerfil }}</p>
        </div>
      </section>


      <!-- =========================================
           TARJETA DE CONFIGURACIÓN
      ========================================== -->

      <section class="settings-card">


        <!-- =====================================
             APARIENCIA
        ====================================== -->

        <div class="setting-row">

          <div class="setting-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
          </div>


          <div class="setting-info">

            <h2>
              Apariencia
            </h2>

            <p>
              Elegí el modo de visualización de la aplicación.
            </p>

          </div>


          <div class="theme-options">

            <label>

              <input
                type="radio"
                name="theme"
                value="claro"
                v-model="tema"
                @change="aplicarTema"
              />

              <span>
                Modo claro
              </span>

            </label>


            <label>

              <input
                type="radio"
                name="theme"
                value="oscuro"
                v-model="tema"
                @change="aplicarTema"
              />

              <span>
                Modo oscuro
              </span>

            </label>

          </div>

        </div>
        <!-- =====================================
             AYUDA
        ====================================== -->

        <div class="setting-row">

          <div class="setting-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.1 1.1-1.9 1.3-1.9 3" />
              <path d="M12 17.5h.01" />
            </svg>
          </div>


          <div class="setting-info">

            <h2>
              Ayuda
            </h2>

            <p>
              Consultá información y asistencia sobre el sistema.
            </p>

          </div>


        </div>


        <!-- =====================================
             CERRAR SESIÓN
        ====================================== -->

        <div class="setting-row logout-row">

          <div class="setting-icon logout-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" />
              <path d="M14 16l4-4-4-4M18 12H9" />
            </svg>
          </div>


          <div class="setting-info">

            <h2>
              Cerrar sesión
            </h2>

            <p>
              Salí de tu cuenta y volvé a la pantalla de inicio.
            </p>

          </div>


          <button
            type="button"
            class="logout-button"
            @click="cerrarSesion"
          >

            Cerrar sesión

          </button>

        </div>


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

const API = "http://localhost:3000/api"

function leerUsuarioActual() {
  try {
    return JSON.parse(localStorage.getItem("usuario") || "null")
  } catch (error) {
    console.error("No se pudo leer el usuario actual:", error)
    return null
  }
}

function clavePerfil(email) {
  return `perfilPersonalizado:${email.toLowerCase()}`
}

export default {

  name: "Setting",

  data() {

    return {
      tema: localStorage.getItem("temaAplicacion") === "oscuro" ? "oscuro" : "claro",
      usuario: leerUsuarioActual(),
      nombrePerfil: "",
      fotoPerfil: "",
      errorPerfil: "",
      mensajePerfil: ""
    }

  },

  created() {
    this.cargarPerfil()
  },

  methods: {

    cargarPerfil() {
      if (!this.usuario?.email) return

      try {
        const guardado = localStorage.getItem(clavePerfil(this.usuario.email))
        if (!guardado) return

        const perfil = JSON.parse(guardado)
        this.nombrePerfil = typeof perfil.nombre === "string" ? perfil.nombre : ""
        if (typeof perfil.foto === "string" && perfil.foto) {
          if (!/^data:image\/(?:jpeg|png|webp);base64,/.test(perfil.foto)) {
            throw new Error("El formato de la foto guardada no es válido.")
          }
          this.fotoPerfil = perfil.foto
        }
      } catch (error) {
        console.error("No se pudo cargar el perfil personalizado:", error)
        this.errorPerfil = "No se pudo cargar el perfil guardado en este navegador."
      }
    },

    seleccionarFoto(event) {
      const archivo = event.target.files?.[0]
      if (!archivo) return

      const formatosPermitidos = ["image/jpeg", "image/png", "image/webp"]
      if (!formatosPermitidos.includes(archivo.type)) {
        this.errorPerfil = "Elegí una imagen JPG, PNG o WebP."
        event.target.value = ""
        return
      }
      if (archivo.size > 1024 * 1024) {
        this.errorPerfil = "La imagen debe pesar como máximo 1 MB."
        event.target.value = ""
        return
      }

      const lector = new FileReader()
      lector.onload = () => {
        if (typeof lector.result !== "string") {
          this.errorPerfil = "No se pudo leer la imagen seleccionada."
          return
        }
        this.fotoPerfil = lector.result
        this.errorPerfil = ""
        this.mensajePerfil = ""
      }
      lector.onerror = () => {
        this.errorPerfil = "No se pudo leer la imagen seleccionada."
      }
      lector.readAsDataURL(archivo)
      event.target.value = ""
    },

    guardarPerfil() {
      const nombre = this.nombrePerfil.trim()
      if (!nombre) {
        this.errorPerfil = "Ingresá un nombre para el perfil."
        return
      }
      if (!this.usuario?.email) {
        this.errorPerfil = "No se pudo identificar tu cuenta."
        return
      }

      try {
        localStorage.setItem(clavePerfil(this.usuario.email), JSON.stringify({
          nombre,
          foto: this.fotoPerfil
        }))
        this.nombrePerfil = nombre
        this.errorPerfil = ""
        this.mensajePerfil = "Perfil guardado en este navegador."
      } catch (error) {
        console.error("No se pudo guardar el perfil personalizado:", error)
        this.errorPerfil = "No se pudo guardar el perfil. Probá con una foto más pequeña."
      }
    },

    aplicarTema() {
      document.documentElement.dataset.theme = this.tema
      localStorage.setItem("temaAplicacion", this.tema)
    },

    mostrarAyuda() {

      alert(
        "Acá podrás encontrar ayuda sobre el sistema de tutorías."
      )

    },


    async cerrarSesion() {
      const sessionToken = localStorage.getItem("sessionToken")
      try {
        if (sessionToken) {
          const respuesta = await fetch(`${API}/logout`, {
            method: "POST",
            headers: { Authorization: `Bearer ${sessionToken}` }
          })
          if (!respuesta.ok) {
            throw new Error(`El servidor respondió con estado ${respuesta.status}.`)
          }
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

/* =========================================
   GENERAL
========================================= */

* {
  box-sizing: border-box;
}


.settings-page {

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


/* =========================================
   ENCABEZADO
========================================= */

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


/* =========================================
   ICONOS
========================================= */

.menu-icon {

  width: 20px;

  min-width: 20px;

  display: flex;

  align-items: center;

  justify-content: center;

  color: #69717d;

  font-size: 17px;

}


.menu-item:hover .menu-icon {

  color: #5159d8;

}


.menu-icon.plus {

  font-size: 24px;

  font-weight: 300;

}


/* =========================================
   ELEMENTO ACTIVO
========================================= */

.menu-item.active {

  background: #e9eaff;

  color: #5159d8;

}


.menu-item.active .menu-icon {

  color: #5159d8;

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

.settings-content {

  flex: 1;

  min-height: 100vh;

  padding: 45px 50px 0;

  display: flex;

  flex-direction: column;

  max-width: 1100px;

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

  color: #888;

  font-size: 14px;

}


/* =========================================
   TARJETA
========================================= */

.settings-card {

  width: 100%;

  background: #ffffff;

  border: 1px solid #e1e1e1;

  border-radius: 12px;

  overflow: hidden;

  box-shadow:
    0 4px 15px
    rgba(0, 0, 0, 0.04);

}

.profile-card {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 20px;
  padding: 24px;
  border: 1px solid #e1e1e1;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.04);
}

.profile-preview {
  display: flex;
  flex: 0 0 88px;
  align-items: center;
  justify-content: center;
  width: 88px;
  height: 88px;
  overflow: hidden;
  border-radius: 50%;
  background: #e8e9ef;
  font-size: 38px;
}

.profile-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-preview > svg {
  width: 42px;
  height: 42px;
}

.profile-editor {
  flex: 1;
  min-width: 0;
}

.profile-editor .setting-info h2 {
  margin: 0 0 7px;
}

.profile-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 18px;
}

.profile-form > label {
  display: grid;
  align-content: start;
  gap: 7px;
  color: #555;
  font-size: 13px;
}

.profile-form input {
  width: 100%;
  min-width: 0;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid #d6d9df;
  border-radius: 7px;
}

.profile-actions {
  display: flex;
  grid-column: 1 / -1;
  flex-wrap: wrap;
  gap: 10px;
}

.profile-actions button {
  min-height: 40px;
  padding: 8px 14px;
  border: 0;
  border-radius: 7px;
  cursor: pointer;
}

.save-profile {
  background: #5159d8;
  color: #fff;
}

.remove-profile-photo {
  border: 1px solid #d6d9df !important;
  background: transparent;
  color: #555;
}

.profile-message {
  margin: 12px 0 0;
  font-size: 13px;
}

.profile-message.error {
  color: #b42318;
}

.profile-message.success {
  color: #18794e;
}


/* =========================================
   FILAS
========================================= */

.setting-row {

  min-height: 105px;

  padding: 24px 30px;

  display: flex;

  justify-content: space-between;

  align-items: center;

  gap: 20px;

  border-bottom: 1px solid #e8e8e8;

  transition: background 0.2s ease;

}


.setting-row:last-child {

  border-bottom: none;

}


.setting-row:hover {

  background: #fafbff;

}


/* =========================================
   ICONOS DE CONFIGURACIÓN
========================================= */

.setting-icon {

  width: 42px;

  height: 42px;

  min-width: 42px;

  border-radius: 9px;

  background: #eef0ff;

  display: flex;

  align-items: center;

  justify-content: center;

  font-size: 19px;

}

.setting-icon svg {
  width: 20px;
  height: 20px;
}


.setting-info {

  flex: 1;

}


.setting-info h2 {

  margin: 0 0 7px;

  font-size: 17px;

  font-weight: 500;

  color: #333;

}


.setting-info p {

  margin: 0;

  color: #888;

  font-size: 13px;

  line-height: 1.5;

}


/* =========================================
   APARIENCIA
========================================= */

.theme-options {

  display: flex;

  flex-direction: column;

  gap: 10px;

  min-width: 100px;

}


.theme-options label {

  display: flex;

  align-items: center;

  gap: 7px;

  font-size: 13px;

  color: #555;

  cursor: pointer;

}


.theme-options input {

  accent-color: #5159d8;

}


/* =========================================
   BOTÓN GENERAL
========================================= */

.action-button {

  padding: 9px 17px;

  border: 1px solid #5159d8;

  border-radius: 7px;

  background: #ffffff;

  color: #5159d8;

  font-size: 13px;

  cursor: pointer;

  transition: all 0.2s ease;

}


.action-button:hover {

  background: #5159d8;

  color: #ffffff;

}


/* =========================================
   BOTÓN CERRAR SESIÓN
========================================= */

.logout-button {

  padding: 9px 17px;

  border: none;

  border-radius: 7px;

  background: #dc3545;

  color: white;

  font-size: 13px;

  cursor: pointer;

  transition: 0.2s;

}


.logout-button:hover {

  background: #bb2d3b;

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


  .settings-content {

    padding: 35px 25px 0;

  }


  .setting-row {

    padding: 22px;

  }

}


/* =========================================
   CELULAR
========================================= */

@media (max-width: 600px) {

  .settings-page {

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

    gap: 5px;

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


  .settings-content {

    padding: 25px 15px 0;

  }


  .page-header h1 {

    font-size: 27px;

  }


  .setting-row {

    flex-wrap: wrap;

    padding: 22px;

  }

  .profile-card {
    flex-direction: column;
    padding: 20px;
  }

  .profile-form {
    grid-template-columns: 1fr;
  }

  .profile-actions {
    grid-column: 1;
  }


  .setting-icon {

    width: 38px;

    height: 38px;

    min-width: 38px;

  }


  .setting-info {

    min-width: calc(100% - 58px);

  }


  .action-button,
  .logout-button {

    width: 100%;

    margin-top: 5px;

  }


  .theme-options {

    width: 100%;

    flex-direction: row;

    padding-left: 58px;

  }


  .contact-info {

    flex-direction: column;

    gap: 10px;

  }

}

</style>