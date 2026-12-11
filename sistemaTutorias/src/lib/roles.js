import { supabase } from "./supabase.js"

export const ROLES = ["director", "preceptor", "coordinador", "secretario", "profesor"]
export const MANAGEMENT_ROLES = ["director", "coordinador", "preceptor"]

// app_metadata solo puede asignarse desde un contexto administrativo de confianza.
export function getRoleForUser(user) {
  const role = String(user?.app_metadata?.role || "").trim().toLowerCase()
  return ROLES.includes(role) ? role : "sin_asignar"
}

export function roleCanCreateAppointments(role) {
  return role === "profesor"
}

export function roleCanManageAppointments(role) {
  return MANAGEMENT_ROLES.includes(role)
}

export function roleCanAccessCourses(role) {
  return roleCanManageAppointments(role) || role === "secretario"
}

export async function getCurrentRole() {
  try {
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) return "sin_asignar"
    return getRoleForUser(data.user)
  } catch {
    return "sin_asignar"
  }
}
