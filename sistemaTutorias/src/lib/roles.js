import { supabase } from "./supabase.js"

export const ROLES = ["director", "preceptor", "coordinador", "secretario", "profesor"]

// app_metadata solo puede asignarse desde un contexto administrativo de confianza.
export function getRoleForUser(user) {
  const role = String(user?.app_metadata?.role || "").trim().toLowerCase()
  return ROLES.includes(role) ? role : "profesor"
}

export function roleCanAccessCourses(role) {
  return ROLES.includes(role) && role !== "profesor"
}

export async function getCurrentRole() {
  try {
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) return "profesor"
    return getRoleForUser(data.user)
  } catch {
    return "profesor"
  }
}
