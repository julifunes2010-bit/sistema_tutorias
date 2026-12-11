import "./assets/main.css"

import { createApp } from "vue"

import App from "./App.vue"

import router from "./router"

let savedTheme = "light"
try {
  savedTheme = localStorage.getItem("tutorias-theme") || "light"
} catch {
  // La app debe seguir funcionando si el navegador bloquea el almacenamiento.
}
document.documentElement.dataset.theme = savedTheme === "dark" ? "dark" : "light"

// El prototipo guardaba contraseñas sin cifrar en localStorage. Supabase Auth las reemplaza.
try {
  localStorage.removeItem("sistemaTutoriasUsers")
  localStorage.removeItem("sistemaTutoriasSession")
} catch {
  // El almacenamiento legacy es opcional; la autenticación usa Supabase Auth.
}

createApp(App)
  .use(router)
  .mount("#app")
