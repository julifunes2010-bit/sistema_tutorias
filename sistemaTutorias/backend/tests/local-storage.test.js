import assert from "node:assert/strict"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { createLocalStorage } from "../local-storage.js"

test("persists rows between storage instances", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tutorias-local-"))
  const filePath = path.join(directory, "data.json")

  try {
    const first = createLocalStorage(filePath)
    await first.insertRows("course_students", [{
      id: "student-1",
      course_id: "1ro",
      name: "Estudiante"
    }])

    const second = createLocalStorage(filePath)
    assert.deepEqual(await second.readTable("course_students"), [{
      id: "student-1",
      course_id: "1ro",
      name: "Estudiante"
    }])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test("serializes concurrent inserts and rejects duplicate students", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tutorias-local-"))
  const filePath = path.join(directory, "data.json")
  const storage = createLocalStorage(filePath)
  const student = { id: "student-1", course_id: "1ro", name: "Estudiante" }

  try {
    const inserts = await Promise.allSettled([
      storage.insertRows("course_students", [student]),
      storage.insertRows("course_students", [{ ...student, id: "student-2" }])
    ])
    assert.equal(inserts.filter(result => result.status === "fulfilled").length, 1)
    assert.equal(inserts.filter(result => result.status === "rejected" && result.reason.code === "23505").length, 1)
    assert.equal((await storage.readTable("course_students")).length, 1)
    assert.match(await readFile(filePath, "utf8"), /Estudiante/)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
