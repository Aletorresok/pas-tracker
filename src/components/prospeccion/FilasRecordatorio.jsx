import { useCallback, useState } from "react";
import { fmtDate, nombrePropio } from "../../utils/formatters.js";
import { linkWhatsApp } from "../../utils/mensajes.js";
import { telefonoDe, textoRecordatorio, MAX_SIN_RESPUESTA } from "../../utils/recordatoriosPas.js";
import { copiar } from "../../utils/menus.js";
import { propsMenu } from "../ui/MenuContextual.jsx";
import AvisoDeshacer from "../ui/AvisoDeshacer.jsx";
import Icono from "../ui/Icono.jsx";

const ETAPA = { 1: "primer recordatorio", 2: "segundo recordatorio", 3: "recordatorio de cada 3 meses" };
const AVISO = { mandado: "recordatorio anotado", salteado: "salteado", fin: "no se le recuerda más" };

// Filas de PAS interesados a los que ya toca escribirles (Hoy y Contactos → "Para recordar").
// Tocar WhatsApp lo deja anotado y abre el chat con el texto escrito, que se puede cambiar antes de mandar.
export default function FilasRecordatorio({ lista, historial, onRecordatorio, onDeshacer, onRegistrar }) {
  const [ocupado, setOcupado] = useState(null);
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState(null); // { pas, entrada, texto } de lo último, para deshacer
  const cerrarAviso = useCallback(() => setHecho(null), []);
  const FALLO = "No se pudo guardar. Revisá la conexión y probá de nuevo.";

  const anotar = async (pas, accion, tel) => {
    setOcupado(pas.id); setError("");
    const entrada = await onRecordatorio(pas, accion, tel);
    setOcupado(null);
    if (entrada) setHecho({ pas, entrada, texto: `${nombrePropio(pas.nombre) || "Sin nombre"}: ${AVISO[accion]}` });
    else setError(accion === "mandado" ? "El recordatorio no quedó anotado. Revisá la conexión; si lo mandaste, anotalo con “Registrar contacto”." : FALLO);
  };
  const deshacer = async () => { setError(""); if (!(await onDeshacer(hecho.pas.id, hecho.entrada))) setError(FALLO); };

  return (
    <>
      {error && <div role="alert" style={{ fontSize: 13, color: "var(--bad)", padding: "4px 0 8px" }}>{error}</div>}
      {lista.map(({ pas, recordatorio }) => {
        const nombre = nombrePropio(pas.nombre) || "Sin nombre";
        const tel = telefonoDe(pas, historial[pas.id]);
        const wa = tel && linkWhatsApp(tel, textoRecordatorio(pas.nombre, recordatorio));
        const trabado = ocupado === pas.id;
        return (
          <div key={pas.id} className="fila-respuesta" {...propsMenu(() => [
            { label: "Registrar contacto", onClick: () => onRegistrar(pas) },
            tel && { label: "Copiar teléfono", onClick: () => copiar(tel) },
            { separador: true },
            { label: "No recordarle más", peligro: true, onClick: () => anotar(pas, "fin") },
          ])}>
            <button type="button" className="fr-quien" onClick={() => onRegistrar(pas)}>
              <span className="ft-titulo">{nombre}</span>
              <span className="ft-sub" title={`Interesado desde el ${fmtDate(recordatorio.desde)}`}>Interesado hace {recordatorio.dias} días · {ETAPA[recordatorio.etapa]}</span>
            </button>
            <div className="fr-botones dos">
              {wa
                ? <a href={wa} target="_blank" rel="noreferrer" className="ft-btn" aria-disabled={trabado} aria-label={`Escribirle a ${nombre} por WhatsApp`}
                    onClick={e => { if (trabado) e.preventDefault(); else anotar(pas, "mandado", tel); }}>
                    <span style={{ display: "inline-flex", color: "var(--wa)" }}><Icono nombre="mensaje" size={15} /></span>Escribirle
                  </a>
                : <span style={{ fontSize: 12, color: "var(--muted)", alignSelf: "center" }}>Sin teléfono</span>}
              <button type="button" className="ft-btn" disabled={trabado} aria-label={`Saltear este recordatorio de ${nombre}`} onClick={() => anotar(pas, "salteado")}>Saltear</button>
            </div>
          </div>
        );
      })}
      {lista.length > 0 && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>Si no contesta {MAX_SIN_RESPUESTA} seguidos, no aparece más. Para sacarlo antes: click derecho (o mantené apretado) y "No recordarle más".</div>}
      {hecho && <AvisoDeshacer key={hecho.entrada.id} texto={hecho.texto} onDeshacer={deshacer} onCerrar={cerrarAviso} />}
    </>
  );
}
