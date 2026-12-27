import { useMemo, useState } from "react";
import TabContactos from "./TabContactos.jsx";
import ListaContactados, { FILTROS_CONTACTADOS } from "./prospeccion/ListaContactados.jsx";

// Contactos y Contactados en una sola pestaña, con filtros arriba
export default function TabProspeccion(props) {
  const { pas, historial, derivadores, descartados, casos } = props;
  const [filtro, setFiltro] = useState("sin_contactar");

  const conteos = useMemo(() => {
    return Object.fromEntries(FILTROS_CONTACTADOS.map(f => [f.k, pas.filter(p => f.test(p, historial, derivadores, descartados, casos)).length]));
  }, [pas, historial, derivadores, descartados, casos]);

  const chip = (k, l, n) => {
    const activo = filtro === k;
    return (
      <button key={k} type="button" onClick={() => setFiltro(k)} aria-pressed={activo}
        className="chip">
        {l}{n !== undefined && <b className="num">{n}</b>}
      </button>
    );
  };

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: -0.3 }}>Contactos</h1>
      <div role="group" aria-label="Filtrar PAS" className="chips">
        {chip("sin_contactar", "Sin contactar")}
        {FILTROS_CONTACTADOS.map(f => chip(f.k, f.l, conteos[f.k]))}
      </div>
      {filtro === "sin_contactar"
        ? <TabContactos {...props} />
        : <ListaContactados {...props} filtro={filtro} />}
    </div>
  );
}
