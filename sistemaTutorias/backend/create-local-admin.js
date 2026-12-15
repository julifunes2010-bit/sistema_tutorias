import crypto from "crypto"
import { createInterface } from "readline/promises"
import { stdin, stdout } from "process"
import { createLocalStorage } from "./local-storage.js"

const entrada = createInterface({ input: stdin, output: stdout })
let emailIngresado
let password

if (stdin.isTTY) {
  try {
    emailIngresado = await entrada.question("Correo institucional del director: ")
    password = await entrada.question("Contraseña inicial (mínimo 6 caracteres): ")
  } finally {
    entrada.close()
  }
} else {
  entrada.close()
  let contenido = ""
  for await (const fragmento of stdin) contenido += fragmento
  const [correo, contrasena] = contenido.split(/\r?\n/)
  emailIngresado = correo
  password = contrasena
}

const email = String(emailIngresado || "").trim().toLowerCase()
password = String(password || "")

if (!/^[a-zA-Z0-9._%+-]+@escuelasproa\.edu\.ar$/.test(email)) {
  throw new Error("Ingresá un correo institucional @escuelasproa.edu.ar.")
}
if (password.length < 6) {
  throw new Error("La contraseña debe tener al menos 6 caracteres.")
}

const salt = crypto.randomBytes(16)
const passwordHash = crypto.scryptSync(password, salt, 64)
const storage = createLocalStorage()
const cuentas = await storage.readTable("app_users")
if (cuentas.some(cuenta => cuenta.email === email)) {
  throw new Error("Ya existe una cuenta con ese correo en el almacenamiento local.")
}

await storage.insertRows("app_users", [{
  email,
  salt: salt.toString("base64"),
  password_hash: passwordHash.toString("base64"),
  role: "director",
  courses_assigned: [],
  subjects_assigned: [],
  course_subject_assignments: []
}])

console.log("Cuenta local de director creada.")
