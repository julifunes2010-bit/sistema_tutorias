<template>

  <div class="reports-page">

    <!-- =========================================
         BARRA LATERAL
    ========================================== -->

    <aside class="sidebar">
      <!-- Navegación compartida para mantener el mismo lateral en todas las pantallas. -->
      <router-link to="/home" class="sidebar-brand sidebar-brand-link">
        <img class="brand-logo" src="./assets/proa.jpg" alt="Logo ProA">
        <div>
          <h2>Tutorías</h2>
          <span>ProA</span>
        </div>
      </router-link>

      <nav class="menu">
        <router-link to="/home" class="menu-item">
          <span class="icon">⌂</span>
          <span>Inicio</span>
        </router-link>
        <ProfessorAppointmentLink class="menu-item">
          <span class="icon">＋</span>
          <span>Nueva citación</span>
        </ProfessorAppointmentLink>
        <RoleManagementLink><span class="icon">⚙</span><span>Gestión</span></RoleManagementLink>
        <router-link to="/mis-citaciones" class="menu-item">
          <span class="icon">▣</span>
          <span>Mis citaciones</span>
        </router-link>
        <RoleCourseLink>
          <span class="icon">▤</span>
          <span>Cursos</span>
        </RoleCourseLink>
        <router-link to="/reportes" class="menu-item">
          <span class="icon">▥</span>
          <span>Reportes</span>
        </router-link>
        <router-link to="/setting" class="menu-item">
          <span class="icon">≡</span>
          <span>Configuración</span>
        </router-link>
      </nav>
    </aside>


    <!-- =========================================
         CONTENIDO PRINCIPAL
    ========================================== -->

    <main class="reports-content">


      <!-- ENCABEZADO -->

      <header class="page-header reports-heading">
        <div>
          <span class="eyebrow">SEGUIMIENTO DOCENTE</span>
          <h1>Reportes</h1>
          <p>Un vistazo claro a tus tutorías y al registro de asistencia.</p>
          <span class="report-owner">{{ perfilNombre }} · Actualizado {{ fechaActualizacion }}</span>
        </div>
        <div class="heading-actions">
          <router-link to="/mis-citaciones" class="secondary-action">Ver citaciones</router-link>
          <ProfessorAppointmentLink v-if="puedeCrearCitas" class="primary-action">＋ Nueva citación</ProfessorAppointmentLink>
        </div>
      </header>

      <p v-if="error" class="report-error" role="alert">{{ error }}</p>

      <section class="summary-grid" aria-label="Resumen de tutorías">
        <article class="summary-card">
          <span class="summary-icon">▣</span>
          <div><span>Total de citaciones</span><strong>{{ totalCitaciones }}</strong></div>
        </article>
        <article class="summary-card summary-attended">
          <span class="summary-icon">✓</span>
          <div><span>Asistencias</span><strong>{{ totalAsistencias }}</strong></div>
        </article>
        <article class="summary-card summary-absent">
          <span class="summary-icon">×</span>
          <div><span>Inasistencias</span><strong>{{ totalInasistencias }}</strong></div>
        </article>
        <article class="summary-card summary-pending">
          <span class="summary-icon">◷</span>
          <div><span>Pendientes</span><strong>{{ totalPendientes }}</strong></div>
        </article>
      </section>

      <section class="attendance-overview" aria-label="Porcentaje de asistencia">
        <div class="attendance-copy">
          <span class="eyebrow">ASISTENCIA REGISTRADA</span>
          <h2>{{ porcentajeAsistencia }}<small>%</small></h2>
          <p>{{ asistenciasCerradas }} tutorías con resultado registrado</p>
        </div>
        <div class="attendance-visual" :style="{ '--attendance-rate': `${porcentajeAsistencia}%` }" role="img" :aria-label="`${porcentajeAsistencia}% de asistencia registrada`">
          <div class="attendance-hole"><strong>{{ porcentajeAsistencia }}%</strong><span>asistencia</span></div>
        </div>
        <div class="attendance-legend">
          <span><i class="legend-dot present"></i> Asistencia <strong>{{ totalAsistencias }}</strong></span>
          <span><i class="legend-dot absent"></i> Inasistencia <strong>{{ totalInasistencias }}</strong></span>
        </div>
      </section>

      <div class="report-columns">
        <section class="information-card subject-card">
          <header class="card-heading">
            <div><h2>Actividad por materia</h2><p>Cantidad de citaciones registradas</p></div>
          </header>
          <div v-if="materias.length" class="subject-list">
            <div v-for="materia in materias" :key="materia.nombre" class="subject-row">
              <div class="subject-label"><strong>{{ materia.nombre }}</strong><span>{{ materia.total }}</span></div>
              <div class="progress-track" role="progressbar" :aria-label="`Citaciones de ${materia.nombre}`" :aria-valuenow="materia.total" :aria-valuemax="maxMateria">
                <span :style="{ width: `${Math.max(8, materia.total / maxMateria * 100)}%` }"></span>
              </div>
            </div>
          </div>
          <p v-else class="empty-report">Todavía no hay citaciones para resumir. <ProfessorAppointmentLink v-if="puedeCrearCitas">Crear una citación</ProfessorAppointmentLink></p>
        </section>

        <section class="information-card upcoming-card">
          <header class="card-heading">
            <div><h2>Próximas tutorías</h2><p>{{ proximas.length }} {{ proximas.length === 1 ? 'cita programada' : 'citas programadas' }}</p></div>
            <router-link to="/mis-citaciones" class="text-link">Ver todas</router-link>
          </header>
          <ul v-if="proximas.length" class="upcoming-list">
            <li v-for="(citacion, index) in proximas" :key="`${citacion.fecha}-${citacion.hora}-${index}`">
              <div class="upcoming-date"><strong>{{ diaMes(citacion.fecha) }}</strong><span>{{ mes(citacion.fecha) }}</span></div>
              <div class="upcoming-details"><strong>{{ citacion.estudiante || 'Estudiante sin asignar' }}</strong><span>{{ citacion.materia }} · {{ citacion.ano }}</span></div>
              <time>{{ citacion.hora }}</time>
            </li>
          </ul>
          <p v-else class="empty-report">No tenés próximas tutorías pendientes.</p>
        </section>
      </div>


    </main>

  </div>

</template>



<script setup>
import { computed, onMounted, ref } from "vue"
import { supabase } from "./lib/supabase.js"
import RoleCourseLink from "./components/RoleCourseLink.vue"
import RoleManagementLink from "./components/RoleManagementLink.vue"
import ProfessorAppointmentLink from "./components/ProfessorAppointmentLink.vue"
import { getRoleForUser, roleCanCreateAppointments } from "./lib/roles.js"

const citas = ref([])
const perfilNombre = ref("Docente")
const puedeCrearCitas = ref(false)
const error = ref("")
const hoy = new Date()
const fechaHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`
const fechaActualizacion = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" }).format(hoy)
const cerradas = ["realizada", "asistio", "inasistencia"]
const totalCitaciones = computed(() => citas.value.length)
const totalAsistencias = computed(() => citas.value.filter(cita => ["realizada", "asistio"].includes(cita.estado)).length)
const totalInasistencias = computed(() => citas.value.filter(cita => cita.estado === "inasistencia").length)
const totalPendientes = computed(() => citas.value.filter(cita => !cerradas.includes(cita.estado)).length)
const asistenciasCerradas = computed(() => totalAsistencias.value + totalInasistencias.value)
const porcentajeAsistencia = computed(() => asistenciasCerradas.value
  ? Math.round(totalAsistencias.value / asistenciasCerradas.value * 100)
  : 0)
const proximas = computed(() => citas.value
  .filter(cita => cita.fecha >= fechaHoy && !cerradas.includes(cita.estado))
  .slice()
  .sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`))
  .slice(0, 5))
const materias = computed(() => {
  const conteo = new Map()
  citas.value.forEach(cita => {
    const nombre = String(cita.materia || "Sin materia")
    conteo.set(nombre, (conteo.get(nombre) || 0) + 1)
  })
  return [...conteo.entries()].map(([nombre, total]) => ({ nombre, total })).sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, "es"))
})
const maxMateria = computed(() => Math.max(1, ...materias.value.map(materia => materia.total)))

onMounted(async () => {
  try {
    const { data, error: authError } = await supabase.auth.getUser()
    if (authError || !data.user) {
      error.value = "No se pudo validar tu sesión. Volvé a iniciar sesión."
      return
    }
    const metadata = data.user.user_metadata || {}
    perfilNombre.value = [metadata.profile_nombre || metadata.full_name || data.user.email?.split("@")[0], metadata.profile_apellido].filter(Boolean).join(" ") || "Docente"
    puedeCrearCitas.value = roleCanCreateAppointments(getRoleForUser(data.user))
    const { data: guardadas, error: citasError } = await supabase
      .from("tutoring_appointments")
      .select("id,subject,session_date,session_time,status,courses(school_year,division),students(full_name)")
      .order("session_date", { ascending: false })
    if (citasError) throw citasError
    citas.value = (guardadas || []).map(cita => ({
      id: cita.id,
      materia: cita.subject,
      fecha: cita.session_date,
      hora: String(cita.session_time || "").slice(0, 5),
      estado: cita.status,
      ano: cita.courses ? `${cita.courses.school_year}° ${cita.courses.division}` : "Curso",
      estudiante: cita.students?.full_name || "Alumno"
    }))
  } catch {
    error.value = "No se pudieron cargar los reportes. Revisá tu conexión e intentá de nuevo."
  }
})

function diaMes(fecha) {
  const date = new Date(`${fecha}T00:00:00`)
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("es-AR", { day: "2-digit" }).format(date)
}

function mes(fecha) {
  const date = new Date(`${fecha}T00:00:00`)
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("es-AR", { month: "short" }).format(date)
}

</script>



<style scoped>

/* =========================================
   GENERAL
========================================= */

* {
  box-sizing: border-box;
}


.reports-page {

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
   ENCABEZADO DE LA BARRA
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


.bottom-item {

  margin-top: 2px;

}


/* =========================================
   CONTENIDO PRINCIPAL
========================================= */

.reports-content {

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

  margin-bottom: 25px;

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


/* =========================================
   PERFIL
========================================= */

.profile {

  display: flex;

  align-items: center;

  gap: 15px;

  margin-bottom: 30px;

}


.profile-image {

  width: 75px;

  height: 75px;

  border: 1px solid #cfcfcf;

  border-radius: 50%;

  position: relative;

  overflow: hidden;

  background: #fafafa;

}


/* CABEZA */

.profile-head {

  width: 27px;

  height: 27px;

  background: #8c8c8c;

  border-radius: 50%;

  position: absolute;

  top: 13px;

  left: 23px;

}


/* CUERPO */

.profile-body {

  width: 60px;

  height: 31px;

  background: #8c8c8c;

  border-radius: 50% 50% 0 0;

  position: absolute;

  bottom: -4px;

  left: 7px;

}


.profile-name {

  font-size: 15px;

  color: #777;

  letter-spacing: 1px;

}


/* =========================================
   TARJETA DE REPORTE
========================================= */

.report-card {

  width: 100%;

  background: #ffffff;

  border: 1px solid #e1e1e1;

  border-radius: 12px;

  padding: 30px;

  display: flex;

  align-items: center;

  gap: 25px;

  box-shadow:
    0 4px 15px
    rgba(0, 0, 0, 0.04);

}


.report-icon {

  width: 55px;

  height: 55px;

  min-width: 55px;

  display: flex;

  align-items: center;

  justify-content: center;

  border-radius: 50%;

  background: #e8eef7;

  color: #5159d8;

  font-size: 25px;

  font-weight: bold;

}


.report-info {

  flex: 1;

}


.report-info h2 {

  margin: 0 0 8px;

  font-size: 18px;

  font-weight: 500;

  color: #333;

}


.report-info p {

  margin: 0;

  font-size: 14px;

  line-height: 1.5;

  color: #888;

}


/* =========================================
   BOTÓN
========================================= */

.contact-button {

  padding: 10px 18px;

  border: 1px solid #5159d8;

  border-radius: 7px;

  background: white;

  color: #5159d8;

  font-size: 13px;

  cursor: pointer;

  transition: 0.2s;

}


.contact-button:hover {

  background: #5159d8;

  color: white;

}


/* =========================================
   INFORMACIÓN
========================================= */

.information-card {

  margin-top: 20px;

  padding: 25px 30px;

  background: #ffffff;

  border: 1px solid #e1e1e1;

  border-radius: 12px;

}


.information-card h2 {

  margin: 0 0 10px;

  font-size: 17px;

  font-weight: 500;

  color: #333;

}


.information-card p {

  margin: 0;

  max-width: 700px;

  font-size: 14px;

  line-height: 1.6;

  color: #888;

}

.report-owner {
  display: inline-block;
  margin-top: 9px;
  color: #687083;
  font-size: 13px;
}

.reports-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 20px;
}
.reports-heading h1 { margin: 5px 0 7px; font-size: 32px; text-transform: none; }
.reports-heading p { margin: 0; }
.eyebrow { color: #718095; font-size: 10px; font-weight: 800; letter-spacing: .12em; }
.reports-heading .report-owner { margin-top: 10px; }
.heading-actions { display: flex; flex: 0 0 auto; gap: 9px; }
.heading-actions a { display: inline-flex; min-height: 40px; align-items: center; justify-content: center; padding: 0 14px; border: 1px solid #cbd5df; border-radius: 9px; font-size: 12px; font-weight: 650; transition: background .18s ease, transform .18s ease; }
.heading-actions a:hover { transform: translateY(-1px); }
.secondary-action { color: #34465a; background: #fff; }
.primary-action { color: #fff; background: #214e78; border-color: #214e78 !important; }
.primary-action:hover { background: #173e64; }

.report-error {
  margin: 0 0 18px;
  padding: 12px 15px;
  border: 1px solid #efc5c1;
  border-radius: 9px;
  background: #fff1f0;
  color: #923b34;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 13px;
  min-height: 108px;
  padding: 19px;
  border: 1px solid #e1e4e8;
  border-radius: 12px;
  background: #fff;
}

.summary-icon {
  display: grid;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  place-items: center;
  border-radius: 12px;
  background: #e9eaff;
  color: #5159d8;
  font-size: 20px;
  font-weight: 700;
}

.summary-card div { display: grid; gap: 5px; }
.summary-card div span { color: #777f8d; font-size: 12px; }
.summary-card div strong { color: #252936; font-size: 25px; line-height: 1; }
.summary-attended .summary-icon { background: #e3f5e9; color: #237344; }
.summary-absent .summary-icon { background: #fff0ee; color: #a3332a; }
.summary-pending .summary-icon { background: #fff5db; color: #9a6a00; }

.attendance-overview {
  display: grid;
  grid-template-columns: minmax(150px, 1fr) 130px minmax(150px, 1fr);
  align-items: center;
  gap: 25px;
  margin: 3px 0 20px;
  padding: 21px 27px;
  border: 1px solid #d4deea;
  border-radius: 14px;
  background: linear-gradient(112deg, #f2f6fb 0%, #fff 62%);
}
.attendance-copy h2 { margin: 5px 0 3px; color: #243b55; font-size: 35px; line-height: 1; }
.attendance-copy h2 small { margin-left: 2px; font-size: 17px; }
.attendance-copy p { margin: 7px 0 0; color: #738094; font-size: 12px; }
.attendance-visual { display: grid; width: 118px; height: 118px; place-items: center; border-radius: 50%; background: conic-gradient(#4b9a70 var(--attendance-rate), #e4eaf0 0); }
.attendance-hole { display: grid; width: 88px; height: 88px; align-content: center; justify-items: center; border-radius: 50%; background: #fff; }
.attendance-hole strong { color: #273a4e; font-size: 21px; }
.attendance-hole span { margin-top: 2px; color: #778292; font-size: 10px; }
.attendance-legend { display: grid; justify-self: end; gap: 12px; min-width: 150px; }
.attendance-legend > span { display: flex; align-items: center; gap: 8px; color: #596779; font-size: 12px; }
.attendance-legend strong { margin-left: auto; color: #293849; }
.legend-dot { width: 9px; height: 9px; border-radius: 50%; background: #4b9a70; }
.legend-dot.absent { background: #c97870; }

.report-columns {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: start;
  gap: 18px;
}

.report-columns .information-card { margin-top: 0; }
.card-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.card-heading h2 { margin: 0 0 5px; font-size: 17px; font-weight: 600; color: #252936; }
.card-heading p { margin: 0; color: #818795; font-size: 12px; }
.subject-list { display: grid; gap: 17px; margin-top: 22px; }
.subject-row { display: grid; gap: 8px; }
.subject-label { display: flex; justify-content: space-between; gap: 12px; color: #414755; font-size: 13px; }
.subject-label span { color: #747b89; }
.progress-track { height: 8px; overflow: hidden; border-radius: 99px; background: #edf0f4; }
.progress-track span { display: block; height: 100%; border-radius: inherit; background: #5967d8; }
.empty-report { margin: 22px 0 0 !important; color: #747b89 !important; font-size: 13px !important; }
.empty-report a, .text-link { color: #5159d8; font-weight: 600; text-decoration: none; }
.empty-report a:hover, .text-link:hover { text-decoration: underline; }
.upcoming-list { display: grid; gap: 0; margin: 17px 0 0; padding: 0; list-style: none; }
.upcoming-list li { display: grid; grid-template-columns: 45px minmax(0, 1fr) auto; align-items: center; gap: 11px; padding: 12px 0; border-top: 1px solid #edf0f3; }
.upcoming-date { display: grid; justify-items: center; padding: 6px 3px; border-radius: 8px; background: #f0f1ff; color: #5159d8; }
.upcoming-date strong { font-size: 16px; }
.upcoming-date span { font-size: 10px; text-transform: uppercase; }
.upcoming-details { display: grid; min-width: 0; gap: 4px; }
.upcoming-details strong, .upcoming-details span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.upcoming-details strong { color: #343a46; font-size: 13px; }
.upcoming-details span { color: #7a8190; font-size: 11px; }
.upcoming-list time { color: #555d6b; font-size: 12px; font-weight: 600; }
.help-information { margin-bottom: 20px; }

/* Mantiene contraste en modo oscuro frente a las reglas globales del tema. */
html[data-theme="dark"] #app .reports-page .attendance-overview {
  color: var(--ui-ink) !important;
  border-color: var(--ui-border) !important;
  background: var(--ui-surface) !important;
}
html[data-theme="dark"] #app .reports-page .attendance-copy h2,
html[data-theme="dark"] #app .reports-page .attendance-copy p,
html[data-theme="dark"] #app .reports-page .attendance-legend > span,
html[data-theme="dark"] #app .reports-page .attendance-legend strong {
  color: var(--ui-ink) !important;
}
html[data-theme="dark"] #app .reports-page .attendance-copy .eyebrow,
html[data-theme="dark"] #app .reports-page .attendance-hole span {
  color: var(--ui-muted) !important;
}
html[data-theme="dark"] #app .reports-page .attendance-hole {
  background: #20272d !important;
}
html[data-theme="dark"] #app .reports-page .attendance-hole strong {
  color: var(--ui-ink) !important;
}
html[data-theme="dark"] #app .reports-page .summary-icon {
  color: #253b70 !important;
}
html[data-theme="dark"] #app .reports-page .summary-attended .summary-icon {
  color: #246341 !important;
}
html[data-theme="dark"] #app .reports-page .summary-absent .summary-icon {
  color: #8a352e !important;
}
html[data-theme="dark"] #app .reports-page .summary-pending .summary-icon {
  color: #805900 !important;
}
html[data-theme="dark"] #app .reports-page .subject-label,
html[data-theme="dark"] #app .reports-page .upcoming-details strong,
html[data-theme="dark"] #app .reports-page .upcoming-list time {
  color: var(--ui-ink) !important;
}
html[data-theme="dark"] #app .reports-page .subject-label span,
html[data-theme="dark"] #app .reports-page .upcoming-details span {
  color: var(--ui-muted) !important;
}
html[data-theme="dark"] #app .reports-page .eyebrow,
html[data-theme="dark"] #app .reports-page .report-owner {
  color: var(--ui-muted) !important;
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

  margin: 0 0 18px;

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


/* =========================================
   TABLET
========================================= */

@media (max-width: 800px) {

  .sidebar {

    width: 210px;

    min-width: 210px;

  }


  .reports-content {

    padding: 35px 25px 0;

  }


  .report-card {

    padding: 25px;

  }

  .summary-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .report-columns { grid-template-columns: 1fr; }
  .reports-heading { align-items: flex-start; flex-direction: column; }
  .attendance-overview { grid-template-columns: 1fr auto; }
  .attendance-legend { grid-column: 1 / -1; grid-template-columns: 1fr 1fr; justify-self: stretch; }

}


/* =========================================
   CELULARES
========================================= */

@media (max-width: 600px) {

  .reports-page {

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


  .reports-content {

    padding: 25px 15px 0;
    width: 100%;

  }


  .page-header h1 {

    font-size: 27px;

  }

  .reports-heading h1 { font-size: 27px; }
  .heading-actions { width: 100%; }
  .heading-actions a { flex: 1; }


  .profile {

    margin-bottom: 25px;

  }


  .report-card {

    flex-direction: column;

    align-items: flex-start;

    padding: 25px;

  }


  .contact-button {

    width: 100%;

  }


  .information-card {

    padding: 22px;

  }

  .summary-grid { gap: 10px; }
  .summary-card { min-height: 92px; padding: 13px; gap: 9px; }
  .summary-icon { width: 36px; height: 36px; flex-basis: 36px; }
  .summary-card div span { font-size: 11px; }
  .summary-card div strong { font-size: 22px; }
  .attendance-overview { grid-template-columns: minmax(0, 1fr) auto; gap: 12px; padding: 17px; }
  .attendance-visual { width: 94px; height: 94px; }
  .attendance-hole { width: 70px; height: 70px; }
  .attendance-hole strong { font-size: 18px; }
  .attendance-legend { grid-template-columns: 1fr; }


  .contact-info {

    flex-direction: column;

    gap: 10px;

  }

}

</style>
