import { useState, useEffect } from "react";
import { getExtension } from "../utils/formatters.js";
import {
  elegirCarpeta,
  verificarPermisoCarpeta,
  leerArchivosCarpeta,
  renombrarArchivoLocal,
  crearCarpetaCaso,
  mensajeErrorCarpeta,
  AVISO_SELECTOR_CANCELADO,
} from "../utils/carpeta.js";
import { recordarCarpeta, carpetaRecordada, olvidarCarpeta } from "../utils/carpetaRecordada.js";
import { carpetaDelCaso, revisarPronto, useControlDocumentos } from "../utils/controlDocumentos.js";
import { siguienteNombre } from "../utils/adjuntosPas.js";
import ArchivoLocalRow from "./carpeta/ArchivoLocalRow.jsx";
import GestorPDF from "./carpeta/GestorPDF.jsx";

export function CarpetaLocal({ Th, onToast, onPreview, caso, onDirHandleChange, version }) {
  const [dirHandle, setDirHandle]         = useState(null);
  const [archivos, setArchivos]           = useState([]);
  const [cargando, setCargando]           = useState(false);
  const [nombreCarpeta, setNombreCarpeta] = useState("");
  const [gestorPdfAbierto, setGestorPdfAbierto] = useState(false);
  const [sinPermiso, setSinPermiso]       = useState(false); // carpeta recordada, falta que Chrome dé el permiso (un toque)

  useEffect(() => { onDirHandleChange?.(dirHandle); }, [dirHandle, onDirHandleChange]);

  const soportado = !!window.showDirectoryPicker;

  // Al abrir el caso, vuelve a vincular la carpeta que se usó la última vez en este navegador. Si no hay, usa la que
  // encontró el control de documentación adentro de la carpeta de los casos (una sola y segura).
  const encontrada = useControlDocumentos().porCaso[caso?.id]?.carpetas?.join() || "";
  useEffect(() => {
    if (!soportado || !caso?.id) return;
    let vivo = true;
    (async () => {
      const handle = await carpetaRecordada(caso.id) || (dirHandle ? null : await carpetaDelCaso(caso.id));
      if (!handle || !vivo) return;
      const permiso = await handle.queryPermission({ mode: "readwrite" }).catch(() => "denied");
      if (!vivo) return;
      try {
        const lista = permiso === "granted" ? await leerArchivosCarpeta(handle, getExtension) : [];
        if (!vivo) return;
        setDirHandle(handle);
        setNombreCarpeta(handle.name);
        setArchivos(lista);
        setSinPermiso(permiso !== "granted");
      } catch {
        olvidarCarpeta(caso.id); // la carpeta se movió o se borró
      }
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caso?.id, soportado, encontrada]);

  // Chrome pide el permiso con un toque; el handle recordado queda vinculado y se relee la carpeta
  const darPermiso = async () => {
    setCargando(true);
    try {
      if (!(await verificarPermisoCarpeta(dirHandle))) { onToast({ msg: "Sin permiso para acceder a la carpeta", type: "error" }); setCargando(false); return; }
      setArchivos(await leerArchivosCarpeta(dirHandle, getExtension));
      setSinPermiso(false);
    } catch (e) {
      onToast({ msg: `Error: ${e.message}`, type: "error" });
    }
    setCargando(false);
  };

  const vincularCarpeta = async () => {
    setCargando(true);
    try {
      const handle = await elegirCarpeta();
      if (!handle) { onToast({ msg: AVISO_SELECTOR_CANCELADO, type: "warn" }); setCargando(false); return; }

      const permiso = await verificarPermisoCarpeta(handle);
      if (!permiso) {
        onToast({ msg: "Sin permiso para acceder a la carpeta", type: "error" });
        setCargando(false);
        return;
      }

      setDirHandle(handle);
      setNombreCarpeta(handle.name);
      setSinPermiso(false);
      await recordarCarpeta(caso?.id, handle);
      revisarPronto();
      const lista = await leerArchivosCarpeta(handle, getExtension);
      setArchivos(lista);
    } catch (e) {
      onToast({ msg: `Error: ${e.message}`, type: "error" });
    }
    setCargando(false);
  };

  const crearYVincular = async () => {
    setCargando(true);
    try {
      const result = await crearCarpetaCaso({
        asegurado: caso?.asegurado,
        compania: caso?.compania_aseguradora,
        fechaSiniestro: caso?.fecha_siniestro,
      });
      if (!result) { onToast({ msg: AVISO_SELECTOR_CANCELADO, type: "warn" }); setCargando(false); return; }

      const { handle, nombre } = result;
      setDirHandle(handle);
      setNombreCarpeta(nombre);
      setSinPermiso(false);
      await recordarCarpeta(caso?.id, handle);
      revisarPronto();
      const lista = await leerArchivosCarpeta(handle, getExtension);
      setArchivos(lista);
      onToast({ msg: `Carpeta "${nombre}" creada y vinculada`, type: "success" });
    } catch (e) {
      console.error("[carpeta] crear:", e);
      onToast({ msg: mensajeErrorCarpeta(e), type: "error" });
    }
    setCargando(false);
  };

  const recargarCarpeta = async () => {
    if (!dirHandle) return;
    setCargando(true);
    try {
      const permiso = await verificarPermisoCarpeta(dirHandle);
      if (!permiso) {
        onToast({ msg: "Permiso revocado. Vinculá la carpeta de nuevo.", type: "error" });
        setDirHandle(null);
        setArchivos([]);
        setNombreCarpeta("");
        setCargando(false);
        return;
      }
      const lista = await leerArchivosCarpeta(dirHandle, getExtension);
      setArchivos(lista);
      setSinPermiso(false);
      revisarPronto();
    } catch (e) {
      onToast({ msg: `Error: ${e.message}`, type: "error" });
    }
    setCargando(false);
  };

  // Al guardar archivos desde afuera (ej: lo que mandó el cliente), se relee la carpeta
  useEffect(() => { if (version) recargarCarpeta(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [version]);

  const desvincularCarpeta = () => {
    Promise.resolve(olvidarCarpeta(caso?.id)).then(() => revisarPronto());
    setSinPermiso(false);
    setDirHandle(null);
    setArchivos([]);
    setNombreCarpeta("");
  };

  const handleRenombrado = (nombreAnterior, nuevoNombre, blob) => {
    setArchivos(prev => prev.map(a =>
      a.nombre === nombreAnterior
        ? { ...a, nombre: nuevoNombre, ext: getExtension(nuevoNombre), blob }
        : a
    ));
    revisarPronto();
  };

  const handleCategorizar = async (archivo, tipo) => {
    try {
      // El número sale de la carpeta en este momento: nunca pisa un archivo que haya llegado mientras tanto
      const nuevoNombre = await siguienteNombre(dirHandle, tipo, archivo.ext);
      await renombrarArchivoLocal(dirHandle, archivo, nuevoNombre);
      handleRenombrado(archivo.nombre, nuevoNombre, archivo.blob);
      onToast({ msg: `${archivo.nombre} → ${nuevoNombre}`, type: "success" });
    } catch (e) {
      onToast({ msg: `Error: ${e.message}`, type: "error" });
    }
  };

  if (!soportado) {
    return (
      <div style={{ background: Th.card2, border: `1px solid ${Th.border}`, borderRadius: "var(--r-sm)", padding: "12px 14px", marginTop: 14, fontSize: 12, color: Th.muted }}>
        La vinculación de carpeta local requiere Chrome o Edge. No disponible en este navegador.
      </div>
    );
  }

  return (
    <div style={{ marginTop: 16, borderTop: `1px solid ${Th.border}`, paddingTop: 16 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <div style={{ flex: 1 }}>
          <span style={{ fontSize: 13, fontWeight: 800, color: Th.text }}>Carpeta local</span>
          {nombreCarpeta && <span style={{ fontSize: 11, color: Th.muted, marginLeft: 8 }}>{nombreCarpeta}</span>}
        </div>

        {!dirHandle ? (
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={crearYVincular}
              disabled={cargando}
              style={{ background: "var(--ok)", border: "none", borderRadius: "var(--r-xs)", color: "var(--on-accent)", padding: "7px 14px", cursor: "pointer", fontSize: 12, fontWeight: 700, opacity: cargando ? 0.6 : 1 }}
            >
              {cargando ? "Creando..." : "Crear carpeta"}
            </button>
            <button
              onClick={vincularCarpeta}
              disabled={cargando}
              style={{ background: "var(--accent)", border: "none", borderRadius: "var(--r-xs)", color: "var(--on-accent)", padding: "7px 14px", cursor: "pointer", fontSize: 12, fontWeight: 700, opacity: cargando ? 0.6 : 1 }}
            >
              {cargando ? "Abriendo..." : "Vincular carpeta"}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={() => setGestorPdfAbierto(true)}
              style={{ background: "var(--accent)", border: "none", borderRadius: "var(--r-xs)", color: "var(--on-accent)", padding: "6px 12px", cursor: "pointer", fontSize: 13, fontWeight: 700 }}
            >
              Gestor de PDF
            </button>
            <button
              onClick={recargarCarpeta}
              disabled={cargando}
              title="Recargar archivos"
              style={{ background: Th.card2, border: `1px solid ${Th.border}`, borderRadius: "var(--r-xs)", color: Th.sub, padding: "6px 12px", cursor: "pointer", fontSize: 13 }}
            >
              {cargando ? "…" : "Actualizar"}
            </button>
            <button
              onClick={desvincularCarpeta}
              style={{ background: Th.card2, border: `1px solid ${Th.border}`, borderRadius: "var(--r-xs)", color: Th.muted, padding: "6px 12px", cursor: "pointer", fontSize: 12 }}
            >
              ✕ Desvincular
            </button>
          </div>
        )}
      </div>

      {gestorPdfAbierto && (
        <GestorPDF
          archivos={archivos}
          dirHandle={dirHandle}
          caso={caso}
          Th={Th}
          onToast={onToast}
          onGuardado={recargarCarpeta}
          onClose={() => setGestorPdfAbierto(false)}
        />
      )}

      {!dirHandle && (
        <div style={{ textAlign: "center", padding: "16px 0", color: Th.muted, fontSize: 12, background: Th.card2, borderRadius: "var(--r-sm)", border: `1px dashed ${Th.border}` }}>
          Vinculá una carpeta existente o creá una nueva para este caso
        </div>
      )}

      {dirHandle && sinPermiso && (
        <div style={{ textAlign: "center", padding: "14px 12px", color: Th.sub, fontSize: 12, background: Th.card2, borderRadius: "var(--r-sm)", border: `1px dashed ${Th.border}` }}>
          <div style={{ marginBottom: 8 }}>Carpeta recordada de la última vez. Chrome pide un toque para volver a abrirla.</div>
          <button onClick={darPermiso} disabled={cargando}
            style={{ background: "var(--accent)", border: "none", borderRadius: "var(--r-xs)", color: "var(--on-accent)", padding: "7px 14px", cursor: "pointer", fontSize: 12, fontWeight: 700, opacity: cargando ? 0.6 : 1 }}>
            {cargando ? "Abriendo..." : "Abrir carpeta"}
          </button>
        </div>
      )}

      {dirHandle && !sinPermiso && !cargando && archivos.length === 0 && (
        <div style={{ textAlign: "center", padding: "14px 0", color: Th.muted, fontSize: 12 }}>
          La carpeta no tiene archivos
        </div>
      )}

      {archivos.map(arch => (
        <ArchivoLocalRow
          key={arch.nombre}
          archivo={arch}
          dirHandle={dirHandle}
          Th={Th}
          onRenombrado={handleRenombrado}
          onCategorizar={handleCategorizar}
          onToast={onToast}
          onPreview={onPreview}
        />
      ))}
    </div>
  );
}