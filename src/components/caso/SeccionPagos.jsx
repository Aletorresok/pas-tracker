import { fmtMoney, fechaLocalISO } from "../../utils/formatters.js";
import { indemnizacionPagada, honorariosCobrados, tieneHonorarios } from "../../utils/metricas.js";
import Icono from "../ui/Icono.jsx";
import { useRef, useState } from "react";
import { registrarPago, abrirComprobanteDePago, ACEPTA } from "../../utils/comprobantes.js";
import { avisoDeCobro } from "../../utils/mensajes.js";

// Comprobante de la transferencia al PAS (SQL 49): lo ve el PAS en su portal. Si un pago cubre varios casos,
// conviene cargarlo desde Clientes → el PAS → "Pagos de comisiones".
function ComprobanteComision({ formData, onChange, Th }) {
  const input = useRef(null);
  const [estado, setEstado] = useState(""); // "" | subiendo | error texto
  const boton = { font: "inherit", fontSize: 12, fontWeight: 600, padding: "5px 10px", borderRadius: "var(--r-sm)", border: `1px solid ${Th.border}`, background: Th.card, color: Th.text, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 };

  const ver = async () => {
    setEstado("");
    if (!(await abrirComprobanteDePago(formData.pago_comision_id))) setEstado("No se pudo abrir el comprobante.");
  };
  const subir = async archivo => {
    if (!archivo) return;
    setEstado("subiendo");
    const fecha = formData.fecha_pago_comision || fechaLocalISO();
    const r = await registrarPago({ pasId: formData.pas_id, fecha, monto: num(formData.monto_comision_pas), archivo, casos: [formData] });
    if (r.casos?.length) { onChange("fecha_pago_comision", fecha); onChange("pago_comision_id", r.pago.id); }
    setEstado(r.error || "");
  };

  return (
    <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, paddingLeft: 30, flexWrap: "wrap" }}>
      {formData.pago_comision_id
        ? <button type="button" onClick={ver} style={boton}><Icono nombre="externo" size={13} /> Ver comprobante</button>
        : <>
            <button type="button" onClick={() => input.current?.click()} disabled={estado === "subiendo"} style={boton}><Icono nombre="adjuntar" size={13} /> {estado === "subiendo" ? "Subiendo…" : "Adjuntar comprobante"}</button>
            <input ref={input} type="file" accept={ACEPTA} hidden onChange={e => { subir(e.target.files?.[0]); e.target.value = ""; }} />
            <span style={{ fontSize: 12, color: Th.muted }}>El PAS lo va a ver en su portal</span>
          </>}
      {estado && estado !== "subiendo" && <span role="alert" style={{ fontSize: 12, color: "var(--bad)" }}>{estado}</span>}
    </div>
  );
}

const num = v => Number(v) || 0;

// Dos pagos independientes: la indemnización al asegurado y mis honorarios. Cada compañía los paga cuando quiere,
// así que se tildan por separado (con su fecha). Cuando están los dos, el caso pasa solo a "Cobrado".
// onCobro({ aviso, cambioEstado }): qué mensaje de cierre ofrecer por el cobro que se tildó; onCobro(null) al destildar.
export default function SeccionPagos({ formData, onChange, onCobro, Th, compacto = false }) {
  const indem = indemnizacionPagada(formData);
  const hon = honorariosCobrados(formData);
  const conHonorarios = tieneHonorarios(formData);

  // Ajusta el estado del caso según lo que quedó pagado
  const acomodarEstado = (indemOk, honOk) => {
    const completo = indemOk && (honOk || !conHonorarios);
    if (completo && formData.estado !== "cobrado") onChange("estado", "cobrado");
    else if (!completo && formData.estado === "cobrado") {
      onChange("estado", "esperando_pago");
      // Al salir de "Cobrado", lo que sigue pagado necesita su fecha propia (los casos viejos no la tienen)
      if (indemOk && !formData.fecha_cobro) onChange("fecha_cobro", fechaLocalISO());
      if (honOk && !formData.fecha_cobro_honorarios) { onChange("fecha_cobro_honorarios", fechaLocalISO()); onChange("estado_honorarios", "COBRADO"); }
    }
  };

  const avisarCobro = (tildado, cambios, completo) =>
    onCobro?.(tildado ? { aviso: avisoDeCobro(formData, { ...formData, ...cambios }), cambioEstado: completo && formData.estado !== "cobrado" } : null);

  const tildarIndemnizacion = () => {
    if (indem) onChange("fecha_cobro", "");
    else onChange("fecha_cobro", fechaLocalISO());
    acomodarEstado(!indem, hon);
    avisarCobro(!indem, { fecha_cobro: fechaLocalISO() }, hon || !conHonorarios);
  };
  const tildarHonorarios = () => {
    if (hon) {
      onChange("fecha_cobro_honorarios", "");
      onChange("estado_honorarios", formData.fecha_factura ? "FACTURADO" : "NO_FACTURADO");
    } else {
      onChange("fecha_cobro_honorarios", fechaLocalISO());
      onChange("estado_honorarios", "COBRADO");
    }
    acomodarEstado(indem, !hon);
    avisarCobro(!hon, { fecha_cobro_honorarios: fechaLocalISO() }, indem);
  };

  const comision = num(formData.monto_comision_pas);
  const conComision = "fecha_pago_comision" in formData && comision > 0;
  const comisionOk = Boolean(formData.fecha_pago_comision);
  const tildarComision = () => {
    onChange("fecha_pago_comision", comisionOk ? "" : fechaLocalISO());
    // Si se destilda, la comisión deja de estar vinculada a su comprobante (el pago queda en la lista del PAS)
    if (comisionOk && formData.pago_comision_id) onChange("pago_comision_id", null);
  };

  const filas = [
    { k: "indem", l: "Indemnización pagada al asegurado", monto: num(formData.monto_cobro_asegurado), ok: indem, fecha: "fecha_cobro", tildar: tildarIndemnizacion },
    ...(conHonorarios || hon ? [{ k: "hon", l: "Mis honorarios cobrados", monto: num(formData.monto_cobro_yo), ok: hon, fecha: "fecha_cobro_honorarios", tildar: tildarHonorarios }] : []),
    ...(conComision ? [{ k: "com", l: "Comisión pagada al PAS", monto: comision, ok: comisionOk, fecha: "fecha_pago_comision", tildar: tildarComision }] : []),
  ];

  const contenido = filas.map((f, i) => (
    <div key={f.k} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: i || compacto ? `1px solid ${Th.border}` : "none", flexWrap: "wrap" }}>
      <button type="button" onClick={f.tildar} aria-pressed={f.ok}
        style={{ display: "inline-flex", alignItems: "center", gap: 10, background: "none", border: "none", padding: 0, cursor: "pointer", font: "inherit", color: Th.text, flex: "1 1 200px", minWidth: 0, textAlign: "left" }}>
        <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: "var(--r-xs)", flex: "none", display: "grid", placeItems: "center", background: f.ok ? "var(--ok)" : "transparent", border: `1.5px solid ${f.ok ? "var(--ok)" : "var(--border2)"}`, color: "#fff" }}>
          {f.ok && <Icono nombre="check" size={12} />}
        </span>
        <span style={{ minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 13, fontWeight: 600 }}>{f.l}</span>
          {f.monto > 0 && <span className="num" style={{ display: "block", fontSize: 12, color: Th.sub }}>{fmtMoney(f.monto)}</span>}
        </span>
      </button>
      {f.ok
        ? <input type="date" value={formData[f.fecha] || ""} onChange={e => onChange(f.fecha, e.target.value)} aria-label={`Fecha: ${f.l}`} style={{ ...Th.input, width: 150, padding: "6px 8px", fontSize: 13 }} />
        : <span style={{ fontSize: 12, color: Th.muted }}>pendiente</span>}
      {f.k === "com" && f.ok && "pago_comision_id" in formData && formData.pas_id && <ComprobanteComision formData={formData} onChange={onChange} Th={Th} />}
    </div>
  ));

  if (compacto) return <div style={{ marginTop: 6 }}>{contenido}</div>;
  return (
    <div style={{ background: Th.card, border: `1px solid ${Th.border}`, borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", padding: 16, marginBottom: 16 }}>
      <div style={{ fontSize: 16, fontWeight: 700, color: Th.text, marginBottom: 4 }}>Pagos</div>
      <div style={{ fontSize: 12, color: Th.sub, marginBottom: 6 }}>Tildá cada uno cuando la compañía lo paga. Con los dos, el caso pasa a "Cobrado". La comisión del PAS, cuando se la pagás.</div>
      {contenido}
    </div>
  );
}
