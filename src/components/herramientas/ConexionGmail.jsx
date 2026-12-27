import { useCallback, useEffect, useState } from "react";
import Boton from "../ui/Boton.jsx";
import { estadoGmail, conectarGmail, desconectarGmail, leerVueltaGmail, limpiarVueltaGmail, RESULTADOS_GMAIL } from "../../utils/gmail.js";

const tarjeta = { background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", padding: 16, display: "flex", flexDirection: "column", gap: 12, minWidth: 0, maxWidth: 560 };
const campo = { width: "100%", boxSizing: "border-box", padding: "9px 10px", borderRadius: "var(--r-sm)", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text)", fontFamily: "var(--mono)", fontSize: 12.5 };
const texto = { fontSize: 14, lineHeight: 1.5, color: "var(--sub)" };

const fecha = iso => new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
const dias = (desde, hasta = Date.now()) => Math.floor((new Date(hasta) - new Date(desde)) / 86400e3);
const hace = d => d < 1 ? "menos de un día" : d === 1 ? "1 día" : `${d} días`;

// Ajustes → Gmail: conectar la casilla del estudio. Al abrir comprueba con Google que el permiso siga vivo.
export default function ConexionGmail() {
  const [est, setEst] = useState(null); // null = comprobando
  const [aviso, setAviso] = useState(() => RESULTADOS_GMAIL[leerVueltaGmail()] || null);
  const [trabajando, setTrabajando] = useState(false);

  const comprobar = useCallback(() => { setEst(null); estadoGmail().then(setEst); }, []);
  useEffect(() => { limpiarVueltaGmail(); comprobar(); }, [comprobar]);

  const conectar = async () => {
    setTrabajando(true); setAviso(null);
    const error = await conectarGmail();
    if (error) { setTrabajando(false); setAviso({ error }); }
  };
  const desconectar = async () => {
    if (!window.confirm("La app deja de tener acceso a tu Gmail. ¿Desconectar?")) return;
    setTrabajando(true);
    const r = await desconectarGmail();
    setTrabajando(false);
    if (r.error) { setAviso({ error: r.error }); return; }
    setAviso(r.sacado ? { ok: "Gmail desconectado." }
      : { error: "La app borró el permiso, pero Google no confirmó la baja. Sacalo también desde tu cuenta de Google, en Seguridad." });
    comprobar();
  };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(est.direccion); setAviso({ ok: "Dirección copiada." }); }
    catch { document.getElementById("direccion-gmail")?.select(); setAviso({ error: "Copiala a mano (ya quedó seleccionada)." }); }
  };

  return (
    <section style={tarjeta}>
      {!est && <div style={texto}>Comprobando con Google…</div>}

      {est?.error && <>
        <div role="alert" style={{ ...texto, color: "var(--bad)" }}>No se pudo comprobar: {est.error}</div>
        <div><Boton onClick={comprobar}>Probar de nuevo</Boton></div>
      </>}

      {est?.configurado === false && <>
        <div style={texto}>Faltan las claves de Google. Al crear la app en Google, esta es la dirección que hay que autorizar:</div>
        <input id="direccion-gmail" readOnly value={est.direccion} onFocus={e => e.target.select()} aria-label="Dirección a autorizar en Google" style={campo} />
        <div><Boton icono="copiar" onClick={copiar}>Copiar dirección</Boton></div>
      </>}

      {est?.configurado && est.conectado && <>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ok)" }}>Conectado</div>
          <div style={{ ...texto, color: "var(--text)", overflowWrap: "anywhere" }}>{est.mail}</div>
        </div>
        <div style={texto}>Desde el {fecha(est.desde)} ({hace(dias(est.desde))}). Recién comprobado con Google.</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Boton onClick={comprobar} disabled={trabajando}>Comprobar de nuevo</Boton>
          <Boton variante="peligro" onClick={desconectar} disabled={trabajando}>Desconectar</Boton>
        </div>
      </>}

      {est?.configurado && !est.conectado && <>
        {est.cortado
          ? <div role="alert" style={{ ...texto, color: "var(--warn)" }}>Google cortó el permiso de {est.mail}. Se había dado el {fecha(est.desde)} y se detectó a los {hace(dias(est.desde, est.cortado))}.</div>
          : <div style={texto}>Conectá la casilla donde te escriben las compañías. Google te va a pedir dos permisos: leer y enviar. La app no puede borrar mails.</div>}
        <div><Boton variante="primario" onClick={conectar} disabled={trabajando}>{trabajando ? "Abriendo Google…" : est.cortado ? "Conectar de nuevo" : "Conectar Gmail"}</Boton></div>
      </>}

      {aviso && <div role="status" style={{ fontSize: 13, color: aviso.error ? "var(--bad)" : "var(--ok)" }}>{aviso.error || aviso.ok}</div>}
      <div style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.5 }}>
        Por ahora es solo la conexión: la app todavía no muestra ni manda mails.
      </div>
    </section>
  );
}
