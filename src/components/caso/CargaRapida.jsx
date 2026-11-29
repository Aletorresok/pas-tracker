import { useState } from "react";

// Anotar lo que hiciste hoy: escribís, Enter, y ya está en la lista (useBitacora lo muestra al instante).
// El campo se vacía enseguida y queda listo para el siguiente; no espera a la base.
// conPas: muestra "Lo ve el PAS" (lo cargado a mano lo ve en su portal salvo que lo marques interno, SQL 43).
export default function CargaRapida({ onCrear, conPas = false, autoFocus = false, Th }) {
  const [texto, setTexto] = useState("");
  const [vePas, setVePas] = useState(true);

  const enviar = e => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    setTexto("");
    // Si la base lo rechaza, el texto vuelve al campo (si no escribiste otra cosa) para no perderlo
    Promise.resolve(onCrear({ descripcion: t, ...(conPas ? { visible_pas: vePas } : {}) }))
      .then(ok => { if (ok === false) setTexto(actual => actual || t); });
  };

  return (
    <form onSubmit={enviar} style={{ display: "grid", gap: 6 }}>
      <span style={{ display: "flex", gap: 8 }}>
        <input value={texto} onChange={e => setTexto(e.target.value)} autoFocus={autoFocus}
          placeholder="Qué hiciste hoy…" aria-label="Anotar un movimiento de hoy" enterKeyHint="done"
          style={{ ...Th.input, padding: "8px 12px" }} />
        <button type="submit" disabled={!texto.trim()}
          style={{ flex: "none", padding: "0 14px", borderRadius: "var(--r-sm)", border: "none", background: "var(--accent)", color: "var(--on-accent)", fontWeight: 600, cursor: texto.trim() ? "pointer" : "default", opacity: texto.trim() ? 1 : 0.5, font: "inherit", fontSize: 14 }}>
          Anotar
        </button>
      </span>
      {conPas && (
        <label style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 12, color: Th.sub, cursor: "pointer", justifySelf: "start" }}>
          <input type="checkbox" checked={vePas} onChange={e => setVePas(e.target.checked)} style={{ accentColor: "var(--accent)" }} />
          Lo ve el PAS en su portal
        </label>
      )}
    </form>
  );
}
