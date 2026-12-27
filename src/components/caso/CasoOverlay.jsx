import CasoDetalle from "../../CasoUnificado.jsx";
import { useEffect, useRef } from "react";
import { useCompanias } from "./CompaniaSelector.jsx";
import { marcarRevisado } from "../../utils/storage.js";
import { ocuparFicha } from "../../utils/fichaAbierta.js";

// Abre la ficha de un caso como panel al costado de cualquier pantalla (la lista de atrás sigue a la vista). La ficha ya guarda su caso en Supabase;
// acá solo se refleja el cambio en memoria (sin volver a guardar todos los casos).
// Con onEliminarCaso (App.handleEliminarCaso: manda a la papelera y ofrece "Deshacer") muestra "Eliminar".
// Con `ficha` ({ caso, pasId, pestana }) y `setFicha`, el estado de quien la abre se actualiza solo.
export default function CasoOverlay({ ficha, setFicha, caso = ficha?.caso, pasId = ficha?.pasId, pestanaInicial = ficha?.pestana,
  onCambio = setFicha && (updated => setFicha(f => (f?.caso?.id === updated.id ? { ...f, caso: { ...updated, _pasId: f.pasId } } : f))), onClose = () => setFicha(null),
  casos, todosLosPas, onCasoLocal, onEliminarCaso, darkMode }) {
  const { companias, agregarCompania } = useCompanias(casos);

  // Si había otra ficha abierta desde otro lado, se cierra (guarda sola lo que tuviera sin guardar)
  const ultimo = useRef(null);
  ultimo.current = { id: caso?.id, onClose };
  useEffect(() => ocuparFicha(() => ultimo.current.id, () => ultimo.current.onClose()), []);

  // Abrir un caso nuevo del portal lo saca de la bandeja "Nuevos del portal"
  useEffect(() => {
    if (!caso || caso.origen !== "portal" || caso.revisado_en) return;
    marcarRevisado(caso.id).then(cambios => {
      if (!cambios) return;
      const { _pasId, _pasNombre, ...limpio } = caso;
      onCasoLocal(pasId, { ...limpio, ...cambios });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caso?.id]);

  if (!caso) return null;
  const pas = todosLosPas.find(p => String(p.id) === String(pasId));
  const pasNombre = pas?.nombre || caso._pasNombre || "";

  const eliminar = async () => { if (await onEliminarCaso(caso, pasId)) onClose(); };

  // ficha.lista ([{ id, pasId, nombre }], en el orden de la pantalla de atrás): anterior / siguiente sin volver a la lista.
  // El caso se toma de `casos` (lo último guardado), no de la foto que se sacó al abrir.
  const lista = setFicha && ficha?.lista;
  const pos = lista ? lista.findIndex(x => x.id === caso.id) : -1;
  const nav = pos >= 0 && lista.length > 1 ? { pos: pos + 1, total: lista.length, anterior: lista[pos - 1] || null, siguiente: lista[pos + 1] || null } : null;
  const irA = (destino, sentido, pestana) => {
    const fresco = (casos?.[String(destino.pasId)] || []).find(c => c.id === destino.id);
    if (!fresco) return;
    setFicha(f => ({ ...f, caso: { ...fresco, _pasId: String(destino.pasId) }, pasId: String(destino.pasId), pestana, entrada: sentido }));
  };

  return (
    <>
      <CasoDetalle key={caso.id || "nuevo"}
        nav={nav} onIrA={irA} entrada={ficha?.entrada}
        pestanaInicial={pestanaInicial} caso={caso} pasId={pasId} pasNombre={pasNombre} pasTelefono={(pas?.telefonos || [])[0] || ""} darkMode={darkMode}
        companias={companias} onAgregarCompania={agregarCompania}
        onUpdate={updated => {
          const { _pasId, _pasNombre, ...limpio } = updated;
          onCasoLocal(pasId, limpio);
          onCambio?.(updated);
        }}
        onClose={onClose}
        onEliminar={onEliminarCaso ? eliminar : undefined}
      />
    </>
  );
}
