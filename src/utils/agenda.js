// Agenda de los casos: llamadas, mediaciones, audiencias, vencimientos y reuniones (tabla pas_eventos).
import { supabase } from "../supabase.js";
import { partesAR, instanteAR, fechaLocalISO, diasEntreFechas, ZONA_AR } from "./formatters.js";

// "llamada" es interna: ni el portal del PAS ni la vista del cliente la reciben (en la base solo devuelven mediación y audiencia)
export const TIPOS_EVENTO = [
  { k: "llamada", l: "Llamada" },
  { k: "mediacion", l: "Mediación" },
  { k: "audiencia", l: "Audiencia" },
  { k: "vencimiento", l: "Vencimiento" },
  { k: "reunion", l: "Reunión" },
  { k: "otro", l: "Otro" },
];
export const tipoEvento = k => TIPOS_EVENTO.find(t => t.k === k)?.l || "Evento";

const ZONA = ZONA_AR;
const CAMBIO = "pas-eventos-cambio"; // aviso interno para que Hoy recargue la agenda

// Fecha y hora de Argentina → Date. Hora vacía = 9:00.
export const armarInicio = (fecha, hora) => instanteAR(fecha, hora || "09:00");
export const fechaDe = d => partesAR(d).fecha;
export const horaDe = d => partesAR(d).hora;

export function describirCuando(inicio, hoy = new Date()) {
  const d = new Date(inicio);
  const diff = diasEntreFechas(fechaLocalISO(hoy), fechaLocalISO(d));
  const hora = horaDe(d);
  if (diff === 0) return `Hoy ${hora}`;
  if (diff === 1) return `Mañana ${hora}`;
  if (diff === -1) return `Ayer ${hora}`;
  const txt = d.toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
  return `${txt.charAt(0).toUpperCase() + txt.slice(1)} ${hora}`;
}

// "Agregar a Google Calendar": abre Google Calendar con el evento completo, listo para guardar
export function linkGoogleCalendar(ev, caso = {}) {
  const ini = new Date(ev.inicio);
  const fin = new Date(ini.getTime() + (Number(ev.duracion_min) || 60) * 60000);
  const f = d => { const p = partesAR(d); return `${p.fecha.replace(/-/g, "")}T${p.hora.replace(":", "")}00`; };
  const titulo = `${tipoEvento(ev.tipo)} · ${caso.asegurado || "Caso"}${caso.compania_aseguradora ? ` vs ${caso.compania_aseguradora}` : ""}`;
  const detalle = [
    ev.tipo === "llamada" && caso.telefono_asegurado && `Teléfono: ${caso.telefono_asegurado}`,
    ev.link && `Link: ${ev.link}`,
    caso.patente && `Patente: ${caso.patente}`,
    caso.nro_siniestro && `Siniestro: ${caso.nro_siniestro}`,
    ev.notas,
    "Cargado desde ATG Lex",
  ].filter(Boolean).join("\n");
  const p = new URLSearchParams({ action: "TEMPLATE", text: titulo, dates: `${f(ini)}/${f(fin)}`, ctz: ZONA, details: detalle });
  if (ev.lugar || ev.link) p.set("location", ev.lugar || ev.link);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

// Abre Google Calendar con el evento cargado. Devuelve false si el navegador bloqueó la pestaña.
export function abrirGoogleCalendar(ev, caso) {
  const pestaña = window.open(linkGoogleCalendar(ev, caso), "_blank");
  if (!pestaña) return false;
  pestaña.opener = null;
  return true;
}

const avisar = () => window.dispatchEvent(new Event(CAMBIO));
export const escucharCambios = fn => { window.addEventListener(CAMBIO, fn); return () => window.removeEventListener(CAMBIO, fn); };

export async function eventosDelCaso(casoId) {
  const { data, error } = await supabase.from("pas_eventos").select("*").eq("caso_id", casoId).order("inicio");
  if (error) { console.error("[agenda] eventos del caso:", error); return null; }
  return data || [];
}

// Próximos eventos (desde el comienzo de hoy) de todos los casos
export async function proximosEventos(dias = 30) {
  const desde = instanteAR(fechaLocalISO()); // comienzo de hoy en Argentina
  const hasta = new Date(desde.getTime() + dias * 86400000);
  const { data, error } = await supabase.from("pas_eventos").select("*")
    .gte("inicio", desde.toISOString()).lt("inicio", hasta.toISOString()).order("inicio");
  if (error) { console.error("[agenda] próximos:", error); return null; }
  return data || [];
}

// Crea o actualiza un evento. Al crear, deja un movimiento en la bitácora del caso.
export async function guardarEvento(ev) {
  const fila = { caso_id: ev.caso_id, tipo: ev.tipo, inicio: new Date(ev.inicio).toISOString(), duracion_min: Number(ev.duracion_min) || 60, link: ev.link?.trim() || null, lugar: ev.lugar?.trim() || null, notas: ev.notas?.trim() || null };
  const consulta = ev.id
    ? supabase.from("pas_eventos").update(fila).eq("id", ev.id).select().single()
    : supabase.from("pas_eventos").insert([fila]).select().single();
  const { data, error } = await consulta;
  if (error) { console.error("[agenda] guardar:", error); return { error }; }
  if (!ev.id) {
    await supabase.from("acciones").insert({ caso_id: ev.caso_id, tipo: "nota", fecha: new Date().toISOString(), descripcion: `Se agendó ${tipoEvento(ev.tipo).toLowerCase()} para el ${new Date(fila.inicio).toLocaleDateString("es-AR")} a las ${horaDe(new Date(fila.inicio))}` });
  }
  avisar();
  return { data };
}

export async function borrarEvento(id) {
  const { error } = await supabase.from("pas_eventos").delete().eq("id", id);
  if (error) { console.error("[agenda] borrar:", error); return false; }
  avisar();
  return true;
}
