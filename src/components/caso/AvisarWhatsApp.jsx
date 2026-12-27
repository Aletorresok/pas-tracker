import { useState, useEffect } from "react";
import { plantillasCliente, plantillasPas, plantillaSugerida, plantillaSugeridaPas, textoCliente, linkWhatsApp } from "../../utils/mensajes.js";
import { useControlDocumentos } from "../../utils/controlDocumentos.js";
import { cargarCompania } from "../../utils/ofertas.js";
import { faltantesDe } from "../../utils/documentacion.js";
import Icono from "../ui/Icono.jsx";

// "Avisar por WhatsApp": elegís a quién (cliente o PAS) y una plantilla; el texto sale completo con los datos
// del caso, lo podés retocar y se abre WhatsApp. Para el cliente, opcionalmente queda también como
// "Mensaje del estudio" (lo ven el PAS en el portal y el cliente en su vista).
export default function AvisarWhatsApp({ caso, pasNombre = "", pasTelefono = "", onTelefonoCliente, onUsarComoMensaje, onEnviado, abiertoInicial = false, paraInicial = "cliente", plantillaInicial, onCerrar }) {
  const [abierto, setAbierto] = useState(abiertoInicial);
  const [para, setPara] = useState(paraInicial);
  const [plantilla, setPlantilla] = useState(() => plantillaInicial || plantillaSugerida(caso));
  const [texto, setTexto] = useState("");
  const [tocado, setTocado] = useState(false);
  const [usarComoMensaje, setUsarComoMensaje] = useState(true);
  const [aviso, setAviso] = useState("");

  // Si la elegida deja de corresponder (ej.: se destildó el cobro), vuelve a la sugerida
  const sugerida = p => (p === "cliente" ? plantillaSugerida(caso) : plantillaSugeridaPas(caso));
  const lista = para === "cliente" ? plantillasCliente(caso) : plantillasPas(caso);
  const actual = lista.find(p => p.k === plantilla) || lista.find(p => p.k === sugerida(para)) || lista[0];
  // "Pedir documentación" nombra solo lo que falta en la carpeta del caso (si se pudo revisar)
  const control = useControlDocumentos().porCaso[caso.id];
  const faltan = control?.encontrada ? faltantesDe(caso, control.tipos) : null;
  // "Después de la llamada" dice en cuánto paga esta compañía, si está en su ficha
  const [plazoPagoDias, setPlazoPagoDias] = useState(null);
  const usaPlazo = abierto && actual.k === "post_llamada";
  useEffect(() => {
    if (!usaPlazo) return;
    let vivo = true;
    setPlazoPagoDias(null);
    cargarCompania(caso.compania_aseguradora).then(d => vivo && setPlazoPagoDias(Number(d?.plazo_pago_dias) || null));
    return () => { vivo = false; };
  }, [usaPlazo, caso.compania_aseguradora]);
  const extra = { pasNombre, plazoPagoDias, faltanCliente: faltan?.cliente, faltanPas: faltan?.pas };

  // Rearma el texto al cambiar de plantilla o destinatario (si no lo editaste a mano)
  useEffect(() => {
    if (!abierto || tocado) return;
    setTexto(para === "cliente" ? textoCliente(actual, caso, extra) : actual.texto(caso, extra));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, para, actual.k, caso.estado, caso.fecha_cobro, caso.fecha_cobro_honorarios, caso.monto_comision_pas, caso.fecha_pago_comision, caso.monto_ofrecimiento, caso.monto_cobro_asegurado, caso.fecha_pago, faltan?.cliente.join(), faltan?.pas.join(), plazoPagoDias, caso.compania_aseguradora]);

  const elegirPara = (p) => { setPara(p); setTocado(false); setPlantilla(sugerida(p)); };
  const elegirPlantilla = (k) => { setPlantilla(k); setTocado(false); };

  const telefono = para === "cliente" ? caso.telefono_asegurado : pasTelefono;
  const link = linkWhatsApp(telefono, texto);
  const sugerido = para === "cliente" && !caso.telefono_asegurado && /\d{8}/.test(String(caso.tercero_contacto || "").replace(/\D/g, "")) ? caso.tercero_contacto : "";

  const alEnviar = () => {
    onEnviado?.({ para, plantilla: actual.k });
    if (para === "cliente" && usarComoMensaje && actual.cuerpo && !tocado) {
      onUsarComoMensaje?.(actual.cuerpo(caso, extra));
      setAviso("Se abrió WhatsApp y el mensaje quedó también como Mensaje del estudio.");
    } else {
      setAviso("Se abrió WhatsApp.");
    }
  };

  const chip = activo => ({ font: "inherit", padding: "4px 10px", borderRadius: "var(--r-xl)", fontSize: 12, fontWeight: 600, cursor: "pointer", border: `1px solid ${activo ? "var(--text)" : "var(--border)"}`, background: activo ? "var(--text)" : "var(--card)", color: activo ? "var(--bg)" : "var(--sub)", whiteSpace: "nowrap" });
  const campo = { width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: "var(--r-xs)", border: "1px solid var(--border)", background: "var(--card)", color: "var(--text)", fontSize: 14, fontFamily: "inherit" };

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, alignSelf: "flex-start", padding: "6px 12px", borderRadius: "var(--r-sm)", border: "1px solid var(--border2)", background: "var(--card)", color: "var(--text)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
        <Icono nombre="mensaje" size={15} /> Avisar por WhatsApp
      </button>
    );
  }

  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: "var(--r-sm)", background: "var(--card)", padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div role="group" aria-label="Destinatario" style={{ display: "flex", gap: 4 }}>
          <button type="button" aria-pressed={para === "cliente"} onClick={() => elegirPara("cliente")} style={chip(para === "cliente")}>Al cliente</button>
          <button type="button" aria-pressed={para === "pas"} onClick={() => elegirPara("pas")} style={chip(para === "pas")}>Al PAS</button>
        </div>
        <button type="button" onClick={() => { setAbierto(false); setAviso(""); setTocado(false); onCerrar?.(); }} aria-label="Cerrar" style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", display: "flex" }}><Icono nombre="cerrar" size={16} /></button>
      </div>

      <div role="group" aria-label="Plantilla" style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {lista.map(p => <button key={p.k} type="button" aria-pressed={actual.k === p.k} onClick={() => elegirPlantilla(p.k)} style={chip(actual.k === p.k)}>{p.l}</button>)}
      </div>

      <textarea aria-label="Texto del mensaje" rows={texto.length > 400 ? 12 : 5} value={texto} onChange={e => { setTexto(e.target.value); setTocado(true); }} style={{ ...campo, resize: "vertical", lineHeight: 1.45 }} />

      {para === "cliente" && !caso.telefono_asegurado && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <label style={{ fontSize: 12, color: "var(--sub)" }}>Teléfono del asegurado (queda guardado en el caso)
            <input inputMode="tel" placeholder="Ej: 11 3313 3259" onBlur={e => e.target.value.trim() && onTelefonoCliente?.(e.target.value.trim())} style={{ ...campo, marginTop: 4, maxWidth: 220 }} />
          </label>
          {sugerido && <button type="button" onClick={() => onTelefonoCliente?.(sugerido)} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, color: "var(--accent-ink)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Usar {sugerido} (cargado como contacto)</button>}
        </div>
      )}
      {para === "pas" && !pasTelefono && <div style={{ fontSize: 12, color: "var(--warn)" }}>Este PAS no tiene teléfono cargado.</div>}

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        {link
          ? <a className="btn-wa-grande" href={link} target="_blank" rel="noreferrer" onClick={alEnviar} style={{ padding: "8px 14px", fontSize: 14 }}><Icono nombre="mensaje" size={16} /> Abrir WhatsApp</a>
          : <span style={{ fontSize: 13, color: "var(--muted)" }}>Cargá el teléfono para enviarlo.</span>}
        {para === "cliente" && actual.cuerpo && (
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: tocado ? "var(--muted)" : "var(--sub)" }} title={tocado ? "Editaste el texto: el mensaje del estudio no se cambia" : undefined}>
            <input type="checkbox" checked={usarComoMensaje && !tocado} disabled={tocado} onChange={e => setUsarComoMensaje(e.target.checked)} style={{ accentColor: "var(--accent)" }} />
            Usar también como mensaje del estudio
          </label>
        )}
      </div>
      {aviso && (
        <div role="status" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 12, color: "var(--ok)" }}>
          {aviso}
          {para === "cliente" && pasTelefono && (
            <button type="button" onClick={() => { elegirPara("pas"); setAviso(""); }}
              style={{ background: "none", border: "none", padding: 0, font: "inherit", fontSize: 12, fontWeight: 600, color: "var(--accent-ink)", cursor: "pointer" }}>
              Avisarle también al PAS →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
