// Respuesta de cada PAS al que se le escribió. Se guarda en la misma fila de pas_historial del contacto:
//   canal            "whatsapp" (se registró solo al abrir el chat) | "otro" (registrado a mano, "sigue en seguimiento")
//   respuesta        "interesado" | "no_interesado" | null
//   respuesta_fecha  día en que contestó (null si no contestó)
//   resultados       ["interesado"] | ["respondio_negativo"] | ["no_respondio"] (los mismos códigos de siempre)
// Si el contacto fue un recordatorio a un interesado, además lleva "recordatorio_interesado", que se conserva al marcar.
// Los contactos anteriores a esta función no tienen canal: nunca aparecen como pendientes.
import { fechaLocalISO } from "./formatters.js";
import { RESULTADO_INTERESADO, RESULTADO_RECORDATORIO } from "./mensajes.js";

export const RESPUESTAS_PAS = [
  { k: "interesado", l: "Interesado", respuesta: "interesado", resultado: RESULTADO_INTERESADO },
  { k: "no_quiso", l: "No quiso", respuesta: "no_interesado", resultado: "respondio_negativo" },
  { k: "no_respondio", l: "No respondió", respuesta: null, resultado: "no_respondio" },
];

// Desde esta hora (de Argentina) se preguntan los contactos de hoy; los de días anteriores, a cualquier hora
export const HORA_LISTA_TARDE = 14;

export const contactoWhatsApp = tel => ({ fecha: fechaLocalISO(), resultados: [], nota: `WhatsApp al ${tel}`, canal: "whatsapp", respuesta: null, respuesta_fecha: null, ts: Date.now() });

const sinMarcar = entrada => (entrada?.resultados || []).filter(r => r === RESULTADO_RECORDATORIO);

export function cambiosRespuesta(entrada, k, fecha = fechaLocalISO()) {
  const r = RESPUESTAS_PAS.find(x => x.k === k);
  return { resultados: [...sinMarcar(entrada), r.resultado], respuesta: r.respuesta, respuesta_fecha: r.respuesta ? fecha : null };
}

export const deshacerRespuesta = entrada => ({ resultados: sinMarcar(entrada), respuesta: null, respuesta_fecha: null });

export const respuestaDe = entrada => RESPUESTAS_PAS.find(r => (entrada?.resultados || []).includes(r.resultado)) || null;

// El último contacto, si todavía no se marcó qué contestó (y tiene id: hace falta para actualizarlo)
export function contactoSinRespuesta(entradas) {
  const u = entradas?.[entradas.length - 1];
  return u?.id && (u.canal === "whatsapp" || u.canal === "otro") && !u.respuesta && (u.resultados || []).length === sinMarcar(u).length ? u : null;
}

// PAS para preguntar ahora: [{ pas, entrada }], del contacto más viejo al más nuevo
export function pendientesDeRespuesta({ pas, historial, derivadores, descartados, hoy, minutos }) {
  const desdeHoy = minutos >= HORA_LISTA_TARDE * 60;
  return pas.flatMap(p => {
    if (derivadores[p.id] || descartados[p.id]) return [];
    const entrada = contactoSinRespuesta(historial[p.id]);
    if (!entrada?.fecha) return [];
    return entrada.fecha < hoy || (entrada.fecha === hoy && desdeHoy) ? [{ pas: p, entrada }] : [];
  }).sort((a, b) => a.entrada.fecha.localeCompare(b.entrada.fecha) || (a.entrada.ts || 0) - (b.entrada.ts || 0));
}
