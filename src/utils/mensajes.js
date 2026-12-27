// Plantillas de WhatsApp para el cliente y el PAS, completadas con los datos del caso.
import { fmtMoney, fmtDate, primerNombre } from "./formatters.js";
import { requeridosDe, pedidoTipo, etiquetaTipo, enLista } from "./documentacion.js";
import { indemnizacionPagada, honorariosCobrados, comisionPagada } from "./metricas.js";

export const FIRMA = "Dr. Alexis Torres Gaveglio";
// WhatsApp del estudio: adonde escriben los PAS con "Consultar al estudio"
export const TELEFONO_ESTUDIO = "11 3313-3259";

// Número para wa.me en formato argentino de celular: 54 9 + característica + número.
// Acepta "11 3313-3259", "011 15 3313 3259", "+54 9 11 3313 3259", etc. Devuelve "" si no hay número.
export function telefonoWa(tel) {
  let d = String(tel || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("9")) d = "9" + d;
  // "11 15 xxxx xxxx" → sin el 15 (solo en el caso típico de 10 dígitos + 15)
  const sin9 = d.slice(1);
  if (sin9.length === 12 && /^\d{2,4}15/.test(sin9)) {
    const m = sin9.match(/^(\d{2,4})15(\d{6,8})$/);
    if (m && (m[1] + m[2]).length === 10) d = "9" + m[1] + m[2];
  }
  return "54" + d;
}

export const linkWhatsApp = (tel, texto) => {
  const n = telefonoWa(tel);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(texto)}` : null;
};

export const linkVistaCliente = (patente) =>
  `${window.location.origin}/?vista=cliente&patente=${encodeURIComponent(String(patente || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase())}`;

// El cliente entra a su vista con la patente y los últimos 3 números del DNI: sin los dos, el link no le sirve
export const clientePuedeEntrar = c => Boolean(c.patente) && String(c.dni_asegurado || "").replace(/\D/g, "").length >= 3;

// Qué se le pide al cliente. tipos: lo que falta según la carpeta del caso; sin eso, todo lo que le toca mandar.
// La denuncia y el certificado de cobertura se le piden al PAS (plantilla "Pedir documentación" al PAS).
function pedidoCliente(c, tipos) {
  const lista = tipos?.length ? tipos : requeridosDe(c).filter(d => d.a === "cliente").map(d => d.tipo);
  return [
    `Para avanzar con el reclamo necesitamos: ${enLista(lista.map(pedidoTipo))}.`,
    lista.includes("ESCRITO") && "El escrito te lo paso yo: imprimilo, firmalo con aclaración y DNI, y mandame una foto clara.",
    lista.includes("CBU") && "La constancia de CBU la emite tu banco y tiene que estar a nombre del titular del vehículo (no sirve la de una billetera virtual).",
  ].filter(Boolean).join(" ");
}
const comoMandarDocs = c => clientePuedeEntrar(c)
  ? `Podés subir todo directo acá, sacando las fotos con el celular: ${linkVistaCliente(c.patente)} (entrás con la patente ${c.patente} y los últimos 3 números de tu DNI). Ahí también vas a ver cómo avanza tu reclamo.`
  : "Podés mandarme todo por acá.";

// Los asegurados se cargan como "APELLIDO NOMBRE": el saludo usa la segunda palabra
const nombreCliente = (c) => primerNombre(c.asegurado || "");
const primerNombreProductor = (n) => `${primerNombre(n)}, tu productor de seguros,`;
const cia = (c) => c.compania_aseguradora || "la compañía";
// "14/12"; si no es de este año, con el año ("14/12/25")
const diaMes = (iso) => fmtDate(iso).slice(0, String(iso).startsWith(String(new Date().getFullYear())) ? 5 : undefined);
const monto = (v) => (Number(v) > 0 ? fmtMoney(Number(v)) : "");

// Plantillas para el cliente. `cuerpo` es lo que puede quedar como "Mensaje del estudio" en el portal.
export const PLANTILLAS_CLIENTE = [
  {
    k: "primer_contacto", l: "Primer contacto",
    cuerpo: (c) => `Recibimos tu caso y nos vamos a encargar del reclamo ante ${cia(c)}.`,
    // Solo se presenta y busca la llamada: los documentos se piden después, con "Pedir documentación".
    // Si falta el productor, la fecha o la compañía, la frase se arma sin ese dato.
    texto: (c, x) => `Hola, ¿cómo estás? Soy Alexis Torres Gaveglio, abogado. ${x.pasNombre ? `${primerNombreProductor(x.pasNombre)} me pasó tu caso` : "Me pasaron tu caso"} por el siniestro${c.fecha_siniestro ? ` del ${diaMes(c.fecha_siniestro)}` : ""} y me voy a encargar del reclamo${c.compania_aseguradora ? ` ante ${c.compania_aseguradora}` : ""}.\n\nMe gustaría que agendemos una llamada para que me cuentes cómo fue el siniestro y explicarte cómo sigue el reclamo. ¿Te queda bien que hablemos hoy? Si no, decime qué día y horario te viene mejor.`,
  },
  {
    k: "documentacion", l: "Pedir documentación",
    cuerpo: (c, x) => `${pedidoCliente(c, x?.faltanCliente)} ${comoMandarDocs(c)}`,
  },
  {
    k: "reclamo", l: "Reclamo presentado",
    cuerpo: (c) => `Ya presentamos el reclamo ante ${cia(c)}. Ahora esperamos su respuesta; te avisamos apenas haya novedades.`,
  },
  {
    k: "ofrecimiento", l: "Llegó un ofrecimiento",
    cuerpo: (c) => `${cia(c)} ofreció ${monto(c.monto_ofrecimiento) || "un monto"} por tu reclamo. Lo estamos analizando para conseguir el mejor monto posible; te llamo para charlarlo.`,
  },
  {
    k: "acuerdo", l: "Acuerdo firmado",
    cuerpo: (c) => `Cerramos el acuerdo con ${cia(c)}. El pago está previsto ${c.fecha_pago ? `para el ${fmtDate(c.fecha_pago)}` : "para los próximos días"}; te avisamos cuando se acredite.`,
  },
  {
    k: "cobrado", l: "Pago acreditado", // cierre: el cliente cobra directo en su cuenta, no hay nada que liquidarle
    cuerpo: (c) => `Me alegro de que ya hayas cobrado el reclamo ante ${cia(c)}. Espero que te haya servido. Cualquier cosa que surja, quedo a tu disposición.`,
  },
  {
    k: "seguimiento", l: "Link para seguir el caso",
    cuerpo: (c) => `Podés ver cómo va tu reclamo cuando quieras en ${linkVistaCliente(c.patente)} (con tu patente y los últimos 3 números de tu DNI).`,
  },
];

// Qué contar según el estado, para el PAS
const NOVEDAD_POR_ESTADO = {
  doc_pendiente: "estamos juntando la documentación con el asegurado.",
  iniciado: (c) => `ya presentamos el reclamo ante ${cia(c)}.`,
  reclamado: (c) => `ya presentamos el reclamo ante ${cia(c)} y esperamos respuesta.`,
  con_ofrecimiento: (c) => `${cia(c)} ofreció ${monto(c.monto_ofrecimiento) || "un monto"}; lo estamos negociando.`,
  en_mediacion: "está en mediación.",
  en_juicio: "iniciamos la demanda judicial.",
  esperando_pago: (c) => `hay acuerdo y esperamos el pago${c.fecha_pago ? ` (previsto para el ${fmtDate(c.fecha_pago)})` : ""}.`,
  cobrado: (c) => `¡se cobró!${monto(c.monto_comision_pas) ? ` Tu comisión es de ${monto(c.monto_comision_pas)}.` : ""}`,
  desistido: "lo cerramos sin reclamo.",
};

// Comisión del PAS en este caso. A un PAS que no tiene no se le menciona nunca: de acá dependen todos los textos que la nombran.
const conComision = c => Number(c.monto_comision_pas) > 0 && c.estado !== "desistido";
const clienteCobro = c => indemnizacionPagada(c) && c.estado !== "desistido";
const deQuien = c => `${c.asegurado || "tu asegurado"}${c.patente ? ` (${c.patente})` : ""}`;

// `si`: la plantilla se ofrece solo cuando corresponde (sin `si`, siempre)
export const PLANTILLAS_PAS = [
  {
    k: "documentacion", l: "Pedir documentación",
    texto: (c, x) => {
      const faltan = x.faltanPas?.length ? x.faltanPas : ["DENUNCIA", "CERTIFICADO"];
      return `Hola ${primerNombre(x.pasNombre)}, ¿cómo estás? Para presentar el reclamo de ${c.asegurado || "tu asegurado"}${c.patente ? ` (${c.patente})` : ""} me falta ${enLista(faltan.map(t => (t === "DENUNCIA" ? "la denuncia del siniestro" : `el ${etiquetaTipo(t)}`)))}. ¿Me ${faltan.length === 1 ? (faltan[0] === "DENUNCIA" ? "la" : "lo") : "los"} pasás por acá? ¡Gracias!`;
    },
  },
  {
    k: "tomado", l: "Ya tomé el caso",
    texto: (c, x) => `Hola ${primerNombre(x.pasNombre)}, ¿cómo estás? Ya tomé el caso de ${c.asegurado || "tu asegurado"}${c.patente ? ` (${c.patente})` : ""}. Me contacto con el asegurado y te voy contando. ¡Gracias por la confianza!`,
  },
  {
    k: "novedad", l: "Novedad del caso",
    texto: (c, x) => {
      const n = NOVEDAD_POR_ESTADO[c.estado];
      const txt = typeof n === "function" ? n(c) : n || "seguimos trabajando.";
      return `Hola ${primerNombre(x.pasNombre)}, te cuento cómo va el caso de ${c.asegurado || "tu asegurado"}: ${txt}`;
    },
  },
  {
    k: "cobro_cliente", l: "Cobró el cliente", si: clienteCobro,
    texto: (c, x) => `Hola ${primerNombre(x.pasNombre)}, ¿cómo estás? Te cuento que ${cia(c)} ya le pagó a ${deQuien(c)}.${conComision(c) && !honorariosCobrados(c) ? " Cuando cobre yo, te paso tu comisión." : ""} ¡Gracias por la confianza!`,
  },
  {
    k: "comision", l: "Transferencia de la comisión", si: c => conComision(c) && honorariosCobrados(c),
    texto: (c, x) => `Hola ${primerNombre(x.pasNombre)}, ¿cómo estás? Ya cobré el caso de ${deQuien(c)}. ${comisionPagada(c) ? "Te transferí" : "Te estoy transfiriendo"} tu comisión: ${monto(c.monto_comision_pas)}. ¡Gracias por la confianza!`,
  },
  {
    k: "pedir_cbu", l: "Pedirle el CBU", si: c => conComision(c) && honorariosCobrados(c) && !comisionPagada(c),
    texto: (c, x) => `Hola ${primerNombre(x.pasNombre)}, ¿cómo estás? Ya cobré el caso de ${deQuien(c)}. ¿Me pasás tu CBU o alias así te transfiero tu comisión de ${monto(c.monto_comision_pas)}? ¡Gracias por la confianza!`,
  },
];
export const plantillasPas = c => PLANTILLAS_PAS.filter(p => !p.si || p.si(c));

// Plantilla sugerida para el PAS: la transferencia si le debés la comisión, el cierre si ya cobró el cliente o cómo va el caso
export function plantillaSugeridaPas(c) {
  if (conComision(c) && honorariosCobrados(c) && !comisionPagada(c)) return "comision";
  return clienteCobro(c) ? "cobro_cliente" : "novedad";
}

// Qué aviso ofrecer cuando se anota un cobro: { para, plantilla } o null.
// Cobró el cliente → su mensaje de cierre y, con un toque más, al PAS. Cobraste vos → al PAS, solo si tiene comisión.
export function avisoDeCobro(antes, despues) {
  if (!indemnizacionPagada(antes) && indemnizacionPagada(despues)) return { para: "cliente", plantilla: "cobrado" };
  if (!honorariosCobrados(antes) && honorariosCobrados(despues) && conComision(despues) && !comisionPagada(despues)) return { para: "pas", plantilla: "comision" };
  return null;
}

// Plantilla sugerida según el estado del caso
export function plantillaSugerida(c) {
  if (clienteCobro(c)) return "cobrado"; // también si faltan tus honorarios y el caso sigue en Esperando pago
  switch (c.estado) {
    case "doc_pendiente": return c.fecha_contacto_asegurado ? "documentacion" : "primer_contacto";
    case "iniciado": return c.fecha_contacto_asegurado ? "documentacion" : "primer_contacto";
    case "reclamado": return "reclamo";
    case "con_ofrecimiento": return "ofrecimiento";
    case "esperando_pago": return "acuerdo";
    case "cobrado": return "cobrado";
    default: return "seguimiento";
  }
}

// Texto completo de una plantilla para el cliente (saludo + cuerpo + firma)
export function textoCliente(p, c, x = {}) {
  if (p.texto) return p.texto(c, x);
  return `Hola ${nombreCliente(c)}, ¿cómo estás? ${p.cuerpo(c, x)}\n\n${FIRMA}`;
}

// ── Mail de presentación para PAS sin teléfono ──────────────────────────────
// Se manda a mano desde tu Gmail, de a poco, para que la cuenta no quede marcada como spam.
export const MAILS_POR_DIA = 30;
export const RESULTADO_MAIL = "mail_enviado";
export const esMailEnviado = entrada => (entrada?.resultados || []).includes(RESULTADO_MAIL);

export const MAIL_PRESENTACION = {
  asunto: "Reclamos de tus asegurados contra terceros",
  cuerpo: nombre => [
    `Hola ${nombre || ""}, ¿cómo estás? Soy Alexis Torres Gaveglio, abogado.`.replace("Hola , ", "Hola, "),
    "",
    "Trabajo junto a productores de seguros llevando los reclamos de sus asegurados contra terceros. Te hago una consulta rápida: cuando a un cliente tuyo lo chocan, ¿el reclamo lo hace por su cuenta o se lo derivás a alguien?",
    "",
    "Si me lo derivás, me ocupo del reclamo de principio a fin. Además tenés acceso a un portal web donde ves cómo avanza cada caso; si querés más detalle, me escribís.",
    "",
    "Si te interesa, respondeme este mail y te cuento cómo funciona.",
    "",
    "Saludos,",
    "Alexis Torres Gaveglio",
    "Abogado · 11 3313-3259",
    "",
    "Si preferís que no te escriba más, respondé \"baja\" y no te vuelvo a escribir.",
  ].join("\n"),
};

// En la compu abre el redactor de Gmail; en el celular, la app de mail (mailto)
export function linkMailPresentacion(mail, nombrePas, celular = false) {
  if (!mail) return "";
  const asunto = MAIL_PRESENTACION.asunto;
  const cuerpo = MAIL_PRESENTACION.cuerpo(primerNombre(nombrePas));
  return celular
    ? `mailto:${encodeURIComponent(mail)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`
    : `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(mail)}&su=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}

// ── PAS interesados: un solo recordatorio a los 30 días ─────────────────────
// "Interesado" = dijo que te va a tener en cuenta. Si a los 30 días no derivó, la app propone UN recordatorio útil
// (no "¿tenés algún caso?") y después no vuelve a insistir. Se guarda como resultado del contacto, igual que el mail.
export const RESULTADO_INTERESADO = "interesado";
export const RESULTADO_RECORDATORIO = "recordatorio_interesado";
export const DIAS_RECORDATORIO = 30;
const tiene = (e, r) => (e?.resultados || []).includes(r);

// { desde, dias } si toca mandarle el recordatorio (el último "interesado" tiene 30 días o más y no se mandó después)
export function recordatorioPendiente(entradas, hoy = new Date()) {
  const lista = entradas || [];
  let i = lista.length - 1;
  while (i >= 0 && !tiene(lista[i], RESULTADO_INTERESADO)) {
    if (tiene(lista[i], RESULTADO_RECORDATORIO)) return null;
    i--;
  }
  if (i < 0) return null;
  const desde = String(lista[i].fecha || "").slice(0, 10);
  const dias = Math.floor((hoy - new Date(`${desde}T12:00:00`)) / 86400000);
  return dias >= DIAS_RECORDATORIO ? { desde, dias } : null;
}
export const fueInteresado = entradas => (entradas || []).some(e => tiene(e, RESULTADO_INTERESADO));
export const recibioRecordatorio = entradas => (entradas || []).some(e => tiene(e, RESULTADO_RECORDATORIO));

export const textoRecordatorio = nombrePas => [
  `Hola ${primerNombre(nombrePas) || ""}, ¿cómo va? Soy Alexis Torres Gaveglio, hablamos hace un mes por los reclamos a terceros.`.replace("Hola , ", "Hola, "),
  "Te escribo solo para dejarte esto a mano: si a algún cliente tuyo lo chocan y no tuvo la culpa, pasame sus datos por acá y me encargo de todo el reclamo. El cliente no adelanta nada y vos seguís el caso desde el portal o me escribís cuando quieras.",
  "No te vuelvo a escribir por esto; cuando lo necesites, acá estoy.",
].join("\n\n");
