// Demostración del portal de productores (/portal/demo): casos inventados, sin login y sin tocar la base.
// Las fechas se arman relativas a hoy, así la demo siempre se ve al día. Sin comisión (no se ofrece a PAS nuevos).
import { fechaEnDias } from "../../utils/formatters.js";

export const PAS_DEMO = { nombre: "Productor de ejemplo" };
export const TEXTO_ACCESO = "Hola Alexis, vi la demostración del portal de productores y quiero mi acceso.";

const mov = (dias, texto) => ({ texto, fecha: fechaEnDias(dias), ts: Date.parse(fechaEnDias(dias)) + 12 * 3600e3 });

// ── Lo que prueba el PAS en la demostración ──
// Queda solo en esta pestaña del navegador (se borra al cerrarla): los casos que deriva y los nombres de los archivos
// que adjunta, nunca su contenido. No se manda nada a la base ni por mail.
const PRUEBAS = "portal-demo";
const SIN_PRUEBAS = { casos: [], adjuntos: {} };
export const leerPruebas = () => { try { return { ...SIN_PRUEBAS, ...JSON.parse(sessionStorage.getItem(PRUEBAS) || "{}") }; } catch { return SIN_PRUEBAS; } };
export const guardarPruebas = p => { try { sessionStorage.setItem(PRUEBAS, JSON.stringify(p)); } catch { /* sin almacenamiento */ } };
export const borrarPruebas = () => { try { sessionStorage.removeItem(PRUEBAS); } catch { /* sin almacenamiento */ } };

// Un archivo adjuntado en la demo, con la misma forma que devuelve adjuntosDelCaso
export const adjuntoDemo = (nombre, creado = fechaEnDias(0)) => ({ ruta: `demo-${nombre}-${Math.random().toString(36).slice(2)}`, nombre, creado });

// Para completar el formulario con un toque, sin escribir datos de nadie
export const datosDeEjemplo = () => ({ asegurado: "Acosta Julieta", telefono: "11 5555-0107", patente: "AG482LM", dni: "30111222", fecha_siniestro: fechaEnDias(-3), compania: "Sancor" });
const archivoDeEjemplo = (nombre, kb, type = "application/pdf") => new File([new Uint8Array(kb * 1024)], nombre, { type });
// Al derivar, lo que se le pide al productor; en un caso ya derivado, lo que le puede pasar después su cliente
export const archivosDeEjemplo = () => [archivoDeEjemplo("Denuncia.pdf", 240), archivoDeEjemplo("Certificado de cobertura.pdf", 180)];
export const adjuntosDeEjemplo = () => [archivoDeEjemplo("Fotos de los daños.jpg", 420, "image/jpeg"), archivoDeEjemplo("Presupuesto del taller.pdf", 150)];

export function casosDemo() {
  return [
    {
      id: "demo-1", asegurado: "Romero Lucía", patente: "AE512KD", compania_aseguradora: "Sancor",
      estado: "doc_pendiente", fecha_derivacion: fechaEnDias(-1), fecha_ultimo_movimiento: fechaEnDias(-1),
      telefono_asegurado: "1155550101", adjuntos: [adjuntoDemo("Denuncia.pdf", fechaEnDias(-1))],
      mensaje_cliente: "Recibimos tu caso. Te escribimos por WhatsApp para pedirte la cédula verde y las fotos del auto.",
      movimientos: [mov(-1, "Caso recibido. Se le pidió la documentación al asegurado.")],
    },
    {
      id: "demo-2", asegurado: "Fernández Martín", patente: "AC318PL", compania_aseguradora: "Federación Patronal",
      estado: "reclamado", fecha_derivacion: fechaEnDias(-30), fecha_inicio_reclamo: fechaEnDias(-24), fecha_reclamo: fechaEnDias(-22),
      fecha_ultimo_movimiento: fechaEnDias(-3), dni_asegurado: "30512487", telefono_asegurado: "1155550102",
      adjuntos: [adjuntoDemo("Denuncia.pdf", fechaEnDias(-30)), adjuntoDemo("Certificado de cobertura.pdf", fechaEnDias(-30))],
      mensaje_cliente: "El reclamo está presentado. La compañía pidió el presupuesto del taller y ya se lo mandamos.",
      movimientos: [
        mov(-3, "La compañía pidió el presupuesto del taller: enviado."),
        mov(-22, "Pasó de Iniciado a Reclamado"),
        mov(-24, "Se presentó el reclamo con fotos, denuncia y presupuesto."),
      ],
    },
    {
      id: "demo-3", asegurado: "Suárez Carolina", patente: "AD904MN", compania_aseguradora: "La Segunda",
      estado: "con_ofrecimiento", fecha_derivacion: fechaEnDias(-58), fecha_inicio_reclamo: fechaEnDias(-50), fecha_reclamo: fechaEnDias(-48),
      fecha_ofrecimiento: fechaEnDias(-2), monto_ofrecimiento: 1850000, fecha_ultimo_movimiento: fechaEnDias(-2),
      dni_asegurado: "28441903", telefono_asegurado: "1155550103",
      mensaje_cliente: "La compañía ofreció $1.850.000. Lo estamos analizando para mejorarlo; te aviso esta semana.",
      movimientos: [
        mov(-2, "Pasó de Reclamado a Con ofrecimiento"),
        mov(-20, "Se reiteró el reclamo y se pidió respuesta."),
        mov(-48, "Pasó de Iniciado a Reclamado"),
      ],
    },
    {
      id: "demo-4", asegurado: "Gómez Pablo", patente: "AB276RT", compania_aseguradora: "San Cristóbal",
      estado: "en_mediacion", fecha_derivacion: fechaEnDias(-110), fecha_inicio_reclamo: fechaEnDias(-100), fecha_reclamo: fechaEnDias(-98),
      fecha_ofrecimiento: fechaEnDias(-60), monto_ofrecimiento: 900000, fecha_ultimo_movimiento: fechaEnDias(-5),
      dni_asegurado: "33120566", telefono_asegurado: "1155550104",
      mensaje_cliente: "La compañía ofreció poco, así que vamos a mediación. Te pasamos la fecha y el link de la audiencia.",
      movimientos: [
        mov(-5, "Se agendó la audiencia de mediación."),
        mov(-30, "Pasó de Con ofrecimiento a En mediación"),
        mov(-60, "Pasó de Reclamado a Con ofrecimiento"),
      ],
    },
    {
      id: "demo-5", asegurado: "Díaz Valeria", patente: "AF155GH", compania_aseguradora: "Mercantil Andina",
      estado: "esperando_pago", fecha_derivacion: fechaEnDias(-90), fecha_inicio_reclamo: fechaEnDias(-84), fecha_reclamo: fechaEnDias(-82),
      fecha_ofrecimiento: fechaEnDias(-30), monto_ofrecimiento: 2300000, monto_acordado: 2300000,
      fecha_aceptacion: fechaEnDias(-12), fecha_firma: fechaEnDias(-10), plazo_pago: 30, fecha_ultimo_movimiento: fechaEnDias(-10),
      dni_asegurado: "35882014", telefono_asegurado: "1155550105",
      mensaje_cliente: "Firmaste el acuerdo por $2.300.000. La compañía tiene 30 días para pagar; te avisamos apenas se acredite.",
      movimientos: [
        mov(-10, "Pasó de Con ofrecimiento a Esperando pago"),
        mov(-12, "Se aceptó el ofrecimiento de $2.300.000."),
      ],
    },
    {
      id: "demo-6", asegurado: "Benítez Raúl", patente: "AA730BC", compania_aseguradora: "Rivadavia",
      estado: "cobrado", fecha_derivacion: fechaEnDias(-140), fecha_inicio_reclamo: fechaEnDias(-132), fecha_ofrecimiento: fechaEnDias(-70),
      monto_ofrecimiento: 1400000, monto_acordado: 1400000, monto_cobro_asegurado: 1400000,
      fecha_cobro: fechaEnDias(-15), fecha_ultimo_movimiento: fechaEnDias(-15),
      mensaje_cliente: "¡Listo! La compañía pagó $1.400.000.",
      movimientos: [mov(-15, "Pasó de Esperando pago a Cobrado")],
    },
  ];
}

// Próxima mediación del caso 4
export function eventosDemo() {
  const d = new Date(`${fechaEnDias(6)}T10:00:00-03:00`);
  return { "demo-4": { caso_id: "demo-4", tipo: "mediacion", inicio: d.toISOString() } };
}

// "Plazos por compañía" del portal: días hasta el ofrecimiento, hasta el cobro y % cobrado sobre lo reclamado
export function plazosDemo() {
  // Números inventados y moderados: ~1 mes hasta el ofrecimiento, ~2 meses hasta el cobro, ~90% de lo reclamado
  const filas = [];
  [["Sancor", [25, 30, 34]], ["Federación Patronal", [20, 24, 28]], ["La Segunda", [30, 35, 40]], ["Rivadavia", [32, 38]], ["Mercantil Andina", [26, 31]]]
    .forEach(([cia, dias]) => dias.forEach((d, i) => filas.push({
      compania_aseguradora: cia, estado: "cobrado",
      fecha_inicio_reclamo: fechaEnDias(-d - 40), fecha_ofrecimiento: fechaEnDias(-40),
      monto_reclamado: 2000000, monto_ofrecimiento: 1700000 + i * 100000, monto_cobro_asegurado: 1750000 + i * 100000,
      // Ejemplos de instancia y pagos: el tercer caso se arregló en mediación; Rivadavia pagó una vez 3 días tarde
      instancia_ofrecimiento: i === 2 ? "mediacion" : "administrativa",
      fecha_aceptacion: fechaEnDias(-35), plazo_pago: 30,
      fecha_cobro: fechaEnDias(cia === "Rivadavia" && i === 0 ? -2 : -10),
    })));
  // Un reclamo que todavía espera el ofrecimiento (cuenta en "Días hasta ofrecimiento")
  filas.push({ compania_aseguradora: "Sancor", estado: "reclamado", fecha_inicio_reclamo: fechaEnDias(-18), monto_reclamado: 1800000 });
  return filas;
}

// Estadísticas reales del estudio para la demo (plazos_publicos, SQL 47/48: medianas por compañía con 3 casos o más).
// El cuadro de compañías trabaja con casos, así que cada compañía se arma con 3 filas iguales que dan esos mismos
// números (días hasta la oferta y el cobro, % cobrado y % ofrecido por instancia). Sin datos, devuelve [].
export function filasDesdePlazos(plazos = []) {
  const filas = [];
  const base = 1000000;
  const desde = -400; // fecha de inicio del reclamo de referencia (días desde hoy)
  plazos.forEach(p => {
    const dias = p.dias_oferta != null || p.dias_cobro != null;
    for (let i = 0; i < 3; i++) {
      if (dias || p.pct_cobrado != null || p.pct_ofrecido_adm != null) filas.push({
        compania_aseguradora: p.compania, estado: "cobrado", monto_reclamado: base,
        ...(dias ? { fecha_inicio_reclamo: fechaEnDias(desde) } : {}),
        ...(p.dias_oferta != null ? { fecha_ofrecimiento: fechaEnDias(desde + Number(p.dias_oferta)) } : {}),
        ...(p.dias_cobro != null ? { fecha_cobro: fechaEnDias(desde + Number(p.dias_cobro)) } : {}),
        ...(p.pct_cobrado != null ? { monto_cobro_asegurado: base * Number(p.pct_cobrado) / 100 } : {}),
        ...(p.pct_ofrecido_adm != null ? { monto_ofrecimiento: base * Number(p.pct_ofrecido_adm) / 100, instancia_ofrecimiento: "administrativa" } : {}),
      });
      // Lo ofrecido en mediación va en filas aparte, para no mezclarlo con lo de la instancia administrativa
      if (p.pct_ofrecido_med != null) filas.push({ compania_aseguradora: p.compania, estado: "cobrado", monto_reclamado: base,
        monto_ofrecimiento: base * Number(p.pct_ofrecido_med) / 100, instancia_ofrecimiento: "mediacion" });
    }
  });
  return filas;
}
