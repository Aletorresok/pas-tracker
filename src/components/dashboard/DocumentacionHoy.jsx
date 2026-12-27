import { useState } from "react";
import Boton from "../ui/Boton.jsx";
import Icono from "../ui/Icono.jsx";
import EstadoRevision from "../caso/EstadoRevision.jsx";
import { propsMenu } from "../ui/MenuContextual.jsx";
import { itemsCaso } from "../../utils/menus.js";
import { nombrePropio } from "../../utils/formatters.js";
import { enLista, etiquetaTipo } from "../../utils/documentacion.js";
import { PLANTILLAS_CLIENTE, PLANTILLAS_PAS, textoCliente, linkWhatsApp } from "../../utils/mensajes.js";
import { useControlDocumentos, puedeRevisar } from "../../utils/controlDocumentos.js";

const A_LA_VISTA = 5;
const pedirCliente = PLANTILLAS_CLIENTE.find(p => p.k === "documentacion");
const pedirPas = PLANTILLAS_PAS.find(p => p.k === "documentacion");

// Un pedido: a quién, qué le falta mandar y el WhatsApp ya escrito
function Pedido({ a, tipos, link, sinTelefono }) {
  if (!tipos.length) return null;
  const texto = <span style={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: 1.4, color: "var(--sub)" }}>
    <b style={{ fontWeight: 600, color: "var(--text)" }}>Al {a}:</b> {enLista(tipos.map(etiquetaTipo))}{!link && <span style={{ color: "var(--muted)" }}> · {sinTelefono}</span>}
  </span>;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
      {texto}
      {link && <a className="btn-wa" href={link} target="_blank" rel="noreferrer" aria-label={`Pedirle por WhatsApp al ${a}: ${enLista(tipos.map(etiquetaTipo))}`} title={`Pedirle al ${a}`}><Icono nombre="mensaje" size={16} /></a>}
    </div>
  );
}

function Fila({ fila: { caso, control, faltan, recibidos }, pas, primera, onAbrir }) {
  const n = control.sinClasificar;
  const extra = { pasNombre: caso._pasNombre, faltanCliente: faltan.cliente, faltanPas: faltan.pas };
  return (
    <div {...propsMenu(() => itemsCaso(caso, { abrir: onAbrir }))} style={{ padding: "12px 0", borderTop: primera ? "none" : "1px solid var(--border)" }}>
      <button type="button" onClick={() => onAbrir(caso)} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: 0, font: "inherit", color: "var(--text)", cursor: "pointer" }}>
        <span className="ft-titulo" style={{ display: "block" }}>{nombrePropio(caso.asegurado) || "Sin nombre"}</span>
        {!faltan.bloquean.length && !recibidos.length && <span style={{ display: "block", fontSize: 12, color: "var(--ok)" }}>{caso.estado === "con_ofrecimiento" ? "Con ofrecimiento: hace falta para cerrar" : "Está lo necesario para presentar"}</span>}
      </button>
      {recibidos.length > 0 && (
        <button type="button" className="link-sutil" onClick={() => onAbrir(caso)} style={{ padding: "4px 0 0", textAlign: "left" }}>
          Ya mandaron {enLista(recibidos.map(etiquetaTipo))}: falta guardar en la carpeta
        </button>
      )}
      {n > 0 && (
        <button type="button" className="link-sutil" onClick={() => onAbrir(caso)} style={{ padding: "4px 0 0", textAlign: "left", color: "var(--warn)" }}>
          {n === 1 ? "Hay 1 archivo sin clasificar" : `Hay ${n} archivos sin clasificar`}: fijate antes de pedir
        </button>
      )}
      <Pedido a="PAS" tipos={faltan.pas} link={linkWhatsApp((pas?.telefonos || [])[0], pedirPas.texto(caso, extra))} sinTelefono="el PAS no tiene teléfono cargado" />
      <Pedido a="cliente" tipos={faltan.cliente} link={linkWhatsApp(caso.telefono_asegurado, textoCliente(pedirCliente, caso, extra))} sinTelefono="falta cargar el teléfono" />
    </div>
  );
}

// Hoy → "Falta documentación": qué le falta a cada caso según los archivos que hay en su carpeta, y a quién pedírselo
export default function DocumentacionHoy({ pendiente: { filas, sinCarpeta }, todosLosPas, onAbrir }) {
  const { raiz, permiso, listo } = useControlDocumentos();
  const [todas, setTodas] = useState(false);
  const [verSinCarpeta, setVerSinCarpeta] = useState(false);
  const hayDatos = filas.length > 0 || sinCarpeta.length > 0;
  if (!listo || (!hayDatos && !puedeRevisar())) return null; // en el celular, sin ninguna revisión hecha, no hay qué mostrar

  const visibles = todas ? filas : filas.slice(0, A_LA_VISTA);
  return (
    <section className="panel-vidrio" aria-labelledby="documentacion-hoy">
      <h2 id="documentacion-hoy" style={{ margin: "0 0 4px", fontFamily: "var(--font)", letterSpacing: 0, fontSize: 14, fontWeight: 600, color: "var(--sub)" }}>
        Falta documentación {filas.length > 0 && <span className="num" style={{ fontWeight: 400, color: "var(--muted)" }}>· {filas.length}</span>}
      </h2>
      <EstadoRevision />
      {visibles.map((f, i) => <Fila key={f.caso.id} fila={f} primera={!i} onAbrir={onAbrir} pas={todosLosPas.find(p => String(p.id) === String(f.caso._pasId))} />)}
      {filas.length > A_LA_VISTA && (
        <Boton tamaño="sm" variante="fantasma" onClick={() => setTodas(v => !v)} style={{ width: "100%" }}>{todas ? "Ver menos" : `Ver los ${filas.length}`}</Boton>
      )}
      {!filas.length && raiz && permiso === "granted" && !sinCarpeta.length && <div style={{ fontSize: 13, color: "var(--ok)", padding: "6px 0" }}>No falta nada en los casos que estás juntando.</div>}
      {sinCarpeta.length > 0 && (
        <div style={{ borderTop: filas.length ? "1px solid var(--border)" : "none", paddingTop: 10 }}>
          <button type="button" aria-expanded={verSinCarpeta} onClick={() => setVerSinCarpeta(v => !v)} style={{ display: "flex", width: "100%", alignItems: "center", gap: 8, background: "none", border: "none", padding: "4px 0", font: "inherit", fontSize: 13, color: "var(--sub)", cursor: "pointer", textAlign: "left" }}>
            <span style={{ flex: 1 }}>{sinCarpeta.length === 1 ? "1 caso sin carpeta encontrada" : `${sinCarpeta.length} casos sin carpeta encontrada`}</span>
            <span style={{ display: "inline-flex", transform: verSinCarpeta ? "rotate(180deg)" : "none" }}><Icono nombre="chevron" size={16} /></span>
          </button>
          {verSinCarpeta && sinCarpeta.map(({ caso, control }) => (
            <button key={caso.id} type="button" onClick={() => onAbrir(caso)} {...propsMenu(() => itemsCaso(caso, { abrir: onAbrir }))}
              style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "8px 0", font: "inherit", color: "var(--text)", cursor: "pointer" }}>
              <span className="ft-titulo" style={{ display: "block" }}>{nombrePropio(caso.asegurado) || "Sin nombre"}</span>
              <span className="ft-sub" style={{ display: "block" }}>{control.candidatas.length ? "Hay una carpeta parecida: confirmala" : "Creala o vinculala desde la ficha"}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
