import { useEffect, useRef, useState } from "react";
import Boton from "../ui/Boton.jsx";
import Icono from "../ui/Icono.jsx";

// Recorrido corto de la demostración del portal: un cartel abajo que va mostrando lo principal.
// `marca` es el data-recorrido del elemento que se resalta; `caso` y `detalle` le dicen al portal qué abrir antes.
const PASOS = [
  { marca: "cartera", titulo: "Tu cartera, de un vistazo",
    texto: "Cuántos reclamos de tus clientes están en curso, cuántos se cobraron y cuáles esperan el pago." },
  { marca: "caso-demo-3", caso: "demo-3", titulo: "Cada caso, paso a paso",
    texto: "Ves en qué etapa está, qué pasó último y un mensaje listo para contarle a tu cliente cómo va." },
  { marca: "documentacion-demo-1", caso: "demo-1", detalle: true, titulo: "Mandá la documentación",
    texto: "Si tu cliente te pasó algo, lo adjuntás al caso. Probalo con los archivos de ejemplo." },
  { marca: "estadisticas", titulo: "Los tiempos de cada compañía",
    texto: "Cuántos días suele tardar cada una en ofrecer y en pagar." },
  { titulo: "Ahora probá derivar un caso",
    texto: "Los datos de tu cliente, la denuncia y el certificado de cobertura. El resto de la documentación la pide el estudio." },
];

// El mismo bloque puede estar dos veces (compu y celular): se usa el que se ve
const buscarMarca = m => m ? [...document.querySelectorAll(`[data-recorrido="${m}"]`)].find(e => e.getClientRects().length) : null;

// Lo trae a la vista, debajo del encabezado fijo. Devuelve el elemento (o null si no está en pantalla)
export function irAMarca(marca) {
  const el = buscarMarca(marca);
  if (!el) return null;
  const quieto = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 90), behavior: quieto ? "auto" : "smooth" });
  return el;
}

export default function RecorridoDemo({ onPaso, onCerrar, onDerivar }) {
  const [n, setN] = useState(0);
  const cartel = useRef(null);
  const paso = PASOS[n];
  const ultimo = n === PASOS.length - 1;

  useEffect(() => { cartel.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const tecla = e => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);

  useEffect(() => {
    onPaso(paso);
    let el = null;
    // Espera a que el portal abra el caso o el detalle antes de buscar dónde está
    const t = setTimeout(() => {
      el = irAMarca(paso.marca);
      el?.classList.add("recorrido-marca");
    }, 80);
    return () => { clearTimeout(t); el?.classList.remove("recorrido-marca"); };
  }, [paso, onPaso]);

  return (
    <section ref={cartel} tabIndex={-1} role="dialog" aria-label="Recorrido por el portal" className="recorrido-cartel">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span className="num" style={{ fontSize: 12, color: "var(--muted)" }}>{n + 1} de {PASOS.length}</span>
        <button type="button" onClick={onCerrar} aria-label="Cerrar el recorrido" style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", display: "flex", padding: 6, margin: -6 }}><Icono nombre="cerrar" size={18} /></button>
      </div>
      <div aria-live="polite">
        <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)" }}>{paso.titulo}</div>
        <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "var(--sub)" }}>{paso.texto}</p>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
        {n > 0 && <Boton variante="fantasma" onClick={() => setN(n - 1)}>Anterior</Boton>}
        {ultimo
          ? <Boton variante="primario" icono="agregar" onClick={onDerivar}>Derivar un caso</Boton>
          : <Boton variante="primario" onClick={() => setN(n + 1)}>Siguiente</Boton>}
      </div>
    </section>
  );
}
