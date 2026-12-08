import { createClient } from "@supabase/supabase-js"

const [correoIngresado, rolIngresado] = process.argv.slice(2)
const rolesValidos = ["director", "preceptor", "coordinador", "secretario", "profesor"]
const correo = String(correoIngresado || "").trim().toLowerCase()
const rol = String(rolIngresado || "").trim().toLowerCase()
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const claveAdmin = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!/^[^@\s]+@escuelasproa\.edu\.ar$/.test(correo) || !rolesValidos.includes(rol)) {
  console.error("Uso: npm run role:set -- correo@escuelasproa.edu.ar director|preceptor|coordinador|secretario|profesor")
  process.exit(1)
}

if (!url || !claveAdmin) {
  console.error("Falta SUPABASE_URL/VITE_SUPABASE_URL o una clave administrativa SUPABASE_SECRET_KEY/SUPABASE_SERVICE_ROLE_KEY.")
  process.exit(1)
}

const supabaseAdmin = createClient(url, claveAdmin, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
})

try {
  const perPage = 1000
  let pagina = 1
  let usuario = null

  while (!usuario) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page: pagina, perPage })
    if (error) throw error
    usuario = data.users.find(item => item.email?.toLowerCase() === correo) || null
    if (usuario || data.users.length < perPage) break
    pagina += 1
  }

  if (!usuario) {
    console.error(`No se encontró una cuenta registrada para ${correo}.`)
    process.exitCode = 1
  } else {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(usuario.id, {
      app_metadata: { ...usuario.app_metadata, role: rol }
    })
    if (error) throw error
    console.log(`Rol ${rol} asignado a ${correo}. Cerrá sesión y volvé a ingresar para actualizarlo en la app.`)
  }
} catch (error) {
  console.error(`No se pudo asignar el rol: ${error?.message || "error desconocido"}`)
  process.exitCode = 1
}
