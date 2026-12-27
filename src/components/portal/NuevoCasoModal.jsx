import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../supabase.js";
import { subirArchivosYNotificar } from "../../utils/portalStorageUtils.js";
import { listaCompanias } from "../../utils/companias.js";
import { nuevoId } from "../../utils/comprobantes.js";
import { linkWhatsApp, linkVistaCliente, clientePuedeEntrar, FIRMA } from "../../utils/mensajes.js";
import { primerNombre, fechaLocalISO, nombrePropio, normalizarPatente } from "../../utils/formatters.js";
import { estadoInfo } from "../../constants.js";
import { leerDocumentos, datosLeidos, companiaDesde } from "../../utils/denunciaPortal.js";
import SelectorArchivos from "./SelectorArchivos.jsx";
import DatosLeidos from "./DatosLeidos.jsx";
import { MensajeDemo } from "./PortalCasoCard.jsx";
import { adjuntoDemo, archivosDeEjemplo, datosDeEjemplo } from "./demoPortal.js";
import Boton from "../ui/Boton.jsx";
import Icono from "../ui/Icono.jsx";

const VACIO = { asegurado: "", telefono: "", patente: "", dni: "", fecha_siniestro: "", compania: "", mismo: null, asegurado_poliza: "" };
// mismo: ¿el titular del vehículo es el asegurado de la póliza? (null = sin contestar). El caso lleva siempre el nombre del titular.
const BORRADOR = "draft_nuevo_caso";
const leerBorrador = () => { try { return { ...VACIO, ...JSON.parse(sessionStorage.getItem(BORRADOR) || "{}") }; } catch { return VACIO; } };
const guardarBorrador = v => { try { sessionStorage.setItem(BORRADOR, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const borrarBorrador = () => { try { sessionStorage.removeItem(BORRADOR); sessionStorage.removeItem("draft_otra_compania"); } catch { /* sin almacenamiento */ } };
const soloPatente = normalizarPatente;

const etiqueta = { display: "block", fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 6 };
const opcional = { fontWeight: 500, color: "var(--muted)" };
const obligatorio = <span aria-hidden="true" style={{ color: "var(--bad)" }}> *</span>;
const campo = { width: "100%", boxSizing: "border-box", background: "var(--card)", border: "1px solid var(--border2)", borderRadius: "var(--r-sm)", padding: "10px 12px", color: "var(--text)", font: "inherit", fontSize: 15, outline: "none" };
const ayuda = { display: "block", fontSize: 12, color: "var(--muted)", marginTop: 4, lineHeight: 1.4 };

// Derivar un caso desde el portal: la documentación, el titular, el asegurado y la compañía del tercero.
// Si la denuncia es un PDF que se sabe leer, completa los datos; el productor los revisa antes de mandar.
// demo: el caso se agrega a la lista de la demostración, sin guardar nada en la base ni mandar mails.
// Al terminar muestra la confirmación y ofrece pasarle al cliente el link de seguimiento.
export default function NuevoCasoModal({ pasId, pasNombre, onClose, onCasoCreado, casos = [], companias = [], demo = false, onVerCaso }) {
  const [form, setForm] = useState(() => (demo ? VACIO : leerBorrador()));
  const [archivos, setArchivos] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(null); // { caso, fallidos }

  useEffect(() => { if (!listo && !demo) guardarBorrador(form); }, [form, listo, demo]);
  // Esc cierra (si no está enviando)
  useEffect(() => {
    const tecla = e => { if (e.key === "Escape" && !enviando) onClose(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [enviando, onClose]);

  const opcionesCompania = useMemo(() => listaCompanias(companias), [companias]);
  // ── Lo leído de los PDF. Se calcula con los archivos que siguen en la lista: si quita uno, sus datos se van.
  const [lecturas, setLecturas] = useState([]);
  const [leyendo, setLeyendo] = useState(0);
  const [correcciones, setCorrecciones] = useState({}); // k → { de: lo leído, v: lo corregido }
  const cambiarArchivos = async lista => {
    const nuevos = lista.filter(f => !archivos.includes(f));
    setArchivos(lista);
    if (!nuevos.some(f => f.type === "application/pdf" || /\.pdf$/i.test(f.name))) return;
    setLeyendo(n => n + 1);
    const leidas = await leerDocumentos(nuevos);
    setLecturas(l => [...l, ...leidas]);
    setLeyendo(n => n - 1);
  };
  const vigentes = useMemo(() => lecturas.filter(l => archivos.includes(l.archivo)), [lecturas, archivos]);
  const leido = useMemo(() => datosLeidos(vigentes, form.mismo, form.asegurado), [vigentes, form.mismo, form.asegurado]);
  const { titular: nombreLeido, campos, patentes } = leido;
  const companiaLeida = useMemo(() => companiaDesde(campos.tercero_cia, opcionesCompania), [campos.tercero_cia, opcionesCompania]);

  // Completa los campos del formulario que están vacíos o que había completado la lectura anterior (lo escrito a mano no se pisa)
  const auto = useMemo(() => ({
    patente: soloPatente(campos.patente), fecha_siniestro: campos.fecha_siniestro || "", compania: companiaLeida,
    asegurado_poliza: nombrePropio(nombreLeido) || "",
    ...(form.mismo === true && nombreLeido
      ? { asegurado: nombrePropio(nombreLeido), dni: campos.dni_asegurado || "", telefono: campos.telefono_asegurado || "" }
      : { asegurado: "", dni: "", telefono: "" }),
  }), [campos.patente, campos.fecha_siniestro, campos.dni_asegurado, campos.telefono_asegurado, companiaLeida, nombreLeido, form.mismo]);
  const autoPrevio = useRef({});
  useEffect(() => {
    const previo = autoPrevio.current;
    autoPrevio.current = auto;
    setForm(f => {
      const cambios = Object.keys(auto).filter(k => f[k] !== auto[k] && (!f[k] || f[k] === previo[k]));
      return cambios.length ? { ...f, ...Object.fromEntries(cambios.map(k => [k, auto[k]])) } : f;
    });
  }, [auto]);
  // Lo escrito a mano no coincide con la denuncia: se avisa y elige el productor
  const distintos = [
    ["patente", "la patente", soloPatente], ["fecha_siniestro", "la fecha", String], ["dni", "el DNI", v => String(v).replace(/\D/g, "")],
  ].filter(([k, , igualar]) => form[k] && auto[k] && igualar(form[k]) !== igualar(auto[k]));
  const verDato = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split("-").reverse().join("/") : v);

  const cambiar = (k, v) => setForm(f => ({ ...f, [k]: k === "patente" ? v.toUpperCase() : v }));

  // Mismo auto ya derivado por este PAS (puede ser otro siniestro: solo avisa)
  const repetido = useMemo(() => {
    const p = soloPatente(form.patente);
    return p.length >= 6 ? casos.find(c => !c._demo && soloPatente(c.patente) === p) : null;
  }, [form.patente, casos]);
  const faltaSeguimiento = !soloPatente(form.patente) || String(form.dni).replace(/\D/g, "").length < 3;

  const enviar = async (e) => {
    e.preventDefault();
    if (leyendo) return;
    const faltan = [form.mismo === null && "si el titular y el asegurado son la misma persona", form.mismo === false && !form.asegurado_poliza.trim() && "el asegurado de la póliza", !form.asegurado.trim() && "el titular", !form.telefono.trim() && "el teléfono", !form.fecha_siniestro && "la fecha del siniestro", !form.compania.trim() && "la compañía"].filter(Boolean);
    if (faltan.length) { setError(`Falta completar ${faltan.join(", ").replace(/, ([^,]*)$/, " y $1")}.`); return; }
    setEnviando(true);
    setError("");

    // Lo leído de la denuncia, con las correcciones; lo que quedó vacío no se manda
    const detalle = Object.fromEntries(Object.entries(leido.detalle)
      .map(([k, v]) => [k, String(correcciones[k]?.de === v ? correcciones[k].v : v).trim()]).filter(([, v]) => v));
    const nuevoCaso = {
      ...detalle,
      id: nuevoId(),
      pas_id: pasId,
      asegurado: nombrePropio(form.asegurado.trim()),
      telefono_asegurado: form.telefono.trim(),
      origen: "portal",
      titular_poliza: form.mismo === false ? nombrePropio(form.asegurado_poliza.trim()) : null, // vacío = es el titular
      patente: soloPatente(form.patente),
      dni_asegurado: String(form.dni).replace(/\D/g, "") || null,
      fecha_siniestro: form.fecha_siniestro,
      compania_aseguradora: form.compania.trim(),
      estado: "doc_pendiente",
      fecha_derivacion: fechaLocalISO(),
      caso_id: Date.now(),
    };
    // Demostración: el caso va a la lista de esta pestaña y termina acá
    if (demo) {
      // (sin el detalle leído: la demo guarda los casos en la pestaña y ahí no van datos de terceros)
      const caso = { ...Object.fromEntries(Object.entries(nuevoCaso).filter(([k]) => !(k in detalle))), fecha_ultimo_movimiento: nuevoCaso.fecha_derivacion, movimientos: [], adjuntos: archivos.map(f => adjuntoDemo(f.name)) };
      onCasoCreado?.(caso);
      setListo({ caso, fallidos: [] });
      setEnviando(false);
      return;
    }
    // Sin .select(): el PAS puede cargar casos pero no leer la tabla (SQL 52), por eso el id se genera acá
    const { error: dbError } = await supabase.from("pas_casos").insert([nuevoCaso]);
    if (dbError) {
      console.error("[derivar] no se guardó el caso:", dbError);
      setError("No se pudo derivar el caso: no se guardó nada. Revisá la conexión y probá de nuevo (lo que cargaste queda guardado).");
      setEnviando(false);
      return;
    }

    // El caso ya está: los archivos y el aviso no lo pueden deshacer
    let fallidos = [];
    try {
      const r = await subirArchivosYNotificar({ pasId, casoId: nuevoCaso.id, pasNombre, casoData: form, archivos });
      fallidos = r.fallidos;
    } catch (err) {
      console.error("[derivar] archivos:", err);
      fallidos = archivos.map(f => f.name);
    }
    borrarBorrador();
    onCasoCreado?.(nuevoCaso);
    setListo({ caso: nuevoCaso, fallidos });
    setEnviando(false);
  };

  const otro = () => { setForm(VACIO); setArchivos([]); setLecturas([]); setCorrecciones({}); setListo(null); setError(""); };

  return (
    <div className="modal-portal" role="dialog" aria-modal="true" aria-label="Derivar un caso"
      onClick={e => e.target === e.currentTarget && !enviando && onClose()}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 16, overflowY: "auto" }}>
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "var(--r-lg)", width: "100%", maxWidth: 480, padding: 24, boxShadow: "var(--shadow)", maxHeight: "100%", overflowY: "auto", boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--text)" }}>{listo ? "Caso derivado" : "Derivar un caso"}</h2>
          <button type="button" onClick={onClose} disabled={enviando} aria-label="Cerrar" style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", display: "flex", padding: 4 }}><Icono nombre="cerrar" size={18} /></button>
        </div>

        {listo ? <Confirmacion {...listo} demo={demo} pasNombre={pasNombre} onOtro={otro} onListo={demo ? () => onVerCaso(listo.caso.id) : onClose} /> : (
          <form onSubmit={enviar} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <span style={{ ...ayuda, marginTop: 0 }}><span style={{ color: "var(--bad)" }}>*</span> Obligatorio. Lo demás se puede completar después.</span>
            {demo && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", background: "var(--card2)", borderRadius: "var(--r-sm)", padding: "10px 12px", fontSize: 13, color: "var(--sub)", lineHeight: 1.45 }}>
                <span style={{ flex: "1 1 180px" }}>Es una demostración: no se manda nada y no hace falta que uses datos reales.</span>
                <Boton tamaño="sm" onClick={() => { setForm({ ...VACIO, ...datosDeEjemplo(), mismo: true }); setArchivos(archivosDeEjemplo()); setError(""); }}>Completar con un ejemplo</Boton>
              </div>
            )}
            {error && <div role="alert" style={{ background: "color-mix(in srgb, var(--bad) 10%, var(--card))", border: "1px solid var(--bad)", borderRadius: "var(--r-sm)", padding: "10px 12px", color: "var(--bad)", fontSize: 13 }}>{error}</div>}

            <div>
              <span style={etiqueta}>Denuncia y documentación <span style={opcional}>(se puede mandar después)</span></span>
              <span style={{ ...ayuda, margin: "0 0 8px" }}>Empezá por acá: con la denuncia en PDF se completan solos los datos del siniestro. Por ahora se leen las de Provincia Seguros; las demás se mandan igual y los datos los cargás abajo.</span>
              <SelectorArchivos archivos={archivos} onChange={cambiarArchivos} disabled={enviando} ejemplos={demo ? archivosDeEjemplo : undefined} />
              <div role="status" style={{ fontSize: 13, marginTop: 6 }}>
                {leyendo > 0 ? <span style={{ color: "var(--sub)" }}>Leyendo el documento…</span>
                  : patentes.length > 1 ? <span style={{ color: "var(--warn)" }}>Los documentos son de autos distintos ({patentes.join(" y ")}). Quitá el que no corresponde.</span>
                  : vigentes.some(l => l.lector) ? <span style={{ color: "var(--ok)" }}>Datos completados. Revisalos antes de derivar.</span>
                  : vigentes.length > 0 && !demo && <span style={{ color: "var(--sub)" }}>No pudimos leer los datos de este PDF: completalos abajo. El archivo se manda igual.</span>}
              </div>
            </div>

            <div>
              <span id="pregunta-titular" style={etiqueta}>{nombreLeido ? <>El asegurado es {nombrePropio(nombreLeido)}. ¿También es el titular del vehículo?</> : "¿El titular del vehículo y el asegurado son la misma persona?"}{obligatorio}</span>
              <div role="group" aria-labelledby="pregunta-titular" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[[true, "Sí, es la misma"], [false, "No, son distintas"]].map(([v, l]) => (
                  <button key={l} type="button" className="chip" aria-pressed={form.mismo === v} disabled={enviando} onClick={() => cambiar("mismo", v)} style={{ minHeight: 40 }}>{l}</button>
                ))}
              </div>
            </div>
            {form.mismo === false && (
              <label><span style={etiqueta}>Asegurado de la póliza{obligatorio}</span>
                <input value={form.asegurado_poliza} aria-required="true" onChange={e => cambiar("asegurado_poliza", e.target.value)} placeholder="Apellido y nombre" autoComplete="off" style={campo} />
                <span style={ayuda}>Abajo van los datos del titular del vehículo, que es quien figura en la cédula.</span>
              </label>
            )}

            <label><span style={etiqueta}>Titular del vehículo (apellido y nombre){obligatorio}</span>
              <input value={form.asegurado} aria-required="true" onChange={e => cambiar("asegurado", e.target.value)} placeholder="Ej: Pérez Juan" autoComplete="off" style={campo} />
            </label>
            <label><span style={etiqueta}>Teléfono del titular{obligatorio}</span>
              <input type="tel" inputMode="tel" value={form.telefono} aria-required="true" onChange={e => cambiar("telefono", e.target.value)} placeholder="Ej: 11 2345 6789" style={campo} />
              <span style={ayuda}>El estudio le escribe por WhatsApp para pedirle la documentación.</span>
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
              <label><span style={etiqueta}>Patente <span style={opcional}>(recomendado)</span></span>
                <input value={form.patente} onChange={e => cambiar("patente", e.target.value)} placeholder="Ej: AB123CD" autoCapitalize="characters" style={{ ...campo, textTransform: "uppercase", fontFamily: "var(--mono)" }} />
              </label>
              <label><span style={etiqueta}>DNI del titular <span style={opcional}>(recomendado)</span></span>
                <input inputMode="numeric" value={form.dni} onChange={e => cambiar("dni", e.target.value)} placeholder="Ej: 25123456" style={campo} />
              </label>
            </div>
            {repetido
              ? <div role="status" style={{ fontSize: 13, color: "var(--warn)", marginTop: -6 }}>Ya derivaste un caso con esta patente: <b>{nombrePropio(repetido.asegurado)}</b> ({estadoInfo(repetido.estado).label}). Si es otro siniestro, seguí igual.</div>
              : <span style={{ ...ayuda, marginTop: -8, color: faltaSeguimiento ? "var(--warn)" : "var(--muted)" }}>
                  {faltaSeguimiento ? "Sin patente y DNI el titular no puede seguir su caso online ni mandar la documentación por el link." : "Con la patente y el DNI el titular sigue su caso online y manda la documentación por el link."}
                </span>}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
              <label><span style={etiqueta}>Fecha del siniestro{obligatorio}</span>
                <input type="date" value={form.fecha_siniestro} aria-required="true" max={fechaLocalISO()} onChange={e => cambiar("fecha_siniestro", e.target.value)} style={campo} />
              </label>
              <label><span style={etiqueta}>Compañía del tercero{obligatorio}</span>
                <input value={form.compania} aria-required="true" onChange={e => cambiar("compania", e.target.value)} list="companias-portal" placeholder="Escribí para buscar" autoComplete="off" style={campo} />
                <datalist id="companias-portal">{opcionesCompania.map(c => <option key={c} value={c} />)}</datalist>
              </label>
            </div>
            {campos.tercero_cia && !companiaLeida && <span style={{ ...ayuda, marginTop: -8 }}>La denuncia dice "{campos.tercero_cia}": elegí la compañía que corresponde.</span>}
            {distintos.map(([k, l]) => (
              <div key={k} role="status" style={{ fontSize: 13, color: "var(--warn)", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span>En la denuncia {l} es <b>{verDato(auto[k])}</b> y acá pusiste {verDato(form[k])}.</span>
                <Boton tamaño="sm" onClick={() => cambiar(k, auto[k])}>Usar {l} de la denuncia</Boton>
              </div>
            ))}
            {form.mismo !== null && <DatosLeidos detalle={leido.detalle} correcciones={correcciones} disabled={enviando}
              onCorregir={(k, de, v) => setCorrecciones(c => ({ ...c, [k]: { de, v } }))} />}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
              <Boton variante="fantasma" onClick={onClose} disabled={enviando}>Cancelar</Boton>
              <Boton type="submit" variante="primario" disabled={enviando || leyendo > 0}>
                {leyendo > 0 ? "Leyendo…" : enviando ? (archivos.length ? "Enviando archivos…" : "Derivando…") : "Derivar caso"}
              </Boton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Confirmacion({ caso, fallidos, demo, pasNombre, onOtro, onListo }) {
  const puede = clientePuedeEntrar(caso);
  const texto = `Hola ${primerNombre(caso.asegurado || "")}, soy ${pasNombre && !demo ? primerNombre(pasNombre) : "tu productor de seguros"}. Le pasé tu caso al ${FIRMA}, que se va a encargar del reclamo${caso.compania_aseguradora ? ` ante ${caso.compania_aseguradora}` : ""}. Te va a escribir en estos días.${puede ? ` Podés seguir cómo va y mandar la documentación acá: ${linkVistaCliente(caso.patente)} (entrás con la patente y los últimos 3 números de tu DNI).` : ""}`;
  const wa = linkWhatsApp(caso.telefono_asegurado, texto);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <span style={{ flex: "none", width: 36, height: 36, borderRadius: "50%", background: "color-mix(in srgb, var(--ok) 15%, var(--card))", color: "var(--ok)", display: "grid", placeItems: "center" }}><Icono nombre="check" size={20} /></span>
        <div style={{ fontSize: 14, color: "var(--sub)", lineHeight: 1.5 }}>
          {demo
            ? <><b style={{ color: "var(--text)" }}>{nombrePropio(caso.asegurado)}</b> ya aparece en "En curso". Es una demostración: no se mandó nada. Con tu acceso, el caso le llega al estudio en el momento.</>
            : <><b style={{ color: "var(--text)" }}>{nombrePropio(caso.asegurado)}</b> ya está en el estudio. Lo ves en "En curso"; cuando lo tomemos, la tarjeta lo muestra.</>}
        </div>
      </div>
      {fallidos.length > 0 && (
        <div role="alert" style={{ fontSize: 13, color: "var(--warn)", background: "color-mix(in srgb, var(--warn) 10%, var(--card))", borderRadius: "var(--r-sm)", padding: "10px 12px" }}>
          {fallidos.length === 1 ? "Un archivo no se pudo subir" : `${fallidos.length} archivos no se pudieron subir`} ({fallidos.join(", ")}). Mandalos desde la tarjeta del caso → "Adjuntar documentación".
        </div>
      )}
      {wa && (
        <div style={{ border: "1px solid var(--border)", borderRadius: "var(--r-sm)", padding: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>Avisale a tu cliente</div>
          <div style={{ fontSize: 13, color: "var(--sub)", marginBottom: 10, lineHeight: 1.45 }}>
            Un WhatsApp contándole que el estudio lo va a contactar{puede ? " y con el link para seguir el caso y mandar la documentación" : ""}.
          </div>
          {demo ? <MensajeDemo texto={texto} />
            : <a href={wa} target="_blank" rel="noreferrer" className="btn-wa-grande" style={{ padding: "9px 14px", fontSize: 14 }}><Icono nombre="mensaje" size={16} /> Avisarle por WhatsApp</a>}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
        <Boton variante="fantasma" icono="agregar" onClick={onOtro}>Derivar otro</Boton>
        <Boton variante="primario" onClick={onListo}>{demo ? "Ver el caso" : "Listo"}</Boton>
      </div>
    </div>
  );
}
