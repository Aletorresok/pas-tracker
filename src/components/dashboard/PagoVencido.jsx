import { useEsCelular } from "../../hooks/useEsCelular.js";
import { linkWhatsApp } from "../../utils/mensajes.js";
import { abrirCompania } from "../../utils/companiaAbierta.js";
import { enLista } from "../../utils/documentacion.js";
import { textoConsultaPago, mailReclamoPago, mailsReclamoPago, faltaParaReclamar, linkMail } from "../../utils/reclamoPago.js";
import { indemnizacionPagada } from "../../utils/metricas.js";
import Icono from "../ui/Icono.jsx";

// Debajo de la fila de un caso con la fecha de pago cumplida: preguntarle al cliente si cobró y reclamarle a la compañía.
// Si el cliente ya cobró y faltan solo los honorarios, queda un botón: "Reclamar mis honorarios".
// Los dos abren el mensaje escrito (WhatsApp y Gmail); nada se manda solo. Siempre a la vista, también en el celular.
// contactos y directorio: null mientras cargan (no se avisa que falta el mail hasta saberlo).
export default function PagoVencido({ caso, contactos, directorio }) {
  const celular = useEsCelular();
  const clienteCobro = indemnizacionPagada(caso);
  const wa = !clienteCobro && linkWhatsApp(caso.telefono_asegurado, textoConsultaPago(caso));
  const para = mailsReclamoPago(caso, contactos?.[caso.id], directorio);
  const cargado = contactos && directorio && !directorio.error;
  const faltan = faltaParaReclamar(caso);
  const cia = caso.compania_aseguradora;

  return (
    <div className="fila-pago" onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
      <div className="fila-pago-botones">
        {wa && <a className="ft-btn" href={wa} target="_blank" rel="noreferrer"><span style={{ display: "flex", color: "var(--wa)" }}><Icono nombre="mensaje" size={16} /></span>Preguntarle al cliente</a>}
        <a className="ft-btn" href={linkMail({ para, ...mailReclamoPago(caso) }, celular)} {...(celular ? {} : { target: "_blank", rel: "noreferrer" })}
          title={para.length ? `Mail a ${para.join(", ")}` : undefined}><Icono nombre="sobre" size={16} />{clienteCobro ? "Reclamar mis honorarios" : "Reclamar el pago"}</a>
      </div>
      {!wa && !clienteCobro && <span>Falta el teléfono del cliente para preguntarle.</span>}
      {cargado && !para.length && (
        <span>El mail se abre sin destinatario: {cia ? <>no hay ninguno cargado de {cia}. <button type="button" className="link-sutil" style={{ padding: 0 }} onClick={() => abrirCompania(cia)}>Cargarlo</button></> : "el caso no tiene compañía."}</span>
      )}
      {faltan.length > 0 && <span>El mail sale sin {enLista(faltan)}: no {faltan.length === 1 ? "está cargado" : "están cargados"} en el caso.</span>}
    </div>
  );
}
