import { useState, useMemo, useCallback, useEffect } from "react";
import { describirPlazo, nombrePropio } from "../utils/formatters.js";
import { ESTADOS_CASO } from "../constants.js";
import { aplanarCasos, esActivo } from "../utils/metricas.js";
import Papelera from "./casos/Papelera.jsx";
import Icono from "./ui/Icono.jsx";
import CasoOverlay from "./caso/CasoOverlay.jsx";
import { QUIEN, quienTiene } from "../utils/pelota.js";
import { propsMenu } from "./ui/MenuContextual.jsx";
import { itemsCaso } from "../utils/menus.js";
import { useMoverCaso } from "./casos/useMoverCaso.jsx";
import FilaAsunto, { cuandoCorto } from "./ui/FilaAsunto.jsx";
import Ilustracion from "./ui/Ilustracion.jsx";

// Los filtros se recuerdan mientras la pestaña del navegador esté abierta (ir a otra sección y volver no los borra)
const FILTROS_GUARDADOS = "pas_casos_filtros";
const ORDEN_INICIAL = { k: "sigue", desc: false }; // lo más vencido arriba
const FILTROS_INICIALES = { busqueda: "", alcance: "activos", etapa: "", quien: "", faltan: false, orden: ORDEN_INICIAL };
const leerFiltros = () => { try { return { ...FILTROS_INICIALES, ...JSON.parse(sessionStorage.getItem(FILTROS_GUARDADOS) || "{}") }; } catch { return FILTROS_INICIALES; } };

// Monto que se muestra en la lista: acordado, si no ofrecido, si no reclamado
const montoCaso = c => Number(c.monto_acordado) || Number(c.monto_ofrecimiento) || Number(c.monto_reclamado) || 0;
const ORDEN_ESTADO = Object.fromEntries(ESTADOS_CASO.map((e, i) => [e.key, i]));

// Qué sigue: la próxima acción con plazo va primero (por vencimiento); después las que no tienen plazo y al final las que no tienen acción
const tieneAccion = c => !!c.proxima_accion?.trim();
// Criterios de orden (antes, la cabecera de la tabla). Tocar el elegido invierte el sentido
const COLUMNAS = [
  { k: "sigue", l: "Qué sigue", valor: c => c.proxima_accion_vence || "9999-12-31", alFinal: c => !esActivo(c) || !tieneAccion(c),
    ayuda: "La próxima acción del caso y su plazo. Ordena por vencimiento" },
  { k: "asegurado", l: "Asegurado", valor: c => (c.asegurado || "").toLowerCase() },
  { k: "estado", l: "Etapa", valor: c => ORDEN_ESTADO[c.estado] ?? 99 },
  { k: "monto", l: "Monto", valor: montoCaso, ayuda: "Acordado; si no hay, el ofrecido; si no, el reclamado", alFinal: c => !montoCaso(c) },
];
const etiquetaEtapa = k => ESTADOS_CASO.find(e => e.key === k)?.label || k;

// Cuándo: el plazo de la próxima acción (un solo número de días). "Sin movimiento" quedó en la ficha
const cuandoCaso = c => {
  if (!esActivo(c) || !tieneAccion(c)) return null;
  return c.proxima_accion_vence ? cuandoCorto(describirPlazo(c.proxima_accion_vence)) : { texto: "sin fecha", nivel: "tranquilo" };
};

// Búsqueda por asegurado, PAS, compañía, siniestro o patente
function coincide(c, texto) {
  const q = texto.trim().toLowerCase();
  if (!q) return true;
  const qSinEspacios = q.replace(/\s/g, "");
  return (c.asegurado || "").toLowerCase().includes(q) ||
    (c._pasNombre || "").toLowerCase().includes(q) ||
    (c.compania_aseguradora || "").toLowerCase().includes(q) ||
    (c.nro_siniestro || "").toLowerCase().includes(q) ||
    (c.patente || "").toLowerCase().replace(/\s/g, "").includes(qSinEspacios);
}

// Datos que le faltan a un caso en curso: sin DNI el cliente no puede consultar su reclamo, sin teléfono no hay
// WhatsApp y sin monto reclamado no hay números (un monto de $1 es un relleno)
const digitos = v => String(v || "").replace(/\D/g, "");
const datosFaltantes = c => {
  if (!esActivo(c)) return [];
  const tel = digitos(c.telefono_asegurado).length >= 8 || digitos(c.tercero_contacto).length >= 8;
  return [!/\d{3}/.test(digitos(c.dni_asegurado)) && "DNI", !tel && "teléfono", !(Number(c.monto_reclamado) > 1) && "monto reclamado"].filter(Boolean);
};

export default function TabCasos({ pas, casos, onEliminarCaso, onRestaurarCaso, onCasoLocal, darkMode, pasManuales = [] }) {
  const [papelera, setPapelera] = useState(false);
  const [inicial] = useState(leerFiltros);
  const [busqueda, setBusqueda] = useState(inicial.busqueda);
  // Filtros que se combinan: alcance (o una etapa puntual), a quién le toca y datos faltantes
  const [alcance, setAlcance] = useState(inicial.alcance); // activos | todos
  const [etapa, setEtapa] = useState(inicial.etapa); // "" | clave de ESTADOS_CASO
  const [quien, setQuien] = useState(inicial.quien); // "" | clave de QUIEN
  const [faltan, setFaltan] = useState(inicial.faltan);
  const [orden, setOrden] = useState(inicial.orden);
  const limpiarFiltros = () => { setAlcance("todos"); setEtapa(""); setQuien(""); setFaltan(false); };
  // Todo a cero: Activos, sin búsqueda ni filtros, orden por último movimiento
  const restablecer = () => { setBusqueda(""); setAlcance("activos"); setEtapa(""); setQuien(""); setFaltan(false); setOrden(ORDEN_INICIAL); };
  const cuantosFiltros = [busqueda.trim(), alcance !== "activos" && !etapa, etapa, quien, faltan, orden.k !== ORDEN_INICIAL.k || orden.desc !== ORDEN_INICIAL.desc].filter(Boolean).length;
  useEffect(() => {
    try { sessionStorage.setItem(FILTROS_GUARDADOS, JSON.stringify({ busqueda, alcance, etapa, quien, faltan, orden })); } catch { /* sin almacenamiento */ }
  }, [busqueda, alcance, etapa, quien, faltan, orden]);
  const [abiertoId, setAbiertoId] = useState(null);
  const [ficha, setFicha] = useState(null); // { caso, pasId }

  const todosLosPas = useMemo(() => [...pas, ...pasManuales], [pas, pasManuales]);
  const allCasos = useMemo(() => aplanarCasos(casos, todosLosPas), [casos, todosLosPas]);

  // Cada filtro por separado; el número de un chip cuenta con todos los demás filtros puestos
  const pasaAlcance = useCallback(c => (etapa ? c.estado === etapa : alcance === "todos" || esActivo(c)), [etapa, alcance]);
  const pasaQuien = useCallback(c => !quien || quienTiene(c) === quien, [quien]);
  const pasaFaltan = useCallback(c => !faltan || datosFaltantes(c).length > 0, [faltan]);
  const pasaBusqueda = useCallback(c => coincide(c, busqueda), [busqueda]);

  const conteos = useMemo(() => {
    const sinAlcance = allCasos.filter(c => pasaQuien(c) && pasaFaltan(c) && pasaBusqueda(c));
    const sinQuien = allCasos.filter(c => pasaAlcance(c) && pasaFaltan(c) && pasaBusqueda(c));
    const c = {
      todos: sinAlcance.length, activos: sinAlcance.filter(esActivo).length,
      faltan: allCasos.filter(x => pasaAlcance(x) && pasaQuien(x) && pasaBusqueda(x) && datosFaltantes(x).length).length,
      hayFaltan: allCasos.some(x => datosFaltantes(x).length),
    };
    QUIEN.forEach(q => { c[`p_${q.k}`] = sinQuien.filter(x => quienTiene(x) === q.k).length; c[`hay_${q.k}`] = allCasos.some(x => quienTiene(x) === q.k); });
    ESTADOS_CASO.forEach(e => { c[e.key] = sinAlcance.filter(x => x.estado === e.key).length; c[`hay_${e.key}`] = allCasos.some(x => x.estado === e.key); });
    return c;
  }, [allCasos, pasaAlcance, pasaQuien, pasaFaltan, pasaBusqueda]);

  // Contra qué se cuenta el encabezado: "21 de 38 activos"
  const base = etapa
    ? { n: allCasos.filter(c => c.estado === etapa).length, l: `en ${ESTADOS_CASO.find(e => e.key === etapa)?.label || etapa}` }
    : alcance === "todos" ? { n: allCasos.length, l: "en total" } : { n: allCasos.filter(esActivo).length, l: "activos" };

  const filtrados = useMemo(() => {
    const lista = allCasos.filter(c =>
      c.id === abiertoId || // la fila abierta no desaparece aunque le cambies el estado
      (pasaAlcance(c) && pasaQuien(c) && pasaFaltan(c) && pasaBusqueda(c)));
    const col = COLUMNAS.find(x => x.k === orden.k) || COLUMNAS.find(x => x.k === ORDEN_INICIAL.k); // un orden guardado de antes puede no existir más
    return [...lista].sort((a, b) => {
      // Los que no tienen el dato van siempre al final, en cualquier sentido
      const fa = !!col.alFinal?.(a), fb = !!col.alFinal?.(b);
      if (fa !== fb) return fa ? 1 : -1;
      const va = col.valor(a), vb = col.valor(b);
      const r = va < vb ? -1 : va > vb ? 1 : 0;
      return orden.desc ? -r : r;
    });
  }, [allCasos, pasaAlcance, pasaQuien, pasaFaltan, pasaBusqueda, orden, abiertoId]);

  const ordenarPor = k => setOrden(o => (o.k === k ? { k, desc: !o.desc } : { k, desc: k === "monto" }));

  const handleDelete = async (caso) => {
    if (await onEliminarCaso(caso, caso._pasId)) setAbiertoId(null);
  };

  // Mover de etapa sin abrir nada (menú "Mover a", con click derecho); cierra el resumen de ese caso si estaba abierto
  const { mover, ui: uiMover } = useMoverCaso({ todosLosPas, onCasoLocal: ({ _pasId, _pasNombre, ...limpio }) => onCasoLocal(_pasId, limpio) });
  const moverDesdeTabla = (c, estado) => { if (abiertoId === c.id) setAbiertoId(null); mover(c, estado); };

  // Mismas acciones que en el resto de la app (utils/menus.js)
  // La ficha se lleva el orden de la lista (con los filtros puestos) para pasar al anterior / siguiente sin volver acá
  const listaFicha = () => filtrados.map(c => ({ id: c.id, pasId: c._pasId, nombre: nombrePropio(c.asegurado) || "Sin nombre" }));
  const accionesCaso = { abrir: c => { setAbiertoId(c.id); setFicha({ caso: c, pasId: c._pasId, lista: listaFicha() }); }, eliminar: handleDelete };
  const menuCaso = c => propsMenu(() => itemsCaso(c, {
    ...accionesCaso,
    mover: { estados: ESTADOS_CASO, onMover: moverDesdeTabla },
  }));

  // Tocar un caso abre la ficha completa al costado (la lista se corre y la fila queda marcada).
  // Con "Datos faltantes", la abre directo en Datos (o en Montos, si solo falta el monto).
  const alternar = id => {
    const c = allCasos.find(x => x.id === id);
    if (!c) return;
    setAbiertoId(id);
    const pestana = faltan ? (datosFaltantes(c).some(f => f !== "monto reclamado") ? "datos" : "montos") : undefined;
    setFicha({ caso: c, pasId: c._pasId, lista: listaFicha(), ...(pestana ? { pestana } : {}) });
  };
  // Al pasar de caso desde la ficha, la fila marcada lo acompaña y queda a la vista
  const idFicha = ficha?.caso?.id;
  useEffect(() => {
    if (!idFicha) return;
    setAbiertoId(idFicha);
    requestAnimationFrame(() => document.querySelector('.lista-plana .fila[aria-current="true"]')?.scrollIntoView({ block: "nearest" }));
  }, [idFicha]);

  // Un chip que daría 0 resultados se atenúa (salvo que ya esté puesto: así se puede sacar)
  const chip = (key, label, n, activo, onClick) => (
    <button key={key} type="button" onClick={onClick} aria-pressed={activo} className="chip" disabled={!n && !activo}>
      {label} <b className="num" style={{ color: "var(--text)" }}>{n}</b>
    </button>
  );
  const faltantesDe = c => {
    const f = faltan ? datosFaltantes(c) : [];
    return f.length ? `Falta ${f.join(", ")}` : null;
  };


  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>Casos PAS</h1>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>{filtrados.length} de {base.n} {base.l}</span>
          <button type="button" onClick={() => setPapelera(true)} title="Casos eliminados en los últimos 30 días"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, font: "inherit", fontSize: 13, padding: "5px 10px", border: "1px solid var(--border)", borderRadius: "var(--r-sm)", background: "var(--card)", color: "var(--sub)", cursor: "pointer" }}>
            <Icono nombre="papelera" size={15} />Papelera
          </button>
        </span>
      </header>

      <div style={{ position: "relative" }}>
        <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)", display: "flex" }}><Icono nombre="buscar" size={16} /></span>
        <input value={busqueda} onChange={e => setBusqueda(e.target.value)} aria-label="Buscar casos"
          onKeyDown={e => { if (e.key === "Escape" && busqueda) { e.preventDefault(); setBusqueda(""); } }}
          placeholder="Buscar por asegurado, patente, PAS, compañía o siniestro…"
          style={{ width: "100%", boxSizing: "border-box", padding: `10px ${busqueda ? 36 : 12}px 10px 36px`, borderRadius: "var(--r-sm)", border: "1px solid var(--border)", background: "var(--card)", color: "var(--text)", fontSize: 14, fontFamily: "inherit" }} />
        {busqueda && (
          <button type="button" onClick={() => setBusqueda("")} aria-label="Borrar búsqueda" title="Borrar búsqueda (Esc)"
            style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", padding: 6, cursor: "pointer", color: "var(--muted)", display: "flex", borderRadius: "var(--r-xs)" }}>
            <Icono nombre="cerrar" size={15} />
          </button>
        )}
      </div>

      {/* Embudo: cuántos casos hay en cada etapa. Tocar una etapa filtra la lista; tocarla de nuevo, la saca */}
      <div className="embudo" role="group" aria-label="Etapa">
        {ESTADOS_CASO.filter(e => conteos[`hay_${e.key}`] && (esActivo({ estado: e.key }) || alcance === "todos" || etapa === e.key)).map(e => (
          <button key={e.key} type="button" aria-pressed={etapa === e.key} disabled={!conteos[e.key] && etapa !== e.key}
            onClick={() => setEtapa(v => (v === e.key ? "" : e.key))}>
            <span className="embudo-n num">{conteos[e.key]}</span>
            <span className="embudo-l"><span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: "50%", background: e.color, flex: "none" }} />{e.label}</span>
          </button>
        ))}
      </div>

      <div className="chips" style={{ alignItems: "center" }}>
        {chip("activos", "Activos", conteos.activos, !etapa && alcance === "activos", () => { setAlcance("activos"); setEtapa(""); })}
        {chip("todos", "Todos", conteos.todos, !etapa && alcance === "todos", () => { setAlcance("todos"); setEtapa(""); })}
        {conteos.hayFaltan && chip("faltan", "Datos faltantes", conteos.faltan, faltan, () => setFaltan(v => !v))}
        {cuantosFiltros > 0 && (
          <button type="button" onClick={restablecer} title="Volver a Activos, sin búsqueda ni filtros"
            style={{ marginLeft: "auto", background: "none", border: "none", padding: "6px 4px", font: "inherit", fontSize: 13, fontWeight: 600, color: "var(--accent-ink)", cursor: "pointer" }}>
            Limpiar ({cuantosFiltros})
          </button>
        )}
      </div>
      <div className="chips" role="group" aria-label="A quién le toca" style={{ alignItems: "center" }}>
        <span style={{ fontSize: 12, color: "var(--muted)", flex: "none", marginRight: 2 }}>A quién le toca</span>
        {QUIEN.filter(q => conteos[`hay_${q.k}`]).map(q => chip(`p_${q.k}`, q.corto, conteos[`p_${q.k}`], quien === q.k, () => setQuien(v => (v === q.k ? "" : q.k))))}
      </div>
      <div className="chips" role="group" aria-label="Ordenar" style={{ alignItems: "center" }}>
        <span style={{ fontSize: 12, color: "var(--muted)", flex: "none", marginRight: 2 }}>Ordenar por</span>
        {COLUMNAS.map(col => (
          <button key={col.k} type="button" className="chip" aria-pressed={orden.k === col.k} title={col.ayuda} onClick={() => ordenarPor(col.k)}>
            {col.l}{orden.k === col.k && <span aria-hidden="true">{orden.desc ? " ↓" : " ↑"}</span>}
          </button>
        ))}
      </div>
      {faltan && <div style={{ fontSize: 12, color: "var(--sub)" }}>Tocá un caso para completar lo que falta en su ficha.</div>}

      {filtrados.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 16px", color: "var(--sub)", fontSize: 14 }}>
          <Ilustracion nombre="lupa" size={72} style={{ margin: "0 auto 8px" }} />
          Ningún caso coincide.{" "}
          <button type="button" onClick={() => { limpiarFiltros(); setBusqueda(""); }} style={{ background: "none", border: "none", color: "var(--accent-ink)", fontWeight: 600, cursor: "pointer", fontSize: 14 }}>Ver todos</button>
        </div>
      )}

      {/* La fila común (ui/FilaAsunto): la misma en Hoy, Casos PAS y Expedientes, en compu y en celular */}
      {filtrados.length > 0 && (
        <div className="lista-plana lista-filas">
          {filtrados.map(c => (
            <FilaAsunto key={c.id} onAbrir={() => alternar(c.id)} seleccionada={abiertoId === c.id} aria-haspopup="dialog" {...menuCaso(c)}
              quien={nombrePropio(c.asegurado) || "Sin nombre"}
              contexto={[c.compania_aseguradora || "Sin compañía", c.patente, etiquetaEtapa(c.estado)].filter(Boolean).join(" · ")}
              sigue={esActivo(c) ? c.proxima_accion?.trim() : ""} sinSigue={esActivo(c) ? "Sin próxima acción" : etiquetaEtapa(c.estado)}
              aviso={faltantesDe(c)} cuando={cuandoCaso(c)}
              monto={montoCaso(c)} montoVacio={c.monto_a_definir ? "A definir" : null} />
          ))}
        </div>
      )}

      {ficha && (
        <CasoOverlay ficha={ficha} setFicha={setFicha} casos={casos} todosLosPas={todosLosPas} onCasoLocal={onCasoLocal} darkMode={darkMode}
          onEliminarCaso={onEliminarCaso} onClose={() => { setFicha(null); setAbiertoId(null); }} />
      )}
      {uiMover}
      {papelera && <Papelera todosLosPas={todosLosPas} onRestaurar={onRestaurarCaso} onClose={() => setPapelera(false)} />}
    </div>
  );
}
