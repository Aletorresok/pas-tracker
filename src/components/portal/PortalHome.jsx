import NuevoCasoModal from "./NuevoCasoModal.jsx";
import { useState, useEffect, useCallback, Component } from "react";
import { supabase } from "../../supabase.js";
import { ESTADOS_CASO, fmtDate, fmtMoney, theme } from "./portalTheme.js";
import PortalCasoCard, { queSigue } from "./PortalCasoCard.jsx";
import EstadoPill from "../ui/EstadoPill.jsx";
import Boton from "../ui/Boton.jsx";
import Icono from "../ui/Icono.jsx";
import CambiarPasswordModal from "./CambiarPasswordModal.jsx";
import { useInstalarApp } from "../../hooks/useInstalarApp.js";
import GraficoCompanias from "../GraficoCompanias.jsx";
import PreguntasDemo from "./PreguntasDemo.jsx";
import RecorridoDemo, { irAMarca } from "./RecorridoDemo.jsx";
import Logo from "../ui/Logo.jsx";
import Ilustracion from "../ui/Ilustracion.jsx";
import { plazosRespuesta, comisionPagada } from "../../utils/metricas.js";
import { fechaPagoEstimada, explicacionEtapaPas } from "../../utils/vistaCliente.js";
import { diaDeAccion, fechaLocalISO, fechaEnDias, primerNombre, nombrePropio } from "../../utils/formatters.js";
import { linkWhatsApp, TELEFONO_ESTUDIO } from "../../utils/mensajes.js";
import { PAS_DEMO, TEXTO_ACCESO, casosDemo, eventosDemo, plazosDemo, filasDesdePlazos, leerPruebas, guardarPruebas, borrarPruebas, adjuntoDemo } from "./demoPortal.js";
import { cargarPlazosPublicos } from "../../utils/consultas.js";
import { nombreVisible } from "../../utils/companias.js";
import { cargarPagos, abrirComprobante } from "../../utils/comprobantes.js";

class GraficoBoundary extends Component {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  render() {
    return this.state.error ? null : this.props.children;
  }
}

const DEMO_CASO = {
  id: "demo",
  asegurado: "Ejemplo: García Juan (caso de demostración)",
  estado: "reclamado",
  fecha_derivacion: fechaLocalISO(),
  fecha_contacto_asegurado: fechaEnDias(-3),
  fecha_inicio_reclamo: fechaEnDias(-2),
  fecha_ultimo_movimiento: fechaLocalISO(),
  monto_ofrecimiento: "",
  monto_cobro_asegurado: "",
  monto_comision_pas: "",
  nota: "Este es un caso de ejemplo.",
  mensaje_cliente: "El reclamo ya fue ingresado a la compañía.",
  movimientos: [],
  _demo: true,
};

// Fila de la lista compacta: nombre, compañía, etapa y lo que sigue (o lo último). Al tocarla se abre la tarjeta completa.
function FilaCaso({ caso, marca, abierta, onToggle, plazoCia, primera, children }) {
  const sigue = queSigue(caso, plazoCia);
  const ultima = caso.movimientos?.[0];
  const linea = sigue || (ultima ? `${fmtDate(ultima.fecha)} · ${ultima.texto}` : caso.mensaje_cliente || "");
  return (
    <li data-recorrido={marca} style={{ borderTop: primera ? "none" : "1px solid var(--border)", listStyle: "none" }}>
      <button type="button" onClick={onToggle} aria-expanded={abierta}
        style={{ width: "100%", display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: "2px 10px", alignItems: "center", padding: "12px 14px", background: abierta ? "var(--card2)" : "none", border: "none", font: "inherit", color: "var(--text)", textAlign: "left", cursor: "pointer", minHeight: 56 }}>
        <span style={{ minWidth: 0, fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {nombrePropio(caso.asegurado) || "Sin nombre"}
          {caso.compania_aseguradora && <span style={{ fontWeight: 400, color: "var(--sub)", fontSize: 13 }}> · {nombreVisible(caso.compania_aseguradora)}</span>}
        </span>
        <EstadoPill estado={caso.estado} size="sm" />
        {linea && <span className="num" style={{ gridColumn: "1 / -1", minWidth: 0, fontSize: 13, color: "var(--sub)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{linea}</span>}
      </button>
      {abierta && <div style={{ padding: "0 10px 12px", background: "var(--card2)" }}>{children}</div>}
    </li>
  );
}

// Los casos de la demostración más lo que probó el PAS (casos derivados y archivos adjuntados)
const conPruebas = p => [...p.casos, ...casosDemo()].map(c => ({ ...c, adjuntos: [...(p.adjuntos[c.id] || []), ...(c.adjuntos || [])] }));

// demo: /portal/demo, con casos inventados y sin base de datos (ver demoPortal.js)
export default function PortalHome({ session, onLogout, dark, onToggleDark, demo = false }) {
  const T = theme(dark);
  const [pasInfo, setPasInfo] = useState(demo ? PAS_DEMO : null);
  const [casos,   setCasos]   = useState(() => (demo ? conPruebas(leerPruebas()) : []));
  const [loading, setLoading] = useState(!demo);
  const [error,   setError]   = useState(null); // null | "sin_vinculo" | "carga"
  const [intento, setIntento] = useState(0); // "Reintentar" vuelve a cargar
  const [cambPwd, setCambPwd] = useState(false);
  const [modalNuevoCaso, setModalNuevoCaso] = useState(false);
  
  const [pasId,   setPasId]   = useState(null);
  const [todosLosCasos, setTodosLosCasos] = useState(() => (demo ? plazosDemo() : []));
  const [pagosComision, setPagosComision] = useState([]); // transferencias de comisión con comprobante (SQL 49)
  // Demo: si están las estadísticas reales del estudio (SQL 48), reemplazan a las inventadas
  const [estadisticasReales, setEstadisticasReales] = useState(false);
  useEffect(() => {
    if (!demo) return;
    cargarPlazosPublicos().then(l => { const filas = filasDesdePlazos(l); if (filas.length) { setTodosLosCasos(filas); setEstadisticasReales(true); } });
  }, [demo]);
  const [pestana, setPestana] = useState("curso"); // curso | cobrados | desistidos | todos
  const [estadoSel, setEstadoSel] = useState(null); // estado puntual dentro de la pestaña
  const [busqueda, setBusqueda] = useState("");
  // Lista compacta o tarjetas: lo elige el PAS y se recuerda; si no eligió, lista cuando hay muchos casos
  const [vistaElegida, setVistaElegida] = useState(() => { try { return localStorage.getItem("portal-vista"); } catch { return null; } });
  const elegirVista = v => { setVistaElegida(v); try { localStorage.setItem("portal-vista", v); } catch { /* sin almacenamiento */ } };
  const [filaAbierta, setFilaAbierta] = useState(null);
  const [eventos, setEventos] = useState(() => (demo ? eventosDemo() : {})); // caso_id → próxima mediación/audiencia
  const app = useInstalarApp();
  const [menu, setMenu] = useState(false);
  const [fabVisible, setFabVisible] = useState(true);

  // Demo: a los casos inventados se suman los que derivó y los archivos que adjuntó el PAS para probar
  const [pruebas, setPruebas] = useState(() => (demo ? leerPruebas() : null));
  const [paso, setPaso] = useState(null); // paso del recorrido que se está mostrando (null = cerrado)
  useEffect(() => {
    if (!demo) return;
    guardarPruebas(pruebas);
    setCasos(conPruebas(pruebas));
  }, [demo, pruebas]);
  const adjuntarDemo = (id, nombres) => setPruebas(p => ({ ...p, adjuntos: { ...p.adjuntos, [id]: [...nombres.map(n => adjuntoDemo(n)), ...(p.adjuntos[id] || [])] } }));
  const verTodoElCurso = () => { setPestana("curso"); setEstadoSel(null); setBusqueda(""); };
  const reiniciarDemo = () => { borrarPruebas(); setPruebas(leerPruebas()); verTodoElCurso(); setFilaAbierta(null); setPaso(null); window.scrollTo({ top: 0 }); };
  const mostrarPaso = useCallback(p => { setPaso(p); if (p.caso) { setPestana("curso"); setEstadoSel(null); setBusqueda(""); setFilaAbierta(p.caso); } }, []);
  const cerrarRecorrido = useCallback(() => setPaso(null), []);
  const casoCreado = nuevo => {
    if (!demo) { setCasos(prev => [nuevo, ...prev.filter(c => !c._demo)]); return; }
    setPruebas(p => ({ ...p, casos: [nuevo, ...p.casos] }));
    verTodoElCurso(); // que se vea aunque haya un filtro puesto
    setFilaAbierta(nuevo.id);
  };
  const verCaso = id => { setModalNuevoCaso(false); setTimeout(() => irAMarca(`caso-${id}`), 80); };

  useEffect(() => {
    let ultimo = window.scrollY;
    const alMover = () => {
      const y = window.scrollY;
      if (Math.abs(y - ultimo) < 8) return;
      setFabVisible(y < ultimo || y < 80);
      ultimo = y;
    };
    window.addEventListener("scroll", alMover, { passive: true });
    return () => window.removeEventListener("scroll", alMover);
  }, []);

  useEffect(() => {
    if (demo) return; // la demostración arranca con sus datos (estado inicial)
    const loadData = async () => {
      setLoading(true); setError(null);
      const { data: link, error: linkErr } = await supabase.from("pas_portal_users").select("pas_id").eq("user_id", session.user.id).maybeSingle();
      if (linkErr) throw linkErr;
      if (!link) { setError("sin_vinculo"); setLoading(false); return; }
      setPasId(link.pas_id);
      
      const { data: pas } = await supabase.rpc("mi_ficha_portal"); // solo el nombre (SQL 53)
      setPasInfo(pas);
      
      // El admin (tabla pas_admins) ve todos los casos; cada PAS, solo los suyos
      const { data: esAdmin } = await supabase.rpc("es_admin");
      // casos_portal (SQL 51) devuelve solo los datos que el PAS puede ver: ni honorarios, ni próxima acción, ni notas del estudio.
      // El portal no lee pas_casos directo: para mostrar un dato nuevo hay que sumarlo a esa función.
      const { data: casosData, error: casosErr } = await supabase.rpc("casos_portal");
      if (casosErr) throw casosErr;

      // Si todavía no se corrió el SQL 49, simplemente no aparecen
      cargarPagos(esAdmin === true ? null : link.pas_id).then(p => setPagosComision(p || []));

      if (casosData?.length) {
        const casoIds = casosData.map(c => c.id);
        const { data: accionesData } = await supabase.from("acciones").select("caso_id, descripcion, fecha").eq("visible_pas", true).in("caso_id", casoIds).order("fecha", { ascending: false });
        const accionesPorCaso = {};
        (accionesData || []).forEach(a => {
          if (!accionesPorCaso[a.caso_id]) accionesPorCaso[a.caso_id] = [];
          accionesPorCaso[a.caso_id].push({ texto: a.descripcion, fecha: diaDeAccion(a.fecha), ts: new Date(a.fecha).getTime() });
        });
        const casosConAcciones = casosData.map(c => ({ ...c, movimientos: accionesPorCaso[c.id] || [] }));
        setCasos(casosConAcciones);

        // Próxima mediación/audiencia de cada caso (eventos_portal, SQL 53: tipo y fecha, sin notas ni link)
        const { data: evs } = await supabase.rpc("eventos_portal");
        const prox = {};
        (evs || []).forEach(e => { if (!prox[e.caso_id]) prox[e.caso_id] = e; });
        setEventos(prox);
      } else {
        setCasos([DEMO_CASO]);
      }
      setLoading(false);
    };
    // Si falla la conexión no se muestra "sin casos" (ni el caso de ejemplo): se avisa y se puede reintentar
    loadData().catch(err => {
      console.error("[PortalHome] carga:", err);
      setError("carga");
      setLoading(false);
    });

    // Datos de todas las compañías sin nombres ni patentes (función plazos_companias en Supabase)
    supabase.rpc("plazos_companias").then(({ data }) => {
      if (Array.isArray(data)) setTodosLosCasos(data);
    });
  }, [session, demo, intento]);

  const casosCobrados  = casos.filter(c => c.estado === "cobrado");
  const comisionTotal  = casos.filter(c => !c._demo && comisionPagada(c)).reduce((s, c) => s + (Number(c.monto_comision_pas) || 0), 0);
  // Ya cobrada por el estudio y todavía no pagada al PAS
  const comisionPendiente = casos.filter(c => !c._demo && c.comision_por_pagar).reduce((s, c) => s + (Number(c.monto_comision_pas) || 0), 0);
  const totalCobrado   = casosCobrados.reduce((s, c) => s + (Number(c.monto_cobro_asegurado) || 0), 0);
  // Cuánto suele tardar cada compañía en ofrecer (datos de todo el estudio, sin nombres)
  // Con el nombre de la lista de compañías, así "Sancor Seguros" de las estadísticas y "Sancor" de la tarjeta son la misma
  const casosEstudio = todosLosCasos.map(c => ({ ...c, compania_aseguradora: c.compania_aseguradora && nombreVisible(c.compania_aseguradora) }));
  const plazos = plazosRespuesta(casosEstudio);
  const companiasUnicas = [...new Set(casosEstudio.map(c => c.compania_aseguradora).filter(Boolean))].sort();

  // Fecha de pago: la misma que muestra la tarjeta (firma + plazo del convenio, o la fecha cargada)
  const pagosPendientes = casos
    .filter(c => c.estado === "esperando_pago" || (c.fecha_pago && c.estado !== "cobrado" && c.estado !== "desistido"))
    .map(c => ({ ...c, _fechaPago: fechaPagoEstimada(c) }))
    .sort((a, b) => (a._fechaPago || "2099-01-01").localeCompare(b._fechaPago || "2099-01-01"));

  const enCurso = casos.filter(c => !["cobrado", "desistido"].includes(c.estado));
  const casosDesistidos = casos.filter(c => c.estado === "desistido");
  const baseLista = { curso: enCurso, cobrados: casosCobrados, desistidos: casosDesistidos }[pestana] || casos;
  // Estados presentes en la pestaña, para filtrar por uno puntual (ej. "En juicio")
  const estadosPestana = ESTADOS_CASO
    .map(e => ({ ...e, n: baseLista.filter(c => c.estado === e.key).length }))
    .filter(e => e.n > 0);
  const estadoActivo = estadosPestana.some(e => e.key === estadoSel) ? estadoSel : null;
  const q = busqueda.trim().toLowerCase();
  const lista = baseLista
    .filter(c => !estadoActivo || c.estado === estadoActivo)
    .filter(c => !q || (c.asegurado || "").toLowerCase().includes(q) || (c.patente || "").toLowerCase().includes(q) || (c.compania_aseguradora || "").toLowerCase().includes(q))
    .sort((a, b) => (b.fecha_ultimo_movimiento || b.fecha_derivacion || "").localeCompare(a.fecha_ultimo_movimiento || a.fecha_derivacion || ""));
  const esDemo = casos[0]?._demo;
  const vista = vistaElegida || (lista.length > 6 ? "lista" : "tarjetas");
  // Casos donde el estudio espera documentación: es lo único que le pedimos al productor
  const saludo = !demo && pasInfo?.nombre ? primerNombre(pasInfo.nombre) : "";

  if (loading) return <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center", color: T.muted }}>Cargando tus casos…</div>;
  if (error) return (
    <div role="alert" style={{ minHeight: "100vh", background: T.bg, color: T.text, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 24, textAlign: "center" }}>
      <Logo alto={30} />
      <div style={{ fontSize: 15, maxWidth: 360, lineHeight: 1.5 }}>{error === "sin_vinculo" ? "Tu usuario todavía no está vinculado a un productor. Escribinos y lo activamos." : "No pudimos cargar tus casos. Revisá la conexión y probá de nuevo."}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
        {error === "sin_vinculo"
          ? <a href={linkWhatsApp(TELEFONO_ESTUDIO, "Hola, entré al portal de productores y mi usuario no está vinculado.")} target="_blank" rel="noreferrer" className="btn-wa-grande" style={{ padding: "8px 14px", fontSize: 14 }}><Icono nombre="mensaje" size={15} /> Escribir al estudio</a>
          : <Boton variante="primario" onClick={() => setIntento(n => n + 1)}>Reintentar</Boton>}
        <Boton variante="fantasma" onClick={onLogout}>Salir</Boton>
      </div>
    </div>
  );

  // Estadísticas por compañía: en la compu, en la columna de la derecha (que tenía solo "Próximos cobros"); en el celular, debajo de los casos
  const estadisticas = (estadisticasReales ? todosLosCasos.length > 0 : Object.keys(plazos).length >= 3) ? (
    <GraficoBoundary>
      <GraficoCompanias allCasos={casosEstudio} darkMode={dark} cardBg={T.card} cardBorder={T.border} textColor={T.text} subColor={T.sub} mostrarCasos={false} soloPlazos={demo}
        aclaracion={demo ? (estadisticasReales ? "Promedios reales de los casos del estudio, solo de compañías con 3 casos o más. Los casos de la lista son de ejemplo." : "Datos inventados para la demostración. En tu portal vas a ver los promedios reales de los casos del estudio.") : null} />
    </GraficoBoundary>
  ) : null;

  const pestanaBtn = (k, l, n) => {
    const activa = pestana === k;
    return (
      <button key={k} type="button" role="tab" aria-selected={activa} onClick={() => { setPestana(k); setEstadoSel(null); }}
        style={{ flex: "none", background: "none", border: "none", borderBottom: `2px solid ${activa ? "var(--accent)" : "transparent"}`, padding: "8px 0 10px", cursor: "pointer", font: "inherit", fontSize: 14, fontWeight: activa ? 600 : 500, color: activa ? T.text : T.sub }}>
        {l} <span className="num" style={{ color: T.muted, fontSize: 12 }}>{n}</span>
      </button>
    );
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.text }}>
      {/* Encabezado */}
      <header style={{ background: T.card, borderBottom: `1px solid ${T.border}`, padding: "12px 16px", paddingTop: "calc(12px + env(safe-area-inset-top, 0px))", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <Logo alto={26} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, color: T.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Portal de productores</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: T.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pasInfo?.nombre || "Portal"}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 4, alignItems: "center", flex: "none" }}>
          <Boton variante="primario" icono="agregar" tamaño="sm" className="hide-mobile" onClick={() => setModalNuevoCaso(true)}>Derivar caso</Boton>
          <div style={{ position: "relative" }}>
            <Boton variante="fantasma" tamaño="sm" icono="clientes" onClick={() => setMenu(m => !m)} aria-expanded={menu} aria-haspopup="menu">Cuenta</Boton>
            {menu && (
              <>
                <div onClick={() => setMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 30 }} />
                <div role="menu" style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 31, minWidth: 210, background: T.card, border: `1px solid ${T.border}`, borderRadius: "var(--r-sm)", boxShadow: "var(--shadow)", padding: 6, display: "flex", flexDirection: "column" }}>
                  {[
                    app.puede && { l: "Instalar la app", icono: "instalar", f: app.instalar },
                    { l: dark ? "Modo claro" : "Modo oscuro", icono: dark ? "sol" : "luna", f: onToggleDark },
                    !demo && { l: "Cambiar contraseña", icono: "candado", f: () => setCambPwd(true) },
                    demo && { l: "Volver a empezar", icono: "recargar", f: reiniciarDemo },
                    { l: demo ? "Salir de la demostración" : "Salir", icono: "salir", f: onLogout },
                  ].filter(Boolean).map(o => (
                    <button key={o.l} type="button" role="menuitem" onClick={() => { setMenu(false); o.f(); }}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 10px", background: "none", border: "none", borderRadius: "var(--r-sm)", font: "inherit", fontSize: 14, color: T.text, cursor: "pointer", textAlign: "left" }}>
                      <Icono nombre={o.icono} size={16} />{o.l}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {demo && (
        <div style={{ maxWidth: 1120, margin: "0 auto", padding: "16px 16px 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", background: "color-mix(in srgb, var(--accent) 9%, var(--card))", border: "1px solid color-mix(in srgb, var(--accent) 30%, transparent)", borderRadius: "var(--r-sm)", padding: "12px 14px", fontSize: 14 }}>
              <span style={{ flex: "1 1 240px" }}><b>Demostración</b> con casos inventados. Probá lo que quieras: derivar un caso, adjuntar documentación. No se manda nada.</span>
              <Boton variante="primario" tamaño="sm" style={{ padding: "8px 14px", fontSize: 14 }} onClick={() => setPaso({})}>Ver el recorrido</Boton>
              <a href={linkWhatsApp(TELEFONO_ESTUDIO, TEXTO_ACCESO)} target="_blank" rel="noreferrer" className="btn-wa-grande" style={{ padding: "8px 14px", fontSize: 14 }}><Icono nombre="mensaje" size={15} /> Quiero mi acceso</a>
            </div>
        </div>
      )}
      {/* Tinta y oro: banda oscura con el saludo, el título grande y los números de la cartera (también en el celular) */}
      <section className="portal-banda" data-recorrido="cartera" aria-label="Tu cartera">
        <div className="portal-banda-in">
          <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: "1 1 360px", minWidth: 0 }}>
            <span style={{ fontSize: 15, color: "var(--tinta-sub)" }}>{saludo ? `Hola, ${saludo}` : "Tus casos"}</span>
            <h1 className="portal-banda-titulo">
              {esDemo ? "Así vas a seguir tus casos."
                : enCurso.length === 0 ? "No tenés casos en curso."
                : `${enCurso.length === 1 ? "1 caso" : `${enCurso.length} casos`} en curso.`}
            </h1>
            <span style={{ fontSize: 15, color: "var(--tinta-sub)", lineHeight: 1.5 }}>
              {esDemo ? "Todavía no derivaste casos. Así se va a ver cada uno cuando derives el primero."
                : pagosPendientes.length ? `${pagosPendientes.length === 1 ? "1 está esperando el pago" : `${pagosPendientes.length} están esperando el pago`}. Tocá una etiqueta para ver qué significa cada etapa.`
                : "Tocá una etiqueta para ver qué significa cada etapa."}
            </span>
          </div>
          {!esDemo && (
            <div className="portal-banda-numeros">
              <div><b className="display num">{casosCobrados.length}</b><span>{casosCobrados.length === 1 ? "cobrado" : "cobrados"}</span></div>
              <div><b className="display num">{casos.filter(c => !c._demo).length}</b><span>{casos.filter(c => !c._demo).length === 1 ? "derivado" : "derivados"}</span></div>
              {totalCobrado > 0 && <div><b className="display num">{fmtMoney(totalCobrado)}</b><span>cobraron tus asegurados</span><i className="hilo-oro" style={{ width: "100%" }} /></div>}
            </div>
          )}
        </div>
      </section>
      <div className="portal-grid" style={{ maxWidth: 1120, margin: "0 auto", padding: "20px 24px 96px", display: "grid", gridTemplateColumns: "minmax(0, 1fr) 320px", gap: 24, alignItems: "start" }}>
        {/* Resumen del PAS */}
        <aside className="portal-resumen" style={{ display: "flex", flexDirection: "column", gap: 12, position: estadisticas ? "static" : "sticky", top: 84 }}>
          {(comisionTotal > 0 || comisionPendiente > 0) && <section style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", padding: "14px 16px" }}>
            {/* La comisión solo aparece cuando hay algo: cobrada o por pagarle. Un PAS sin comisión no ve ninguna referencia.
                Los números de la cartera pasaron a la banda de arriba; los próximos cobros van en su propia tarjeta (abajo). */}
            {comisionTotal > 0 && <>
              <div style={{ fontSize: 12, color: T.sub }}>Tu comisión cobrada</div>
              <div className="cifra">{fmtMoney(comisionTotal)}</div>
            </>}
            {comisionPendiente > 0 && <div style={{ fontSize: 13, color: T.sub, marginTop: 2 }}>{comisionTotal > 0 ? "Por pagarte" : "Tu comisión por pagarte"}: <b className="num" style={{ color: T.text }}>{fmtMoney(comisionPendiente)}</b></div>}
          </section>}

          {pagosComision.length > 0 && (
            <section style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", padding: "12px 16px" }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>Tus pagos</div>
              <div style={{ maxHeight: 280, overflowY: "auto" }}>
                {pagosComision.map((p, i) => {
                  const cubre = casos.filter(c => c.pago_comision_id === p.id).map(c => c.asegurado || "Sin nombre");
                  return (
                    <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "7px 0", borderTop: i ? `1px solid ${T.border}` : "none", fontSize: 13 }}>
                      <span style={{ minWidth: 0 }}>
                        <span className="num" style={{ display: "block", fontWeight: 600 }}>{p.monto != null ? fmtMoney(p.monto) : "Transferencia"} <span style={{ color: T.muted, fontWeight: 400 }}>· {fmtDate(p.fecha)}</span></span>
                        {(cubre.length > 0 || p.nota) && <span style={{ display: "block", color: T.muted, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{[cubre.join(", "), p.nota].filter(Boolean).join(" · ")}</span>}
                      </span>
                      {p.archivo && <Boton tamaño="sm" icono="externo" onClick={() => abrirComprobante(p)} style={{ flex: "none" }}>Comprobante</Boton>}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {pagosPendientes.length > 0 && (
            <section style={{ background: T.card, border: `1px solid ${T.border}`, borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", padding: "12px 16px" }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>Próximos cobros</div>
              {/* Usa el alto que queda en la pantalla (la columna es fija al bajar) */}
              <div style={{ maxHeight: "max(240px, calc(100vh - 400px))", overflowY: "auto" }}>
                {pagosPendientes.map((p, i) => (
                  <div key={p.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "7px 0", borderTop: i ? `1px solid ${T.border}` : "none", fontSize: 13 }}>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nombrePropio(p.asegurado)}</span>
                      <span style={{ color: T.muted, fontSize: 12 }}>{p._fechaPago ? fmtDate(p._fechaPago) : "Fecha a confirmar"}</span>
                    </span>
                    {/* Lo que cobra el cliente (acordado o, si no, el último ofrecimiento); debajo, la comisión si la hay */}
                    <span style={{ textAlign: "right", flex: "none" }}>
                      {Number(p.monto_acordado || p.monto_ofrecimiento) > 0 && <span className="num" style={{ display: "block", fontWeight: 600, whiteSpace: "nowrap" }}>{fmtMoney(p.monto_acordado || p.monto_ofrecimiento)}</span>}
                      {Number(p.monto_comision_pas) > 0 && <span className="num" style={{ color: T.muted, fontSize: 12, whiteSpace: "nowrap" }}>tu comisión {fmtMoney(p.monto_comision_pas)}</span>}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {estadisticas && <div className="hide-mobile" data-recorrido="estadisticas">{estadisticas}</div>}
        </aside>

        {/* Casos */}
        <main style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
          <div role="tablist" aria-label="Mis casos" style={{ display: "flex", gap: 20, borderBottom: `1px solid ${T.border}`, overflowX: "auto" }}>
            {pestanaBtn("curso", "En curso", enCurso.length)}
            {/* Sin casos, la pestaña no aparece (salvo que sea la elegida) */}
            {(casosCobrados.length > 0 || pestana === "cobrados") && pestanaBtn("cobrados", "Cobrados", casosCobrados.length)}
            {(casosDesistidos.length > 0 || pestana === "desistidos") && pestanaBtn("desistidos", "Desistidos", casosDesistidos.length)}
            {pestanaBtn("todos", "Todos", casos.length)}
          </div>

          {estadosPestana.length > 1 && (
            <div role="group" aria-label="Filtrar por estado" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
              {[{ key: null, label: "Todos los estados", n: baseLista.length }, ...estadosPestana].map(e => {
                const activo = estadoActivo === e.key;
                return (
                  <button key={e.key || "todos"} type="button" aria-pressed={activo} onClick={() => setEstadoSel(e.key)}
                    className="chip">
                    {e.key && <span aria-hidden="true" style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: e.color, marginRight: 6 }} />}
                    {e.label} <span className="num" style={{ fontWeight: 700, color: T.text }}>{e.n}</span>
                  </button>
                );
              })}
            </div>
          )}

          {(casos.length > 5 || lista.length > 3) && (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {casos.length > 5 && <input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar por asegurado, patente o compañía…" aria-label="Buscar casos"
              style={{ ...T.input, padding: "10px 12px", flex: 1, minWidth: 0 }} />}
            {lista.length > 3 && (
              <div role="group" aria-label="Cómo ver los casos" style={{ display: "inline-flex", flex: "none", marginLeft: "auto", border: `1px solid ${T.border}`, borderRadius: "var(--r-sm)", overflow: "hidden" }}>
                {[["lista", "Lista"], ["tarjetas", "Tarjetas"]].map(([k, l]) => (
                  <button key={k} type="button" aria-pressed={vista === k} onClick={() => elegirVista(k)}
                    style={{ padding: "8px 12px", border: "none", font: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer", background: vista === k ? "color-mix(in srgb, var(--accent) 14%, var(--card))" : T.card, color: vista === k ? T.text : T.sub }}>
                    {l}
                  </button>
                ))}
              </div>
            )}
            </div>
          )}

          {lista.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px 16px", color: T.sub, fontSize: 14 }}>
              <Ilustracion nombre="carpeta" size={88} style={{ margin: "0 auto 8px" }} />
              {q ? "Ningún caso coincide con la búsqueda." : { cobrados: "Todavía no hay casos cobrados.", desistidos: "No hay casos desistidos.", todos: "Todavía no hay casos." }[pestana] || "No hay casos en curso."}
            </div>
          ) : vista === "lista" ? (
            <ul aria-label="Casos" style={{ margin: 0, padding: 0, background: T.card, border: `1px solid ${T.border}`, borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", overflow: "hidden" }}>
              {lista.map((c, i) => {
                const plazoCia = plazos[nombreVisible(c.compania_aseguradora)]?.promedio;
                return (
                  <FilaCaso key={c.id} marca={`caso-${c.id}`} primera={i === 0} caso={c} plazoCia={plazoCia} abierta={filaAbierta === c.id} onToggle={() => setFilaAbierta(a => (a === c.id ? null : c.id))}>
                    <PortalCasoCard incrustada demo={demo} detalleAbierto={paso?.detalle && paso.caso === c.id} onAdjuntosDemo={adjuntarDemo} caso={c} pasNombre={pasInfo?.nombre} proximoEvento={eventos[c.id]} plazoCia={plazoCia} />
                  </FilaCaso>
                );
              })}
            </ul>
          ) : (
            lista.map(c => (
              <div key={c.id} data-recorrido={`caso-${c.id}`} style={{ borderRadius: "var(--r-lg)" }}>
                <PortalCasoCard demo={demo} detalleAbierto={paso?.detalle && paso.caso === c.id} onAdjuntosDemo={adjuntarDemo} caso={c} pasNombre={pasInfo?.nombre} proximoEvento={eventos[c.id]} plazoCia={plazos[nombreVisible(c.compania_aseguradora)]?.promedio} />
              </div>
            ))
          )}

          {estadisticas && <div className="solo-movil" data-recorrido="estadisticas">{estadisticas}</div>}

          {demo && <PreguntasDemo T={T} />}
        </main>
      </div>

      {/* Botón fijo para derivar en celular */}
      {!paso && <button type="button" className={`fab-derivar${fabVisible ? "" : " fab-oculto"}`} onClick={() => setModalNuevoCaso(true)}>
        <Icono nombre="agregar" size={18} /> Derivar caso
      </button>}
      {demo && paso && <RecorridoDemo onPaso={mostrarPaso} onCerrar={cerrarRecorrido} onDerivar={() => { setPaso(null); setModalNuevoCaso(true); }} />}

      {cambPwd && <CambiarPasswordModal onClose={() => setCambPwd(false)} dark={dark} />}
      {modalNuevoCaso && <NuevoCasoModal demo={demo} pasId={pasId} pasNombre={pasInfo?.nombre} casos={casos} onClose={() => setModalNuevoCaso(false)} onCasoCreado={casoCreado} onVerCaso={verCaso} dark={dark} companias={companiasUnicas} />}
    </div>
  );
}