<template>
  <div class="pagina">

    <!-- BARRA LATERAL -->
    <aside class="sidebar">
      <router-link to="/home" class="logo sidebar-brand-link">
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

        <ProfessorAppointmentLink class="menu-item active">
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

    <!-- CONTENIDO -->
    <main class="main-content">
      <header class="header">
        <div>
          <h1>Nueva citación</h1>
          <p>Programá una nueva tutoría para un estudiante</p>
        </div>
      </header>

      <section class="form-card">
        <div class="form-title">
          <div class="form-icon">◷</div>
          <div>
            <h2>Datos de la tutoría</h2>
            <p>Completá los datos para crear la citación.</p>
          </div>
        </div>

        <form @submit.prevent="crearCitacion">
          <div class="form-grid">
            <div class="campo">
              <label for="curso">Curso</label>
              <select id="curso" v-model="cursoId" required :disabled="cargandoCatalogos">
                <option value="" disabled>{{ cargandoCatalogos ? "Cargando cursos…" : "Seleccioná tu curso" }}</option>
                <option v-for="curso in cursosDisponibles" :key="curso.id" :value="curso.id">{{ etiquetaCurso(curso) }}</option>
              </select>
            </div>

            <div class="campo">
              <label for="materia">Materia</label>
              <select id="materia" v-model="materia" required>
                <option value="" disabled>Seleccioná una materia</option>
                <option v-for="opcion in materiasDisponibles" :key="opcion" :value="opcion">{{ opcion }}</option>
              </select>
            </div>

            <div class="campo">
              <label for="estudiante">Estudiante</label>
              <select id="estudiante" v-model="estudiante" required>
                <option value="" disabled>{{ cursoId ? "Seleccioná un estudiante" : "Primero seleccioná el curso" }}</option>
                <option v-for="alumno in estudiantesDisponibles" :key="alumno.id" :value="alumno.id">{{ alumno.full_name }}</option>
              </select>
              <small class="campo-ayuda">{{ cursoId ? `${estudiantesDisponibles.length} estudiantes activos en el curso.` : "Elegí un curso para cargar sus estudiantes." }}</small>
            </div>

            <div class="campo campo-completo">
              <label for="docente">Docente</label>
              <input id="docente" type="text" :value="docenteActual" disabled>
            </div>

            <div class="campo">
              <label for="fecha">Día de la tutoría</label>
              <input id="fecha" v-model="fecha" :min="fechaMinima" type="date" required>
            </div>

            <div class="campo horario-campo">
              <label for="hora">Horario</label>
              <div class="hora-input-wrap">
                <span class="hora-icon" aria-hidden="true">◷</span>
                <input
                  id="hora"
                  v-model="hora"
                  type="time"
                  min="08:00"
                  max="18:00"
                  step="1800"
                  list="horarios-disponibles"
                  required
                  @input="mensaje = ''"
                >
              </div>
              <datalist id="horarios-disponibles">
                <option v-for="horario in horariosDisponibles" :key="horario" :value="horario" />
              </datalist>
              <small class="campo-ayuda">Elegí un horario entre las 08:00 y las 18:00, en intervalos de 30 minutos.</small>
            </div>
          </div>

          <div v-if="hora && fecha" class="horario-resumen" aria-live="polite">
            <span class="resumen-icon">✓</span>
            <span>Tutoría programada para el <strong>{{ fechaFormateada }}</strong> a las <strong>{{ hora }}</strong>.</span>
          </div>

          <p v-if="mensaje" class="mensaje">{{ mensaje }}</p>

          <div class="acciones">
            <button type="button" class="btn-cancelar" @click="cancelar">
              Cancelar
            </button>
            <button type="submit" class="btn-crear" :disabled="guardando || cargandoCatalogos || !cursosDisponibles.length">
              {{ guardando ? "Guardando…" : "Crear citación" }}
            </button>
          </div>
        </form>
      </section>
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { supabase } from "./lib/supabase.js"
import { roleCanCreateAppointments, getRoleForUser } from "./lib/roles.js"
import RoleCourseLink from "./components/RoleCourseLink.vue"
import RoleManagementLink from "./components/RoleManagementLink.vue"
import ProfessorAppointmentLink from "./components/ProfessorAppointmentLink.vue"

const router = useRouter()

const cursoId = ref("")
const materia = ref("")
const perfilDocente = ref("")
const estudiante = ref("")
const fecha = ref("")
const hora = ref("")
const mensaje = ref("")
const cursosDisponibles = ref([])
const cargandoCatalogos = ref(true)
const guardando = ref(false)
const materiasDisponibles = [
  "Física",
  "Historia",
  "Psicología",
  "Matemática",
  "Lengua y Literatura",
  "T.I.A. e Inglés",
  "Geografía",
  "Educación Física",
  "Biología",
  "Química",
  "Ciudadanía y Participación"
]
const horariosDisponibles = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00"
]
// Usa la fecha local para que el límite no cambie por la diferencia horaria UTC.
const hoy = new Date()
const fechaMinima = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`
const fechaFormateada = computed(() => {
  if (!fecha.value) return ""
  return new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "long", year: "numeric" })
    .format(new Date(`${fecha.value}T00:00:00`))
})

const estudiantesDisponibles = ref([])
const cursoActual = computed(() => cursosDisponibles.value.find(curso => curso.id === cursoId.value) || null)
const ano = computed(() => cursoActual.value ? etiquetaCurso(cursoActual.value) : "")
const estudianteActual = computed(() => estudiantesDisponibles.value.find(alumno => alumno.id === estudiante.value) || null)
const docenteActual = computed(() => cursoActual.value?.teacher_directory?.full_name || perfilDocente.value || "Docente sin asignar")
let tokenCargaAlumnos = 0

onMounted(async () => {
  try {
    const { data, error: authError } = await supabase.auth.getUser()
    if (authError || !data.user) {
      mensaje.value = "Tu sesión venció. Iniciá sesión de nuevo para crear una citación."
      return
    }
    if (!roleCanCreateAppointments(getRoleForUser(data.user))) {
      mensaje.value = "Solo las cuentas habilitadas con rol de profesor pueden crear tutorías."
      await router.replace({ path: "/home", query: { accesoDenegado: "crear-citacion" } })
      return
    }

    const metadata = data.user.user_metadata || {}
    const nombre = metadata.profile_nombre || metadata.full_name || data.user.email?.split("@")[0] || "Docente"
    perfilDocente.value = [nombre, metadata.profile_apellido].filter(Boolean).join(" ")

    const { data: cursos, error: courseError } = await supabase
      .from("courses")
      .select("id,name,school_year,division,shift,teacher_directory(full_name,email)")
      .order("school_year")
      .order("division")
    if (courseError) throw courseError
    cursosDisponibles.value = cursos || []
    if (!cursosDisponibles.value.length) {
      mensaje.value = "No tenés cursos asignados. Pedile a dirección, coordinación o preceptoría que te asigne un curso."
    }
  } catch (loadError) {
    mensaje.value = loadError?.code === "42P01" || loadError?.code === "PGRST205"
      ? "El catálogo compartido todavía no está configurado en Supabase."
      : "No se pudieron cargar tus cursos. Verificá que tengas cursos asignados e intentá de nuevo."
  } finally {
    cargandoCatalogos.value = false
  }
})

watch(cursoId, async id => {
  estudiante.value = ""
  estudiantesDisponibles.value = []
  const token = ++tokenCargaAlumnos
  if (!id) return
  const { data, error: studentError } = await supabase
    .from("students")
    .select("id,full_name")
    .eq("course_id", id)
    .eq("active", true)
    .order("full_name")
  if (token !== tokenCargaAlumnos) return
  if (studentError) {
    mensaje.value = "No se pudieron cargar los alumnos de este curso. Verificá los permisos e intentá de nuevo."
    return
  }
  estudiantesDisponibles.value = data || []
})

function etiquetaCurso(curso) {
  return `${curso.name} · ${curso.school_year}° ${curso.division}`
}

async function crearCitacion() {
  if (guardando.value) return
  mensaje.value = ""
  guardando.value = true
  try {
    if (!cursoActual.value) {
      mensaje.value = "Seleccioná un curso asignado válido."
      return
    }

    if (!materiasDisponibles.includes(materia.value)) {
      mensaje.value = "Seleccioná una materia."
      return
    }

    if (!estudianteActual.value) {
      mensaje.value = "Seleccioná un estudiante de la lista."
      return
    }

    if (!fecha.value || fecha.value < fechaMinima) {
      mensaje.value = "Elegí una fecha de hoy en adelante."
      return
    }

    if (!horariosDisponibles.includes(hora.value)) {
      mensaje.value = "Seleccioná un horario entre las 08:00 y las 18:00, en intervalos de 30 minutos."
      return
    }

    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError || !auth.user) {
      mensaje.value = "Tu sesión venció. Iniciá sesión de nuevo para crear una citación."
      return
    }

    const { data: horarioOcupado, error: consultaHorarioError } = await supabase
      .from("tutoring_appointments")
      .select("id")
      .eq("created_by", auth.user.id)
      .eq("session_date", fecha.value)
      .eq("session_time", hora.value)
      .maybeSingle()
    if (consultaHorarioError) throw consultaHorarioError
    if (horarioOcupado) {
      mensaje.value = "Ya tenés una tutoría agendada para esa fecha y horario. Elegí otro momento."
      return
    }

    const { error: insertError } = await supabase.from("tutoring_appointments").insert({
      created_by: auth.user.id,
      course_id: cursoActual.value.id,
      student_id: estudianteActual.value.id,
      subject: materia.value,
      session_date: fecha.value,
      session_time: hora.value,
      status: "pendiente"
    })
    if (insertError) {
      if (insertError.code === "23505") {
        mensaje.value = "Ya tenés una tutoría agendada para esa fecha y horario. Elegí otro momento."
        return
      }
      throw insertError
    }

    await router.push("/mis-citaciones")
  } catch (error) {
    mensaje.value = error?.code === "42P01" || error?.code === "PGRST205"
      ? "La gestión de tutorías todavía no está configurada en Supabase."
      : error?.code === "42501"
        ? "Tu rol no tiene permiso para crear tutorías o el curso ya no está asignado a tu cuenta."
        : "No se pudo guardar la citación. Revisá tu conexión e intentá de nuevo."
  } finally {
    guardando.value = false
  }
}

function cancelar() {
  router.push("/home")
}
</script>

<style scoped>
* {
  box-sizing: border-box;
}

.pagina {
  min-height: 100vh;
  display: flex;
  background: #f5f6fa;
  color: #252936;
  font-family: Arial, Helvetica, sans-serif;
}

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

.main-content {
  width: calc(100% - 250px);
  margin-left: 250px;
  padding: 30px 40px 50px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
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

.user-area {
  display: flex;
  align-items: center;
  gap: 25px;
}

.notification {
  font-size: 21px;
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
}

.user strong,
.user small {
  display: block;
}

.user strong {
  font-size: 14px;
}

.user small {
  margin-top: 3px;
  color: #777;
  font-size: 12px;
}

.form-card {
  max-width: 820px;
  background: white;
  border: 1px solid #e4e6eb;
  border-radius: 12px;
  padding: 30px;
}

.form-title {
  display: flex;
  align-items: center;
  gap: 15px;
  padding-bottom: 25px;
  margin-bottom: 25px;
  border-bottom: 1px solid #eeeeee;
}

.form-icon {
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eef0ff;
  border-radius: 10px;
  font-size: 23px;
}

.form-title h2 {
  margin: 0;
  font-size: 20px;
}

.form-title p {
  margin: 5px 0 0;
  color: #777;
  font-size: 13px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 22px;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.campo-completo {
  grid-column: 1 / -1;
}

label {
  font-size: 14px;
  font-weight: bold;
}

select,
input {
  width: 100%;
  height: 45px;
  padding: 0 13px;
  border: 1px solid #dfe1e7;
  border-radius: 8px;
  background: white;
  color: #333;
  font-size: 14px;
  outline: none;
}

select:focus,
input:focus {
  border-color: #4f5bd5;
  box-shadow: 0 0 0 3px rgba(79, 91, 213, .12);
}

.horario-campo {
  position: relative;
}

.hora-input-wrap {
  position: relative;
}

.hora-input-wrap input {
  padding-left: 42px;
}

.hora-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  z-index: 1;
  color: #4f5bd5;
  font-size: 20px;
  line-height: 1;
  transform: translateY(-50%);
  pointer-events: none;
}

.campo-ayuda {
  color: #7b8190;
  font-size: 12px;
  line-height: 1.4;
}

.btn-cambiar-nombres {
  align-self: start;
  justify-self: start;
  min-height: 38px;
  padding: 0 12px;
  border: 1px solid #dfe1e7;
  border-radius: 8px;
  background: #fff;
  color: #4b5275;
  font-size: 12px;
  cursor: pointer;
}

.btn-cambiar-nombres:hover {
  border-color: #4f5bd5;
  color: #4352c7;
}

.horario-resumen {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 24px;
  padding: 13px 15px;
  border: 1px solid #dfe3ff;
  border-radius: 9px;
  background: #f5f6ff;
  color: #4b5275;
  font-size: 13px;
}

.resumen-icon {
  display: inline-flex;
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #4f5bd5;
  color: #fff;
  font-weight: bold;
}

.horario-resumen strong {
  color: #3f48b4;
}

input:disabled {
  background: #f4f5f7;
  color: #666;
  cursor: not-allowed;
}

.mensaje {
  margin: 22px 0 0;
  color: #4352c7;
  font-size: 14px;
  font-weight: bold;
}

.acciones {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 30px;
  padding-top: 22px;
  border-top: 1px solid #eeeeee;
}

.acciones button {
  min-width: 145px;
  height: 43px;
  padding: 0 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
}

.btn-cancelar {
  background: white;
  color: #d14b5a;
  border: 1px solid #e6a5ad;
}

.btn-cancelar:hover {
  background: #fff5f6;
}

.btn-crear {
  background: #4f5bd5;
  color: white;
  border: 1px solid #4f5bd5;
}

.btn-crear:hover {
  background: #4352c7;
}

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

  .form-grid {
    grid-template-columns: 1fr;
  }

  .campo-completo {
    grid-column: auto;
  }
}

@media (max-width: 600px) {
  .header {
    align-items: flex-start;
  }

  .user-area {
    gap: 10px;
  }

  .user > div:last-child {
    display: none;
  }

  .form-card {
    padding: 20px;
  }

  .acciones {
    flex-direction: column-reverse;
  }

  .acciones button {
    width: 100%;
  }
}
</style>
