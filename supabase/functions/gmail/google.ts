// Conexión con Gmail: claves, permiso guardado y llamadas a Google. La usa index.ts.
import { createClient } from "npm:@supabase/supabase-js@2";

export const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// Secretos de la función (panel de Supabase → Edge Functions → Secrets). Los da Google al crear la app.
export const ID = (Deno.env.get("GOOGLE_CLIENT_ID") || "").trim();
const CLAVE = (Deno.env.get("GOOGLE_CLIENT_SECRET") || "").trim();
export const configurado = () => !!ID && !!CLAVE;
export const DIRECCION = `${Deno.env.get("SUPABASE_URL")}/functions/v1/gmail`; // la que se autoriza en Google

// Leer y enviar: con estos permisos la app no puede borrar ni modificar mails
const PERMISOS = ["https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/gmail.send"];

// pas_config: tabla sin permisos para la app; solo la lee el servidor
export async function leer(clave: string) {
  const { data, error } = await sb.from("pas_config").select("valor").eq("clave", clave).maybeSingle();
  if (error) throw new Error(`pas_config: ${error.message}`);
  return data?.valor ? JSON.parse(data.valor) : null;
}
export async function guardar(clave: string, valor: unknown) {
  const { error } = await sb.from("pas_config").upsert({ clave, valor: JSON.stringify(valor) });
  if (error) throw new Error(`pas_config: ${error.message}`);
}
export async function borrar(clave: string) {
  const { error } = await sb.from("pas_config").delete().eq("clave", clave);
  if (error) throw new Error(`pas_config: ${error.message}`);
}

// { refresh, mail, desde, cortado? }
export type Conexion = { refresh: string; mail: string; desde: string; cortado?: string };

export const urlPermiso = (estado: string) =>
  "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: ID, redirect_uri: DIRECCION, response_type: "code", scope: PERMISOS.join(" "),
    access_type: "offline", prompt: "consent", state: estado,
  });

async function token(datos: Record<string, string>) {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams({ client_id: ID, client_secret: CLAVE, ...datos }),
  });
  return { ok: r.ok, datos: await r.json().catch(() => ({})) };
}

async function mailDe(acceso: string) {
  const r = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", { headers: { Authorization: `Bearer ${acceso}` } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error?.message || `Gmail respondió ${r.status}`);
  return String(d.emailAddress || "");
}

export async function revocar(refresh: string) {
  const r = await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", body: new URLSearchParams({ token: refresh }) });
  return r.ok;
}

// Cambia el código que manda Google por el permiso y lo guarda. Devuelve "ok" | "permisos" | "error"
export async function conectar(codigo: string) {
  const { ok, datos } = await token({ grant_type: "authorization_code", code: codigo, redirect_uri: DIRECCION });
  if (!ok || !datos.refresh_token) { console.error("[gmail] código:", datos.error, datos.error_description); return "error"; }
  const dados = String(datos.scope || "").split(" ");
  if (!PERMISOS.every(p => dados.includes(p))) { await revocar(datos.refresh_token); return "permisos"; }
  const mail = await mailDe(datos.access_token);
  await guardar("gmail", { refresh: datos.refresh_token, mail, desde: new Date().toISOString() } satisfies Conexion);
  return "ok";
}

// Prueba el permiso de verdad (pide un acceso nuevo y consulta la casilla). No lee mails.
export async function probar(c: Conexion) {
  const { ok, datos } = await token({ grant_type: "refresh_token", refresh_token: c.refresh });
  if (ok) return { anda: true, mail: await mailDe(datos.access_token) };
  if (datos.error !== "invalid_grant") throw new Error(datos.error_description || datos.error || "Google no respondió");
  const cortado = c.cortado || new Date().toISOString();
  if (!c.cortado) await guardar("gmail", { ...c, cortado });
  return { anda: false, cortado };
}
