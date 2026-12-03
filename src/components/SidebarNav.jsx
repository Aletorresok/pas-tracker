import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import Icono from "./ui/Icono.jsx";
import { cerrarSesion } from "./LoginGate.jsx";
import { useInstalarApp } from "../hooks/useInstalarApp.js";
import { useNotificaciones } from "../utils/push.js";
import Logo from "./ui/Logo.jsx";

const TABS = [
  { k: "dashboard", l: "Hoy", icon: "inicio" },
  { k: "casos", l: "Casos PAS", icon: "casos" },
  { k: "expedientes", l: "Expedientes", icon: "balanza" },
  { k: "prospeccion", l: "Contactos", icon: "telefono" },
  { k: "clientes", l: "PAS", icon: "clientes" }, // los PAS que derivan casos (la pestaña se llamaba "Clientes")
  { k: "companias", l: "Compañías", icon: "edificio" },
  { k: "finanzas", l: "Números", icon: "grafico", tambien: ["analisis"] }, // Finanzas + Análisis
  { k: "biblioteca", l: "Biblioteca", icon: "libro" },
  { k: "herramientas", l: "Herramientas", icon: "herramientas" },
];

// Menú de escritorio en tres grupos: lo del día a día, las personas y lo del estudio
const GRUPOS = [
  { t: "Trabajo", ks: ["dashboard", "casos", "expedientes"] },
  { t: "Gente", ks: ["prospeccion", "clientes", "companias"] },
  { t: "Estudio", ks: ["finanzas", "biblioteca", "herramientas"] },
];

// Pestaña activa (Números también está activa en Análisis)
const esActiva = (t, mainTab) => mainTab === t.k || (t.tambien || []).includes(mainTab);

// En celular entran 4 pestañas + "Más"
const TABS_MOVIL = ["dashboard", "casos", "expedientes", "clientes"]; // Contactos queda en "Más"

function SelectorAcento() {
  const { acento, setAcento, ACENTOS } = useTheme();
  return (
    <div role="group" aria-label="Color de acento" style={{ display: "flex", gap: 8, padding: "4px 12px" }}>
      {ACENTOS.map(a => (
        <button
          key={a.key || "azul"}
          type="button"
          onClick={() => setAcento(a.key)}
          title={a.label}
          aria-label={`Color ${a.label}`}
          aria-pressed={acento === a.key}
          style={{
            width: 22, height: 22, borderRadius: "50%", background: a.muestra, cursor: "pointer", padding: 0,
            border: "2px solid var(--card)",
            boxShadow: acento === a.key ? "0 0 0 2px var(--text)" : "0 0 0 1px var(--border2)",
          }}
        />
      ))}
    </div>
  );
}

function MenuUtilidades({ autobackupFecha, onBackup, onRestore, onCopiaCompleta, copiaFecha, onClose }) {
  const { darkMode, toggleDarkMode, T } = useTheme();
  const app = useInstalarApp();
  const push = useNotificaciones();
  const item = { width: "100%", display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", color: T.text, padding: "10px 12px", cursor: "pointer", fontSize: 14, textAlign: "left", borderRadius: "var(--r-xs)" };
  return (
    <>
      {app.puede && <>
        <button type="button" onClick={() => { app.instalar(); onClose(); }} style={{ ...item, fontWeight: 600 }}><Icono nombre="instalar" size={16} />Instalar app</button>
        <div style={{ borderTop: `1px solid ${T.border}`, margin: "4px 0" }} />
      </>}
      {push.estado !== "no-soportado" && push.estado !== "cargando" && <>
        <div style={{ fontSize: 12, color: T.muted, padding: "6px 12px 2px" }}>Notificaciones en este dispositivo</div>
        {push.estado === "activo" ? <>
          <div style={{ ...item, cursor: "default", color: "var(--ok)", fontWeight: 600 }}><Icono nombre="campana" size={16} />Activadas</div>
          <button type="button" onClick={push.probar} style={item}><Icono nombre="check" size={16} />Mandar una de prueba</button>
          <button type="button" onClick={push.resumen} style={item}><Icono nombre="campana" size={16} />Mandar el resumen de hoy</button>
          <button type="button" onClick={push.desactivar} style={{ ...item, color: T.sub }}><Icono nombre="cerrar" size={16} />Desactivar</button>
        </> : push.estado === "bloqueado"
          ? <div style={{ fontSize: 12, color: "var(--warn)", padding: "4px 12px 8px", lineHeight: 1.4 }}>Bloqueadas en el navegador. Habilitalas desde el candado de la barra de direcciones.</div>
          : <button type="button" onClick={push.activar} style={{ ...item, fontWeight: 600 }}><Icono nombre="campana" size={16} />Activar notificaciones</button>}
        {push.aviso && <div style={{ fontSize: 12, color: "var(--ok)", padding: "2px 12px 6px", lineHeight: 1.4 }}>{push.aviso}</div>}
        {push.error && <div style={{ fontSize: 12, color: "var(--bad)", padding: "2px 12px 6px", lineHeight: 1.4 }}>{push.error}</div>}
        <div style={{ borderTop: `1px solid ${T.border}`, margin: "4px 0" }} />
      </>}
      <button type="button" onClick={() => { onCopiaCompleta?.(); onClose(); }} style={{ ...item, fontWeight: 600 }}><Icono nombre="guardar" size={16} />Copia de seguridad completa</button>
      <div style={{ fontSize: 12, color: T.muted, padding: "0 12px 6px 38px", lineHeight: 1.4 }}>
        {copiaFecha ? `Última: ${new Date(copiaFecha + "T12:00:00").toLocaleDateString("es-AR")} · ` : ""}se descarga sola cada semana en la compu
      </div>
      <button type="button" onClick={() => { onBackup(); onClose(); }} style={item}><Icono nombre="guardar" size={16} />Descargar backup</button>
      <label style={{ ...item, margin: 0 }}>
        <input type="file" accept=".json" onChange={(e) => { const f = e.target.files?.[0]; if (f) onRestore(f); e.target.value = ""; onClose(); }} style={{ display: "none" }} />
        <Icono nombre="recargar" size={16} />Restaurar backup…
      </label>
      {autobackupFecha && <div style={{ fontSize: 12, color: T.muted, padding: "2px 12px 8px" }}>Último autoguardado: {new Date(autobackupFecha).toLocaleDateString("es-AR")}</div>}
      <div style={{ borderTop: `1px solid ${T.border}`, margin: "4px 0" }} />
      <button type="button" onClick={toggleDarkMode} style={item}><Icono nombre={darkMode ? "sol" : "luna"} size={16} />{darkMode ? "Modo claro" : "Modo oscuro"}</button>
      <div style={{ fontSize: 12, color: T.muted, padding: "6px 12px 2px" }}>Color</div>
      <SelectorAcento />
      <div style={{ borderTop: `1px solid ${T.border}`, margin: "4px 0" }} />
      <button type="button" onClick={() => { if (window.confirm("¿Cerrar sesión en este navegador? La próxima vez te va a pedir mail y contraseña.")) cerrarSesion(); }} style={item}><Icono nombre="salir" size={16} />Cerrar sesión</button>
    </>
  );
}

export default function SidebarNav({ pasCount, mainTab, setMainTab, autobackupFecha, onBackup, onRestore, onBuscar, onCopiaCompleta, copiaFecha }) {
  const { T } = useTheme();
  const [showMenu, setShowMenu] = useState(false);
  const [showMas, setShowMas] = useState(false);
  // Nombres del menú desplegados (se recuerda en este navegador); el CSS lee data-nombres en <html>
  const [nombres, setNombres] = useState(() => { try { return localStorage.getItem("atglex:nombres") === "1"; } catch { return false; } });
  useEffect(() => {
    if (nombres) document.documentElement.dataset.nombres = ""; else delete document.documentElement.dataset.nombres;
    try { localStorage.setItem("atglex:nombres", nombres ? "1" : "0"); } catch { /* sin storage */ }
  }, [nombres]);

  const utilidades = { autobackupFecha, onBackup, onRestore, onCopiaCompleta, copiaFecha };

  return (
    <>
      {/* ── BARRA DE ÍCONOS (compu) ── una pastilla flotante; el nombre aparece al pasar el mouse
          o siempre, si se despliegan los nombres (botón de abajo; se recuerda en este navegador) */}
      <aside className="sidebar" aria-label="Menú">
        <div className="rail-arriba">
          <div className="rail-marca">
            <Logo alto={22} />
            <div className="nav-lbl">
              <div className="display" style={{ fontSize: 16, fontWeight: 700, color: T.text, lineHeight: 1.2 }}>ATG Lex</div>
              {pasCount > 0 && <div style={{ fontSize: 12, color: T.muted }}>{pasCount.toLocaleString("es-AR")} contactos</div>}
            </div>
          </div>

          <button type="button" className="nav-item" data-tip="Buscar (Ctrl K)" aria-label="Buscar" onClick={onBuscar}>
            <Icono nombre="buscar" /><span className="nav-lbl" style={{ flex: 1 }}>Buscar</span>
            <span className="nav-lbl rail-atajo">Ctrl K</span>
          </button>

          <nav className="rail-nav">
            {GRUPOS.map(g => (
              <div key={g.t} className="rail-grupo">
                <div className="nav-grupo">{g.t}</div>
                {g.ks.map(k => TABS.find(t => t.k === k)).map(t => (
                  <button key={t.k} type="button" className="nav-item" data-tip={t.l} aria-label={t.l}
                    onClick={() => setMainTab(t.k)} aria-current={esActiva(t, mainTab) ? "page" : undefined}>
                    <Icono nombre={t.icon} /><span className="nav-lbl">{t.l}</span>
                  </button>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="rail-abajo">
          <button type="button" className="nav-item" data-tip="Ajustes" aria-label="Ajustes" onClick={() => setMainTab("ajustes")} aria-current={mainTab === "ajustes" ? "page" : undefined}>
            <Icono nombre="rutina" /><span className="nav-lbl">Ajustes</span>
          </button>
          <button type="button" className="nav-item" data-tip="Apariencia y backup" aria-label="Apariencia y backup" onClick={() => setShowMenu(v => !v)} aria-expanded={showMenu}>
            <Icono nombre="paleta" /><span className="nav-lbl">Apariencia y backup</span>
          </button>
          <button type="button" className="nav-item" data-tip={nombres ? "Ocultar los nombres" : "Mostrar los nombres"} aria-label={nombres ? "Ocultar los nombres del menú" : "Mostrar los nombres del menú"}
            aria-pressed={nombres} onClick={() => setNombres(v => !v)}>
            <span style={{ display: "flex", transform: nombres ? "rotate(90deg)" : "rotate(-90deg)", transition: "transform .2s var(--ease)" }}><Icono nombre="chevron" /></span>
            <span className="nav-lbl">Ocultar los nombres</span>
          </button>
          {showMenu && (
            <>
              <div style={{ position: "fixed", inset: 0, zIndex: 98 }} onClick={() => setShowMenu(false)} />
              <div className="rail-menu">
                <MenuUtilidades {...utilidades} onClose={() => setShowMenu(false)} />
              </div>
            </>
          )}
        </div>
      </aside>

      {/* ── BUSCAR (celular) ── */}
      <button type="button" className="buscar-movil" onClick={onBuscar} aria-label="Buscar">
        <Icono nombre="buscar" size={20} />
      </button>

      {/* ── BARRA INFERIOR (celular) ── */}
      <nav className="bottom-nav" aria-label="Navegación">
        {TABS.filter(t => TABS_MOVIL.includes(t.k)).map(t => {
          const active = esActiva(t, mainTab);
          return (
            <button key={t.k} type="button" onClick={() => { setMainTab(t.k); setShowMas(false); }} aria-current={active ? "page" : undefined}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "none", border: "none", padding: "2px 0", cursor: "pointer", color: active ? T.accentInk : T.muted, fontSize: 11, fontWeight: active ? 600 : 500 }}>
              <span className="bn-ico"><Icono nombre={t.icon} size={20} /></span>{t.l}
            </button>
          );
        })}
        <button type="button" onClick={() => setShowMas(v => !v)} aria-expanded={showMas}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "none", border: "none", padding: "2px 0", cursor: "pointer", color: !TABS_MOVIL.includes(mainTab) || showMas ? T.accentInk : T.muted, fontSize: 11, fontWeight: 500 }}>
          <span className="bn-ico"><Icono nombre="mas" size={20} /></span>Más
        </button>
      </nav>

      {showMas && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 140, background: "color-mix(in srgb, #000 35%, transparent)" }} onClick={() => setShowMas(false)} />
          <div style={{ position: "fixed", left: 8, right: 8, bottom: "calc(96px + env(safe-area-inset-bottom, 0px))", zIndex: 145, background: T.card, border: `1px solid ${T.border}`, borderRadius: "var(--r-md)", padding: 8, boxShadow: T.shadow }}>
            {TABS.filter(t => !TABS_MOVIL.includes(t.k)).map(t => (
              <button key={t.k} type="button" onClick={() => { setMainTab(t.k); setShowMas(false); }}
                style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: esActiva(t, mainTab) ? T.card2 : "none", border: "none", color: T.text, padding: "12px", cursor: "pointer", fontSize: 15, textAlign: "left", borderRadius: "var(--r-sm)" }}>
                <Icono nombre={t.icon} />{t.l}
              </button>
            ))}
            <button type="button" onClick={() => { setMainTab("ajustes"); setShowMas(false); }}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: mainTab === "ajustes" ? T.card2 : "none", border: "none", color: T.text, padding: "12px", cursor: "pointer", fontSize: 15, textAlign: "left", borderRadius: "var(--r-sm)" }}>
              <Icono nombre="rutina" />Ajustes
            </button>
            <div style={{ borderTop: `1px solid ${T.border}`, margin: "4px 0" }} />
            <MenuUtilidades {...utilidades} onClose={() => setShowMas(false)} />
          </div>
        </>
      )}
    </>
  );
}
