<template>
  <div class="management-page">
    <aside class="sidebar">
      <router-link to="/home" class="logo sidebar-brand-link">
        <img class="brand-logo" src="./assets/proa.jpg" alt="Logo ProA">
        <div><h2>Tutorías</h2><span>ProA</span></div>
      </router-link>
      <nav class="menu">
        <router-link to="/home" class="menu-item"><span class="icon">⌂</span><span>Inicio</span></router-link>
        <ProfessorAppointmentLink class="menu-item"><span class="icon">＋</span><span>Nueva citación</span></ProfessorAppointmentLink>
        <router-link to="/mis-citaciones" class="menu-item"><span class="icon">▣</span><span>Mis citaciones</span></router-link>
        <RoleCourseLink><span class="icon">▤</span><span>Cursos</span></RoleCourseLink>
        <RoleManagementLink><span class="icon">⚙</span><span>Gestión</span></RoleManagementLink>
        <router-link to="/reportes" class="menu-item"><span class="icon">▥</span><span>Reportes</span></router-link>
        <router-link to="/setting" class="menu-item"><span class="icon">≡</span><span>Configuración</span></router-link>
      </nav>
    </aside>

    <main class="management-content">
      <header class="page-header">
        <div><span class="eyebrow">DIRECCIÓN · COORDINACIÓN · PRECEPTORÍA</span><h1>Gestión escolar</h1><p>Administrá el catálogo compartido que utilizan las tutorías.</p></div>
      </header>

      <p v-if="error" class="notice error" role="alert">{{ error }}</p>
      <p v-if="success" class="notice success" role="status">{{ success }}</p>

      <div class="management-layout">
        <section class="catalog-panel">
          <div class="tabs" role="tablist" aria-label="Secciones de gestión">
            <button v-for="tab in tabs" :key="tab.id" type="button" role="tab" :aria-selected="seccion === tab.id" :class="{ selected: seccion === tab.id }" @click="cambiarSeccion(tab.id)">
              {{ tab.label }} <span>{{ conteos[tab.id] }}</span>
            </button>
          </div>

          <div v-if="cargando" class="empty-state">Cargando datos…</div>
          <template v-else>
            <div v-if="seccion === 'courses'" class="record-list">
              <article v-for="curso in cursos" :key="curso.id" class="record-row">
                <div class="record-icon">▤</div><div class="record-main"><strong>{{ curso.name }} · {{ curso.school_year }}° {{ curso.division }}</strong><span>{{ curso.shift }} · {{ nombreDocente(curso.teacher_id) }}</span></div>
                <div class="record-actions"><button type="button" @click="editarCurso(curso)">Editar</button><button class="delete-action" type="button" @click="eliminar('courses', curso.id)">Eliminar</button></div>
              </article>
              <p v-if="!cursos.length" class="empty-state">Todavía no hay cursos cargados.</p>
            </div>
            <div v-else-if="seccion === 'students'" class="record-list">
              <article v-for="alumno in alumnos" :key="alumno.id" class="record-row">
                <div class="record-icon student">◉</div><div class="record-main"><strong>{{ alumno.full_name }}</strong><span>{{ nombreCurso(alumno.course_id) }}{{ alumno.active ? '' : ' · Inactivo' }}</span></div>
                <div class="record-actions"><button type="button" @click="editarAlumno(alumno)">Editar</button><button class="delete-action" type="button" @click="eliminar('students', alumno.id)">Eliminar</button></div>
              </article>
              <p v-if="!alumnos.length" class="empty-state">Todavía no hay alumnos cargados.</p>
            </div>
            <div v-else class="record-list">
              <article v-for="docente in docentes" :key="docente.id" class="record-row">
                <div class="record-icon teacher">{{ iniciales(docente.full_name) }}</div><div class="record-main"><strong>{{ docente.full_name }}</strong><span>{{ docente.email }}</span></div>
                <div class="record-actions"><button type="button" @click="editarDocente(docente)">Editar</button><button class="delete-action" type="button" @click="eliminar('teacher_directory', docente.id)">Eliminar</button></div>
              </article>
              <p v-if="!docentes.length" class="empty-state">Todavía no hay docentes en el directorio.</p>
            </div>
          </template>
        </section>

        <section class="form-panel">
          <header><span class="form-kicker">{{ editingId ? 'MODIFICAR REGISTRO' : 'NUEVO REGISTRO' }}</span><h2>{{ editingId ? 'Editar' : 'Agregar' }} {{ nombreSeccion }}</h2><p>Los cambios quedan disponibles para los usuarios habilitados.</p></header>
          <form v-if="seccion === 'teachers'" @submit.prevent="guardar">
            <label>Nombre y apellido<input v-model.trim="form.full_name" maxlength="120" required autocomplete="name"></label>
            <label>Correo institucional<input v-model.trim="form.email" type="email" maxlength="254" required autocomplete="email"></label>
            <p class="form-hint">Este directorio no crea cuentas ni asigna permisos. El rol profesor de cada cuenta se habilita por separado desde administración.</p>
            <div class="form-actions"><button v-if="editingId" class="cancel-button" type="button" @click="limpiarFormulario">Cancelar</button><button class="save-button" type="submit" :disabled="guardando">{{ guardando ? 'Guardando…' : 'Guardar docente' }}</button></div>
          </form>
          <form v-else-if="seccion === 'courses'" @submit.prevent="guardar">
            <label>Nombre del curso<input v-model.trim="form.name" maxlength="80" placeholder="Ej.: 1ro" required></label>
            <div class="form-row">
              <label>Año<select v-model.number="form.school_year" required><option v-for="year in 7" :key="year" :value="year">{{ year }}°</option></select></label>
              <label>División<input v-model.trim="form.division" maxlength="20" placeholder="A" required></label>
            </div>
            <label>Turno<select v-model="form.shift" required><option>Mañana</option><option>Tarde</option><option>Vespertino</option></select></label>
            <label>Docente a cargo<select v-model="form.teacher_id"><option value="">Sin asignar</option><option v-for="docente in docentes" :key="docente.id" :value="docente.id">{{ docente.full_name }}</option></select></label>
            <div class="form-actions"><button v-if="editingId" class="cancel-button" type="button" @click="limpiarFormulario">Cancelar</button><button class="save-button" type="submit" :disabled="guardando">{{ guardando ? 'Guardando…' : 'Guardar curso' }}</button></div>
          </form>
          <form v-else @submit.prevent="guardar">
            <label>Nombre y apellido<input v-model.trim="form.full_name" maxlength="120" required autocomplete="name"></label>
            <label>Curso<select v-model="form.course_id" required><option value="" disabled>Seleccioná un curso</option><option v-for="curso in cursos" :key="curso.id" :value="curso.id">{{ curso.name }} · {{ curso.school_year }}° {{ curso.division }}</option></select></label>
            <label class="check-label"><input v-model="form.active" type="checkbox"> Alumno activo</label>
            <div class="form-actions"><button v-if="editingId" class="cancel-button" type="button" @click="limpiarFormulario">Cancelar</button><button class="save-button" type="submit" :disabled="guardando">{{ guardando ? 'Guardando…' : 'Guardar alumno' }}</button></div>
          </form>
        </section>
      </div>
      <p class="privacy-note">El permiso de edición se valida también en Supabase. Los profesores solo pueden consultar cursos y alumnos para crear sus tutorías.</p>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue"
import { supabase } from "./lib/supabase.js"
import RoleCourseLink from "./components/RoleCourseLink.vue"
import RoleManagementLink from "./components/RoleManagementLink.vue"
import ProfessorAppointmentLink from "./components/ProfessorAppointmentLink.vue"

const tabs = [
  { id: "courses", label: "Cursos", table: "courses" },
  { id: "students", label: "Alumnos", table: "students" },
  { id: "teachers", label: "Docentes", table: "teacher_directory" }
]
const seccion = ref("courses")
const cursos = ref([])
const alumnos = ref([])
const docentes = ref([])
const cargando = ref(true)
const guardando = ref(false)
const error = ref("")
const success = ref("")
const editingId = ref("")
const form = reactive({ name: "", school_year: 1, division: "A", shift: "Mañana", teacher_id: "", full_name: "", email: "", course_id: "", active: true })
const conteos = computed(() => ({ courses: cursos.value.length, students: alumnos.value.length, teachers: docentes.value.length }))
const nombreSeccion = computed(() => tabs.find(tab => tab.id === seccion.value)?.label.toLowerCase() || "registro")

onMounted(cargarCatalogos)

async function cargarCatalogos() {
  cargando.value = true
  error.value = ""
  try {
    const [courseResult, studentResult, teacherResult] = await Promise.all([
      supabase.from("courses").select("id,name,school_year,division,shift,teacher_id").order("school_year").order("division"),
      supabase.from("students").select("id,full_name,course_id,active").order("full_name"),
      supabase.from("teacher_directory").select("id,full_name,email").order("full_name")
    ])
    const failed = [courseResult, studentResult, teacherResult].find(result => result.error)
    if (failed?.error) throw failed.error
    cursos.value = courseResult.data || []
    alumnos.value = studentResult.data || []
    docentes.value = teacherResult.data || []
  } catch (loadError) {
    error.value = loadError?.code === "42P01" || loadError?.code === "PGRST205"
      ? "La base todavía no tiene las tablas de gestión. Aplicá la migración de Supabase incluida en el proyecto."
      : "No se pudieron cargar los catálogos. Verificá los permisos y la conexión."
  } finally {
    cargando.value = false
  }
}

function cambiarSeccion(id) {
  seccion.value = id
  limpiarFormulario()
  error.value = ""
  success.value = ""
}

function limpiarFormulario() {
  editingId.value = ""
  Object.assign(form, { name: "", school_year: 1, division: "A", shift: "Mañana", teacher_id: "", full_name: "", email: "", course_id: "", active: true })
}

function editarCurso(curso) { seccion.value = "courses"; editingId.value = curso.id; Object.assign(form, curso) }
function editarAlumno(alumno) { seccion.value = "students"; editingId.value = alumno.id; Object.assign(form, alumno) }
function editarDocente(docente) { seccion.value = "teachers"; editingId.value = docente.id; Object.assign(form, docente) }

async function guardar() {
  error.value = ""
  success.value = ""
  guardando.value = true
  const table = tabs.find(tab => tab.id === seccion.value).table
  const payload = seccion.value === "courses"
    ? { name: form.name.trim(), school_year: Number(form.school_year), division: form.division.trim(), shift: form.shift, teacher_id: form.teacher_id || null }
    : seccion.value === "students"
      ? { full_name: form.full_name.trim(), course_id: form.course_id, active: Boolean(form.active) }
      : { full_name: form.full_name.trim(), email: form.email.trim().toLowerCase() }
  try {
    const query = editingId.value
      ? supabase.from(table).update(payload).eq("id", editingId.value)
      : supabase.from(table).insert(payload)
    const { error: saveError } = await query
    if (saveError) throw saveError
    success.value = `${nombreSeccion.value[0].toUpperCase()}${nombreSeccion.value.slice(1)} ${editingId.value ? "actualizado" : "agregado"}.`
    limpiarFormulario()
    await cargarCatalogos()
  } catch (saveError) {
    error.value = saveError?.code === "23505"
      ? "Ya existe un curso para ese año y división o un docente con ese correo."
      : "No se pudo guardar el registro. Revisá los datos y tu permiso de gestión."
  } finally {
    guardando.value = false
  }
}

async function eliminar(table, id) {
  const entity = table === "courses" ? "curso" : table === "students" ? "alumno" : "docente"
  if (!window.confirm(`¿Eliminar este ${entity}? Esta acción no se puede deshacer.`)) return
  error.value = ""
  success.value = ""
  const { error: deleteError } = await supabase.from(table).delete().eq("id", id)
  if (deleteError) {
    error.value = table === "courses" ? "No se puede eliminar el curso porque todavía tiene alumnos asignados." : "No se pudo eliminar el registro. Verificá el permiso de gestión."
    return
  }
  success.value = `${entity[0].toUpperCase()}${entity.slice(1)} eliminado.`
  await cargarCatalogos()
}

function nombreCurso(id) {
  const curso = cursos.value.find(item => item.id === id)
  return curso ? `${curso.name} · ${curso.school_year}° ${curso.division}` : "Curso no disponible"
}
function nombreDocente(id) { return docentes.value.find(item => item.id === id)?.full_name || "Docente sin asignar" }
function iniciales(nombre) { return String(nombre || "").split(/\s+/).slice(0, 2).map(item => item[0]).join("").toUpperCase() }
</script>

<style scoped>
.management-page { min-height: 100vh; display: flex; background: #f4f7fa; color: #263544; }
.sidebar { width: 250px; min-width: 250px; min-height: 100vh; padding: 20px 15px; background: #fff; border-right: 1px solid #d7e0e8; }
.logo { display: flex; align-items: center; gap: 10px; padding: 5px 10px 22px; border-bottom: 1px solid #e5eaf0; }
.logo h2 { margin: 0; font-size: 17px; }.logo span { color: #718096; font-size: 12px; }
.menu { display: flex; flex-direction: column; gap: 5px; margin-top: 20px; }
.menu-item { display: flex; min-height: 44px; align-items: center; gap: 13px; padding: 0 13px; border-radius: 9px; color: #596a79; text-decoration: none; }
.menu-item:hover, .menu-item.router-link-active { color: #173e64; background: #dce7f1; }
.icon { width: 22px; text-align: center; }
.management-content { width: min(1280px, calc(100% - 250px)); margin: 0 auto; padding: 34px 42px 50px; }
.page-header { margin-bottom: 22px; padding-bottom: 18px; border-bottom: 1px solid #d4dee7; }.page-header h1 { margin: 7px 0; color: #263849; font-size: 30px; }.page-header p { margin: 0; color: #718096; }.eyebrow, .form-kicker { color: #718096; font-size: 10px; font-weight: 800; letter-spacing: .12em; }
.management-layout { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(300px, .7fr); gap: 20px; align-items: start; }
.catalog-panel, .form-panel { overflow: hidden; border: 1px solid #d5dee7; border-radius: 13px; background: #fff; box-shadow: 0 4px 18px #24394b0b; }
.tabs { display: flex; gap: 5px; padding: 12px; border-bottom: 1px solid #e7edf2; background: #f8fafc; }.tabs button { display: flex; gap: 8px; align-items: center; padding: 9px 12px; border: 0; border-radius: 8px; background: transparent; color: #627386; font-size: 12px; font-weight: 650; }.tabs button.selected { color: #173e64; background: #dce7f1; }.tabs button span { display: grid; min-width: 20px; height: 20px; place-items: center; border-radius: 99px; background: #fff; font-size: 10px; }
.record-list { padding: 4px 16px; }.record-row { display: flex; align-items: center; gap: 12px; min-height: 66px; border-bottom: 1px solid #edf1f4; }.record-row:last-of-type { border-bottom: 0; }.record-icon { display: grid; width: 36px; height: 36px; flex: 0 0 36px; place-items: center; border-radius: 10px; background: #e8eef8; color: #355b83; font-weight: 700; font-size: 12px; }.record-icon.student { color: #27724b; background: #e8f5ec; }.record-icon.teacher { color: #774b9b; background: #f2eafa; }.record-main { display: grid; min-width: 0; flex: 1; gap: 4px; }.record-main strong { overflow: hidden; color: #2d3d4c; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }.record-main span { overflow: hidden; color: #788696; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }.record-actions { display: flex; gap: 4px; }.record-actions button { padding: 7px 9px; border: 0; border-radius: 7px; background: transparent; color: #355b83; font-size: 11px; font-weight: 650; }.record-actions button:hover { background: #edf3f8; }.record-actions .delete-action { color: #a04444; }
.form-panel { padding: 22px; }.form-panel header { margin-bottom: 20px; }.form-panel h2 { margin: 6px 0; color: #293c4f; font-size: 19px; }.form-panel header p { margin: 0; color: #788696; font-size: 12px; line-height: 1.5; }.form-panel form { display: grid; gap: 15px; }.form-panel label { display: grid; gap: 7px; color: #566779; font-size: 12px; font-weight: 650; }.form-panel input:not([type="checkbox"]), .form-panel select { width: 100%; min-height: 40px; padding: 8px 10px; border: 1px solid #cbd5df; border-radius: 8px; background: #fff; color: #263544; font-size: 13px; }.form-row { display: grid; grid-template-columns: .7fr 1fr; gap: 12px; }.form-panel label.check-label { display: flex; align-items: center; grid-template-columns: auto 1fr; }.check-label input { accent-color: #214e78; }.form-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }.form-actions button { min-height: 39px; padding: 0 13px; border: 1px solid #cbd5df; border-radius: 8px; font-size: 12px; font-weight: 650; }.save-button { border-color: #214e78 !important; background: #214e78; color: #fff; }.save-button:disabled { opacity: .6; cursor: wait; }.cancel-button { background: #fff; color: #596a79; }
.form-hint { margin: -3px 0 0; color: #788696; font-size: 11px; line-height: 1.5; }.notice { padding: 11px 14px; border-radius: 8px; font-size: 13px; }.notice.error { color: #9c3d38; background: #fff0ee; }.notice.success { color: #28704b; background: #e8f5ec; }.empty-state { padding: 22px; color: #778696; text-align: center; font-size: 13px; }.privacy-note { margin: 16px 2px; color: #778696; font-size: 11px; line-height: 1.5; }
html[data-theme="dark"] #app .management-page { color: var(--ui-ink); background: var(--ui-page); }
html[data-theme="dark"] #app .management-page .sidebar,
html[data-theme="dark"] #app .management-page .catalog-panel,
html[data-theme="dark"] #app .management-page .form-panel { color: var(--ui-ink); background: var(--ui-surface); border-color: var(--ui-border); }
html[data-theme="dark"] #app .management-page :is(.page-header h1, .form-panel h2, .record-main strong) { color: var(--ui-ink); }
html[data-theme="dark"] #app .management-page :is(.page-header, .tabs, .record-row) { border-color: var(--ui-border); }
html[data-theme="dark"] #app .management-page .tabs { background: #20272d; }
html[data-theme="dark"] #app .management-page .tabs button { color: var(--ui-muted); }
html[data-theme="dark"] #app .management-page .tabs button.selected { color: var(--ui-ink); background: #344452; }
html[data-theme="dark"] #app .management-page .tabs button span { color: var(--ui-ink); background: #303b44; }
html[data-theme="dark"] #app .management-page :is(.page-header p, .form-panel header p, .form-panel label, .form-hint, .record-main span, .privacy-note, .empty-state) { color: var(--ui-muted); }
html[data-theme="dark"] #app .management-page .form-panel :is(input, select) { color: var(--ui-ink); background: #1d242a; border-color: var(--ui-border); }
html[data-theme="dark"] #app .management-page .record-actions button { color: #a8c7e0; }
html[data-theme="dark"] #app .management-page .record-actions .delete-action { color: #eeaaa4; }
html[data-theme="dark"] #app .management-page .notice.error { color: #f1b0aa; background: #412a2b; }
html[data-theme="dark"] #app .management-page .notice.success { color: #a6dfba; background: #253c30; }
@media (max-width: 1000px) { .management-layout { grid-template-columns: 1fr; } .management-content { padding: 30px 24px; } }
@media (max-width: 600px) { .management-page { display: block; }.sidebar { width: 100%; min-width: 0; min-height: 0; padding: 14px; }.menu { flex-direction: row; overflow-x: auto; }.menu-item { flex: 0 0 auto; }.management-content { width: 100%; padding: 24px 14px; }.record-row { flex-wrap: wrap; padding: 10px 0; }.record-actions { margin-left: auto; }.tabs { overflow-x: auto; }.tabs button { flex: 0 0 auto; } }
</style>
