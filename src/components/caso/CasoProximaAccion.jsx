import { useRef, useState } from "react";
import { fechaEnDias, diasHasta, describirPlazo, fmtDate } from "../../utils/formatters.js";
import PlazoChip from "../ui/PlazoChip.jsx";
import Icono from "../ui/Icono.jsx";
import Boton from "../ui/Boton.jsx";
import { pideNovedades } from "../../utils/flujoEstados.js";

const PLAZOS = [
  { dias: 0, label: "Hoy" },
  { dias: 1, label: "1 d" },
  { dias: 3, label: "3 d" },
  { dias: 7, label: "7 d" },
  { dias: 15, label: "15 d" },
  { dias: 30, label: "30 d" },
];

// onHecho(texto): da por hecha la próxima acción (va a la bitácora) y deja el campo listo para la siguiente.
// Es el mismo "Hecho" de Hoy → Para hacer, que en la ficha no estaba: había que anotarlo abajo y borrar esto a mano.
export default function CasoProximaAccion({ formData, onChange, onHecho, Th }) {
  const campo = useRef(null);
  const [recienHecha, setRecienHecha] = useState("");
  const [ofrecerReclamado, setOfrecerReclamado] = useState(false); // ya pediste novedades: corresponde pasar a Reclamado
  const vence = formData.proxima_accion_vence || "";
  const faltan = diasHasta(vence);
  const plazo = describirPlazo(vence);
  const actual = (formData.proxima_accion || "").trim();
  const hecho = () => {
    if (!actual || !onHecho) return;
    setOfrecerReclamado(pideNovedades(formData));
    onHecho(actual);
    setRecienHecha(actual);
    campo.current?.focus();
  };

  return (
    <div className="que-sigue">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <label htmlFor="proxima-accion" className="que-sigue-t">
          Qué sigue <span style={{ fontWeight: 500, color: Th.muted, textTransform: "none", letterSpacing: 0 }}>· próxima acción, solo la ves vos</span>
        </label>
        {onHecho && actual && (
          <button type="button" onClick={hecho} title="Queda en la bitácora como hecho y podés cargar lo que sigue"
            style={{ flex: "none", display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: "var(--r-sm)", border: "1px solid color-mix(in srgb, var(--ok) 50%, transparent)", background: "color-mix(in srgb, var(--ok) 10%, transparent)", color: "var(--ok)", font: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            <Icono nombre="check" size={14} stroke={2.4} />Hecho
          </button>
        )}
      </div>
      {recienHecha && !actual && (
        <div role="status" style={{ fontSize: 12, color: "var(--ok)", margin: "2px 0 6px" }}>
          “{recienHecha}” quedó en la bitácora como hecho. ¿Qué sigue ahora?
        </div>
      )}
      {ofrecerReclamado && formData.estado === "iniciado" && !actual && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "2px 0 10px", fontSize: 13, color: Th.text }}>
          <span>Ya le pediste novedades a la compañía. ¿Pasás el caso a Reclamado?</span>
          <Boton tamaño="sm" variante="primario" onClick={() => { setOfrecerReclamado(false); onChange("estado", "reclamado"); }}>Pasar a Reclamado</Boton>
          <Boton tamaño="sm" variante="fantasma" onClick={() => setOfrecerReclamado(false)}>No</Boton>
        </div>
      )}
      <textarea
        ref={campo}
        id="proxima-accion"
        value={formData.proxima_accion || ""}
        onChange={(e) => onChange("proxima_accion", e.target.value)}
        placeholder={recienHecha ? "La próxima acción (o dejalo vacío si no queda nada)" : "Ej: Llamar a la compañía para apurar el pago..."}
        style={{ ...Th.input, width: "100%", minHeight: "60px", resize: "vertical" }}
      />

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 10 }}>
        <span style={{ fontSize: 12, color: Th.sub, marginRight: 2 }}>Plazo:</span>
        {PLAZOS.map(p => (
          <button key={p.dias} type="button" onClick={() => onChange("proxima_accion_vence", fechaEnDias(p.dias))}
            aria-pressed={faltan === p.dias} className="chip" style={{ padding: "5px 11px", fontSize: 12 }}>
            {p.label}
          </button>
        ))}
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: Th.sub }}>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            aria-label="Días de plazo"
            value={faltan !== null && faltan >= 0 && !PLAZOS.some(p => p.dias === faltan) ? faltan : ""}
            onChange={e => {
              const n = parseInt(e.target.value, 10);
              if (!Number.isNaN(n) && n >= 0) onChange("proxima_accion_vence", fechaEnDias(n));
            }}
            placeholder="otro"
            style={{ ...Th.input, width: 64, padding: "5px 8px", fontSize: 12 }}
          />
          días
        </label>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 8, minHeight: 24 }}>
        {plazo ? (
          <>
            <PlazoChip vence={vence} />
            <span style={{ fontSize: 12, color: Th.muted }}>el {fmtDate(vence)}</span>
            <button type="button" onClick={() => onChange("proxima_accion_vence", "")}
              style={{ background: "none", border: "none", color: Th.sub, fontSize: 12, cursor: "pointer", textDecoration: "underline", padding: 0 }}>
              Quitar plazo
            </button>
          </>
        ) : (
          <span style={{ fontSize: 12, color: Th.muted }}>Sin plazo. Con un plazo, Hoy te lo ordena por urgencia.</span>
        )}
      </div>
    </div>
  );
}
