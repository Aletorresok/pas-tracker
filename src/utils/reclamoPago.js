// Pago vencido (Hoy → Para hacer): el WhatsApp para preguntarle al cliente si cobró y el mail para reclamarle el pago
// a la compañía. La app solo los deja escritos: los manda siempre el abogado.
import { useEffect, useState } from "react";
import { supabase } from "../supabase.js";
import { fmtDate, fmtMoney, fechaLocalISO, nombrePropio, primerNombre } from "./formatters.js";
import { indemnizacionPagada, honorariosCobrados, tieneHonorarios } from "./metricas.js";
import { fechaPagoEstimada } from "./vistaCliente.js";
import { FIRMA, TELEFONO_ESTUDIO } from "./mensajes.js";
import { CAMBIO_CONTACTO } from "./ofertas.js";
import { fichaDe } from "./companias.js";

const num = v => Number(v) || 0;

// Llegó (hoy) o pasó la fecha de pago y la indemnización sigue sin marcarse como pagada
export function pagoVencido(caso, hoy = fechaLocalISO()) {
  if (caso?.estado !== "esperando_pago" || indemnizacionPagada(caso)) return false;
  const fecha = fechaPagoEstimada(caso);
  return Boolean(fecha) && fecha <= hoy;
}

// El cliente ya cobró y faltan solo los honorarios, que están facturados (y no quedan a futuro según la fecha de pago)
export function honorariosVencidos(caso, hoy = fechaLocalISO()) {
  if (!caso || caso.estado === "desistido" || !indemnizacionPagada(caso) || honorariosCobrados(caso)) return false;
  const fecha = fechaPagoEstimada(caso);
  return tieneHonorarios(caso) && Boolean(caso.fecha_factura) && (!fecha || fecha <= hoy);
}
export const hayPagoQueReclamar = caso => pagoVencido(caso) || honorariosVencidos(caso);

const cuandoEra = (fecha, hoy) => (fecha === hoy ? "para hoy" : `para el ${fmtDate(fecha)}`);

export function textoConsultaPago(caso, hoy = fechaLocalISO()) {
  const cia = caso.compania_aseguradora || "la compañía";
  return `Hola ${primerNombre(caso.asegurado)}, ¿cómo estás? El pago de ${cia} estaba previsto ${cuandoEra(fechaPagoEstimada(caso), hoy)}. ¿Te llegó? Avisame así, si todavía no entró, lo sigo con la compañía.\n\n${FIRMA}`
    .replace("Hola , ", "Hola, ");
}

// Mail a la compañía por lo que falta cobrar: capital y, si no están cobrados, honorarios; o solo honorarios si el cliente ya cobró.
// No cita normas, intereses ni plazos: solo la fecha de pago y los montos cargados en el caso.
export function mailReclamoPago(caso, hoy = fechaLocalISO()) {
  const nombre = nombrePropio(caso.asegurado);
  const soloHonorarios = indemnizacionPagada(caso);
  // El capital es el acordado; "Lo que cobró el asegurado" solo si el acordado no está
  const capital = num(caso.monto_acordado) || num(caso.monto_cobro_asegurado);
  const honorarios = num(caso.monto_cobro_yo);
  const datos = [nombre, caso.patente && `dominio ${caso.patente}`, caso.fecha_siniestro && `ocurrido el ${fmtDate(caso.fecha_siniestro)}`].filter(Boolean).join(", ");
  const siniestro = caso.nro_siniestro ? `siniestro N° ${caso.nro_siniestro}` : "siniestro de referencia";
  const conceptos = [
    !soloHonorarios && `- Capital${capital ? `: ${fmtMoney(capital)}` : ""}`,
    !honorariosCobrados(caso) && `- Honorarios${honorarios ? `: ${fmtMoney(honorarios)}` : ""}${caso.nro_factura ? ` (factura ${caso.nro_factura})` : ""}`,
  ].filter(Boolean);
  return {
    asunto: [soloHonorarios ? "Reclamo de pago de honorarios" : "Reclamo de pago", caso.nro_siniestro && `Siniestro ${caso.nro_siniestro}`, nombre].filter(Boolean).join(" - "),
    cuerpo: [
      "Estimados:",
      "",
      `Les escribo por el ${siniestro}${datos ? ` (${datos})` : ""}. ${soloHonorarios
        ? `El capital ya fue abonado, pero no tengo registro de que se hayan acreditado mis honorarios${caso.fecha_factura ? `, facturados el ${fmtDate(caso.fecha_factura)}` : ""}.`
        : `El pago acordado estaba previsto ${cuandoEra(fechaPagoEstimada(caso), hoy)} y no tengo registro de que se haya acreditado.`}`,
      "",
      "Reclamo el pago de:",
      ...conceptos,
      "",
      `Les pido que lo regularicen y me confirmen la fecha de acreditación. Si ya lo hicieron, envíenme por favor ${soloHonorarios ? "el comprobante" : "los comprobantes"}.`,
      "",
      "Quedo a la espera de su respuesta.",
      "",
      "Saludos,",
      "Alexis Torres Gaveglio",
      `Abogado · ${TELEFONO_ESTUDIO}`,
    ].join("\n"),
  };
}

// Lo que el mail no puede decir porque no está cargado en el caso
export const faltaParaReclamar = caso => [
  !caso.nro_siniestro && "el N° de siniestro",
  !indemnizacionPagada(caso) && !num(caso.monto_acordado) && !num(caso.monto_cobro_asegurado) && "el monto acordado",
  !honorariosCobrados(caso) && !num(caso.monto_cobro_yo) && "tus honorarios",
].filter(Boolean);

// A quién va: quien lleva el siniestro y el contacto de Facturación / pagos. Si no hay ninguno de los dos,
// el mail general de la compañía y, si tampoco está, el de Siniestros.
export function mailsReclamoPago(caso, contactoCaso, directorio) {
  const ficha = directorio && fichaDe(directorio.fichas, caso.compania_aseguradora);
  const contactos = ficha ? directorio.contactos.filter(c => c.compania === ficha.compania && c.mail?.trim()) : [];
  const de = tipo => contactos.filter(c => c.tipo === tipo).map(c => c.mail);
  const opciones = [[contactoCaso?.mail, ...de("facturacion")], [ficha?.mail], de("siniestros")];
  const limpios = opciones.map(l => [...new Set(l.filter(Boolean).map(m => m.trim().toLowerCase()).filter(Boolean))]);
  return limpios.find(l => l.length) || [];
}

// En la compu abre el redactor de Gmail; en el celular, la app de mail. Sin destinatarios, se completa a mano.
export function linkMail({ para = [], asunto, cuerpo }, celular = false) {
  const q = encodeURIComponent;
  return celular
    ? `mailto:${para.map(q).join(",")}?subject=${q(asunto)}&body=${q(cuerpo.replace(/\n/g, "\r\n"))}`
    : `https://mail.google.com/mail/?view=cm&fs=1&to=${q(para.join(","))}&su=${q(asunto)}&body=${q(cuerpo)}`;
}

// Contacto cargado en cada caso ("Quién lleva este siniestro"): { casoId: { mail, … } }. null mientras carga.
export function useContactosDeCasos(ids) {
  const clave = ids.join(",");
  const [contactos, setContactos] = useState(null);
  useEffect(() => {
    if (!clave) return;
    let vivo = true;
    const cargar = () => supabase.from("pas_caso_contactos").select("caso_id, mail").in("caso_id", clave.split(","))
      .then(({ data }) => vivo && setContactos(Object.fromEntries((data || []).map(c => [c.caso_id, c]))));
    cargar();
    window.addEventListener(CAMBIO_CONTACTO, cargar);
    return () => { vivo = false; window.removeEventListener(CAMBIO_CONTACTO, cargar); };
  }, [clave]);
  return contactos;
}
