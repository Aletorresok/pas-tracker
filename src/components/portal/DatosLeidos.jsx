import { useState } from "react";
import { GRUPOS_SINIESTRO } from "../../utils/datosSiniestro.js";
import Boton from "../ui/Boton.jsx";

const ver = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split("-").reverse().join("/") : v);
const entrada = { width: "100%", boxSizing: "border-box", background: "var(--card)", border: "1px solid var(--border2)", borderRadius: "var(--r-sm)", padding: "8px 10px", color: "var(--text)", font: "inherit", fontSize: 15, outline: "none" };

// Lo que se leyó de la denuncia y no está en el formulario: el productor lo ve completo y lo corrige antes de derivar.
// detalle: { columna: valor leído } · correcciones: { columna: { de, v } }
export default function DatosLeidos({ detalle, correcciones, onCorregir, disabled }) {
  const [corrigiendo, setCorrigiendo] = useState(false);
  const grupos = GRUPOS_SINIESTRO.map(g => ({ ...g, campos: g.campos.filter(c => detalle[c.k]) })).filter(g => g.campos.length);
  if (!grupos.length) return null;
  const valor = k => (correcciones[k]?.de === detalle[k] ? correcciones[k].v : detalle[k]);

  return (
    <section aria-label="Datos leídos de la denuncia" style={{ border: "1px solid var(--border)", borderRadius: "var(--r-md)", padding: "12px 14px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>Lo que dice la denuncia</div>
        <Boton tamaño="sm" onClick={() => setCorrigiendo(c => !c)} disabled={disabled} aria-pressed={corrigiendo}>{corrigiendo ? "Listo" : "Corregir"}</Boton>
      </div>
      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>Con estos datos se arma el reclamo: revisá que estén bien.</div>
      {grupos.map(g => (
        <div key={g.k} style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--sub)", marginBottom: 4 }}>{g.titulo}</div>
          <div style={{ display: "grid", gap: corrigiendo ? 10 : 4 }}>
            {g.campos.map(c => corrigiendo ? (
              <label key={c.k} style={{ fontSize: 12, color: "var(--muted)" }}>{c.l}
                {c.t === "area"
                  ? <textarea rows={4} value={valor(c.k)} disabled={disabled} onChange={e => onCorregir(c.k, detalle[c.k], e.target.value)} style={{ ...entrada, resize: "vertical", marginTop: 2 }} />
                  : <input type={c.t || "text"} value={valor(c.k)} disabled={disabled} onChange={e => onCorregir(c.k, detalle[c.k], e.target.value)} style={{ ...entrada, marginTop: 2 }} />}
              </label>
            ) : (
              <div key={c.k} style={{ fontSize: 13, lineHeight: 1.45, color: "var(--text)", overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>
                <span style={{ color: "var(--muted)" }}>{c.l}: </span>{ver(valor(c.k)) || "vacío"}
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
