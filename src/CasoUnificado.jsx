import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "./supabase.js";
import { fmtDate, fechaLocalISO, nombrePropio } from "./utils/formatters.js";
import { THEME } from "./utils/theme.js";
import { Toast, PreviewModal } from "./components/casoDetalleComponents.jsx";
import { useRealtimeSync } from "./hooks/useRealtimeSync.js";
import { useBitacora } from "./hooks/useBitacora.js";

import SeccionInfo from "./components/caso/SeccionInfo.jsx";
import SeccionMontos from "./components/caso/SeccionMontos.jsx";
import HistorialOfertas from "./components/caso/HistorialOfertas.jsx";
import SeccionPagos from "./components/caso/SeccionPagos.jsx";
import SeccionHonorarios from "./components/caso/SeccionHonorarios.jsx";
import ResultadoCaso from "./components/caso/ResultadoCaso.jsx";
import SeccionFechas from "./components/caso/SeccionFechas.jsx";
import SeccionTimeline from "./components/caso/SeccionTimeline.jsx";
import ModalGenerarEscrito from "./components/caso/ModalGenerarEscrito.jsx";
import { abrirEscritos } from "./utils/escritoAbierto.js";
import { abrirMenu } from "./components/ui/MenuContextual.jsx";
import { hayNovedadesCliente, avisoNovedad } from "./utils/novedadesCliente.js";
import CasoDocumentos from "./components/caso/CasoDocumentos.jsx";
import PlazosCaso from "./components/caso/PlazosCaso.jsx";
import EtapasCaso, { EtapaCompacta } from "./components/caso/EtapasCaso.jsx";
import SugerenciaEstado from "./components/caso/SugerenciaEstado.jsx";
import AvisarWhatsApp from "./components/caso/AvisarWhatsApp.jsx";
import { fechasAlCambiarEstado, textoCambioEstado, accionAlCambiarEstado, ESTADOS_CON_AVISO, pideDialogoEtapa } from "./utils/flujoEstados.js";
import DialogoEtapa from "./components/caso/DialogoEtapa.jsx";
import { registrarAccion } from "./utils/storage.js";
import { registrarCambioOfrecimiento, cargarCompania, cargarComisiones, comisionPara, aceptarUltimaPendiente } from "./utils/ofertas.js";
import { avisoDeCobro } from "./utils/mensajes.js";
import { useMargenes } from "./utils/margenes.js";
import { useCalendarioJudicial } from "./hooks/useCalendarioJudicial.js";
import { estadoHonorarios } from "./utils/metricas.js";
import RecepcionCliente from "./components/caso/RecepcionCliente.jsx";
import AdjuntosPAS from "./components/caso/AdjuntosPAS.jsx";
import { pendientesRecepcion, escucharRecepcion } from "./utils/subidasCliente.js";
import ResumenCaso from "./components/caso/ResumenCaso.jsx";
import Boton from "./components/ui/Boton.jsx";
import Icono from "./components/ui/Icono.jsx";
import { FlechasCasos, useNavegarCasos, PistaDeslizar } from "./components/caso/NavegarCasos.jsx";
import { ESTADOS_CASO } from "./constants.js";
import { COLUMNAS_SQL44, COLUMNAS_PREVIAS } from "./utils/datosSiniestro.js";

const PAS_CASOS_COLS = new Set([
  "id","caso_id","asegurado","dni_asegurado","estado","nota","nro_siniestro",
  "fecha_siniestro","ubicacion","presupuesto","tercero_nombre","tercero_dni","tercero_contacto",
  "vehiculo","motor","chasis","vehiculo_tercero","dominio_tercero","relato","comentarios",
  "fecha_derivacion","fecha_contacto_asegurado","fecha_inicio_reclamo","fecha_ultimo_movimiento",
  "monto_ofrecimiento","monto_cobro_asegurado","monto_cobro_yo","monto_comision_pas",
  "created_at","carpeta_path","primer_ofrecimiento","segundo_ofrecimiento","fecha_carga",
  "fecha_reclamo","fecha_ultimo_reclamo","fecha_ofrecimiento","fecha_reconsideracion","fecha_aceptacion",
  "fecha_firma","fecha_pago","fecha_cobro","fecha_mediacion","fecha_inicio_juicio","monto_acordado",
  "plazo_pago","porcentaje_honorarios","monto_honorarios","estado_honorarios","fecha_factura",
  "fecha_cobro_honorarios","compania_aseguradora","monto_reclamado","pas_id", "proxima_accion", "proxima_accion_vence",
  "patente", "mensaje_cliente", "telefono_asegurado", "documentacion", "fecha_pago_comision", "nro_factura", "hilo_gmail",
  "domicilio_asegurado", "cp_asegurado", "localidad_asegurado", "provincia_asegurado",
  "instancia_ofrecimiento", "tipo_reclamo", "porcentaje_culpa", "monto_a_definir",
  ...COLUMNAS_SQL44
]);

const pickCols = (obj) => Object.fromEntries(
  Object.entries(obj).filter(([k]) => PAS_CASOS_COLS.has(k)).map(([k, v]) => [k, v === "" ? null : v])
);

// Bloque que se abre y se cierra (lo que no corresponde a la etapa del caso)
function Plegable({ titulo, Th, children }) {
  return (
    <details style={{ background: Th.card, border: `1px solid ${Th.border}`, borderRadius: "var(--r-md)", marginBottom: 16 }}>
      <summary style={{ cursor: "pointer", padding: "12px 16px", fontSize: 15, fontWeight: 700, color: Th.text }}>{titulo}</summary>
      <div style={{ padding: "0 12px 4px" }}>{children}</div>
    </details>
  );
}

const generateUUID = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
};

export default function CasoUnificado({ caso: casoProp, pasId, pasNombre, pasTelefono = "", pestanaInicial, darkMode, onUpdate, onClose, onEliminar, companias, onAgregarCompania, nav, onIrA, entrada }) {
  const Th = THEME(darkMode);

  const [caso, setCaso] = useState(casoProp);
  const [previewArchivo, setPreviewArchivo] = useState(null);
  const [toast, setToast] = useState(null);
  // Bitácora: se ve al instante al guardar, editar o borrar (useBitacora)
  const bitacora = useBitacora(caso.id, { onError: msg => setToast({ msg, type: "error" }) });
  const { acciones, cargando: loadingAcciones, recargar: cargarAcciones } = bitacora;
  const [modalEscrito, setModalEscrito] = useState(false);
  const [exportandoPDF, setExportandoPDF] = useState(false);
  const [pestana, setPestana] = useState(pestanaInicial || "resumen");
  const [verEtapas, setVerEtapas] = useState(false); // la línea de etapas completa, desplegada desde "Cambiar etapa"
  const [ampliada, setAmpliada] = useState(() => { try { return localStorage.getItem("ficha_ancho") === "amplia"; } catch { return false; } });
  const alternarAncho = () => setAmpliada(v => { try { localStorage.setItem("ficha_ancho", v ? "normal" : "amplia"); } catch { /* sin storage */ } return !v; });
  // La ficha es un panel al costado: la pantalla de atrás se corre (CSS, html[data-ficha]) y la lista sigue a la vista
  useEffect(() => {
    document.documentElement.dataset.ficha = ampliada ? "amplia" : "normal";
    // Si ya se abrió otra ficha en su lugar, la pantalla sigue corrida
    return () => { if (!document.querySelector(".ficha-lateral")) delete document.documentElement.dataset.ficha; };
  }, [ampliada]);
  const [estadoGuardado, setEstadoGuardado] = useState("guardado"); // guardado | pendiente | guardando | error
  const [deshacer, setDeshacer] = useState(null); // { anterior, nuevo, previos }
  const [editarAccionId, setEditarAccionId] = useState(null); // movimiento tocado en Resumen: se edita en Bitácora
  const dirHandleRef = useRef(null);

  const [formData, setFormData] = useState({
    asegurado: casoProp.asegurado || "", compania_aseguradora: casoProp.compania_aseguradora || "", fecha_siniestro: casoProp.fecha_siniestro || "",
    estado: casoProp.estado || "doc_pendiente", monto_reclamado: casoProp.monto_reclamado || "", monto_ofrecimiento: casoProp.monto_ofrecimiento || "",
    estado_honorarios: casoProp.estado_honorarios || "NO_FACTURADO", monto_honorarios: casoProp.monto_honorarios || "", fecha_factura: casoProp.fecha_factura || "",
    fecha_cobro_honorarios: casoProp.fecha_cobro_honorarios || "", fecha_derivacion: casoProp.fecha_derivacion || "", fecha_contacto_asegurado: casoProp.fecha_contacto_asegurado || "",
    fecha_inicio_reclamo: casoProp.fecha_inicio_reclamo || "", fecha_ultimo_movimiento: casoProp.fecha_ultimo_movimiento || "", fecha_carga: casoProp.fecha_carga || "",
    fecha_reclamo: casoProp.fecha_reclamo || "", fecha_ultimo_reclamo: casoProp.fecha_ultimo_reclamo || "", fecha_ofrecimiento: casoProp.fecha_ofrecimiento || "",
    fecha_reconsideracion: casoProp.fecha_reconsideracion || "", fecha_aceptacion: casoProp.fecha_aceptacion || "", fecha_firma: casoProp.fecha_firma || "",
    fecha_pago: casoProp.fecha_pago || "", fecha_cobro: casoProp.fecha_cobro || "", fecha_mediacion: casoProp.fecha_mediacion || "",
    fecha_inicio_juicio: casoProp.fecha_inicio_juicio || "", monto_cobro_asegurado: casoProp.monto_cobro_asegurado || "", monto_cobro_yo: casoProp.monto_cobro_yo || casoProp.monto_honorarios || "",
    monto_comision_pas: casoProp.monto_comision_pas || "", proxima_accion: casoProp.proxima_accion || "", proxima_accion_vence: casoProp.proxima_accion_vence || "",
    documentacion: casoProp.documentacion, patente: casoProp.patente || "", dni_asegurado: casoProp.dni_asegurado || "", telefono_asegurado: casoProp.telefono_asegurado || "",
    mensaje_cliente: casoProp.mensaje_cliente || "", plazo_pago: casoProp.plazo_pago || "",
    // Comisión pagada al PAS: solo si la columna ya existe (SQL 20)
    ...("fecha_pago_comision" in casoProp ? { fecha_pago_comision: casoProp.fecha_pago_comision || "" } : {}),
    // Número de factura y link del hilo de Gmail: solo si las columnas ya existen (SQL 28)
    ...("nro_factura" in casoProp ? { nro_factura: casoProp.nro_factura || "", hilo_gmail: casoProp.hilo_gmail || "" } : {}),
    // Datos del siniestro (pestaña Datos): los de siempre y, si ya se corrió el SQL 44, los nuevos
    ...Object.fromEntries(COLUMNAS_PREVIAS.map(k => [k, casoProp[k] || ""])),
    ...("hora_siniestro" in casoProp ? Object.fromEntries(COLUMNAS_SQL44.map(k => [k, casoProp[k] || ""])) : {}),
    // Tipo de reclamo y % de culpa del tercero en concurrencia: solo si ya se corrió el SQL 45
    // SQL 50: monto reclamado "A definir" (solo si la columna ya existe)
    ...("monto_a_definir" in casoProp ? { monto_a_definir: !!casoProp.monto_a_definir } : {}),
    ...("tipo_reclamo" in casoProp ? { tipo_reclamo: casoProp.tipo_reclamo || "culpa_tercero", porcentaje_culpa: casoProp.porcentaje_culpa ?? "" } : {})
  });

  // Lo último que quedó guardado en la base: el autoguardado compara contra esto (no contra cómo se abrió la ficha)
  const guardadoRef = useRef(JSON.stringify(formData));
  const formDataRef = useRef(formData);
  useEffect(() => { formDataRef.current = formData; }, [formData]);
  const autoSaveTimerRef = useRef(null);
  const guardarCasoRef = useRef(null);
  // Al desmontarse (por ejemplo, al tocar otro caso con la ficha abierta) guarda lo que quedó sin guardar
  useEffect(() => () => {
    if (JSON.stringify(formDataRef.current) !== guardadoRef.current) guardarCasoRef.current?.();
  }, []);

  useEffect(() => {
    const current = JSON.stringify(formData);
    if (current === guardadoRef.current) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => { guardarCasoRef.current?.(); }, 2500);
    return () => { if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current); };
  }, [formData]);


  // Documentación que mandó el cliente desde su vista y todavía está en la nube
  const [recepcion, setRecepcion] = useState([]);
  const [versionCarpeta, setVersionCarpeta] = useState(0);
  useEffect(() => {
    if (!caso.id) return;
    const cargar = () => pendientesRecepcion(caso.id).then(d => setRecepcion(d || []));
    cargar();
    return escucharRecepcion(cargar);
  }, [caso.id]);

  // Cambios de la base (otro dispositivo o el eco del propio guardado). Si hay algo escrito sin guardar,
  // gana lo que estás escribiendo; si no, se toman los valores nuevos sin disparar otro guardado.
  useRealtimeSync("pas_casos", "id", caso.id, (dato, evento) => {
    if (evento === "DELETE" || !dato?.id) return;
    setCaso(c => ({ ...c, ...dato }));
    const actual = formDataRef.current;
    if (JSON.stringify(actual) !== guardadoRef.current) return;
    const nuevo = { ...actual };
    for (const k of Object.keys(actual)) if (k in dato) nuevo[k] = dato[k] === null && typeof actual[k] === "string" ? "" : dato[k];
    guardadoRef.current = JSON.stringify(nuevo);
    formDataRef.current = nuevo;
    setFormData(nuevo);
  });
  // visible_cliente / texto_cliente (SQL 35) solo vienen si está corrido. Lo cargado a mano lo ve el PAS salvo que se marque interno (SQL 43)
  // Un movimiento de hoy (o posterior al último) también es "último movimiento" del caso: antes la lista de Casos
  // seguía diciendo "sin movimiento hace N d" aunque hubieras anotado algo.
  const handleCrearAccion = async ({ fecha, descripcion, visible_pas = true, ...paraCliente }) => {
    const dia = (fecha || fechaLocalISO()).slice(0, 10);
    if (dia <= fechaLocalISO() && dia > (formData.fecha_ultimo_movimiento || "")) handleFormChange("fecha_ultimo_movimiento", dia);
    return bitacora.crear({ fecha, descripcion, visible_pas, ...paraCliente });
  };
  const handleActualizarAccion = bitacora.actualizar;
  const handleEliminarAccion = bitacora.eliminar;

  const guardarCaso = useCallback(async () => {
    setEstadoGuardado("guardando");
    const enviado = JSON.stringify(formData);
    try {
      const updated = { ...caso, ...formData, id: caso.id || generateUUID(), caso_id: caso.caso_id || Date.now(), pas_id: parseInt(pasId, 10), estado_honorarios: estadoHonorarios(formData), monto_honorarios: formData.monto_cobro_yo || null };
      const fila = pickCols(updated);
      // Si la columna del plazo todavía no existe en la base, no la mandamos (evita error al guardar)
      if (!("proxima_accion_vence" in casoProp) && !fila.proxima_accion_vence) delete fila.proxima_accion_vence;
      // Checklist manual: solo se manda si la columna ya existe en la base
      if (!("documentacion" in casoProp) || fila.documentacion === undefined) delete fila.documentacion;
      if (!("fecha_pago_comision" in casoProp)) delete fila.fecha_pago_comision;
      if (!("nro_factura" in casoProp)) { delete fila.nro_factura; delete fila.hilo_gmail; }
      if (!("monto_a_definir" in casoProp)) delete fila.monto_a_definir;
      if (!("tipo_reclamo" in casoProp)) { delete fila.tipo_reclamo; delete fila.porcentaje_culpa; delete fila.instancia_ofrecimiento; }
      const { error } = await supabase.from("pas_casos").upsert([fila]);
      if (!error) {
        guardadoRef.current = enviado;
        // Ofrecimiento nuevo cargado a mano: el anterior queda en el historial de ofertas
        if (Number(updated.monto_ofrecimiento) && Number(updated.monto_ofrecimiento) !== Number(caso.monto_ofrecimiento)) registrarCambioOfrecimiento(caso, updated.monto_ofrecimiento, fechaLocalISO()).then(ok => ok && setVersionOfertas(v => v + 1));
        setCaso(updated); setEstadoGuardado("guardado"); setVersionAuditoria(v => v + 1); onUpdate?.(updated);
      }
      else {
        setEstadoGuardado("error");
        const sinPermiso = /row-level security/i.test(error.message || "");
        setToast({ msg: sinPermiso ? "No se pudo guardar: la sesión no es de administrador. Cerrá sesión (Apariencia y backup) y entrá de nuevo con tu cuenta." : "No se pudo guardar: " + (error.message || "error desconocido"), type: "error" });
      }
    } catch (e) { setEstadoGuardado("error"); setToast({ msg: "No se pudo guardar: " + e.message, type: "error" }); }
  }, [caso, formData, onUpdate, pasId]);

  useEffect(() => { guardarCasoRef.current = guardarCaso; }, [guardarCaso]);

  // Al cambiar de estado: completa la fecha de la etapa, lo anota en la bitácora y sugiere la próxima acción (en Iniciado la carga sola)
  const margenes = useMargenes();
  const cal = useCalendarioJudicial(); // feriados, para el vencimiento de "Reclamar novedades"
  const [sugerencia, setSugerencia] = useState(null); // { estado, accion, cargada, reemplaza, avisar, cobro }
  const [versionOfertas, setVersionOfertas] = useState(0); // recarga el historial de ofertas
  const [versionAuditoria, setVersionAuditoria] = useState(0);
  const [novedades, setNovedades] = useState(false); // SQL 35: la bitácora puede marcar movimientos para el cliente
  useEffect(() => { hayNovedadesCliente().then(setNovedades); }, []); // recarga "Cambios de datos" después de cada guardado
  // Plazo de pago por defecto de la compañía y % de comisión del PAS (SQL 24; sin eso, no hacen nada)
  const [plazoCompania, setPlazoCompania] = useState(null);
  const [pctComision, setPctComision] = useState(undefined); // undefined = sin configurar, 0 = no cobra
  useEffect(() => { cargarCompania(formData.compania_aseguradora).then(d => setPlazoCompania(Number(d?.plazo_pago_dias) || null)); }, [formData.compania_aseguradora]);
  useEffect(() => { cargarComisiones().then(m => setPctComision(m === null ? undefined : (m[String(pasId)] || 0))); }, [pasId]);
  // Con acuerdo (aceptación, firma o Esperando pago) y sin plazo cargado, usa el de la compañía
  const plazoPorDefecto = datos => (!Number(datos.plazo_pago) && plazoCompania && (datos.fecha_aceptacion || datos.fecha_firma || datos.estado === "esperando_pago") ? { plazo_pago: plazoCompania } : {});

  const notaEstadoRef = useRef(""); // motivo de Desistido: va en la nota de la bitácora
  const alCambiarEstado = (anterior, nuevo) => {
    const fechas0 = fechasAlCambiarEstado(formData, nuevo);
    const fechas = { ...fechas0, ...plazoPorDefecto({ ...formData, ...fechas0, estado: nuevo }) };
    if (Object.keys(fechas).length) setFormData(prev => ({ ...prev, ...fechas }));
    registrarAccion(caso.id, textoCambioEstado(anterior, nuevo, notaEstadoRef.current), { visiblePas: true }).then(ok => ok && cargarAcciones());
    // La última oferta sin responder queda aceptada y, si no hay monto acordado, es ese
    if (nuevo === "esperando_pago") aceptarUltimaPendiente(caso.id).then(o => {
      if (!o) return;
      setFormData(prev => (Number(prev.monto_acordado) ? prev : { ...prev, monto_acordado: o.monto }));
      setVersionOfertas(v => v + 1);
    });
    const casoNuevo = { ...caso, ...formData, ...fechas, estado: nuevo };
    const sugerida = accionAlCambiarEstado(casoNuevo, margenes || {}, cal.feriados);
    if (sugerida.cargada) setFormData(prev => ({ ...prev, proxima_accion: sugerida.accion.texto, proxima_accion_vence: sugerida.accion.vence }));
    setSugerencia({ estado: nuevo, ...sugerida, avisar: ESTADOS_CON_AVISO.includes(nuevo) });
  };

  const handleFormChange = (key, value) => {
    if (key === "estado" && value !== formData.estado && caso.id) alCambiarEstado(formData.estado, value);
    const extra = {};
    // Al cargar la aceptación o la firma, el plazo de la compañía si el caso no tiene
    if ((key === "fecha_aceptacion" || key === "fecha_firma") && value) Object.assign(extra, plazoPorDefecto({ ...formData, [key]: value }));
    // Al cargar tus honorarios, la comisión del PAS con su %
    if (key === "monto_cobro_yo" && pctComision) { const com = comisionPara(value, pctComision); if (com !== null) extra.monto_comision_pas = com; }
    setFormData(prev => ({ ...prev, [key]: value, ...extra }));
    setEstadoGuardado("pendiente");
  };

  // Al anotar un cobro, el mensaje de cierre va en el mismo cartel: se suma al del cambio de etapa si lo hubo.
  // Si el del cliente quedó sin mandar (se tildaron los dos cobros seguidos), sigue ese: al PAS se le avisa desde ahí.
  // Al destildar se cierra, para no ofrecer un mensaje que ya no es cierto.
  const ofrecerAvisoCobro = cobrado => {
    if (!cobrado) { setSugerencia(null); return; }
    const anterior = sugerencia?.cobro;
    const cobro = anterior?.para === "cliente" && !anterior.enviado ? anterior : cobrado.aviso;
    if (cobro) setSugerencia(s => ({ ...(cobrado.cambioEstado ? s : null), cobro, avisar: true }));
    else if (anterior && !cobrado.cambioEstado) setSugerencia(null);
  };

  // Cambiar estado desde la línea de etapas; Cobrado/Desistido se pueden deshacer 6 s.
  // Esperando pago, Cobrado, Desistido y volver atrás preguntan antes (DialogoEtapa).
  const [dialogoEtapa, setDialogoEtapa] = useState(null); // estado al que se quiere pasar
  const aplicarEstado = (nuevo, { cambios = {}, nota = "" } = {}) => {
    // previos: lo que había en los datos que cargó el diálogo (ej.: fecha de cobro), para que Deshacer también los devuelva
    if (["cobrado", "desistido"].includes(nuevo)) setDeshacer({ anterior: formData.estado, nuevo, previos: Object.fromEntries(Object.keys(cambios).map(k => [k, formData[k]])) });
    notaEstadoRef.current = nota;
    handleFormChange("estado", nuevo);
    notaEstadoRef.current = "";
    // Después del cambio de estado, así pisan las fechas que completa solo
    if (Object.keys(cambios).length) setFormData(prev => ({ ...prev, ...Object.fromEntries(Object.entries(cambios).map(([k, v]) => [k, v ?? ""])) }));
    if (nuevo === "cobrado") ofrecerAvisoCobro({ aviso: avisoDeCobro(formData, { ...formData, ...cambios, estado: nuevo }), cambioEstado: true });
  };
  const cambiarEstado = (nuevo) => {
    if (nuevo === formData.estado) return;
    if (pideDialogoEtapa(formData, nuevo)) setDialogoEtapa(nuevo);
    else aplicarEstado(nuevo);
  };
  useEffect(() => {
    if (!deshacer) return;
    const t = setTimeout(() => setDeshacer(null), 6000);
    return () => clearTimeout(t);
  }, [deshacer]);

  // Al cerrar o eliminar con cambios sin guardar, guarda primero (así "Deshacer" lo recupera completo)
  const guardarPendiente = async () => {
    if (estadoGuardado === "pendiente" || estadoGuardado === "error") {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      await guardarCasoRef.current?.();
    }
  };
  const cerrar = async () => { await guardarPendiente(); onClose(); };
  const eliminar = async () => { await guardarPendiente(); onEliminar(); };
  // Anterior / siguiente de la lista (NavegarCasos): guarda primero y el otro caso abre en la misma pestaña
  const irA = async (destino, sentido) => { await guardarPendiente(); onIrA?.(destino, sentido, pestana); };
  const { dx, props: propsDeslizar } = useNavegarCasos(nav, irA);

  // Escape cierra la ficha. Si estás escribiendo, el primer Escape solo sale del campo;
  // si hay un menú o una ventana abierta encima, Escape es de ella.
  const dialogoRef = useRef(null);
  const cerrarRef = useRef(cerrar);
  cerrarRef.current = cerrar;
  const hayVentanaRef = useRef(false);
  hayVentanaRef.current = !!previewArchivo || modalEscrito || !!dialogoEtapa;
  useEffect(() => {
    const tecla = e => {
      if (e.key !== "Escape" || e.defaultPrevented || hayVentanaRef.current) return;
      if (document.querySelector(".menu-ctx")) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.matches("input, textarea, select") || t.isContentEditable)) { t.blur(); return; }
      cerrarRef.current();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  const handleExportarPDF = async () => {
    setExportandoPDF(true);
    const { exportarCasoPDF } = await import("./utils/exportarCasoPDF.js"); // jsPDF se descarga solo al exportar
    await exportarCasoPDF({ 
      caso: { ...caso, ...formData }, pasNombre: pasNombre || "", acciones, 
      onSuccess: ({ nombreArchivo }) => setToast({ msg: `✓ PDF descargado: ${nombreArchivo}`, type: "success" }), 
      onError: msg => setToast({ msg, type: "error" }) 
    });
    setExportandoPDF(false);
  };

  const PESTANAS = [
    { k: "resumen", l: "Resumen" },
    { k: "datos", l: "Datos" },
    { k: "montos", l: "Montos y honorarios" },
    { k: "documentos", l: recepcion.length ? `Documentos · ${recepcion.length} nuevo${recepcion.length > 1 ? "s" : ""}` : "Documentos" },
    { k: "bitacora", l: "Bitácora", n: acciones.length },
  ];
  const TEXTO_GUARDADO = { guardado: "✓ Guardado", pendiente: "Sin guardar…", guardando: "Guardando…", error: "No se guardó · reintentar" };
  const COLOR_GUARDADO = { guardado: "var(--ok)", pendiente: "var(--muted)", guardando: "var(--muted)", error: "var(--warn)" };
  // Montos: con acuerdo (aceptado, esperando pago o cobrado) lo primero es cobrar; antes, reclamar y negociar
  const enCobro = ["esperando_pago", "cobrado"].includes(formData.estado) || !!formData.fecha_aceptacion;
  const panel = (k) => ({ hidden: pestana !== k, role: "tabpanel", id: `panel-${k}`, "aria-labelledby": `tab-${k}` });

  return (
    <>
      <div ref={dialogoRef} className="ficha-lateral" data-entrada={entrada || undefined} role="dialog" aria-label={`Caso de ${formData.asegurado || "asegurado"}`}>
        <div style={{ background: Th.bg, minHeight: "100%" }}>

          {/* Encabezado fijo: identidad, acciones, etapas y pestañas */}
          <div className="modal-sticky" style={{ position: "sticky", top: 0, background: Th.card, borderBottom: `1px solid ${Th.border}`, padding: "16px 20px 12px", zIndex: 50 }}>
            {/* En la compu, una cruz arriba a la derecha; en el celular, "‹ Volver" arriba a la izquierda (CSS: .ficha-cerrar) */}
            <button type="button" className="ficha-cerrar" onClick={cerrar} aria-label="Cerrar">
              <span className="hide-mobile" style={{ display: "flex" }}><Icono nombre="cerrar" size={16} /></span>
              <span className="solo-movil ficha-volver"><span style={{ display: "flex", transform: "rotate(90deg)" }}><Icono nombre="chevron" size={18} /></span>Volver</span>
            </button>
            {/* Una sola línea: quién y, en gris, compañía · patente · PAS. Una sola acción a la vista (Generar escrito); el resto en ⋯.
                "Guardado" solo aparece mientras guarda o si falló. */}
            <div className="ficha-cabeza">
              <div className="ficha-quien">
                <span className="display ficha-nombre">{nombrePropio(formData.asegurado) || "Sin nombre"}</span>
                <span className="fila-gris">{[formData.compania_aseguradora, formData.patente, pasNombre && `PAS ${pasNombre}`].filter(Boolean).join(" · ")}</span>
              </div>
              <div className="ficha-acciones">
                <FlechasCasos nav={nav} onIr={irA} />
                {estadoGuardado !== "guardado" && (
                  <span role="status" style={{ fontSize: 12, fontWeight: 600, color: COLOR_GUARDADO[estadoGuardado] }}>
                    {estadoGuardado === "error"
                      ? <button type="button" onClick={() => guardarCasoRef.current?.()} style={{ background: "none", border: "none", color: "inherit", font: "inherit", cursor: "pointer", padding: 0, textDecoration: "underline" }}>{TEXTO_GUARDADO.error}</button>
                      : TEXTO_GUARDADO[estadoGuardado]}
                  </span>
                )}
                <Boton tamaño="sm" variante="primario" icono="escrito" onClick={() => abrirEscritos({
                  caso: { ...caso, ...formData }, pasId, dirHandle: dirHandleRef.current,
                  onDni: v => handleFormChange("dni_asegurado", v),
                  onGuardadoEnCarpeta: () => setVersionCarpeta(v => v + 1),
                  onReclamoViejo: () => setModalEscrito(true),
                })}>Generar escrito</Boton>
                <Boton tamaño="sm" variante="fantasma" icono="mas" aria-label="Más acciones" aria-haspopup="menu" title="Más acciones" style={{ padding: "6px 8px" }}
                  onClick={e => abrirMenu(e, [
                    { label: exportandoPDF ? "Exportando…" : "Exportar PDF", onClick: handleExportarPDF },
                    { label: ampliada ? "Achicar la ficha" : "Ampliar la ficha", onClick: alternarAncho },
                    { label: "Mediación o juicio…", onClick: () => setVerEtapas(true) },
                    formData.estado === "desistido"
                      ? { label: "Reactivar el caso", onClick: () => cambiarEstado("iniciado") }
                      : { label: "Desistir", onClick: () => cambiarEstado("desistido") },
                    ...(onEliminar ? [{ label: "Eliminar caso", peligro: true, onClick: eliminar }] : []),
                  ])} />
              </div>
            </div>
            {caso.fecha_derivacion && <div style={{ fontSize: 12, color: Th.muted, marginTop: 2 }}>derivado {fmtDate(caso.fecha_derivacion)}</div>}

            <div style={{ marginTop: 12 }}>
              <EtapaCompacta estado={formData.estado} abierta={verEtapas} onAlternar={() => setVerEtapas(v => !v)} />
              {verEtapas && (
                <div style={{ marginTop: 12 }}>
                  {/* Cada etapa muestra la fecha en que se llegó (si está cargada) */}
                  <EtapasCaso estado={formData.estado} onChange={cambiarEstado} fechas={{
                    doc_pendiente: caso.fecha_derivacion, iniciado: formData.fecha_inicio_reclamo, reclamado: formData.fecha_reclamo,
                    con_ofrecimiento: formData.fecha_ofrecimiento, en_mediacion: formData.fecha_mediacion, en_juicio: formData.fecha_inicio_juicio,
                    esperando_pago: formData.fecha_aceptacion || formData.fecha_firma, cobrado: formData.fecha_cobro,
                  }} />
                </div>
              )}
              {deshacer && (
                <div role="status" style={{ marginTop: 10, display: "inline-flex", gap: 12, alignItems: "center", background: "var(--text)", color: "var(--bg)", borderRadius: "var(--r-sm)", padding: "6px 12px", fontSize: 13 }}>
                  Estado cambiado a {ESTADOS_CASO.find(e => e.key === deshacer.nuevo)?.label}
                  <button type="button" onClick={() => { handleFormChange("estado", deshacer.anterior); setFormData(prev => ({ ...prev, ...deshacer.previos })); if (deshacer.nuevo === "cobrado") setSugerencia(null); setDeshacer(null); }}
                    style={{ background: "none", border: "none", color: "var(--accent)", fontWeight: 700, cursor: "pointer", padding: 0, fontSize: 13 }}>Deshacer</button>
                </div>
              )}
              {sugerencia && (
                <div style={{ marginTop: 10 }}>
                  <SugerenciaEstado key={`${sugerencia.estado}-${sugerencia.cobro?.plantilla}`} sugerencia={sugerencia} onCerrar={() => setSugerencia(null)}
                    onUsarAccion={a => { handleFormChange("proxima_accion", a.texto); handleFormChange("proxima_accion_vence", a.vence); setSugerencia(s => (s?.avisar ? { ...s, accion: null } : null)); }}
                    onQuitarAccion={() => { handleFormChange("proxima_accion", ""); handleFormChange("proxima_accion_vence", ""); setSugerencia(null); }}
                    avisoWhatsApp={<AvisarWhatsApp abiertoInicial onEnviado={({ para }) => para === "cliente" && setSugerencia(s => (s?.cobro ? { ...s, cobro: { ...s.cobro, enviado: true } } : s))} paraInicial={sugerencia.cobro?.para} plantillaInicial={sugerencia.cobro?.plantilla} caso={{ ...caso, ...formData }} pasNombre={pasNombre || ""} pasTelefono={pasTelefono}
                      onTelefonoCliente={v => handleFormChange("telefono_asegurado", v)} onUsarComoMensaje={t => handleFormChange("mensaje_cliente", t)} />} />
                </div>
              )}
            </div>

            <div role="tablist" aria-label="Secciones del caso" className="pestanas-pastilla hide-mobile">
              {PESTANAS.map(t => {
                const activa = pestana === t.k;
                return (
                  <button key={t.k} type="button" role="tab" id={`tab-${t.k}`} aria-selected={activa} aria-controls={`panel-${t.k}`} onClick={() => setPestana(t.k)}
                    className="pestana-pastilla">
                    {t.l}{t.n ? <span className="num" style={{ marginLeft: 6, fontSize: 12, color: Th.muted }}>{t.n}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <PistaDeslizar dx={dx} nav={nav} />
          <div className="ficha-cuerpo" {...propsDeslizar}
            style={{ padding: 20, ...propsDeslizar.style, ...(dx ? { transform: `translateX(${dx}px)`, transition: "none" } : null) }}>
            {/* Todas las pestañas quedan montadas (ocultas) para no perder la carpeta local vinculada */}
            <div {...panel("resumen")}>
              <ResumenCaso recepcionNuevos={recepcion.length} casoId={caso.id} nroSiniestro={caso.nro_siniestro} pasNombre={pasNombre} pasTelefono={pasTelefono} tercero_contacto={caso.tercero_contacto} formData={formData} onChange={handleFormChange} onCobro={ofrecerAvisoCobro} acciones={acciones} onCrearAccion={handleCrearAccion} onEditarAccion={a => { setPestana("bitacora"); setEditarAccionId(a.id); }} irA={setPestana} Th={Th} />
            </div>
            <div {...panel("datos")}>
              <SeccionInfo formData={formData} onChange={handleFormChange} darkMode={darkMode} Th={Th} companias={companias} onAgregarCompania={onAgregarCompania} />
              <SeccionFechas formData={formData} onChange={handleFormChange} Th={Th} plazoCompania={plazoCompania} />
              {caso.id && <PlazosCaso caso={caso} setToast={setToast} />}
            </div>
            <div {...panel("montos")}>
              {/* Arriba lo que corresponde a la etapa: en reclamo, montos y ofertas; con acuerdo, pagos, factura y resultado */}
              {enCobro ? <>
                <SeccionPagos formData={formData} onChange={handleFormChange} onCobro={ofrecerAvisoCobro} Th={Th} />
                <SeccionMontos formData={formData} onChange={handleFormChange} Th={Th} pctComision={pctComision} />
                <SeccionHonorarios formData={formData} onChange={handleFormChange} Th={Th} />
                {caso.id && <ResultadoCaso caso={caso} formData={formData} setToast={setToast} Th={Th} />}
                <Plegable titulo="Ofertas de la compañía" Th={Th}>
                  <HistorialOfertas key={versionOfertas} casoId={caso.id} formData={{ ...caso, ...formData }} onChange={handleFormChange} onBitacora={cargarAcciones} Th={Th} />
                </Plegable>
              </> : <>
                <SeccionMontos formData={formData} onChange={handleFormChange} Th={Th} pctComision={pctComision} />
                <HistorialOfertas key={versionOfertas} casoId={caso.id} formData={{ ...caso, ...formData }} onChange={handleFormChange} onBitacora={cargarAcciones} Th={Th} />
                <Plegable titulo="Pagos, factura y resultado" Th={Th}>
                  <SeccionPagos formData={formData} onChange={handleFormChange} onCobro={ofrecerAvisoCobro} Th={Th} />
                  <SeccionHonorarios formData={formData} onChange={handleFormChange} Th={Th} />
                  {caso.id && <ResultadoCaso caso={caso} formData={formData} setToast={setToast} Th={Th} />}
                </Plegable>
              </>}
            </div>
            <div {...panel("documentos")}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: Th.text }}>Documentos</span>
              </div>
              <RecepcionCliente pendientes={recepcion} dirHandleRef={dirHandleRef} setToast={setToast} Th={Th} onGuardado={() => setVersionCarpeta(v => v + 1)}
                onLeer={archivos => { setPestana("datos"); setTimeout(() => window.dispatchEvent(new CustomEvent("atg:leer-pdfs", { detail: { archivos } })), 60); }} />
              <AdjuntosPAS pasId={caso.pas_id ?? pasId} casoId={caso.id} dirHandleRef={dirHandleRef} setToast={setToast} Th={Th} onGuardado={() => setVersionCarpeta(v => v + 1)} />
              <CasoDocumentos versionCarpeta={versionCarpeta} Th={Th} caso={caso} setToast={setToast} setPreviewArchivo={setPreviewArchivo} dirHandleRef={dirHandleRef} />
            </div>
            <div {...panel("bitacora")}>
              <SeccionTimeline acciones={acciones} loading={loadingAcciones} onCrear={handleCrearAccion} onActualizar={handleActualizarAccion} onEliminar={handleEliminarAccion} editarId={editarAccionId} onEditarAbierto={() => setEditarAccionId(null)} avisoPas Th={Th}
                cambios={caso.id ? { tabla: "pas_casos", filaId: caso.id, version: versionAuditoria,
                  // estado_honorarios y monto_honorarios los calcula el guardado: se restauran cambiando lo que los origina
                  puedeRestaurar: k => k in formData && !["estado_honorarios", "monto_honorarios"].includes(k),
                  valorActual: k => formData[k], onRestaurar: handleFormChange } : null}
                cliente={novedades && caso.id ? { aviso: texto => avisoNovedad({ caso: { ...caso, ...formData }, texto }) } : null} />
            </div>
          </div>
          {/* Celular: las pestañas abajo, a mano del pulgar; arriba queda el trabajo del día (Qué sigue, Lo que hiciste) */}
          <div role="tablist" aria-label="Secciones del caso" className="pestanas-pastilla pestanas-pie solo-movil">
            {PESTANAS.map(t => (
              <button key={t.k} type="button" role="tab" aria-selected={pestana === t.k} onClick={() => { setPestana(t.k); dialogoRef.current?.scrollTo?.({ top: 0 }); }} className="pestana-pastilla">
                {t.k === "montos" ? "Montos" : t.k === "documentos" ? (recepcion.length ? `Docs · ${recepcion.length}` : "Docs") : t.l}
              </button>
            ))}
          </div>
        </div>
      </div>

      {dialogoEtapa && <DialogoEtapa caso={formData} nuevo={dialogoEtapa} plazoCompania={plazoCompania}
        onCancelar={() => setDialogoEtapa(null)} onConfirmar={r => { const n = dialogoEtapa; setDialogoEtapa(null); aplicarEstado(n, r); }} />}
      {previewArchivo && <PreviewModal archivo={previewArchivo} onClose={() => setPreviewArchivo(null)} />}

      <ModalGenerarEscrito dniInicial={formData.dni_asegurado} onDniNuevo={v => handleFormChange("dni_asegurado", v)} isOpen={modalEscrito} onClose={() => setModalEscrito(false)} caso={caso} pasId={pasId} dirHandle={dirHandleRef.current} Th={Th} onSuccess={({ guardadoEn }) => { setToast({ msg: `✓ PDF guardado en ${guardadoEn === "carpeta" ? "carpeta del caso" : "Descargas"}`, type: "success" }); if (guardadoEn === "carpeta") setVersionCarpeta(v => v + 1); }} onError={msg => setToast({ msg, type: "error" })} />
      {toast && <Toast msg={toast.msg} type={toast.type} onDismiss={() => setToast(null)} />}
    </>
  );
}