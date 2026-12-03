import { useEffect, useMemo, useRef, useState } from "react";
import { fechaLocalISO, sumarDias } from "../../utils/formatters.js";
import { itemsCaso, itemsExpediente } from "../../utils/menus.js";
import { describirPendiente } from "../expediente/ChipPendiente.jsx";
import { cuandoCorto } from "../ui/FilaAsunto.jsx";
import Ilustracion from "../ui/Ilustracion.jsx";
import TarjetaCaso from "./TarjetaCaso.jsx";

const TIPO = { accion: "Próxima acción", honorarios: "Honorarios", quieto: "Reclamo quieto", prescripcion: "Prescripción", comision: "Comisión PAS", pedir_respuesta: "Pedir respuesta", firma: "A la firma", cobro: "Fecha de pago", dato: "Dato faltante", plazo: "Plazo procesal", escrito: "Escrito" };

// Una tarjeta por caso o expediente, con todos sus pendientes; vence = el más próximo
export function agruparPorCaso(tareas) {
  const grupos = new Map();
  for (const t of tareas) {
    const k = t.caso ? `caso-${t.caso.id}` : t.expediente ? `exp-${t.expediente.id}` : t.id;
    if (!grupos.has(k)) grupos.set(k, { id: k, caso: t.caso, expediente: t.expediente, titulo: t.titulo, tareas: [] });
    grupos.get(k).tareas.push(t);
  }
  const fecha = t => t.vence || "9999-12-31";
  return [...grupos.values()].map(g => {
    g.tareas.sort((a, b) => fecha(a).localeCompare(fecha(b)));
    return { ...g, vence: g.tareas[0].vence || null };
  }).sort((a, b) => fecha(a).localeCompare(fecha(b)));
}

// Alto de la lista: entran unas 12 filas y el resto con scroll
const ALTO_LISTA = 720;

const leer = () => { try { return localStorage.getItem("paraHacer:proximos") === "1"; } catch { return false; } };
const guardar = v => { try { localStorage.setItem("paraHacer:proximos", v ? "1" : "0"); } catch { /* sin storage */ } };

// Atrasados muestra los más viejos y el resto plegado, para no tapar lo de la semana
const ATRASADOS_A_LA_VISTA = 3;

// Para hacer: la urgencia es un lugar. Tres grupos en el orden en que se trabaja: Para hoy (si se hace, no pasa a atrasado),
// Atrasados (del más viejo al más nuevo) y Esta semana. El rojo queda en el encabezado de Atrasados y en los días de cada fila.
// Abajo, plegado, lo que viene después y lo que no tiene plazo.
// Tocar una fila abre el caso o el expediente; el tilde (Hecho) y Posponer están en cada fila.
export default function ParaHacer({ tareas, cal, onAbrir, onHecho, onPosponer, onReiterar }) {
  const [verProximos, setVerProximos] = useState(leer);
  const [verAtrasados, setVerAtrasados] = useState(false);
  const lista = useRef(null);

  // J desde cualquier lugar de Hoy (sin estar escribiendo ni con una ficha o ventana abierta) enfoca la primera fila;
  // de ahí siguen los atajos de cada fila (TarjetaCaso)
  useEffect(() => {
    const alTeclear = e => {
      if (e.key.toLowerCase() !== "j" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t.closest?.("input, textarea, select, [contenteditable=true], .fila") || document.querySelector('[role="dialog"]')) return;
      const primera = lista.current?.querySelector(".fila");
      if (primera) { e.preventDefault(); primera.focus(); primera.scrollIntoView({ block: "nearest" }); }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, []);
  const hoy = fechaLocalISO();
  const grupos = useMemo(() => agruparPorCaso(tareas), [tareas]);
  const finSemana = sumarDias(hoy, 7);
  const paraHoy = grupos.filter(g => g.vence === hoy);
  const atrasadas = grupos.filter(g => g.vence && g.vence < hoy); // agruparPorCaso ya los deja del más viejo al más nuevo
  const semana = grupos.filter(g => g.vence && g.vence > hoy && g.vence <= finSemana);
  const proximos = grupos.filter(g => !g.vence || g.vence > finSemana);
  const atrasadasVisibles = verAtrasados ? atrasadas : atrasadas.slice(0, ATRASADOS_A_LA_VISTA);
  const atrasadasOcultas = atrasadas.length - ATRASADOS_A_LA_VISTA;

  const abrir = g => onAbrir(g.tareas[0]);
  const fila = g => {
    const plazo = g.tareas.find(t => t.plazo && t.vence);
    return (
      <TarjetaCaso key={g.id} grupo={g} tipos={TIPO} onAbrir={abrir}
        cuando={plazo ? cuandoCorto(describirPendiente(plazo.plazo, cal, plazo.jurisdiccion)) : undefined}
        menu={() => g.caso ? itemsCaso(g.caso, { abrir: () => abrir(g) })
          : g.expediente ? itemsExpediente(g.expediente, { abrir: () => abrir(g) }) : [{ label: "Abrir", onClick: () => abrir(g) }]}
        onHecho={onHecho} onPosponer={onPosponer} onReiterar={onReiterar} />
    );
  };
  // [título, filas a la vista, total, tono del encabezado]: solo Atrasados va en rojo
  const bandas = [
    ["Para hoy", paraHoy, paraHoy.length, "var(--text)"],
    ["Atrasados", atrasadasVisibles, atrasadas.length, "var(--bad)"],
    ["Esta semana", semana, semana.length, "var(--muted)"],
  ].filter(([, , total]) => total > 0);
  const alDia = paraHoy.length + atrasadas.length === 0;

  return (
    <section ref={lista} className="lista-filas" aria-label="Para hacer">
      {alDia && (
        <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--sub)", fontSize: 14 }}>
          <Ilustracion nombre="listo" size={72} style={{ margin: "0 auto 8px" }} />
          Nada atrasado ni para hoy.
        </div>
      )}
      {bandas.length > 0 && (
        <div className="lista-scroll" style={{ maxHeight: ALTO_LISTA, overflowY: "auto" }}>
          {bandas.map(([titulo, filas, total, tono], i) => (
            <div key={titulo} style={i || alDia ? { borderTop: "1px solid var(--border)" } : undefined}>
              <div className="banda" style={{ "--tono": tono }}><span>{titulo}</span><span className="num">{total}</span></div>
              {filas.map(fila)}
              {titulo === "Atrasados" && atrasadasOcultas > 0 && (
                <button type="button" className="link-sutil" onClick={() => setVerAtrasados(v => !v)} aria-expanded={verAtrasados} style={{ padding: "10px 18px" }}>
                  {verAtrasados ? `Ver solo los ${ATRASADOS_A_LA_VISTA} más viejos` : `Ver ${atrasadasOcultas === 1 ? "el atrasado restante" : `los ${atrasadasOcultas} atrasados restantes`}`}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {proximos.length > 0 && (
        <div style={{ borderTop: "1px solid var(--border)" }}>
          <button type="button" className="link-sutil" onClick={() => { setVerProximos(v => { guardar(!v); return !v; }); }} aria-expanded={verProximos} style={{ padding: "12px 18px" }}>
            {verProximos ? "Ocultar" : "Ver"} lo que viene después y sin plazo ({proximos.length})
          </button>
          {verProximos && <div className="lista-scroll" style={{ maxHeight: ALTO_LISTA, overflowY: "auto" }}>{proximos.map(fila)}</div>}
        </div>
      )}
      {grupos.length > 0 && (
        <div className="atajos-ayuda" aria-hidden="true">
          <kbd>J</kbd> <kbd>K</kbd> moverse · <kbd>Enter</kbd> abrir · <kbd>H</kbd> hecho · <kbd>P</kbd> posponer · <kbd>R</kbd> reiteré hoy · <kbd>W</kbd> WhatsApp
        </div>
      )}
    </section>
  );
}
