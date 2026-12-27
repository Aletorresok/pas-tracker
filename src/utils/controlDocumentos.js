// Control de la documentación de cada caso, mirando la carpeta de la PC que contiene todos los casos.
// En la compu (Chrome o Edge) recorre la carpeta sola mientras la app está abierta; el resultado se guarda en
// `control_documentos` (SQL 55) para verlo en el celular con su fecha. Solo lee nombres: no abre ni sube los archivos,
// y a la base van cantidades por tipo, nunca nombres de archivos ni el número de CBU.
import { useSyncExternalStore } from "react";
import { supabase } from "../supabase.js";
import { recordarCarpeta, carpetaRecordada } from "./carpetaRecordada.js";
import { elegirCarpeta } from "./carpeta.js";
import { contarDocumentos, emparejar, esIgnorado, esCarpetaIgnorada } from "./documentacion.js";

const CLAVE_RAIZ = "raiz-casos"; // la carpeta general, en la misma tabla que las de cada caso
const TABLA = "control_documentos";
const GUARDAR_TODO_CADA = 10 * 60000; // aunque nada cambie, para que el celular muestre una fecha reciente
const REVISAR_CADA = 60000;           // si el navegador no avisa los cambios
const REVISAR_CADA_CON_AVISO = 5 * 60000;

// Solo la compu: Chrome para Android también deja elegir carpetas, pero los documentos no están en el celular
export const puedeRevisar = () => typeof window !== "undefined" && !!window.showDirectoryPicker && !/Android|iPhone|iPad/i.test(navigator.userAgent);

// ── Estado compartido por Hoy y la ficha ────────────────────────────────────
// permiso: null (sin carpeta elegida) | "granted" | "prompt" (falta un toque) · porCaso[id] = { encontrada, carpetas,
// candidatas, tipos, sinClasificar, revisadoEn, enVivo } · revisadoEn: última revisión completa de esta compu
let estado = { listo: false, raiz: "", permiso: null, revisando: false, error: "", revisadoEn: null, porCaso: {} };
const oyentes = new Set();
const cambiar = cambios => { estado = { ...estado, ...cambios }; oyentes.forEach(f => f()); };
const suscribir = f => { oyentes.add(f); return () => oyentes.delete(f); };
export const useControlDocumentos = () => useSyncExternalStore(suscribir, () => estado);

let raiz = null;       // handle de la carpeta general
let casos = [];        // todos los casos (los cerrados también: así se quedan con su carpeta y no la toma otro)
let observador = null;
let corriendo = false; // hay una revisión en curso
let otraVez = false;   // cambió algo mientras se revisaba
let demora = null;

const CERRADOS = ["cobrado", "desistido"];
const enCurso = c => c.id && !CERRADOS.includes(c.estado);

// ── Recorrer la carpeta ─────────────────────────────────────────────────────
// Archivos de una carpeta y sus subcarpetas (hasta 2 niveles). Un archivo de 0 bytes es una descarga sin terminar: no cuenta.
async function listarArchivos(dir, carpeta = "", nivel = 0) {
  const lista = [];
  const sub = [];
  for await (const [nombre, h] of dir.entries()) {
    if (h.kind === "directory") { if (nivel < 2 && !esCarpetaIgnorada(nombre)) sub.push([nombre, h]); continue; }
    if (esIgnorado(nombre)) continue;
    lista.push({ nombre, carpeta, h });
  }
  const pesos = await Promise.all(lista.map(a => a.h.getFile().then(f => f.size, e => { if (e.name === "NotFoundError") return 0; throw e; })));
  const propios = lista.filter((_, i) => pesos[i] > 0).map(({ nombre }) => ({ nombre, carpeta }));
  for (const [nombre, h] of sub) propios.push(...await listarArchivos(h, nombre, nivel + 1));
  return propios;
}

async function carpetasDeRaiz() {
  const mapa = new Map();
  for await (const [nombre, h] of raiz.entries()) if (h.kind === "directory" && !esCarpetaIgnorada(nombre)) mapa.set(nombre, h);
  return mapa;
}

// La carpeta que se vinculó a mano en la ficha manda sobre la que se deduce por el nombre
async function vinculadaAMano(id) {
  const h = await carpetaRecordada(id);
  if (!h) return null;
  const ruta = await raiz.resolve(h).catch(() => null);
  if (ruta && !ruta.length) return null; // vincularon la carpeta general: no sirve para un caso
  if (!ruta && (await h.queryPermission({ mode: "readwrite" }).catch(() => "denied")) !== "granted") return null; // está en otro lado y sin permiso
  try {
    // Se busca de nuevo desde la general, para usar su permiso
    let dir = h;
    if (ruta) { dir = raiz; for (const parte of ruta) dir = await dir.getDirectoryHandle(parte); }
    return { dir, nombre: h.name };
  } catch {
    return null; // la movieron o la borraron
  }
}

async function revisarTodo() {
  const hechas = {};
  const carpetas = await carpetasDeRaiz();
  const deducidas = emparejar(casos, [...carpetas.keys()]);
  const activos = casos.filter(enCurso);
  let fallas = 0;
  const cola = [...activos];
  const trabajador = async () => {
    for (let c = cola.shift(); c; c = cola.shift()) {
      try {
        const propia = await vinculadaAMano(c.id);
        const nombres = propia ? [propia.nombre] : deducidas[c.id].carpetas;
        const dirs = propia ? [propia.dir] : nombres.map(n => carpetas.get(n));
        const archivos = (await Promise.all(dirs.map(d => listarArchivos(d)))).flat();
        hechas[c.id] = { encontrada: dirs.length > 0, carpetas: nombres, candidatas: propia ? [] : deducidas[c.id].candidatas, ...contarDocumentos(archivos), revisadoEn: new Date().toISOString(), enVivo: true };
      } catch (e) {
        if (e.name === "NotAllowedError") throw e;
        console.error("[control documentos] caso:", e);
        fallas++; // ese caso conserva lo que se sabía, con su fecha anterior
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, trabajador));
  return { hechas, fallas };
}

// ── Guardar y leer el resultado (para el celular) ───────────────────────────
let sinTabla = false; // falta correr el SQL 55: en la compu anda igual
let guardado = {};    // huella de lo último que se guardó de cada caso
let ultimoGuardadoCompleto = 0;
const huella = r => JSON.stringify([r.encontrada, Object.entries(r.tipos).sort(), r.sinClasificar]);

async function guardarResultado(hechas) {
  if (sinTabla) return;
  const completo = Date.now() - ultimoGuardadoCompleto > GUARDAR_TODO_CADA;
  const filas = Object.entries(hechas).filter(([id, r]) => completo || guardado[id] !== huella(r));
  if (!filas.length) return;
  const { error } = await supabase.from(TABLA).upsert(filas.map(([id, r]) => ({
    caso_id: id, carpeta_encontrada: r.encontrada, tipos: r.tipos, sin_clasificar: r.sinClasificar, revisado_en: r.revisadoEn,
  })), { onConflict: "caso_id" });
  if (error) {
    if (["42P01", "PGRST205"].includes(error.code)) sinTabla = true;
    console.error("[control documentos] guardar:", error);
    return;
  }
  filas.forEach(([id, r]) => { guardado[id] = huella(r); });
  if (completo) ultimoGuardadoCompleto = Date.now();
}

async function cargarGuardado() {
  const { data, error } = await supabase.from(TABLA).select("*");
  if (error) { console.warn("[control documentos] leer:", error.message); return; }
  const porCaso = { ...estado.porCaso };
  (data || []).forEach(f => {
    if (porCaso[f.caso_id]?.enVivo) return; // esta compu ya la revisó
    porCaso[f.caso_id] = { encontrada: f.carpeta_encontrada, carpetas: [], candidatas: [], tipos: f.tipos || {}, sinClasificar: f.sin_clasificar, revisadoEn: f.revisado_en, enVivo: false };
  });
  cambiar({ porCaso });
}

// ── Cuándo se revisa ────────────────────────────────────────────────────────
export async function revisarAhora() {
  if (!raiz || !casos.length) return;
  if (corriendo) { otraVez = true; return; }
  corriendo = true;
  try {
    const permiso = await raiz.queryPermission({ mode: "readwrite" });
    if (permiso !== "granted") { dejarDeObservar(); cambiar({ permiso: "prompt", porCaso: sinVivo() }); return; }
    cambiar({ permiso, revisando: true });
    const { hechas, fallas } = await revisarTodo();
    cambiar({ porCaso: { ...estado.porCaso, ...hechas }, revisadoEn: new Date().toISOString(), error: fallas ? `No se pudo leer la carpeta de ${fallas} ${fallas === 1 ? "caso" : "casos"}: se muestra lo de la revisión anterior.` : "" });
    observar();
    await guardarResultado(hechas);
  } catch (e) {
    console.error("[control documentos] revisar:", e);
    dejarDeObservar();
    // Nunca se borra lo que se sabía: queda la última revisión, con su fecha
    cambiar({ porCaso: sinVivo(), ...(e.name === "NotAllowedError" ? { permiso: "prompt" } : { error: e.name === "NotFoundError"
      ? "La carpeta de los casos se movió, cambió de nombre o el disco no está conectado. Elegila de nuevo."
      : `No se pudo leer la carpeta de los casos (${e.message}).` }) });
  } finally {
    corriendo = false;
    cambiar({ revisando: false });
    if (otraVez) { otraVez = false; revisarPronto(); }
  }
}
const sinVivo = () => Object.fromEntries(Object.entries(estado.porCaso).map(([id, r]) => [id, { ...r, enVivo: false }]));

// Junta los cambios seguidos (bajar 10 fotos) en una sola revisión
export function revisarPronto(ms = 1500) {
  clearTimeout(demora);
  demora = setTimeout(revisarAhora, ms);
}

function dejarDeObservar() { observador?.disconnect(); observador = null; }

// Chrome avisa cuando cambia algo adentro de la carpeta (si la versión lo trae). Lo que mueve Drive en sus carpetas ocultas no cuenta.
async function observar() {
  if (observador || !("FileSystemObserver" in window)) return;
  const nuevo = new window.FileSystemObserver(cambios => {
    if (cambios.some(c => c.type === "errored")) dejarDeObservar(); // la próxima revisión lo vuelve a poner
    if (cambios.some(c => !c.relativePathComponents?.[0]?.startsWith("."))) revisarPronto();
  });
  observador = nuevo;
  try { await nuevo.observe(raiz, { recursive: true }); }
  catch (e) { console.warn("[control documentos] observar:", e?.message); if (observador === nuevo) observador = null; }
}

// Los casos que hay que mirar. Se llama cada vez que cambian; revisa solo si cambió algo que importe.
let firma = "";
export function actualizarCasos(todos) {
  casos = todos.filter(c => c.id);
  const nueva = casos.map(c => [c.id, c.asegurado, c.fecha_siniestro, c.compania_aseguradora, enCurso(c)].join("|")).sort().join("\n");
  if (nueva === firma) return;
  firma = nueva;
  if (estado.permiso === "granted") revisarPronto(300);
}

// Arranca con la app y devuelve cómo pararlo
export function iniciarControl() {
  let vivo = true;
  (async () => {
    await cargarGuardado();
    const h = puedeRevisar() ? await carpetaRecordada(CLAVE_RAIZ) : null;
    if (!vivo) return;
    if (h) {
      raiz = h;
      const permiso = await h.queryPermission({ mode: "readwrite" }).catch(() => "prompt");
      if (!vivo) return;
      cambiar({ raiz: h.name, permiso: permiso === "granted" ? "granted" : "prompt" });
      if (permiso === "granted") revisarAhora();
    }
    cambiar({ listo: true });
  })();

  let ultima = Date.now();
  const tocaRevisar = () => {
    if (document.hidden) return;
    ultima = Date.now();
    if (raiz) revisarPronto(200); else cargarGuardado();
  };
  const reloj = setInterval(() => {
    if (raiz && estado.permiso === "granted" && Date.now() - ultima >= (observador ? REVISAR_CADA_CON_AVISO : REVISAR_CADA)) { ultima = Date.now(); revisarAhora(); }
  }, 15000);
  document.addEventListener("visibilitychange", tocaRevisar);
  window.addEventListener("focus", tocaRevisar);
  return () => {
    vivo = false;
    clearInterval(reloj); clearTimeout(demora); dejarDeObservar();
    document.removeEventListener("visibilitychange", tocaRevisar);
    window.removeEventListener("focus", tocaRevisar);
  };
}

// ── Acciones ────────────────────────────────────────────────────────────────
// Elegir la carpeta general. true si quedó, false si cancelaron (Chrome también contesta así cuando tiene bloqueado el permiso)
export async function elegirRaiz() {
  const h = await elegirCarpeta();
  if (!h) return false;
  dejarDeObservar();
  raiz = h;
  await recordarCarpeta(CLAVE_RAIZ, h);
  cambiar({ raiz: h.name, permiso: "granted", error: "", porCaso: sinVivo() });
  await revisarAhora();
  return true;
}

// Chrome pide el permiso de nuevo: tiene que salir de un toque
export async function darPermisoRaiz() {
  if (!raiz) return false;
  const r = await raiz.requestPermission({ mode: "readwrite" }).catch(() => "denied");
  if (r !== "granted") return false;
  cambiar({ permiso: "granted", error: "" });
  await revisarAhora();
  return true;
}

// La carpeta de un caso, encontrada adentro de la general (para abrirla en la ficha sin vincularla a mano).
// Si el caso tiene más de una, no elige: hay que vincular la que corresponda.
export async function carpetaDelCaso(id) {
  const nombres = estado.porCaso[id]?.enVivo ? estado.porCaso[id].carpetas : [];
  if (!raiz || estado.permiso !== "granted" || nombres.length !== 1) return null;
  return raiz.getDirectoryHandle(nombres[0]).catch(() => null);
}

// "Es esta": queda vinculada como si la hubieran elegido a mano
export async function confirmarCarpeta(id, nombre) {
  const h = await raiz?.getDirectoryHandle(nombre).catch(() => null);
  if (!h) return null;
  await recordarCarpeta(id, h);
  await revisarAhora();
  return h;
}
