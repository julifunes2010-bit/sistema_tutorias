import { createRouter, createWebHistory } from "vue-router"

import Setting from "../Setting.vue"
import Login from "../login.vue"
import Home from "../home.vue"
import register from "../register.vue"
import reports from "../reports.vue"
import recuperar from "../recuperar.vue"
import cursos from "../cursos.vue"
import NuevaCitacion from "../nueva-citacion.vue"
import MisCitaciones from "../misCitaciones.vue"
import Gestion from "../gestion.vue"
import { supabase } from "../lib/supabase.js"
import { getRoleForUser, roleCanAccessCourses, roleCanCreateAppointments, roleCanManageAppointments } from "../lib/roles.js"

// para usar router pega este codigo en la terminal: npm install vue-router
const router = createRouter({

  history: createWebHistory(),

  routes: [

    {
      path: "/setting",
      name: "Setting",
      component: Setting
    },
    {
      path: "/",
      name: "Login",
      component: Login
    },

    {
      path: "/home",
      name: "Home",
      component: Home
    },
    {
      path: "/register",
      name: "Register",
      component: register
    },
    {
      path: "/reportes",
      name: "Reports",
      component: reports
    },
    {
      path: "/recuperar",
      name: "Recuperar",
      component: recuperar
    },
    {
      path: "/cursos",
      name: "Cursos",
      component: cursos
    },
    {
      path: "/gestion",
      name: "Gestion",
      component: Gestion
    },
    {
      path: "/nueva-citacion",
      name: "NuevaCitacion",
      component: NuevaCitacion
    },
    {
      path: "/mis-citaciones",
      name: "MisCitaciones",
      component: MisCitaciones
    }

  ]

})

// El guard mejora la navegación; las acciones de datos también deben validarse en el servidor.
router.beforeEach(async (to) => {
  const rutasPublicas = ["/", "/register", "/recuperar"]
  // getSession() lee el JWT almacenado en el navegador; getUser() lo valida
  // contra Auth antes de permitir el acceso a una ruta privada.
  let sesionActiva = false
  let usuarioActual = null
  try {
    const { data, error } = await supabase.auth.getUser()
    usuarioActual = !error ? data.user : null
    sesionActiva = Boolean(usuarioActual)
  } catch {
    sesionActiva = false
  }

  if (!rutasPublicas.includes(to.path) && !sesionActiva) return "/"
  if (to.path === "/" && sesionActiva) return "/home"

  if (to.path === "/cursos" && sesionActiva) {
    const role = getRoleForUser(usuarioActual)
    if (!roleCanAccessCourses(role)) return { path: "/home", query: { accesoDenegado: "cursos" } }
  }

  if (to.path === "/nueva-citacion" && sesionActiva) {
    const role = getRoleForUser(usuarioActual)
    if (!roleCanCreateAppointments(role)) return { path: "/home", query: { accesoDenegado: "crear-citacion" } }
  }

  if (to.path === "/gestion" && sesionActiva) {
    const role = getRoleForUser(usuarioActual)
    if (!roleCanManageAppointments(role)) return { path: "/home", query: { accesoDenegado: "gestion" } }
  }
})


export default router
