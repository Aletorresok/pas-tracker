// Función "gmail" (Supabase Edge Function): conexión de la app con el Gmail del estudio.
// Etapa 1: conectar, comprobar que el permiso sigue vivo y desconectar. No lee ni manda mails.
// Se despliega SIN verificación de JWT, porque Google vuelve a esta dirección sin credenciales:
//   supabase functions deploy gmail --no-verify-jwt
// Todo lo que pide la app exige ser administrador; la vuelta de Google exige un código de un solo uso.
//
//   POST {"accion":"estado"}       → si está conectado, con qué mail y desde cuándo (lo comprueba con Google)
//   POST {"accion":"conectar"}     → la dirección de Google donde se acepta el permiso
//   POST {"accion":"desconectar"}  → saca el permiso en Google y lo borra de la base
//   GET  ?code=…&state=…           → vuelta de Google; guarda el permiso y vuelve a Ajustes

import { sb, DIRECCION, configurado, leer, guardar, borrar, urlPermiso, conectar, probar, revocar } from "./google.ts";
import type { Conexion } from "./google.ts";

const APPS = ["https://app.atglex.com.ar", "https://pas-tracker20.vercel.app"]; // a dónde se puede volver
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const volverA = (app: string, resultado: string) =>
  new Response(null, { status: 302, headers: { Location: `${app}/?gmail=${resultado}`, "Referrer-Policy": "no-referrer" } });

async function esAdmin(req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return false;
  const { data } = await sb.auth.getUser(token);
  if (!data?.user) return false;
  const { data: a } = await sb.from("pas_admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return !!a;
}

// Google vuelve acá después de aceptar (o cancelar) el permiso
async function vuelta(url: URL) {
  const pedido = await leer("gmail_pedido");
  const estado = url.searchParams.get("state");
  if (!estado || !pedido || pedido.estado !== estado) return volverA(APPS[0], "vencido");
  await borrar("gmail_pedido"); // sirve una sola vez
  if (pedido.vence < Date.now()) return volverA(pedido.app, "vencido");
  const codigo = url.searchParams.get("code");
  if (!codigo) return volverA(pedido.app, "cancelado");
  try { return volverA(pedido.app, await conectar(codigo)); }
  catch (e) { console.error("[gmail] vuelta:", e); return volverA(pedido.app, "error"); }
}

async function estado() {
  if (!configurado()) return { configurado: false, direccion: DIRECCION };
  const c: Conexion | null = await leer("gmail");
  if (!c) return { configurado: true, conectado: false };
  const p = await probar(c);
  return { configurado: true, conectado: p.anda, mail: c.mail, desde: c.desde, cortado: p.cortado || null };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    if (req.method === "GET") return await vuelta(new URL(req.url));
    if (!(await esAdmin(req))) return responder({ error: "no autorizado" }, 401);
    const { accion, app } = await req.json().catch(() => ({}));
    if (accion === "estado") return responder(await estado());
    if (accion === "conectar") {
      if (!configurado()) return responder({ error: "Faltan las claves de Google en Supabase." }, 400);
      const codigo = crypto.randomUUID();
      await guardar("gmail_pedido", { estado: codigo, vence: Date.now() + 10 * 60000, app: APPS.includes(app) ? app : APPS[0] });
      return responder({ url: urlPermiso(codigo) });
    }
    if (accion === "desconectar") {
      const c: Conexion | null = await leer("gmail");
      const sacado = c ? await revocar(c.refresh).catch(() => false) : true;
      await borrar("gmail");
      return responder({ ok: true, sacado: sacado || !!c?.cortado });
    }
    return responder({ error: "acción desconocida" }, 400);
  } catch (e) {
    console.error("[gmail]", e);
    return responder({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
