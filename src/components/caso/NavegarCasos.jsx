import { useEffect, useRef, useState } from "react";
import Icono from "../ui/Icono.jsx";

// Pasar de un caso al siguiente sin volver a la lista: el orden es el de la lista desde la que se abrió la ficha
// (Casos PAS con sus filtros y su orden, Hoy → Para hacer), tomado al abrirla para que no se corra mientras se trabaja.
// nav: { pos, total, anterior, siguiente } (anterior / siguiente: { id, pasId, nombre } o null en las puntas).
// Compu: flechas ‹ › en el encabezado y Alt + ← / →. Celular: además, deslizar el cuerpo de la ficha
// (← siguiente, → anterior). No se dispara desde campos, listas que se corren de costado ni desde los bordes
// de la pantalla (ahí está el "atrás" de Android).

const UMBRAL = 80;
const BORDE = 24;
const hayNav = nav => !!nav && nav.total > 1;
const esCampo = t => t instanceof Element && !!t.closest("input, textarea, select, [contenteditable=true], .pestanas-pie, [data-sin-desliz]");
const enScrollHorizontal = (t, tope) => {
  for (let el = t instanceof Element ? t : null; el && el !== tope; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
};

export function FlechasCasos({ nav, onIr }) {
  if (!hayNav(nav)) return null;
  return (
    <span className="ficha-nav" role="group" aria-label="Moverse entre casos">
      <button type="button" disabled={!nav.anterior} onClick={() => onIr(nav.anterior, "anterior")}
        aria-label="Caso anterior" title={nav.anterior ? `Anterior: ${nav.anterior.nombre} (Alt + ←)` : "Es el primero de la lista"}>
        <span style={{ display: "flex", transform: "rotate(90deg)" }}><Icono nombre="chevron" size={16} /></span>
      </button>
      <span className="num ficha-nav-pos">{nav.pos} de {nav.total}</span>
      <button type="button" disabled={!nav.siguiente} onClick={() => onIr(nav.siguiente, "siguiente")}
        aria-label="Caso siguiente" title={nav.siguiente ? `Siguiente: ${nav.siguiente.nombre} (Alt + →)` : "Es el último de la lista"}>
        <span style={{ display: "flex", transform: "rotate(-90deg)" }}><Icono nombre="chevron" size={16} /></span>
      </button>
    </span>
  );
}

// Devuelve { dx, props } para el cuerpo de la ficha: dx es cuánto se corrió con el dedo (para moverlo y mostrar la pista)
export function useNavegarCasos(nav, onIr) {
  const [dx, setDx] = useState(0);
  const g = useRef(null); // gesto en curso: { x, y, id, horizontal }
  const movio = useRef(false);
  const navRef = useRef(nav);
  const irRef = useRef(onIr);
  navRef.current = nav;
  irRef.current = onIr;
  const activo = hayNav(nav);

  // Alt + ← / →. Fuera de los campos (ahí Alt + flecha es del sistema); con un menú o una ventana encima, es de ella.
  useEffect(() => {
    if (!activo) return;
    const tecla = e => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      if (e.defaultPrevented || document.querySelector(".menu-ctx") || document.querySelector('[aria-modal="true"]')) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.matches("input, textarea, select") || t.isContentEditable)) return;
      e.preventDefault(); // Alt + ← también es "atrás" del navegador: con la ficha abierta, mueve de caso
      const sentido = e.key === "ArrowLeft" ? "anterior" : "siguiente";
      const destino = navRef.current?.[sentido];
      if (destino) irRef.current(destino, sentido);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [activo]);

  if (!activo) return { dx: 0, props: {} };
  const soltar = () => { g.current = null; setDx(0); };
  return {
    dx,
    props: {
      style: { touchAction: "pan-y" },
      onPointerDown: e => {
        if (e.pointerType !== "touch") return;
        if (esCampo(e.target) || e.clientX < BORDE || e.clientX > window.innerWidth - BORDE || enScrollHorizontal(e.target, e.currentTarget)) return;
        movio.current = false;
        g.current = { x: e.clientX, y: e.clientY, id: e.pointerId, horizontal: null };
      },
      onPointerMove: e => {
        const a = g.current;
        if (!a || a.id !== e.pointerId) return;
        const mx = e.clientX - a.x, my = e.clientY - a.y;
        if (a.horizontal === null && (Math.abs(mx) > 10 || Math.abs(my) > 10)) a.horizontal = Math.abs(mx) > Math.abs(my) * 1.5;
        if (!a.horizontal) return;
        movio.current = true;
        // En la punta de la lista se mueve poco (no hay caso para ese lado)
        const hayDestino = mx > 0 ? nav.anterior : nav.siguiente;
        setDx(Math.max(-140, Math.min(140, hayDestino ? mx : mx / 4)));
      },
      onPointerUp: () => {
        const a = g.current, d = dx;
        soltar();
        if (!a?.horizontal) return;
        const sentido = d >= UMBRAL ? "anterior" : d <= -UMBRAL ? "siguiente" : null;
        if (sentido && nav[sentido]) irRef.current(nav[sentido], sentido);
      },
      onPointerCancel: soltar,
      onClickCapture: e => { if (movio.current) { e.stopPropagation(); e.preventDefault(); movio.current = false; } },
    },
  };
}

// La pista al costado mientras se desliza: a qué caso va a pasar y si ya alcanza con soltar
export function PistaDeslizar({ dx, nav }) {
  if (!dx || !hayNav(nav)) return null;
  const sentido = dx > 0 ? "anterior" : "siguiente";
  const destino = nav[sentido];
  const listo = destino && Math.abs(dx) >= UMBRAL;
  return (
    <div className={`pista-desliz ${dx > 0 ? "izq" : "der"}${listo ? " listo" : ""}`} aria-hidden="true">
      {destino ? <>{sentido === "anterior" ? "‹ " : ""}<b>{destino.nombre}</b>{sentido === "siguiente" ? " ›" : ""}</> : (sentido === "anterior" ? "Es el primero" : "Es el último")}
    </div>
  );
}
