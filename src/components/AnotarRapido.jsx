import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../supabase.js";
import { fechaLocalISO, nombrePropio } from "../utils/formatters.js";
import { registrarAccion } from "../utils/storage.js";
import { cargarExpedientes } from "../utils/expedientes.js";
import Boton from "./ui/Boton.jsx";
import Icono from "./ui/Icono.jsx";
import { caratulaCorta } from "./ui/FilaAsunto.jsx";

const campo = { width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: "var(--r-sm)", border: "1px solid var(--border)", background: "var(--card)", color: "var(--text)", font: "inherit", fontSize: 15 };
const sinTildes = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// "+ Anotar" (celular): cargar lo que hiciste sin abrir el caso. Escribís qué hiciste y después elegís el caso o el expediente.
// Queda en la bitácora igual que desde la ficha (en un caso, lo ve el PAS salvo que se destilde) y cuenta como último movimiento.
export default function AnotarRapido({ allCasos, onCasoLocal }) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [elegido, setElegido] = useState(null); // { tipo: "caso" | "expediente", item }
  const [vePas, setVePas] = useState(true);
  const [expedientes, setExpedientes] = useState(null);
  const [estado, setEstado] = useState(null); // null | "guardando" | "listo" | "error"
  const textoRef = useRef(null);

  useEffect(() => {
    if (!abierto) return;
    setTimeout(() => textoRef.current?.focus(), 50);
    if (expedientes === null) cargarExpedientes().then(d => setExpedientes(d || []));
  }, [abierto, expedientes]);

  const cerrar = () => { setAbierto(false); setTexto(""); setBusqueda(""); setElegido(null); setVePas(true); setEstado(null); };

  const opciones = useMemo(() => {
    const q = sinTildes(busqueda.trim());
    if (!q) return [];
    const casos = allCasos.filter(c => c.estado !== "desistido" && sinTildes(`${c.asegurado} ${c.patente} ${c.compania_aseguradora}`).includes(q))
      .slice(0, 6).map(c => ({ tipo: "caso", item: c, titulo: nombrePropio(c.asegurado), sub: [c.compania_aseguradora, c.patente].filter(Boolean).join(" · ") }));
    const exps = (expedientes || []).filter(e => e.estado !== "archivado" && sinTildes(`${e.caratula} ${e.cliente_nombre}`).includes(q))
      .slice(0, 4).map(e => { const c = caratulaCorta(e.caratula); return { tipo: "expediente", item: e, titulo: c.partes, sub: c.objeto || "Expediente" }; });
    return [...casos, ...exps];
  }, [busqueda, allCasos, expedientes]);

  const guardar = async () => {
    if (!texto.trim() || !elegido || estado === "guardando") return;
    setEstado("guardando");
    const { tipo, item } = elegido;
    const ok = await registrarAccion(item.id, texto.trim(), { visiblePas: tipo === "caso" && vePas });
    if (ok && tipo === "caso") {
      const hoy = fechaLocalISO();
      if (hoy > (item.fecha_ultimo_movimiento || "")) {
        const { error } = await supabase.from("pas_casos").update({ fecha_ultimo_movimiento: hoy }).eq("id", item.id);
        if (!error) { const { _pasId, _pasNombre, ...limpio } = item; onCasoLocal?.(_pasId, { ...limpio, fecha_ultimo_movimiento: hoy }); }
      }
    }
    setEstado(ok ? "listo" : "error");
    if (ok) setTimeout(cerrar, 900);
  };

  return (
    <>
      <button type="button" className="fab-anotar" onClick={() => setAbierto(true)} aria-label="Anotar lo que hiciste">
        <Icono nombre="agregar" size={18} />Anotar
      </button>
      {abierto && (
        <>
          <div className="hoja-fondo" onClick={cerrar} />
          <div className="hoja" role="dialog" aria-label="Anotar lo que hiciste">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <b style={{ fontSize: 16 }}>Anotar lo que hiciste</b>
              <button type="button" onClick={cerrar} aria-label="Cerrar" className="ft-btn" style={{ padding: 6 }}><Icono nombre="cerrar" size={16} /></button>
            </div>
            <textarea ref={textoRef} value={texto} onChange={e => setTexto(e.target.value)} rows={3} placeholder="Qué hiciste (ej.: Llamé a la compañía, quedaron en contestar el viernes)" aria-label="Qué hiciste" style={{ ...campo, resize: "vertical" }} />
            {elegido ? (
              <div className="hoja-elegido">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{elegido.tipo === "caso" ? nombrePropio(elegido.item.asegurado) : caratulaCorta(elegido.item.caratula).partes}</div>
                  <div className="fila-gris" style={{ fontSize: 13 }}>{elegido.tipo === "caso" ? "Caso PAS" : "Expediente"}</div>
                </div>
                <button type="button" className="link-sutil" onClick={() => setElegido(null)}>Cambiar</button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="En qué caso o expediente (nombre, patente…)" aria-label="Buscar el caso o expediente" style={campo} />
                {opciones.map(o => (
                  <button key={`${o.tipo}-${o.item.id}`} type="button" className="hoja-opcion" onClick={() => { setElegido(o); setBusqueda(""); }}>
                    <span style={{ fontWeight: 600 }}>{o.titulo}</span>
                    <span className="fila-gris" style={{ fontSize: 13 }}>{o.tipo === "expediente" ? "Expediente · " : ""}{o.sub}</span>
                  </button>
                ))}
                {busqueda.trim() && !opciones.length && <div className="fila-gris" style={{ fontSize: 13, padding: "4px 2px" }}>{expedientes === null ? "Buscando…" : "No encontré nada con eso."}</div>}
              </div>
            )}
            {elegido?.tipo === "caso" && (
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, color: "var(--sub)" }}>
                <input type="checkbox" checked={vePas} onChange={e => setVePas(e.target.checked)} />Lo ve el PAS en su portal
              </label>
            )}
            {estado === "error" && <div style={{ fontSize: 13, color: "var(--bad)" }}>No se pudo guardar. Revisá la conexión.</div>}
            <Boton variante="primario" disabled={!texto.trim() || !elegido || estado === "guardando" || estado === "listo"} onClick={guardar}>
              {estado === "guardando" ? "Guardando…" : estado === "listo" ? "Anotado ✓" : "Anotar"}
            </Boton>
          </div>
        </>
      )}
    </>
  );
}
