import assert from "node:assert/strict"
import { strFromU8, unzipSync } from "fflate"
import test from "node:test"
import { crearArchivoAsistenciasXlsx } from "../../src/exportar-asistencias-xlsx.js"

test("creates an Excel workbook containing only supplied attendance rows", () => {
  const archivo = crearArchivoAsistenciasXlsx([
    ["Fecha", "Hora", "Curso", "Materia", "Profesor", "Estudiante", "Estado"],
    ["16/12/2026", "10:30", "1er año", "Matemática", "Ana", "Luis", "Presente"],
    ["16/12/2026", "11:10", "2do año", "Lengua", "Eva", "Mía", "Ausente"]
  ])
  const contenido = unzipSync(archivo)
  const hoja = strFromU8(contenido["xl/worksheets/sheet1.xml"])

  assert.ok(contenido["[Content_Types].xml"])
  assert.match(strFromU8(contenido["xl/workbook.xml"]), /name="Asistencias"/)
  assert.match(hoja, /autoFilter ref="A1:G3"/)
  assert.match(hoja, /<t xml:space="preserve">Matemática<\/t>/)
  assert.match(hoja, /<t xml:space="preserve">Mía<\/t>/)
})

test("escapes XML characters in workbook cells", () => {
  const archivo = crearArchivoAsistenciasXlsx([["Materia"], ["Ciencias & Arte"]])
  const contenido = unzipSync(archivo)
  const hoja = strFromU8(contenido["xl/worksheets/sheet1.xml"])

  assert.match(hoja, /Ciencias &amp; Arte/)
})
