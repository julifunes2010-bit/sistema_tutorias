// Datos locales separados por el identificador único de la cuenta autenticada.
export function userStorageKey(userId, name) {
  if (!userId) throw new Error("Se necesita una cuenta activa para guardar estos datos.")
  return `sistemaTutorias:user:${encodeURIComponent(userId)}:${name}`
}

export function readUserJson(userId, name, fallback) {
  if (!userId) return fallback
  try {
    if (typeof localStorage === "undefined") return fallback
    const value = JSON.parse(localStorage.getItem(userStorageKey(userId, name)) || "null")
    return value ?? fallback
  } catch {
    return fallback
  }
}

export function writeUserJson(userId, name, value) {
  if (typeof localStorage === "undefined") throw new Error("El almacenamiento local no está disponible.")
  localStorage.setItem(userStorageKey(userId, name), JSON.stringify(value))
}
