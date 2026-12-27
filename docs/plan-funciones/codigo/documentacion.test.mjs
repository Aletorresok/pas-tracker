// Pruebas del control de documentación (src/utils/documentacion.js) — correr con:
//   node docs/plan-funciones/codigo/documentacion.test.mjs
// Todos los nombres son inventados.
import assert from "node:assert/strict";
import { clasificarArchivo, contarDocumentos, faltantesDe, emparejar, leerNombreCarpeta, esIgnorado, esCarpetaIgnorada } from "../../../src/utils/documentacion.js";

// ── Clasificar por el nombre
const es = (nombre, tipos, carpeta) => assert.deepEqual(clasificarArchivo(nombre, carpeta), tipos, nombre);
// los que pone la app
es("DNI_1.jpg", ["DNI"]); es("FOTOS_12.jpeg", ["FOTOS"]); es("CBU_1.pdf", ["CBU"]); es("ESCRITO_1.pdf", ["ESCRITO"]);
es("INFO TERCERO_1.pdf", ["OTRO"]); es("OTRO_3.jpg", ["OTRO"]); es("ESCRITO_1 (2).pdf", ["ESCRITO"]);
// a mano
es("dni frente.jpeg", ["DNI"]); es("Cédula Verde2.jpeg", ["CEDULA"]); es("Licencia y DNI dorso.jpeg", ["DNI", "LICENCIA"]);
es("CERTIFICADO DE COBERTURA PEREZ.pdf", ["CERTIFICADO"]); es("ConstanciaCoberturaAuto (3).pdf", ["CERTIFICADO"]);
es("tarjeta_de_circulación_obligatoria.pdf", ["CERTIFICADO"]); es("Denuncia+Administrativa (1).pdf", ["DENUNCIA"]);
es("daños3.jpeg", ["FOTOS"]); es("ppto 11 abc123.pdf", ["PRESUPUESTO"]); es("Comprobante CBU Perez.jpeg", ["CBU"]);
es("IMG_2031.jpg", ["FOTOS"], "08 Fotos danos"); es("nota.pdf", null, "08 Fotos danos");
// el escrito, solo firmado
es("Escrito firmado 1.jpeg", ["ESCRITO"]); es("Escrito.jpeg", ["ESCRITO"]); es("06 Reclamo Sancor FIRMADO - Perez.jpeg", ["ESCRITO"]);
es("Reclamo_PEREZ_JUAN.pdf", ["OTRO"]); es("Reclamo extrajudicial (tercero) - Perez Juan.pdf", ["OTRO"]); es("Escrito.pdf", null);
es("Escrito sin firmar.jpeg", ["OTRO"]);
// lo que no se reconoce, no se adivina
es("WhatsApp Image 2026-12-01 at 10.20.30 (2).jpeg", null); es("123.jpg", null); es("documento.pdf", null); es("WhatsApp Image 2026-12-01 at 10.20.30", null);
// lo que confunde
es("Constancia CBU Letrado.pdf", ["OTRO"]); es("DNI tercero.jpeg", ["OTRO"]); es("Acuerdo firmado.jpeg", ["OTRO"]);
es("CARTA FRANQUICIA PEREZ.pdf", ["OTRO"]); es("certificado medico.pdf", null); es("DOCUMENTACION - Perez Juan.pdf", ["OTRO"]); es("Resumen.md", ["OTRO"]);

assert.ok(esIgnorado("foto.jpg.crdownload") && esIgnorado("Thumbs.db") && esIgnorado(".DS_Store") && esIgnorado("~$nota.docx") && !esIgnorado("DNI_1.jpg"));
assert.ok(esCarpetaIgnorada("Duplicados descarga 1") && esCarpetaIgnorada(".tmp.drivedownload") && !esCarpetaIgnorada("Fotos"));
assert.deepEqual(contarDocumentos([{ nombre: "DNI_1.jpg" }, { nombre: "DNI_2.jpg" }, { nombre: "cedula y licencia.jpeg" }, { nombre: "IMG_1.jpg" }, { nombre: "Acuerdo.pdf" }, { nombre: "nota.pdf", carpeta: "Varios" }]),
  { tipos: { DNI: 2, CEDULA: 1, LICENCIA: 1 }, sinClasificar: 1 });

// ── Qué falta y a quién se le pide
const choque = { tipo_reclamo: "culpa_tercero" };
assert.deepEqual(faltantesDe(choque, {}).pas, ["DENUNCIA", "CERTIFICADO"]);
assert.deepEqual(faltantesDe(choque, {}).cliente, ["DNI", "CEDULA", "LICENCIA", "FOTOS", "ESCRITO", "PRESUPUESTO", "CBU"]);
assert.ok(!faltantesDe({ tipo_reclamo: "franquicia" }, {}).cliente.includes("PRESUPUESTO"));
const completo = { DENUNCIA: 1, CERTIFICADO: 1, DNI: 2, CEDULA: 1, LICENCIA: 1, FOTOS: 5, ESCRITO: 1 };
assert.deepEqual(faltantesDe(choque, completo).bloquean, []); // se puede presentar sin presupuesto ni CBU
assert.equal(faltantesDe(choque, completo).total, 2);
assert.deepEqual(faltantesDe(choque, { ...completo, DENUNCIA: 0 }, ["DENUNCIA"]).pas, []); // ya la mandó: está en la nube

// ── Qué carpeta es de qué caso
assert.deepEqual(leerNombreCarpeta("Perez Juan - Río Uruguay Seguros - 05-03-2026_2"), { nombre: ["perez", "juan"], compania: ["rio", "uruguay"], fecha: "2026-03-05" });
assert.equal(leerNombreCarpeta("Perez Juan - 00-00-0000").fecha, null);
assert.equal(leerNombreCarpeta("Perez Juan - Sancor - sin-fecha").fecha, null);
const caso = (id, asegurado, fecha_siniestro, compania_aseguradora) => ({ id, asegurado, fecha_siniestro, compania_aseguradora });
const uno = (c, carpetas) => emparejar([c], carpetas)[c.id];
const perez = caso("a", "PEREZ JUAN CARLOS", "2026-03-05", "Sancor Seguros");
assert.deepEqual(uno(perez, ["Juan Perez - Sancor - 05-03-2026"]).carpetas, ["Juan Perez - Sancor - 05-03-2026"]); // otro orden, sin segundo nombre
assert.deepEqual(uno(perez, ["Perez Juan - Sancor - sin-fecha"]).carpetas, ["Perez Juan - Sancor - sin-fecha"]);
assert.deepEqual(uno(perez, ["Gomez Ana - Sancor - 05-03-2026", "Expedientes", "herramientas"]), { carpetas: [], candidatas: [] });
// no adivina: otra fecha, o un familiar en el mismo siniestro
assert.deepEqual(uno(perez, ["Perez Juan - Sancor - 15-03-2026"]), { carpetas: [], candidatas: ["Perez Juan - Sancor - 15-03-2026"] });
assert.deepEqual(uno(perez, ["Perez Maria - Sancor - 05-03-2026"]), { carpetas: [], candidatas: ["Perez Maria - Sancor - 05-03-2026"] });
// dos casos de la misma persona: cada uno con la suya; si falta una carpeta, no usa la del otro
const dos = [perez, caso("b", "PEREZ JUAN CARLOS", "2026-09-10", "Zurich")];
const r = emparejar(dos, ["Perez Juan Carlos - Sancor - 05-03-2026"]);
assert.deepEqual(r.a.carpetas, ["Perez Juan Carlos - Sancor - 05-03-2026"]);
assert.deepEqual(r.b, { carpetas: [], candidatas: [] });
// mismo nombre y sin fecha: no es segura para ninguno, salvo que desempate la compañía
assert.deepEqual(emparejar(dos, ["Perez Juan Carlos - sin-fecha"]).b.carpetas, []);
assert.deepEqual(emparejar(dos, ["Perez Juan Carlos - Zurich - sin-fecha"]).b.carpetas, ["Perez Juan Carlos - Zurich - sin-fecha"]);
// dos carpetas del mismo siniestro se suman
assert.equal(uno(perez, ["Perez Juan - Sancor - 05-03-2026", "PEREZ JUAN CARLOS - Sancor Seguros - 05-03-2026_2"]).carpetas.length, 2);

console.log("documentacion: todo bien");
