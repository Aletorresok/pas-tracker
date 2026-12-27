// Conexión con el Gmail del estudio (función "gmail" de Supabase). El permiso lo guarda el servidor: acá nunca llega.
import { supabase } from "../supabase.js";

async function pedir(accion) {
  const { data, error } = await supabase.functions.invoke("gmail", { body: { accion, app: window.location.origin } });
  if (!error) return data;
  const cuerpo = await error.context?.json?.().catch(() => null);
  return { error: cuerpo?.error || "No se pudo conectar con la función \"gmail\" de Supabase." };
}

// { configurado, direccion?, conectado?, mail?, desde?, cortado? } o { error }
export const estadoGmail = () => pedir("estado");
export const desconectarGmail = () => pedir("desconectar");

// Va a Google en esta misma pestaña y vuelve a Ajustes. Solo devuelve algo si falla.
export async function conectarGmail() {
  const r = await pedir("conectar");
  if (!r?.url) return r?.error || "Google no respondió.";
  window.location.assign(r.url);
  return null;
}

// Cómo terminó la vuelta de Google (/?gmail=…)
export const RESULTADOS_GMAIL = {
  ok: { ok: "Gmail conectado." },
  permisos: { error: "Faltó aceptar alguno de los dos permisos (leer y enviar). Conectá de nuevo y dejalos tildados." },
  cancelado: { error: "No se aceptó el permiso en Google. No quedó nada conectado." },
  vencido: { error: "El pedido venció. Tocá Conectar otra vez." },
  error: { error: "Google no dio el permiso. Probá de nuevo y, si se repite, revisá las claves cargadas en Supabase." },
};

export function leerVueltaGmail() {
  const r = new URLSearchParams(window.location.search).get("gmail");
  return r && Object.hasOwn(RESULTADOS_GMAIL, r) ? r : null;
}
// Saca ?gmail= de la barra de direcciones sin recargar
export function limpiarVueltaGmail() {
  const u = new URL(window.location.href);
  if (!u.searchParams.has("gmail")) return;
  u.searchParams.delete("gmail");
  window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
}
