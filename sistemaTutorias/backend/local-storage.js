import crypto from "crypto"
import fs from "fs/promises"
import path from "path"
import { fileURLToPath } from "url"

const directory = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_FILE = path.join(directory, "local-data.json")

function createEmptyDatabase() {
  return {
    tables: {
      app_users: [],
      registration_requests: [],
      course_students: [],
      course_subject_catalog: [],
      tutoring_schedules: [],
      tutorias: [],
      tutoria_students: []
    }
  }
}

export function createLocalStorage(filePath = process.env.LOCAL_DATA_FILE || DEFAULT_FILE) {
  let queue = Promise.resolve()

  async function readDatabase() {
    try {
      const database = JSON.parse(await fs.readFile(filePath, "utf8"))
      if (!database || typeof database !== "object" || !database.tables || typeof database.tables !== "object") {
        throw new Error("El archivo de datos locales tiene un formato inválido.")
      }

      for (const table of Object.keys(createEmptyDatabase().tables)) {
        if (database.tables[table] === undefined) database.tables[table] = []
        if (!Array.isArray(database.tables[table])) {
          throw new Error(`La tabla local ${table} tiene un formato inválido.`)
        }
      }
      return database
    } catch (error) {
      if (error.code === "ENOENT") return createEmptyDatabase()
      throw error
    }
  }

  async function writeDatabase(database) {
    await fs.mkdir(path.dirname(filePath), { recursive: true })
    const temporaryPath = `${filePath}.${process.pid}.${crypto.randomUUID()}.tmp`
    try {
      await fs.writeFile(temporaryPath, JSON.stringify(database, null, 2), "utf8")
      await fs.rename(temporaryPath, filePath)
    } catch (error) {
      try {
        await fs.rm(temporaryPath, { force: true })
      } catch (cleanupError) {
        throw new AggregateError([error, cleanupError], "No se pudo guardar ni limpiar el archivo local temporal.")
      }
      throw error
    }
  }

  function serialize(operation) {
    const result = queue.then(operation)
    queue = result.catch(() => {})
    return result
  }

  return {
    readTable(table) {
      return serialize(async () => {
        const database = await readDatabase()
        return database.tables[table] ? structuredClone(database.tables[table]) : []
      })
    },

    replaceTable(table, rows) {
      return serialize(async () => {
        const database = await readDatabase()
        database.tables[table] = structuredClone(rows)
        await writeDatabase(database)
      })
    },

    insertRows(table, rows) {
      return serialize(async () => {
        const database = await readDatabase()
        const currentRows = database.tables[table] || []
        const uniques = {
          app_users: [["email"]],
          registration_requests: [["email"]],
          course_subject_catalog: [["name"]],
          tutoring_schedules: [["course_id", "subject"]],
          course_students: [["course_id", "name", "last_name"]],
          tutoria_students: [["tutoria_id", "student_id"]]
        }[table] || []

        for (const uniqueFields of uniques) {
          const uniqueKey = row => uniqueFields.map(field => {
            const value = row[field] ?? ""
            if (table === "course_students" && ["name", "last_name"].includes(field) && typeof value === "string") {
              return value.trim().toLocaleLowerCase("es")
            }
            if (["tutoring_schedules", "course_subject_catalog"].includes(table) &&
              ["subject", "name"].includes(field) && typeof value === "string") {
              return value.trim().toLocaleLowerCase("es")
            }
            return value
          }).join("\0")
          const seen = new Set(currentRows.map(uniqueKey))
          for (const row of rows) {
            const key = uniqueKey(row)
            if (seen.has(key)) {
              const error = new Error("Ya existe un registro con esos datos.")
              error.code = "23505"
              error.status = 409
              throw error
            }
            seen.add(key)
          }
        }

        database.tables[table] = [...currentRows, ...structuredClone(rows)]
        await writeDatabase(database)
      })
    },

    updateRows(table, predicate, update) {
      return serialize(async () => {
        const database = await readDatabase()
        const rows = database.tables[table] || []
        if (table === "tutoring_schedules") {
          const updatedRows = rows.map(row => predicate(row) ? { ...row, ...structuredClone(update) } : row)
          const keys = new Set()
          for (const row of updatedRows) {
            const key = `${row.course_id}\0${String(row.subject || "").trim().toLocaleLowerCase("es")}`
            if (keys.has(key)) {
              const error = new Error("Ya existe un horario para ese curso y materia.")
              error.code = "23505"
              error.status = 409
              throw error
            }
            keys.add(key)
          }
        }
        if (table === "course_subject_catalog") {
          const updatedRows = rows.map(row => predicate(row) ? { ...row, ...structuredClone(update) } : row)
          const names = new Set()
          for (const row of updatedRows) {
            const name = String(row.name || "").trim().toLocaleLowerCase("es")
            if (names.has(name)) {
              const error = new Error("Ya existe una materia con ese nombre.")
              error.code = "23505"
              error.status = 409
              throw error
            }
            names.add(name)
          }
        }
        let matched = 0
        database.tables[table] = rows.map(row => {
          if (!predicate(row)) return row
          matched += 1
          return { ...row, ...structuredClone(update) }
        })
        if (matched > 0) await writeDatabase(database)
        return matched
      })
    },

    deleteRows(table, predicate) {
      return serialize(async () => {
        const database = await readDatabase()
        const rows = database.tables[table] || []
        const remaining = rows.filter(row => !predicate(row))
        const removed = rows.length - remaining.length
        if (removed > 0) {
          database.tables[table] = remaining
          await writeDatabase(database)
        }
        return removed
      })
    }
  }
}
