// Portal del PAS: completar la derivación con lo que dice la denuncia (y el certificado o la carta de franquicia).
// Los PDF se leen en el navegador del productor con los mismos lectores que la ficha del caso (utils/lectores).
import { GRUPOS_SINIESTRO, palabrasCompania } from "./datosSiniestro.js";
import { normalizarPatente } from "./formatters.js";

const esPdf = f => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
let lectores = null; // se descargan recién al elegir el primer PDF

// Lee los PDF de la lista. Nunca falla: lo que no se pudo leer vuelve con `error`.
export async function leerDocumentos(archivos) {
  const pdfs = archivos.filter(esPdf);
  try {
    lectores ||= await import("./lectores/index.js");
    return await Promise.all(pdfs.map(lectores.leerArchivo));
  } catch (e) {
    console.error("[denuncia] no se pudo leer:", e);
    return pdfs.map(archivo => ({ archivo, error: "no se pudo leer" }));
  }
}

const FECHAS = new Set(["fecha_siniestro", "vigencia_desde", "vigencia_hasta"]);
// Una fecha u hora mal leída haría fallar el guardado de todo el caso
const valido = (k, v) => {
  if (FECHAS.has(k)) { const d = new Date(`${v}T00:00:00Z`); return !isNaN(d) && d.toISOString().slice(0, 10) === v; }
  return k !== "hora_siniestro" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
};
// Los que se revisan aparte del formulario (el asegurado de la póliza tiene su propio campo)
const DETALLE = GRUPOS_SINIESTRO.flatMap(g => g.campos.map(c => c.k)).filter(k => k !== "titular_poliza");

// mismo: ¿el titular del vehículo es el asegurado? · titular: el nombre cargado en el formulario
// Devuelve { titular: asegurado según la denuncia, patentes: las distintas que aparecen, campos: todo, detalle: lo que no está en el formulario }
export function datosLeidos(lecturas, mismo, titular) {
  const leidas = lecturas.filter(l => l.lector);
  if (!leidas.length) return { titular: "", patentes: [], campos: {}, detalle: {} };
  const { c } = lectores.juntar(leidas);
  const campos = Object.fromEntries(lectores.proponer(leidas, { asegurado: titular }, mismo ?? undefined)
    .map(p => [p.k, p.nuevo]).filter(([k, v]) => valido(k, v)));
  // Si son distintos, los datos personales de la denuncia son del asegurado, no del titular: quedan anotados para el estudio
  if (mismo === false) {
    const datos = [c._dni_titular && `DNI ${c._dni_titular}`, c._telefono && `tel. ${c._telefono}`, [c._domicilio, c._localidad].filter(Boolean).join(", ")].filter(Boolean);
    if (datos.length) campos.observaciones_siniestro = [`Asegurado de la póliza: ${datos.join(" · ")}.`, campos.observaciones_siniestro].filter(Boolean).join("\n");
  }
  return {
    titular: c._titular || "",
    patentes: [...new Set(leidas.map(l => normalizarPatente(l.campos.patente)).filter(Boolean))],
    campos,
    detalle: Object.fromEntries(DETALLE.filter(k => campos[k]).map(k => [k, campos[k]])),
  };
}

// La compañía del tercero, con el nombre de la lista. Solo si hay una sola que coincide: ante la duda, la elige el productor.
export function companiaDesde(texto, opciones) {
  const leidas = palabrasCompania(texto);
  if (!leidas.length) return "";
  const todas = (a, b) => a.length > 0 && a.every(p => b.includes(p));
  const posibles = opciones.filter(o => { const p = palabrasCompania(o); return todas(p, leidas) || todas(leidas, p); });
  return posibles.length === 1 ? posibles[0] : "";
}
