// Datos locales separados por el identificador único de la cuenta autenticada.
export function userStorageKey(userId, name) {
  if (!userId) throw new Error("Se necesita una cuenta activa para guardar estos datos.")
  return `sistemaTutorias:user:${encodeURIComponent(userId)}:${name}`
}

export function readUserJson(userId, name, fallback) {
  if (!userId) return fallback
  try {
    const value = JSON.parse(localStorage.getItem(userStorageKey(userId, name)) || "null")
    return value ?? fallback
  } catch {
    return fallback
  }
}

export function writeUserJson(userId, name, value) {
  localStorage.setItem(userStorageKey(userId, name), JSON.stringify(value))
}
