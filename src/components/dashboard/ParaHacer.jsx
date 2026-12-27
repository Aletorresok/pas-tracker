import { useEffect, useMemo, useRef, useState } from "react";
import { fechaLocalISO, sumarDias, nombrePropio } from "../../utils/formatters.js";
import { itemsCaso, itemsExpediente } from "../../utils/menus.js";
import { describirPendiente } from "../expediente/ChipPendiente.jsx";
import { cuandoCorto } from "../ui/FilaAsunto.jsx";
import { useDirectorio } from "../../utils/companias.js";
import { hayPagoQueReclamar, useContactosDeCasos } from "../../utils/reclamoPago.js";
import Icono from "../ui/Icono.jsx";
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
// filtro (panel de Hoy): "hoy", "atrasados" o "semana" muestra solo ese grupo (Atrasados, entero); sin filtro, los tres.
// Cada grupo se pliega tocando su encabezado.
export default function ParaHacer({ tareas, cal, margenes, filtro, onAbrir, onHecho, onPosponer, onReiterar }) {
  const [verProximos, setVerProximos] = useState(leer);
  const [verAtrasadosTodos, setVerAtrasados] = useState(false);
  const [plegados, setPlegados] = useState(() => new Set());
  const plegar = t => setPlegados(p => { const n = new Set(p); if (n.has(t)) n.delete(t); else n.add(t); return n; });
  const verAtrasados = verAtrasadosTodos || filtro === "atrasados";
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
  // Mails para reclamar pagos y honorarios: contacto de cada caso con algo vencido y directorio de compañías
  const contactos = useContactosDeCasos(useMemo(() => grupos.filter(g => hayPagoQueReclamar(g.caso)).map(g => g.caso.id).sort(), [grupos]));
  const directorio = useDirectorio();
  const finSemana = sumarDias(hoy, 7);
  const paraHoy = grupos.filter(g => g.vence === hoy);
  const atrasadas = grupos.filter(g => g.vence && g.vence < hoy); // agruparPorCaso ya los deja del más viejo al más nuevo
  const semana = grupos.filter(g => g.vence && g.vence > hoy && g.vence <= finSemana);
  const proximos = grupos.filter(g => !g.vence || g.vence > finSemana);
  const atrasadasVisibles = verAtrasados ? atrasadas : atrasadas.slice(0, ATRASADOS_A_LA_VISTA);
  const atrasadasOcultas = atrasadas.length - ATRASADOS_A_LA_VISTA;

  // La ficha se lleva los casos en el orden en que se ven acá (sin los grupos plegados ni los expedientes),
  // para pasar al anterior / siguiente sin volver a Hoy
  const casosVisibles = () => [
    ...bandas.flatMap(([titulo, filas]) => (plegados.has(titulo) ? [] : filas)),
    ...(verProximos && !filtro ? proximos : []),
  ].filter(x => x.caso).map(x => ({ id: x.caso.id, pasId: x.caso._pasId, nombre: nombrePropio(x.caso.asegurado) || "Sin nombre" }));
  const abrir = g => onAbrir(g.tareas[0], g.caso ? casosVisibles() : undefined);
  const fila = g => {
    const plazo = g.tareas.find(t => t.plazo && t.vence);
    return (
      <TarjetaCaso key={g.id} grupo={g} margenes={margenes} contactos={contactos} directorio={directorio} tipos={TIPO} onAbrir={abrir}
        cuando={plazo ? cuandoCorto(describirPendiente(plazo.plazo, cal, plazo.jurisdiccion)) : undefined}
        menu={() => g.caso ? itemsCaso(g.caso, { abrir: () => abrir(g), extra: g.tareas.some(t => t.tipo === "quieto") && onReiterar ? [{ label: "Reiteré hoy", onClick: () => onReiterar(g.caso) }] : [] })
          : g.expediente ? itemsExpediente(g.expediente, { abrir: () => abrir(g) }) : [{ label: "Abrir", onClick: () => abrir(g) }]}
        onHecho={onHecho} onPosponer={onPosponer} onReiterar={onReiterar} />
    );
  };
  // [título, filas a la vista, total, tono del encabezado]: solo Atrasados va en rojo
  const bandas = [
    ["Para hoy", paraHoy, paraHoy.length, "var(--text)", "hoy"],
    ["Atrasados", atrasadasVisibles, atrasadas.length, "var(--bad)", "atrasados"],
    ["Esta semana", semana, semana.length, "var(--text)", "semana"],
  ].filter(([, , total, , k]) => total > 0 && (!filtro || filtro === k));
  const alDia = paraHoy.length + atrasadas.length === 0;

  return (
    <section ref={lista} className="lista-filas" aria-label="Para hacer">
      {alDia && (
        <div className="tarjeta" style={{ padding: "24px 16px", textAlign: "center", color: "var(--sub)", fontSize: 14 }}>
          <Ilustracion nombre="listo" size={72} style={{ margin: "0 auto 8px" }} />
          Nada atrasado ni para hoy.
        </div>
      )}
      {filtro && !alDia && bandas.length === 0 && (
        <div className="tarjeta" style={{ padding: "20px 16px", textAlign: "center", color: "var(--sub)", fontSize: 14 }}>Nada en este grupo.</div>
      )}
      {bandas.length > 0 && (
        <div className="lista-scroll" style={{ maxHeight: ALTO_LISTA, overflowY: "auto" }}>
          {bandas.map(([titulo, filas, total, tono]) => (
            <div key={titulo} className="grupo-filas">
              <button type="button" className="banda" style={{ "--tono": tono }} aria-expanded={!plegados.has(titulo)} onClick={() => plegar(titulo)}>
                <span className="banda-flecha" aria-hidden="true"><Icono nombre="chevron" size={16} /></span>
                <span>{titulo}</span><span className="num">{total}</span>
              </button>
              {!plegados.has(titulo) && filas.map(fila)}
              {titulo === "Atrasados" && !plegados.has(titulo) && filtro !== "atrasados" && atrasadasOcultas > 0 && (
                <button type="button" className="link-sutil" onClick={() => setVerAtrasados(v => !v)} aria-expanded={verAtrasados} style={{ padding: "2px 6px", alignSelf: "flex-start" }}>
                  {verAtrasados ? `Ver solo los ${ATRASADOS_A_LA_VISTA} más viejos` : `Ver ${atrasadasOcultas === 1 ? "el atrasado restante" : `los ${atrasadasOcultas} atrasados restantes`}`}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {proximos.length > 0 && !filtro && (
        <div className="grupo-filas">
          <button type="button" className="link-sutil" onClick={() => { setVerProximos(v => { guardar(!v); return !v; }); }} aria-expanded={verProximos} style={{ padding: "2px 6px", alignSelf: "flex-start" }}>
            {verProximos ? "Ocultar" : "Ver"} lo que viene después y sin plazo ({proximos.length})
          </button>
          {verProximos && <div className="lista-scroll" style={{ maxHeight: ALTO_LISTA, overflowY: "auto", gap: 8 }}>{proximos.map(fila)}</div>}
        </div>
      )}
      {grupos.length > 0 && <div className="ayuda-tactil" aria-hidden="true">Deslizá una fila: → Hecho · ← Posponer · mantené apretado para más</div>}
      {grupos.length > 0 && (
        <div className="atajos-ayuda" aria-hidden="true">
          <kbd>J</kbd> <kbd>K</kbd> moverse · <kbd>Enter</kbd> abrir · <kbd>H</kbd> hecho · <kbd>P</kbd> posponer · <kbd>R</kbd> reiteré hoy · <kbd>W</kbd> WhatsApp
        </div>
      )}
    </section>
  );
}
