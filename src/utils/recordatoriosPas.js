// Recordatorios a PAS interesados que todavía no derivaron: a los 10 días, a los 30 y después cada 3 meses.
// Se corta solo si no contestó dos seguidos, si dijo que no, o si se eligió "No recordarle más".
// Todo sale de pas_historial, sin columnas nuevas (códigos de `resultados`):
//   recordatorio_interesado con canal   recordatorio mandado por WhatsApp; después se le suma qué contestó (utils/respuestasPas.js)
//   recordatorio_interesado sin canal   los de antes del 27/12/2026: el texto decía "no te vuelvo a escribir", así que se respeta
//   recordatorio_salteado               "Saltear": no se mandó este; sigue el próximo
//   sin_recordatorios                   "No recordarle más"
import { diasEntreFechas, fechaLocalISO, primerNombre, sumarDias } from "./formatters.js";
import { RESULTADO_INTERESADO, RESULTADO_RECORDATORIO } from "./mensajes.js";
import { contactoSinRespuesta, contactoWhatsApp } from "./respuestasPas.js";

export const RESULTADO_SALTEADO = "recordatorio_salteado";
export const RESULTADO_SIN_RECORDATORIOS = "sin_recordatorios";
export const DIAS_PRIMERO = 10;
export const DIAS_SEGUNDO = 30;
export const DIAS_SIGUIENTES = 90;
export const MAX_SIN_RESPUESTA = 2;

const tiene = (e, r) => (e?.resultados || []).includes(r);
const dijoQueNo = e => tiene(e, "respondio_negativo") || e.respuesta === "no_interesado";
const terminado = e => tiene(e, RESULTADO_SIN_RECORDATORIOS) || (tiene(e, RESULTADO_RECORDATORIO) && !e.canal);
const dia = f => String(f || "").slice(0, 10);
const masNueva = (a, b) => (a > b ? a : b);

// El último mensaje sin contestar de la racha actual. Lo que no es un mensaje (salteados, mails, cargas viejas) no cuenta
function sinContestarSeguidos(entradas) {
  let n = 0;
  for (let i = entradas.length - 1; i >= 0; i--) {
    if (tiene(entradas[i], RESULTADO_INTERESADO)) break;
    if (tiene(entradas[i], "no_respondio")) n++;
  }
  return n;
}

// Próximo recordatorio de un PAS: { etapa: 1 | 2 | 3, vence, desde, vuelta } o null si no corresponde ninguno.
// La cuenta arranca el día que dijo que le interesa. Contestar un recordatorio no la reinicia; un contacto nuevo como "Interesado", sí.
export function proximoRecordatorio(entradas) {
  const lista = entradas || [];
  const i = lista.findLastIndex(e => tiene(e, RESULTADO_INTERESADO) && !tiene(e, RESULTADO_RECORDATORIO));
  if (i < 0) return null;
  const ciclo = lista.slice(i + 1);
  // Mientras falte marcar qué contestó al último mensaje, lo pregunta la lista de la tarde
  if (ciclo.some(e => dijoQueNo(e) || terminado(e)) || contactoSinRespuesta(lista)) return null;
  if (sinContestarSeguidos(ciclo) >= MAX_SIN_RESPUESTA) return null;

  const desde = dia(lista[i].respuesta_fecha || lista[i].fecha);
  if (!desde) return null;
  const marcas = ciclo.filter(e => tiene(e, RESULTADO_RECORDATORIO) || tiene(e, RESULTADO_SALTEADO));
  const ultima = marcas.length ? dia(marcas[marcas.length - 1].fecha) : null;
  const segundo = sumarDias(desde, DIAS_SEGUNDO);
  let etapa, vence;
  if (!ultima) { etapa = 1; vence = sumarDias(desde, DIAS_PRIMERO); }
  else if (ultima < segundo) { etapa = 2; vence = segundo; }
  else { etapa = 3; vence = sumarDias(ultima, DIAS_SIGUIENTES); }
  // Nunca a menos de 10 días del último contacto (si un recordatorio salió tarde o hablaron en el medio)
  const ultimoContacto = ciclo.reduce((f, e) => masNueva(f, masNueva(dia(e.fecha), dia(e.respuesta_fecha))), desde);
  return { etapa, vence: masNueva(vence, sumarDias(ultimoContacto, DIAS_PRIMERO)), desde, vuelta: marcas.length };
}

// El que ya toca mandar, o null. Si nunca se le recordó y ya pasaron 30 días, va directo el segundo
export function recordatorioPendiente(entradas, hoy = fechaLocalISO()) {
  const r = proximoRecordatorio(entradas);
  if (!r || r.vence > hoy) return null;
  const dias = diasEntreFechas(r.desde, hoy);
  return { ...r, dias, etapa: r.etapa === 1 && dias >= DIAS_SEGUNDO ? 2 : r.etapa };
}

// A quién se le puede recordar: que no derive, no esté descartado y no tenga ningún caso
export const puedeRecordarse = (p, { derivadores, descartados, casos }) => !derivadores[p.id] && !descartados[p.id] && !casos?.[p.id]?.length;

// PAS para escribirles ahora: [{ pas, recordatorio }], del que venció hace más al más reciente
export function pendientesDeRecordar({ pas, historial, derivadores, descartados, casos, hoy }) {
  return pas.flatMap(p => {
    const recordatorio = puedeRecordarse(p, { derivadores, descartados, casos }) && recordatorioPendiente(historial[p.id], hoy);
    return recordatorio ? [{ pas: p, recordatorio }] : [];
  }).sort((a, b) => a.recordatorio.vence.localeCompare(b.recordatorio.vence));
}

// "Interesado" según lo último que contestó (si después dijo que no, deja de serlo)
export const fueInteresado = entradas => {
  const ultima = (entradas || []).findLast(e => tiene(e, RESULTADO_INTERESADO) || dijoQueNo(e));
  return !!ultima && !dijoQueNo(ultima);
};
export const recibioRecordatorio = entradas => (entradas || []).some(e => tiene(e, RESULTADO_RECORDATORIO) && e.nota !== "Recordatorio descartado");

// Si contesta tarde un recordatorio ya marcado "No respondió", la respuesta va en ese mismo contacto
export function recordatorioSinContestar(entradas) {
  const u = entradas?.[entradas.length - 1];
  return u?.id && u.canal && tiene(u, RESULTADO_RECORDATORIO) && tiene(u, "no_respondio") ? u : null;
}

// El número por el que ya se hablaron, si quedó anotado; si no, el primero
export const telefonoDe = (pas, entradas) => {
  const tels = pas.telefonos || [];
  return tels.find(t => (entradas || []).some(e => e.nota?.includes(t))) || tels[0];
};

// Lo que se guarda. accion: "mandado" | "salteado" | "fin"
export function entradaRecordatorio(accion, tel) {
  if (accion === "mandado") return { ...contactoWhatsApp(tel), resultados: [RESULTADO_RECORDATORIO], nota: `Recordatorio por WhatsApp al ${tel}` };
  const fin = accion === "fin";
  return { fecha: fechaLocalISO(), resultados: [fin ? RESULTADO_SIN_RECORDATORIOS : RESULTADO_SALTEADO], nota: fin ? "No recordarle más" : "Recordatorio salteado", ts: Date.now() };
}

// Textos: sin costos, comisión ni promesas. Se pueden cambiar en WhatsApp antes de mandar.
// Cada 3 meses va un motivo distinto, en orden, para no repetir el mensaje.
const MOTIVOS = [
  "Te paso algo que les puede servir a tus asegurados: si los chocan, conviene que en el momento saquen fotos de los dos autos, de las patentes y de la licencia y el seguro del otro conductor, y que anoten los datos de los testigos si los hubo.\n\nSi a alguno le pasa, mandame sus datos por acá y lo vemos.",
  "Te hago una consulta: ¿tenés algún asegurado al que hayan chocado hace un tiempo y nunca haya reclamado? Pasame la fecha y cómo fue, y te digo si todavía se puede ver.",
  "¿Te sirve que te pase un texto corto para mandarles a tus asegurados, con qué hacer si los chocan? Si querés te lo mando por acá y lo usás cuando te haga falta.",
];

export function textoRecordatorio(nombrePas, { etapa, vuelta = 0 }) {
  const nombre = primerNombre(nombrePas);
  const saludo = `Hola${nombre ? ` ${nombre}` : ""}, ¿cómo va? Soy Alexis Torres Gaveglio, abogado`;
  if (etapa === 1) return `${saludo}. Hablamos hace unos días por los reclamos a terceros.\n\nTe dejo a mano lo que necesito si a algún asegurado tuyo lo chocan: la denuncia, el certificado de cobertura y su teléfono. Me lo pasás por acá y yo me comunico con él.\n\nCualquier duda, escribime.`;
  if (etapa === 2) return `${saludo}. Hablamos hace un tiempo por los reclamos a terceros.\n\nSi querés ver cómo seguirías los casos de tus asegurados, acá hay una demostración del portal, con casos inventados: ${window.location.origin}/portal/demo\n\nCuando tengas uno, me escribís por acá y lo vemos.`;
  return `${saludo}. Hablamos hace unos meses por los reclamos a terceros.\n\n${MOTIVOS[vuelta % MOTIVOS.length]}`;
}
