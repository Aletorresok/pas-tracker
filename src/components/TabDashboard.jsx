import { useEffect, useMemo, useState } from "react";
import { aplanarCasos, tareasPendientes, cobrosPendientes } from "../utils/metricas.js";
import { fechaLocalISO, partesAR, sumarDias, DIAS_VENCIDO_GRAVE } from "../utils/formatters.js";
import CobrosResumen from "./dashboard/CobrosResumen.jsx";
import ParaHacer, { agruparPorCaso } from "./dashboard/ParaHacer.jsx";
import NuevosPortal from "./dashboard/NuevosPortal.jsx";
import ConsultasWeb from "./dashboard/ConsultasWeb.jsx";
import RespuestasPAS from "./dashboard/RespuestasPAS.jsx";
import { pendientesDeRespuesta } from "../utils/respuestasPas.js";
import RecordatoriosPAS from "./dashboard/RecordatoriosPAS.jsx";
import { pendientesDeRecordar } from "../utils/recordatoriosPas.js";
import AgendaHoy from "./dashboard/AgendaHoy.jsx";
import CintaSemana from "./dashboard/CintaSemana.jsx";
import RecepcionHoy from "./dashboard/RecepcionHoy.jsx";
import DocumentacionHoy from "./dashboard/DocumentacionHoy.jsx";
import { cargarExpedientes, cargarPlazosPendientes, fechaClave, expedienteAbierto, tareasDeExpedientes, completarAccionExpediente, posponerAccionExpediente } from "../utils/expedientes.js";
import { useCalendarioJudicial } from "../hooks/useCalendarioJudicial.js";
import CasoOverlay from "./caso/CasoOverlay.jsx";
import Toast from "./caso/Toast.jsx";
import { registrarReiteracion, completarAccion, posponerAccion } from "../utils/storage.js";
import { useDocumentacionPendiente } from "../hooks/useDocumentacionPendiente.js";
import { useMargenes } from "../utils/margenes.js";
import { estadoInfo } from "../constants.js";

// Hoy: lo que entró (documentación del cliente, casos del portal), lo que hay que hacer, la plata que falta entrar,
// y la agenda. (Mi día, con la rutina, se sacó el 29/11: no se usaba.) Los números del estudio están en Finanzas y Análisis.
export default function TabDashboard({ pas, casos, darkMode, pasManuales = [], onCasoLocal, onIrA, onAbrirExpediente, historial = {}, derivadores = {}, descartados = {}, onResponderPas, onDeshacerRespuesta, onNoEscribi, onRegistrarPas, onRecordatorio, onDeshacerRecordatorio }) {
  const todosLosPas = useMemo(() => [...pas, ...pasManuales], [pas, pasManuales]);
  const allCasos = useMemo(() => aplanarCasos(casos, todosLosPas), [casos, todosLosPas]);
  const margenes = useMargenes();
  const cal = useCalendarioJudicial();
  const [toast, setToast] = useState(null);
  const documentacion = useDocumentacionPendiente(allCasos);

  // Plazos procesales y escritos pendientes (de expedientes y de casos PAS)
  const [pendientes, setPendientes] = useState({ plazos: [], expedientes: [] });
  useEffect(() => {
    let vivo = true;
    Promise.all([cargarPlazosPendientes(), cargarExpedientes()]).then(([plazos, expedientes]) => {
      if (vivo) setPendientes({ plazos: plazos || [], expedientes: expedientes || [] });
    });
    return () => { vivo = false; };
  }, []);
  const tareasPlazos = useMemo(() => {
    const exps = Object.fromEntries(pendientes.expedientes.map(e => [e.id, e]));
    const porCaso = Object.fromEntries(allCasos.map(c => [String(c.id), c]));
    return pendientes.plazos.flatMap(p => {
      const exp = p.expediente_id ? exps[p.expediente_id] : null;
      const caso = p.caso_id ? porCaso[String(p.caso_id)] : null;
      if (p.expediente_id && (!exp || !expedienteAbierto(exp))) return [];
      if (p.caso_id && !caso) return [];
      return [{ id: `plazo-${p.id}`, tipo: p.tipo, vence: fechaClave(p), plazo: p, jurisdiccion: exp?.jurisdiccion, expediente: exp, caso,
        titulo: exp ? exp.caratula : caso?.asegurado || "Sin nombre", detalle: p.titulo }];
    });
  }, [pendientes, allCasos]);

  // Próximas acciones de los expedientes abiertos
  const tareasExpedientes = useMemo(() => tareasDeExpedientes(pendientes.expedientes), [pendientes.expedientes]);

  // Tareas de casos + plazos y escritos + acciones de expedientes, por vencimiento (Para hacer las agrupa por caso o expediente)
  const tareasCasos = useMemo(() => tareasPendientes({ allCasos, margenes: margenes || {} }), [allCasos, margenes]);
  const tareas = useMemo(() => [...tareasCasos, ...tareasPlazos, ...tareasExpedientes]
    .sort((a, b) => (a.vence || "9999-12-31").localeCompare(b.vence || "9999-12-31")), [tareasCasos, tareasPlazos, tareasExpedientes]);
  const cobros = useMemo(() => cobrosPendientes(allCasos), [allCasos]);
  const nuevos = useMemo(() => allCasos
    .filter(c => c.origen === "portal" && !c.revisado_en)
    .sort((a, b) => String(b.created_at || b.fecha_derivacion || "").localeCompare(String(a.created_at || a.fecha_derivacion || ""))), [allCasos]);

  // Lista de la tarde. El reloj la hace aparecer sola a las 14 si la app quedó abierta
  const [ahora, setAhora] = useState(() => partesAR());
  useEffect(() => {
    const t = setInterval(() => setAhora(partesAR()), 60000);
    return () => clearInterval(t);
  }, []);
  const sinRespuesta = useMemo(() => pendientesDeRespuesta({ pas: todosLosPas, historial, derivadores, descartados, hoy: ahora.fecha, minutos: ahora.minutos }),
    [todosLosPas, historial, derivadores, descartados, ahora]);
  const paraRecordar = useMemo(() => pendientesDeRecordar({ pas: todosLosPas, historial, derivadores, descartados, casos, hoy: ahora.fecha }),
    [todosLosPas, historial, derivadores, descartados, casos, ahora.fecha]);

  const [abierto, setAbierto] = useState(null); // { caso, pasId }
  const hoyISO = fechaLocalISO();
  const grupos = useMemo(() => agruparPorCaso(tareas), [tareas]);
  const atrasadas = grupos.filter(g => g.vence && g.vence < hoyISO).length;
  const paraHoy = grupos.filter(g => g.vence === hoyISO).length;
  const enSemana = grupos.filter(g => g.vence && g.vence > hoyISO && g.vence <= sumarDias(hoyISO, 7)).length;
  const [filtro, setFiltro] = useState(null); // panel de Hoy: null (todo), "hoy", "atrasados" o "semana"
  const criticas = grupos.filter(g => g.vence && g.vence <= sumarDias(hoyISO, -DIAS_VENCIDO_GRAVE)).length;
  // El título dice lo que hay para hacer: es lo primero que se lee al abrir la app
  const plural = (n, uno, muchos) => `${n} ${n === 1 ? uno : muchos}`;
  // Lo atrasado, en rojo (como el encabezado de Atrasados). El orden es el de la lista: primero lo de hoy, después lo atrasado
  const atrasadasTxt = <span className="rojo">{plural(atrasadas, "atrasada", "atrasadas")}</span>;
  const tituloGrande = atrasadas && paraHoy ? <>Tenés {paraHoy} para hoy<br />y {atrasadasTxt}.</>
    : atrasadas ? <>Tenés {atrasadasTxt}.</>
    : paraHoy ? <>Tenés {plural(paraHoy, "tarea", "tareas")} para hoy.</> : "Nada atrasado ni para hoy.";

  const fechaHoy = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  const hoy = fechaHoy.charAt(0).toUpperCase() + fechaHoy.slice(1);

  // lista: los casos de Para hacer en el orden en que se ven, para pasar al anterior / siguiente desde la ficha
  const abrirTarea = (t, lista) => {
    if (t.expediente) onAbrirExpediente?.(t.expediente.id);
    else if (t.caso) setAbierto({ caso: t.caso, pasId: t.caso._pasId, ...(lista ? { lista } : {}) });
  };

  // Acciones rápidas de Para hacer: guardan, actualizan el caso en pantalla y devuelven true si salió bien
  const aplicar = (c, cambios, ok) => {
    if (!cambios) { setToast({ msg: "No se pudo guardar. Revisá la conexión.", type: "error" }); return false; }
    const { _pasId, _pasNombre, ...limpio } = c;
    onCasoLocal(_pasId, { ...limpio, ...cambios });
    setToast({ msg: ok, type: "success" });
    return true;
  };
  // Lo mismo con un expediente: se actualiza en la lista de Hoy
  const aplicarExp = (e, cambios, ok) => {
    if (!cambios) { setToast({ msg: "No se pudo guardar. Revisá la conexión.", type: "error" }); return false; }
    setPendientes(p => ({ ...p, expedientes: p.expedientes.map(x => (x.id === e.id ? { ...x, ...cambios } : x)) }));
    setToast({ msg: ok, type: "success" });
    return true;
  };
  const textoHecho = nueva => `Listo${nueva.estado ? `. Pasó a ${estadoInfo(nueva.estado).label}` : ""}${nueva.nueva?.trim() ? ". Próxima acción cargada" : ""}`;
  const alHecho = async (x, nueva, { expediente } = {}) => expediente
    ? aplicarExp(x, await completarAccionExpediente(x, nueva), textoHecho(nueva))
    : aplicar(x, await completarAccion(x, nueva), textoHecho(nueva));
  const alPosponer = async (x, vence, { expediente } = {}) => expediente
    ? aplicarExp(x, await posponerAccionExpediente(x, vence), "Pospuesta")
    : aplicar(x, await posponerAccion(x, vence), "Pospuesta");
  const alReiterar = async c => aplicar(c, await registrarReiteracion(c), "Reiteración registrada");

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Tinta y oro: el título grande dice lo que hay para hacer; al lado, la semana en una cinta */}
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px 32px" }}>
        <div style={{ minWidth: 0, flex: "1 1 420px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 14, color: "var(--muted)" }}>{hoy}</div>
          <h1 className="titulo-hoy">{tituloGrande}</h1>
          {criticas > 0 && <div style={{ fontSize: 14, color: "var(--sub)" }}>{criticas === 1 ? "Una lleva más de 30 días atrasada: es la primera de Atrasados." : `${criticas} llevan más de 30 días atrasadas: son las primeras de Atrasados.`}</div>}
        </div>
        <CintaSemana grupos={grupos} />
      </header>

      <div className="hoy-cuerpo">
      {/* Secciones de Hoy con su contador: filtran la lista. "Entró por el portal" lleva a los casos nuevos */}
      <nav className="panel-hoy" aria-label="Secciones de Hoy">
        {[[null, "Todo", grupos.length], ["hoy", "Para hoy", paraHoy], ["atrasados", "Atrasados", atrasadas], ["semana", "Esta semana", enSemana]].map(([k, l, n]) => (
          <button key={l} type="button" className={k === "atrasados" && n ? "rojo" : undefined} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
            <span>{l}</span><b>{n}</b>
          </button>
        ))}
        {nuevos.length > 0 && (
          <button type="button" aria-pressed={false} onClick={() => document.getElementById("hoy-portal")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <span>Entró por el portal</span><b>{nuevos.length}</b>
          </button>
        )}
        {sinRespuesta.length > 0 && (
          <button type="button" aria-pressed={false} onClick={() => document.getElementById("hoy-respuestas")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <span>Respuestas de PAS</span><b>{sinRespuesta.length}</b>
          </button>
        )}
        {paraRecordar.length > 0 && (
          <button type="button" aria-pressed={false} onClick={() => document.getElementById("hoy-recordatorios")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <span>Volver a escribirles</span><b>{paraRecordar.length}</b>
          </button>
        )}
        {documentacion.filas.length > 0 && (
          <button type="button" aria-pressed={false} onClick={() => document.getElementById("hoy-documentacion")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <span>Falta documentación</span><b>{documentacion.filas.length}</b>
          </button>
        )}
      </nav>
      <div className="hoy-col">
      <RecepcionHoy allCasos={allCasos} onAbrir={c => setAbierto({ caso: c, pasId: c._pasId, pestana: "documentos" })} />

      <div id="hoy-portal" style={{ scrollMarginTop: 24 }}><NuevosPortal casos={nuevos} onCasoLocal={onCasoLocal} onAbrir={c => setAbierto({ caso: c, pasId: c._pasId })} /></div>
      <ConsultasWeb todosLosPas={todosLosPas} onCasoLocal={onCasoLocal} onAbrir={(c, pasId) => setAbierto({ caso: c, pasId })} />

      <RespuestasPAS lista={sinRespuesta} onResponder={onResponderPas} onDeshacer={onDeshacerRespuesta} onNoEscribi={onNoEscribi} onRegistrar={onRegistrarPas} />
      <RecordatoriosPAS lista={paraRecordar} historial={historial} onRecordatorio={onRecordatorio} onDeshacer={onDeshacerRecordatorio} onRegistrar={onRegistrarPas} />

      {/* Lo que hay que hacer y, al lado, la plata que falta entrar y la agenda */}
      <div className="dash-cols" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.9fr) minmax(0, 1fr)", gap: 20, alignItems: "start" }}>
        <ParaHacer tareas={tareas} cal={cal} margenes={margenes} filtro={filtro} onAbrir={abrirTarea} onHecho={alHecho} onPosponer={alPosponer} onReiterar={alReiterar} />
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          <div><CobrosResumen cobros={cobros} onAbrir={c => setAbierto({ caso: c, pasId: c._pasId })} onVerTodos={() => onIrA?.("analisis")} /></div>
          <div id="hoy-documentacion" style={{ scrollMarginTop: 24 }}><DocumentacionHoy pendiente={documentacion} todosLosPas={todosLosPas} onAbrir={c => setAbierto({ caso: c, pasId: c._pasId, pestana: "documentos" })} /></div>
          <AgendaHoy allCasos={allCasos} onAbrir={c => setAbierto({ caso: c, pasId: c._pasId })} />
        </div>
      </div>
      </div>
      </div>

      {abierto && (
        <CasoOverlay ficha={abierto} setFicha={setAbierto} casos={casos} todosLosPas={todosLosPas} onCasoLocal={onCasoLocal} darkMode={darkMode} />
      )}
      {toast && <Toast msg={toast.msg} type={toast.type} onDismiss={() => setToast(null)} />}
    </div>
  );
}
