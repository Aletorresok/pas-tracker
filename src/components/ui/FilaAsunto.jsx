import { fmtMoney, nombrePropio } from "../../utils/formatters.js";

// Fila común de Hoy, Casos PAS y Expedientes: lo mismo en el mismo lugar en las tres pantallas.
//   renglón 1: quién (en negrita) y, en gris, la compañía o la materia
//   renglón 2: qué sigue y, en gris, el motivo
//   a la derecha: cuánto (si hay) y cuándo (un solo número de días; en rojo solo si está atrasado)
// Los botones (acciones) aparecen solo en la fila elegida: con el mouse encima, con el teclado o marcada. En pantallas táctiles, siempre.
// inicio: lo que va antes (el tilde de Hecho, en Hoy). children: lo que se abre debajo (formularios de Hecho / Posponer).
export default function FilaAsunto({
  quien, contexto, sigue, sinSigue = "Sin próxima acción", motivo, aviso, cuando, monto, montoVacio,
  inicio, acciones, children, seleccionada, onAbrir, className = "", ...resto
}) {
  return (
    <div className={`fila${seleccionada ? " sel" : ""}${className ? ` ${className}` : ""}`} tabIndex={0} role="button"
      aria-current={seleccionada || undefined}
      onClick={onAbrir} onKeyDown={e => { if (e.key === "Enter" && e.target === e.currentTarget) { e.preventDefault(); onAbrir?.(); } }}
      {...resto}>
      {inicio}
      <div className="fila-cuerpo">
        <div className="fila-l1">
          <b>{quien}</b>
          {contexto && <span className="fila-gris">{contexto}</span>}
        </div>
        <div className="fila-l2" title={[sigue, motivo].filter(Boolean).join(" · ") || undefined}>
          {sigue ? <span>{sigue}</span> : <span className="fila-gris">{sinSigue}</span>}
          {motivo && <span className="fila-gris"> · {motivo}</span>}
          {aviso && <span className="fila-aviso"> · {aviso}</span>}
        </div>
      </div>
      {acciones && <div className="fila-acc" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>{acciones}</div>}
      <div className="fila-der">
        {monto ? <span className="fila-monto num">{fmtMoney(monto)}</span> : montoVacio ? <span className="fila-gris">{montoVacio}</span> : null}
        {cuando && <Cuando {...cuando} />}
      </div>
      {children}
    </div>
  );
}

// Un solo número de días: "hace 32 d" en rojo; "hoy" en negrita; lo que viene, en gris
export function Cuando({ texto, nivel }) {
  return <span className={`fila-cuando num${nivel === "vencido" ? " atrasado" : nivel === "hoy" ? " hoy" : ""}`}>{texto}</span>;
}

// describirPlazo ("Vencido hace 32 d", "Vence hoy", "Vence en 5 d") en corto, para la columna de la derecha
export function cuandoCorto(p) {
  if (!p) return null;
  const texto = p.texto
    .replace(/^Vencido hace /, "hace ")
    .replace(/^Vence hoy$/, "hoy")
    .replace(/^Vence mañana$/, "mañana")
    .replace(/^Vence en /, "en ")
    .replace(/^Hoy$/, "hoy")
    .replace(/^En /, "en ");
  return { texto, nivel: p.nivel };
}

// Carátula corta y en minúscula: "MENDEZ LAURA C/ DISTRIBUIDORA SUR S/ DESPIDO" → partes "Méndez Laura c/ Distribuidora Sur" y "Despido".
// La completa sigue en la ficha.
export function caratulaCorta(caratula) {
  const s = String(caratula || "").trim();
  if (!s) return { partes: "Sin carátula", objeto: "" };
  const [antes, ...despues] = s.split(/\s+s\/\s*/i);
  const partes = nombrePropio(antes).replace(/\s+C\/\s*/g, " c/ ").replace(/\s+Y\s+Otros?\b/gi, " y otros");
  const objeto = despues.join(" s/ ").trim();
  const obj = objeto ? (objeto === objeto.toUpperCase() ? objeto.charAt(0) + objeto.slice(1).toLowerCase() : objeto) : "";
  return { partes, objeto: obj };
}
