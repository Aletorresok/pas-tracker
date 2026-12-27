// Qué documentación hay en la carpeta de un caso y qué falta. Lógica pura, sin navegador ni Supabase: se prueba con
// docs/plan-funciones/codigo/documentacion.test.mjs. El que recorre la carpeta es utils/controlDocumentos.js.
//
// Criterio: ante la duda, no adivinar. Un archivo que no se reconoce queda "sin clasificar" y una carpeta que no se sabe
// de qué caso es se propone para confirmar. Dar por presente algo que no está es peor que preguntar una vez.

// Qué se le pide a cada uno el día 1. bloquea: sin eso no se presenta el reclamo (presupuesto y CBU pueden llegar después)
const DOCS = [
  { tipo: "DENUNCIA", l: "denuncia", a: "pas", bloquea: true },
  { tipo: "CERTIFICADO", l: "certificado de cobertura", a: "pas", bloquea: true },
  { tipo: "DNI", l: "DNI", pedido: "DNI (frente y dorso)", a: "cliente", bloquea: true },
  { tipo: "CEDULA", l: "cédula", pedido: "cédula verde del vehículo", a: "cliente", bloquea: true },
  { tipo: "LICENCIA", l: "licencia", pedido: "licencia de conducir de quien manejaba", a: "cliente", bloquea: true },
  { tipo: "FOTOS", l: "fotos", pedido: "fotos de los 4 lados del vehículo y de los daños", a: "cliente", bloquea: true },
  { tipo: "ESCRITO", l: "escrito firmado", pedido: "escrito de representación firmado", a: "cliente", bloquea: true },
  { tipo: "PRESUPUESTO", l: "presupuesto", pedido: "presupuesto del taller", a: "cliente", bloquea: false },
  { tipo: "CBU", l: "constancia de CBU", pedido: "constancia de CBU", a: "cliente", bloquea: false },
];
const POR_TIPO = Object.fromEntries(DOCS.map(d => [d.tipo, d]));
export const etiquetaTipo = t => POR_TIPO[t]?.l || String(t).toLowerCase();
export const pedidoTipo = t => POR_TIPO[t]?.pedido || etiquetaTipo(t);

// "a, b y c"
export const enLista = xs => xs.join(", ").replace(/, ([^,]*)$/, " y $1");

// En un reclamo de franquicia no hace falta el presupuesto
export const requeridosDe = caso => DOCS.filter(d => !(d.tipo === "PRESUPUESTO" && caso?.tipo_reclamo === "franquicia"));

// ── Archivos ────────────────────────────────────────────────────────────────
const sinTildes = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
// "Cédula_verde2.PDF" → " cedula verde 2 pdf " (con espacios para buscar palabras enteras)
const palabras = s => ` ${sinTildes(s).toLowerCase().replace(/([a-z])(\d)/g, "$1 $2").replace(/(\d)([a-z])/g, "$1 $2").replace(/[^a-z0-9]+/g, " ").trim()} `;

// Lo que no es un documento: archivos del sistema y descargas a medio bajar
export const esIgnorado = nombre => /^(\.|~\$)/.test(nombre) || /^(thumbs\.db|desktop\.ini)$/i.test(nombre) || /\.(crdownload|tmp|part|lnk|url|ini)$/i.test(nombre);
export const esCarpetaIgnorada = nombre => nombre.startsWith(".") || /duplicad/i.test(nombre);

const ES_IMAGEN = /\.(jpe?g|png|webp|heic|heif|bmp|tiff?|jfif)$/i;
const ES_DOCUMENTO = /\.(pdf|docx?|odt|zip|rar)$/i;

// Papeles del reclamo que no son documentación del cliente ni del PAS
const OTROS = / (acuerdo|convenio|conformidad|factura|ddjj|declaracion jurada|alta proveedor|solicitud acreditacion|carta (de )?franquicia|constancia (de )?(cuil|cuit|monotributo)|carta documento|cedula de notificacion|info tercero|ofrecimiento|oferta|recibo|honorarios) /;
const OTROS_SI_NADA = / (formulario|resumen|reporte|croquis|video|mediacion) /;
// Datos del abogado: su CBU no es el del cliente
const DEL_ABOGADO = / (letrado|abogado|mi|torres|gaveglio|honorarios|atg) /;
const DEL_TERCERO = / (tercero|contraparte|contrario) /;
const FIRMADO = / (firmad[oa]s?|c firma|con firma) /;

const REGLAS = [
  ["DENUNCIA", / denuncia/],
  ["CERTIFICADO", /cobertura| certificado(?! (medico|bancario|de domicilio|de firma|domicilio|de cbu|cbu|de retencion|de libre))| tarjeta (de )?circulacion/],
  ["PRESUPUESTO", / presupuesto| presup | ppto| ppt | cotizacion/],
  ["CBU", /cbu/],
  ["DNI", / dni/],
  ["CEDULA", / cedula/],
  ["LICENCIA", / licencia| carnet| registro(?! (automotor|de la propiedad|propiedad|nacional))/],
];

// Tipos que hay en un archivo, por su nombre: ["DNI"], ["LICENCIA", "DNI"], ["OTRO"] o null (sin clasificar).
// carpeta: nombre de la subcarpeta donde está, si no está suelto.
export function clasificarArchivo(nombre, carpeta = "") {
  // Nombres que pone la app al categorizar o guardar: DNI_1.jpg, INFO TERCERO_2.pdf
  const propio = String(nombre).match(/^(DNI|LICENCIA|CEDULA|FOTOS|ESCRITO|DENUNCIA|CERTIFICADO|PRESUPUESTO|CBU|INFO TERCERO|OTRO)_\d+(?: \(\d+\))?\.[a-z0-9]+$/i);
  if (propio) { const t = propio[1].toUpperCase(); return [t === "INFO TERCERO" ? "OTRO" : t]; }

  if (!/\.(?=\d*[a-z])[a-z0-9]{2,5}$/i.test(nombre)) return null; // sin extensión no se sabe qué es
  if (!ES_IMAGEN.test(nombre) && !ES_DOCUMENTO.test(nombre)) return ["OTRO"]; // audios, videos, planillas, notas
  if (/^DOCUMENTACION - /.test(nombre)) return ["OTRO"]; // el PDF que arma el Gestor de PDF con los otros archivos

  const p = palabras(String(nombre).replace(/\.[^.]+$/, ""));
  const imagen = ES_IMAGEN.test(nombre);
  if (OTROS.test(p)) return ["OTRO"];
  if (/ denuncia penal /.test(p)) return ["OTRO"];

  // El escrito cuenta solo si está firmado: el que genera la app ("Reclamo_…pdf") todavía no lo está
  if (/ (escrito|reclamo|representacion|poder) /.test(p)) {
    if (/ sin firma/.test(p)) return ["OTRO"];
    if (FIRMADO.test(p) || (imagen && / (escrito|representacion|poder) /.test(p))) return ["ESCRITO"];
    if (/ reclamo /.test(p)) return ["OTRO"];
    return null;
  }

  const tipos = REGLAS.filter(([, r]) => r.test(p)).map(([t]) => t);
  if (tipos.length) {
    if (DEL_TERCERO.test(p)) return ["OTRO"];
    if (tipos.includes("CBU")) return DEL_ABOGADO.test(p) ? ["OTRO"] : ["CBU"];
    if (tipos.includes("PRESUPUESTO")) return ["PRESUPUESTO"];
    return tipos;
  }
  if (OTROS_SI_NADA.test(p)) return ["OTRO"];
  const deFotos = / (fotos?|danos?|choque|lateral|trasera|delantera) /;
  if (imagen || /\.pdf$/i.test(nombre)) {
    if (deFotos.test(p)) return DEL_TERCERO.test(p) ? null : ["FOTOS"];
    if (imagen && deFotos.test(palabras(carpeta))) return ["FOTOS"];
  }
  return null;
}

// archivos: [{ nombre, carpeta }] → { tipos: { DNI: 2 }, sinClasificar: 3 }
export function contarDocumentos(archivos) {
  const tipos = {};
  let sinClasificar = 0;
  archivos.forEach(a => {
    const t = clasificarArchivo(a.nombre, a.carpeta);
    if (!t) { if (!a.carpeta) sinClasificar++; } // desde la ficha solo se clasifica lo que está suelto en la carpeta
    else t.filter(x => x !== "OTRO").forEach(x => { tipos[x] = (tipos[x] || 0) + 1; });
  });
  return { tipos, sinClasificar };
}

// Qué falta, separado por a quién se le pide. tipos: lo que hay en la carpeta; recibidos: tipos que ya mandaron y están
// en la nube sin guardar (no se vuelven a pedir).
export function faltantesDe(caso, tipos = {}, recibidos = []) {
  const faltan = requeridosDe(caso).filter(d => !(tipos[d.tipo] > 0) && !recibidos.includes(d.tipo));
  const de = a => faltan.filter(d => d.a === a).map(d => d.tipo);
  return { pas: de("pas"), cliente: de("cliente"), bloquean: faltan.filter(d => d.bloquea).map(d => d.tipo), total: faltan.length };
}

// ── Qué carpeta es de qué caso ──────────────────────────────────────────────
const VACIAS = new Set(["de", "del", "la", "las", "los", "el", "y", "sa", "srl", "seguros", "compania", "cia", "sin", "fecha"]);
const fichas = s => [...new Set(palabras(s).trim().split(" ").filter(x => x.length > 1 && !/^\d+$/.test(x) && !VACIAS.has(x)))];

// "Perez Juan - Sancor - 05-03-2026_2" → { nombre: [perez, juan], compania: [sancor], fecha: "2026-03-05" }
export function leerNombreCarpeta(carpeta) {
  const m = String(carpeta).match(/(\d{2})-(\d{2})-(\d{4})(_\d+)?\s*$/);
  const fecha = m && m[1] !== "00" && m[2] !== "00" && m[3] !== "0000" ? `${m[3]}-${m[2]}-${m[1]}` : null;
  const partes = String(carpeta).replace(/\s*-?\s*(\d{2}-\d{2}-\d{4}|sin-fecha)(_\d+)?\s*$/i, "").split(/\s+-\s+/);
  return { nombre: fichas(partes[0]), compania: fichas(partes.slice(1).join(" ")), fecha };
}

// Coincidencia entre un caso y una carpeta: 3 = nombre y fecha · 2 = nombre, con la fecha sin cargar en alguno de los dos ·
// 1 = se parece (para proponerla, no para usarla) · 0 = no es
function puntaje(caso, carpeta) {
  const a = caso.nombre, b = carpeta.nombre;
  const comunes = a.filter(x => b.includes(x)).length;
  if (!comunes) return 0;
  const mismaFecha = caso.fecha && carpeta.fecha && caso.fecha === carpeta.fecha;
  const sinFecha = !caso.fecha || !carpeta.fecha;
  // Uno contiene al otro y comparten nombre y apellido (o es un solo dato, como una razón social de una palabra, igual en los dos)
  const contenido = comunes === Math.min(a.length, b.length) && (comunes >= 2 || a.length === b.length);
  // Solo el apellido y la fecha no alcanzan: puede ser un familiar que iba en el mismo auto
  if (mismaFecha) return contenido || comunes >= 2 ? 3 : 1;
  if (contenido && sinFecha) return 2;
  return contenido || comunes >= 2 ? 1 : 0;
}

// casos: [{ id, asegurado, fecha_siniestro, compania_aseguradora }]; carpetas: nombres.
// Devuelve { [id]: { carpetas: [nombre], candidatas: [nombre] } }: carpetas son seguras; candidatas, para confirmar.
export function emparejar(casos, carpetas) {
  const cs = casos.map(c => ({ id: c.id, nombre: fichas(c.asegurado), compania: fichas(c.compania_aseguradora), fecha: String(c.fecha_siniestro || "").slice(0, 10) || null }));
  const ks = carpetas.map(n => ({ ...leerNombreCarpeta(n), original: n }));
  const pares = cs.map(c => ks.map(k => puntaje(c, k)));

  // Si una carpeta calza igual de bien con dos casos, desempata la compañía; si no alcanza, no es segura para ninguno
  const duenio = ks.map((k, j) => {
    const mejor = Math.max(0, ...cs.map((_, i) => pares[i][j]));
    if (mejor < 2) return -1;
    let aptos = cs.map((_, i) => i).filter(i => pares[i][j] === mejor);
    if (aptos.length > 1) aptos = aptos.filter(i => cs[i].compania.some(x => k.compania.includes(x)));
    return aptos.length === 1 ? aptos[0] : -1;
  });

  return Object.fromEntries(cs.map((c, i) => {
    const propias = p => ks.filter((_, j) => duenio[j] === i && pares[i][j] === p).map(k => k.original);
    let seguras = propias(3);
    if (!seguras.length) {
      // Sin fecha para comparar: solo si es la única carpeta con ese nombre
      const conNombre = ks.filter((_, j) => pares[i][j] >= 1).length;
      const porNombre = propias(2);
      seguras = porNombre.length === 1 && conNombre === 1 ? porNombre : [];
    }
    const candidatas = seguras.length ? [] : ks.map((k, j) => [k.original, pares[i][j], duenio[j]]).filter(([, p, d]) => p > 0 && (d === -1 || d === i)).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([n]) => n);
    return [c.id, { carpetas: seguras, candidatas }];
  }));
}
