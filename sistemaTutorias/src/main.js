import "./assets/main.css"

import { createApp } from "vue"

import App from "./App.vue"

import router from "./router"

document.documentElement.dataset.theme =
  localStorage.getItem("temaAplicacion") === "oscuro" ? "oscuro" : "claro"

createApp(App)
  .use(router)
  .mount("#app")