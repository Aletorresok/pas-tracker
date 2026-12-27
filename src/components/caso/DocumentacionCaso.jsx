import Boton from "../ui/Boton.jsx";
import Icono from "../ui/Icono.jsx";
import { cuandoRevisado } from "./EstadoRevision.jsx";
import { requeridosDe } from "../../utils/documentacion.js";
import { useControlDocumentos, confirmarCarpeta } from "../../utils/controlDocumentos.js";

const POCAS_FOTOS = 4; // se piden los 4 lados y los daños

// Ficha → Documentos: qué hay y qué falta según los archivos de la carpeta. No se tilda nada a mano.
export default function DocumentacionCaso({ caso, setToast, onVinculada }) {
  const { porCaso } = useControlDocumentos();
  const r = porCaso[caso.id];
  if (!r) return null; // todavía no se eligió la carpeta de los casos, o el caso está cerrado

  const esEsta = async nombre => {
    if (await confirmarCarpeta(caso.id, nombre)) { setToast({ msg: "Carpeta vinculada al caso", type: "success" }); onVinculada(); }
    else setToast({ msg: "No se pudo abrir esa carpeta.", type: "error" });
  };
  const pie = <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>{r.enVivo ? "Revisado" : "Última revisión en la computadora:"} {cuandoRevisado(r.revisadoEn)}</div>;

  if (!r.encontrada) return (
    <div style={{ fontSize: 13, color: "var(--sub)", lineHeight: 1.45 }}>
      No encontré la carpeta de este caso adentro de la carpeta de los casos, así que no sé qué falta.
      {r.candidatas.length > 0 ? <>
        <div style={{ margin: "8px 0 6px", color: "var(--text)", fontWeight: 600 }}>{r.candidatas.length === 1 ? "¿Es esta?" : "¿Es alguna de estas?"}</div>
        {r.candidatas.map(n => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", flexWrap: "wrap" }}>
            <span style={{ flex: 1, minWidth: 180, color: "var(--text)" }}>{n}</span>
            <Boton tamaño="sm" onClick={() => esEsta(n)}>Es esta</Boton>
          </div>
        ))}
      </> : r.enVivo && " Creala o vinculala acá abajo."}
      {pie}
    </div>
  );

  return (
    <div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "6px 16px" }}>
        {requeridosDe(caso).map(d => {
          const n = r.tipos[d.tipo] || 0;
          const detalle = !n ? `falta · al ${d.a === "pas" ? "PAS" : "cliente"}` : n === 1 ? "1 archivo" : `${n} archivos`;
          const pocas = d.tipo === "FOTOS" && n > 0 && n < POCAS_FOTOS;
          return (
            <li key={d.tipo} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <span aria-hidden="true" style={{ display: "inline-flex", flex: "none", color: n ? "var(--ok)" : "var(--warn)" }}><Icono nombre={n ? "check" : "alerta"} size={16} /></span>
              <span style={{ color: "var(--text)" }}>{d.l.charAt(0).toUpperCase() + d.l.slice(1)} <span style={{ color: n && !pocas ? "var(--muted)" : "var(--warn)" }}>· {detalle}{pocas && ", ¿están los 4 lados?"}</span></span>
            </li>
          );
        })}
      </ul>
      {r.sinClasificar > 0 && (
        <div style={{ marginTop: 10, fontSize: 13, color: "var(--warn)", lineHeight: 1.45 }}>
          {r.sinClasificar === 1 ? "Hay 1 archivo que no reconozco" : `Hay ${r.sinClasificar} archivos que no reconozco`} por el nombre. {r.enVivo ? "Tocá Categorizar en cada uno, acá abajo; si no es ninguno de estos, elegí OTRO." : "Se clasifican desde la computadora."}
        </div>
      )}
      {pie}
    </div>
  );
}
