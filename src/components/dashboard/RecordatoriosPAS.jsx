import { useState } from "react";
import Boton from "../ui/Boton.jsx";
import FilasRecordatorio from "../prospeccion/FilasRecordatorio.jsx";

const A_LA_VISTA = 5;

// Hoy → PAS interesados que no derivaron y a los que ya toca volver a escribirles (utils/recordatoriosPas.js).
// Sin ninguno, la tarjeta no se ve; las filas siguen montadas para poder deshacer lo último.
export default function RecordatoriosPAS({ lista, ...filas }) {
  const [todos, setTodos] = useState(false);
  const hay = lista.length > 0;
  return (
    <section id="hoy-recordatorios" aria-label="PAS interesados para volver a escribirles" className={hay ? "tarjeta" : undefined}
      style={hay ? { scrollMarginTop: 24, padding: "14px 16px" } : { display: "contents" }}>
      {hay && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Volver a escribirles</h2>
          <span style={{ fontSize: 12, color: "var(--muted)", textAlign: "right" }}>{lista.length} {lista.length === 1 ? "PAS interesado" : "PAS interesados"}</span>
        </div>
      )}
      <FilasRecordatorio lista={todos ? lista : lista.slice(0, A_LA_VISTA)} {...filas} />
      {lista.length > A_LA_VISTA && <Boton tamaño="sm" variante="fantasma" onClick={() => setTodos(t => !t)} style={{ marginTop: 6 }}>{todos ? "Ver menos" : `Ver los ${lista.length}`}</Boton>}
    </section>
  );
}
