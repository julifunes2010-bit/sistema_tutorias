import { createRouter, createWebHistory } from "vue-router"

import Setting from "../Setting.vue"
import Login from "../login.vue"
import Home from "../home.vue"
import register from "../register.vue"
import recuperar from "../recuperar.vue"
import cursos from "../cursos.vue"
import EnviarGmail from "../Enviar-Gmail.vue"
import Profesores from "../profesores.vue"
import NuevaCitacion from "../nueva-citacion.vue"
import MisCitaciones from "../mis-citaciones.vue"
import Horarios from "../horarios.vue"
import Asistencias from "../asistencias.vue"
import HorarioMaterias from "../horario-materias.vue"

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/setting", name: "Setting", component: Setting },
    { path: "/", name: "Login", component: Login },
    { path: "/home", name: "Home", component: Home },
    { path: "/register", name: "Register", component: register },
    { path: "/recuperar", name: "Recuperar", component: recuperar },
    { path: "/cursos", name: "Cursos", component: cursos },
    { path: "/profesores", name: "Profesores", component: Profesores },
    { path: "/nueva-citacion", name: "NuevaCitacion", component: NuevaCitacion },
    { path: "/mis-citaciones", name: "MisCitaciones", component: MisCitaciones },
    { path: "/horarios", name: "Horarios", component: Horarios },
    { path: "/asistencias", name: "Asistencias", component: Asistencias },
    { path: "/horario-materias", name: "HorarioMaterias", component: HorarioMaterias },
    { path: "/enviar-gmail", name: "EnviarGmail", component: EnviarGmail }
  ]
})

export default router
