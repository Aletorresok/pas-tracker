import { CarpetaLocal } from "../CarpetaLocal.jsx";
import DocumentacionCaso from "./DocumentacionCaso.jsx";
import Boton from "../ui/Boton.jsx";
import { linkBuscarEnDrive } from "../../utils/carpeta.js";
import { useState } from "react";

// Documentos del caso: la carpeta local vinculada (File System Access). Los documentos se guardan solo en la PC.
export default function CasoDocumentos({ versionCarpeta, Th, caso, setToast, setPreviewArchivo, dirHandleRef }) {
  const [vinculada, setVinculada] = useState(0); // al confirmar la carpeta del caso, se vuelve a abrir
  const enDrive = linkBuscarEnDrive(caso.asegurado);
  return (
    <div style={{ background: Th.card, border: `1px solid ${Th.border}`, borderRadius: "var(--r-md)", boxShadow: "var(--sh-1)", padding: 16, marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <span style={{ fontSize: 13, fontWeight: 800, color: Th.text }}>Documentos del caso</span>
        {enDrive && <Boton tamaño="sm" icono="externo" onClick={() => window.open(enDrive, "_blank", "noopener")}>Buscar en Drive</Boton>}
      </div>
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
