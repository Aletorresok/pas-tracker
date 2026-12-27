import { useEffect, useRef } from "react";
import { fmtDate } from "../../utils/formatters.js";
import { estadoInfo } from "../../constants.js";

// Aparece después de cambiar el estado: la próxima acción sugerida (se acepta o se descarta),
// la que se cargó sola (`cargada`: se puede quitar) o, si ya había otra (`reemplaza`), la pregunta de cuál queda
// y, si pasó a "Con ofrecimiento" o "Esperando pago", el aviso al cliente por WhatsApp.
// También al anotar un cobro (`cobro`, de avisoDeCobro), que puede no cambiar el estado: el aviso de cierre al cliente o al PAS.
export default function SugerenciaEstado({ sugerencia, onUsarAccion, onQuitarAccion, onCerrar, avisoWhatsApp }) {
  // En el celular el cartel puede quedar arriba, fuera de la pantalla (ej.: "Pasar a Reclamado" desde Qué sigue)
  const cartel = useRef(null);
  useEffect(() => { cartel.current?.scrollIntoView({ block: "nearest" }); }, []);
  if (!sugerencia) return null;
  const { estado, accion, cargada, reemplaza, avisar, cobro } = sugerencia;
  const boton = primario => ({
    font: "inherit", fontSize: 12, fontWeight: 600, padding: "5px 10px", borderRadius: "var(--r-xs)", cursor: "pointer", whiteSpace: "nowrap",
    border: `1px solid ${primario ? "var(--accent)" : "var(--border2)"}`, background: primario ? "var(--accent)" : "var(--card)", color: primario ? "var(--on-accent)" : "var(--text)",
  });
  return (
    <div ref={cartel} role="status" style={{ display: "flex", flexDirection: "column", gap: 10, padding: "10px 12px", borderRadius: "var(--r-sm)", border: "1px solid color-mix(in srgb, var(--accent) 35%, var(--border))", background: "color-mix(in srgb, var(--accent) 6%, var(--card))", fontSize: 13 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
        {estado
          ? <span style={{ color: "var(--sub)" }}>Pasó a <b style={{ color: "var(--text)" }}>{estadoInfo(estado).label}</b> · quedó anotado en la bitácora</span>
          : <b style={{ color: "var(--text)" }}>{cobro?.para === "pas" ? "Cobraste tus honorarios" : "Cobró el cliente"}</b>}
        <button type="button" onClick={onCerrar} aria-label="Cerrar" style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: 16, lineHeight: 1, padding: 0 }}>×</button>
      </div>
      {accion && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ flex: "1 1 220px" }}>
            {cargada ? "Próxima acción cargada: " : reemplaza ? <>Ya tenés cargado “{reemplaza}”. ¿Lo cambiás por </> : "Próxima acción sugerida: "}<b>{accion.texto}</b> <span className="num" style={{ color: "var(--muted)" }}>· vence {fmtDate(accion.vence)}</span>{reemplaza && "?"}
          </span>
          <span style={{ display: "inline-flex", gap: 6 }}>
            {cargada ? <button type="button" onClick={onQuitarAccion} style={boton(false)}>Quitar</button> : <>
              <button type="button" onClick={() => onUsarAccion(accion)} style={boton(true)}>{reemplaza ? "Cambiar" : "Usar"}</button>
              {!avisar && <button type="button" onClick={onCerrar} style={boton(false)}>{reemplaza ? "Dejar la que está" : "No"}</button>}
            </>}
          </span>
        </div>
      )}
      {avisar && avisoWhatsApp && (
        <div>
          <div style={{ color: "var(--sub)", marginBottom: 6 }}>{cobro ? (cobro.para === "pas" ? "¿Le avisás al PAS que le transferís la comisión?" : "¿Le mandás el mensaje de cierre al cliente? Después, con un toque, al PAS.") : estado === "con_ofrecimiento" ? "¿Le avisás al cliente del ofrecimiento? Después, con un toque, al PAS." : "¿Le avisás al cliente que hay acuerdo y la fecha de pago? Después, con un toque, al PAS."}</div>
          {avisoWhatsApp}
        </div>
      )}
    </div>
  );
}
