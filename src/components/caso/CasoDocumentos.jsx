import { CarpetaLocal } from "../CarpetaLocal.jsx";
import DocumentacionCaso from "./DocumentacionCaso.jsx";
import { useState } from "react";

// Documentos del caso: la carpeta local vinculada (File System Access). Los documentos se guardan solo en la PC.
export default function CasoDocumentos({ versionCarpeta, Th, caso, setToast, setPreviewArchivo, dirHandleRef }) {
  const [vinculada, setVinculada] = useState(0); // al confirmar la carpeta del caso, se vuelve a abrir
  return (
    <div style={{ background: Th.card, border: `1px solid ${Th.border}`, borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", padding: 16, marginBottom: 16 }}>
      <div style={{ fontSize: 13, fontWeight: 800, color: Th.text, marginBottom: 14 }}>Documentos del caso</div>
      <DocumentacionCaso caso={caso} setToast={setToast} onVinculada={() => setVinculada(v => v + 1)} />
      <CarpetaLocal
        key={vinculada}
        Th={Th}
        onToast={setToast}
        onPreview={arch => setPreviewArchivo(arch)}
        caso={caso}
        onDirHandleChange={h => { dirHandleRef.current = h; }}
        version={versionCarpeta}
      />
    </div>
  );
}
