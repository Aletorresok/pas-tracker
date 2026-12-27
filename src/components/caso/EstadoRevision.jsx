import { useState } from "react";
import Boton from "../ui/Boton.jsx";
import { AVISO_SELECTOR_CANCELADO } from "../../utils/carpeta.js";
import { useControlDocumentos, puedeRevisar, elegirRaiz, darPermisoRaiz } from "../../utils/controlDocumentos.js";

export const cuandoRevisado = iso => {
  const d = new Date(iso);
  const hora = d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
  return d.toDateString() === new Date().toDateString() ? `hoy a las ${hora}` : `el ${d.toLocaleDateString("es-AR", { day: "numeric", month: "numeric" })} a las ${hora}`;
};

// Cómo está el control de la carpeta: elegirla la primera vez, dar permiso, o cuándo fue la última revisión.
// Nunca dice "al día" si en este momento no está pudiendo leer la carpeta.
export default function EstadoRevision() {
  const { raiz, permiso, revisando, error, revisadoEn, porCaso } = useControlDocumentos();
  const [aviso, setAviso] = useState("");
  const elegir = async () => {
    setAviso("");
    try { if (!(await elegirRaiz())) setAviso(AVISO_SELECTOR_CANCELADO); }
    catch (e) { setAviso(`No se pudo abrir la carpeta (${e.message}).`); }
  };
  const permitir = async () => { setAviso(""); if (!(await darPermisoRaiz())) setAviso("Chrome no dio el permiso. Probá de nuevo o elegí la carpeta otra vez."); };

  const resultados = Object.values(porCaso);
  const ultima = resultados.map(r => r.revisadoEn).sort().pop();
  const vivo = permiso === "granted" && !error && revisadoEn;
  const texto = { fontSize: 12, lineHeight: 1.45, color: "var(--muted)" };
  const ultimaTexto = ultima && <div style={texto}>Última revisión: {cuandoRevisado(ultima)}</div>;
  const avisoError = (aviso || error) && <div role="status" style={{ ...texto, color: "var(--warn)", marginTop: 4 }}>{aviso || error}</div>;

  if (!puedeRevisar()) return ultima ? <div style={texto}>Revisado en la computadora {cuandoRevisado(ultima)}</div> : null;

  if (!raiz) return (
    <div style={{ padding: "4px 0 8px" }}>
      {ultimaTexto}
      <p style={{ margin: "4px 0 10px", fontSize: 13, lineHeight: 1.45, color: "var(--sub)" }}>Elegí una sola vez la carpeta donde están las de todos los casos. La app mira los nombres de los archivos y te dice qué falta en cada uno.</p>
      <Boton tamaño="sm" variante="primario" onClick={elegir}>Elegir la carpeta de los casos</Boton>
      {avisoError}
    </div>
  );

  if (permiso !== "granted") return (
    <div style={{ padding: "4px 0 8px" }}>
      {ultimaTexto}
      <p style={{ margin: "4px 0 10px", fontSize: 13, lineHeight: 1.45, color: "var(--sub)" }}>Ahora no se está revisando: Chrome pide permiso de nuevo para leer “{raiz}”. Si te deja elegir, poné “Permitir en cada visita”.</p>
      <Boton tamaño="sm" variante="primario" onClick={permitir}>Dar permiso</Boton>
      {avisoError}
    </div>
  );

  const ninguna = vivo && resultados.some(r => r.enVivo) && !resultados.some(r => r.enVivo && r.encontrada);
  return (
    <div style={{ paddingBottom: 2 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
        <span style={{ ...texto, flex: 1, minWidth: 160 }}>{!vivo && revisando ? "Revisando la carpeta…" : vivo ? `Revisado ${cuandoRevisado(revisadoEn)}. Se actualiza solo.` : ultima ? `Última revisión: ${cuandoRevisado(ultima)}` : ""}</span>
        <button type="button" className="link-sutil" onClick={elegir} style={{ padding: 0, fontSize: 12 }}>Cambiar carpeta</button>
      </div>
      {ninguna && <div style={{ ...texto, color: "var(--warn)" }}>En “{raiz}” no encontré la carpeta de ningún caso. Fijate si elegiste la que contiene a todas.</div>}
      {avisoError}
    </div>
  );
}
