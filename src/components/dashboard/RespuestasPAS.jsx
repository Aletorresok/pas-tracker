import { useCallback, useState } from "react";
import { diasDesde, nombrePropio } from "../../utils/formatters.js";
import { linkWhatsApp } from "../../utils/mensajes.js";
import { RESPUESTAS_PAS } from "../../utils/respuestasPas.js";
import { copiar } from "../../utils/menus.js";
import { propsMenu } from "../ui/MenuContextual.jsx";
import AvisoDeshacer from "../ui/AvisoDeshacer.jsx";
import Boton from "../ui/Boton.jsx";
import Icono from "../ui/Icono.jsx";

const A_LA_VISTA = 8;
const cuando = fecha => { const d = diasDesde(fecha); return d === 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`; };

// Hoy → lista de la tarde: los PAS a los que les escribiste y todavía no marcaste qué contestaron.
// Un toque y sale de la lista; lo que no se marca sigue al día siguiente. Se oculta si no hay ninguno.
export default function RespuestasPAS({ lista, onResponder, onDeshacer, onNoEscribi, onRegistrar }) {
  const [ocupado, setOcupado] = useState(null);
  const [error, setError] = useState("");
  const [marcado, setMarcado] = useState(null); // { pas, entrada, texto } del último toque, para deshacer
  const [todos, setTodos] = useState(false);
  const cerrarAviso = useCallback(() => setMarcado(null), []);

  const guardar = async (id, accion) => {
    setOcupado(id); setError("");
    const ok = await accion();
    setOcupado(null);
    if (!ok) setError("No se pudo guardar. Revisá la conexión y probá de nuevo.");
    return ok;
  };
  const responder = async ({ pas, entrada }, r) => {
    if (await guardar(entrada.id, () => onResponder(pas.id, entrada, r.k))) setMarcado({ pas, entrada, texto: `${nombrePropio(pas.nombre) || "Sin nombre"}: ${r.l.toLowerCase()}` });
  };
  const deshacer = () => guardar(marcado.entrada.id, () => onDeshacer(marcado.pas.id, marcado.entrada));

  if (!lista.length && !marcado && !error) return null;
  return (
    <>
      {(lista.length > 0 || error) && (
        <section id="hoy-respuestas" aria-labelledby="respuestas-pas" style={{ scrollMarginTop: 24, background: "var(--card)", border: "1px solid color-mix(in srgb, var(--accent) 45%, var(--border))", borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", padding: "14px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
            <h2 id="respuestas-pas" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>¿Qué te contestaron?</h2>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>{lista.length} sin marcar</span>
          </div>
          {error && <div role="alert" style={{ fontSize: 13, color: "var(--bad)", margin: "4px 0 8px" }}>{error}</div>}
          {(todos ? lista : lista.slice(0, A_LA_VISTA)).map(x => {
            const { pas, entrada } = x;
            const nombre = nombrePropio(pas.nombre) || "Sin nombre";
            const tels = pas.telefonos || [];
            const tel = tels.find(t => entrada.nota?.includes(t)) || tels[0]; // el número al que se le escribió
            const wa = tel && linkWhatsApp(tel, "");
            const trabado = ocupado === entrada.id;
            return (
              <div key={entrada.id} className="fila-respuesta" {...propsMenu(() => [
                { label: "Registrar otro resultado", onClick: () => onRegistrar(pas) },
                wa && { label: "Ver el chat", onClick: () => window.open(wa, "_blank", "noopener") },
                tel && { label: "Copiar teléfono", onClick: () => copiar(tel) },
                entrada.canal === "whatsapp" && { separador: true },
                entrada.canal === "whatsapp" && { label: "No le escribí", peligro: true, onClick: () => guardar(entrada.id, () => onNoEscribi(pas.id, entrada)) },
              ])}>
                <button type="button" className="fr-quien" onClick={() => onRegistrar(pas)}>
                  <span className="ft-titulo">{nombre}</span>
                  <span className="ft-sub">{entrada.canal === "whatsapp" ? "Le escribiste" : "Lo contactaste"} {cuando(entrada.fecha)}{tel ? ` · ${tel}` : ""}</span>
                </button>
                {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn-wa" aria-label={`Ver el chat con ${nombre}`} title="Ver el chat"><Icono nombre="mensaje" size={16} /></a>}
                <div className="fr-botones" role="group" aria-label={`Qué contestó ${nombre}`}>
                  {RESPUESTAS_PAS.map(r => <button key={r.k} type="button" className="ft-btn" disabled={trabado} onClick={() => responder(x, r)}>{r.l}</button>)}
                </div>
              </div>
            );
          })}
          {lista.length > A_LA_VISTA && <Boton tamaño="sm" variante="fantasma" onClick={() => setTodos(t => !t)} style={{ marginTop: 6 }}>{todos ? "Ver menos" : `Ver los ${lista.length}`}</Boton>}
          {lista.length > 0 && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>Lo que no marques sigue acá mañana. Si no llegaste a escribirle: click derecho (o mantené apretado) y "No le escribí".</div>}
        </section>
      )}
      {marcado && <AvisoDeshacer key={`${marcado.entrada.id}-${marcado.texto}`} texto={marcado.texto} onDeshacer={deshacer} onCerrar={cerrarAviso} />}
    </>
  );
}
