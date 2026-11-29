import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabase.js";
import { useRealtimeAcciones } from "./useRealtimeSync.js";
import { fechaLocalISO } from "../utils/formatters.js";

const nuevoId = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
};

const ordenar = xs => [...xs].sort((a, b) => (String(a.fecha) < String(b.fecha) ? 1 : String(a.fecha) > String(b.fecha) ? -1 : 0));

// Lo de hoy se guarda con la hora, para que quede arriba de lo anterior del mismo día; otra fecha, tal cual (YYYY-MM-DD)
const fechaParaGuardar = fecha => (!fecha || fecha === fechaLocalISO() ? new Date().toISOString() : fecha);

// Bitácora de un caso o expediente (tabla `acciones`, `caso_id` = id del caso o del expediente).
// Guardar, editar y borrar se ven al instante (sin esperar a la base) y se deshacen si la base da error.
// Antes cada movimiento esperaba dos viajes seguidos (guardar + releer toda la bitácora) y bloqueaba el campo.
// onError(mensaje): para mostrar el aviso. Devuelve { acciones, cargando, crear, actualizar, eliminar, recargar }.
export function useBitacora(id, { onError } = {}) {
  const [acciones, setAcciones] = useState([]);
  const [cargando, setCargando] = useState(false);
  const yaCargo = useRef(false);
  const avisar = useRef(onError);
  avisar.current = onError;

  const recargar = useCallback(async () => {
    if (!id) return;
    // "Cargando…" solo la primera vez: después se relee en silencio (realtime, ofertas, cambios de etapa)
    if (!yaCargo.current) setCargando(true);
    const { data, error } = await supabase.from("acciones").select("*").eq("caso_id", id).order("fecha", { ascending: false });
    if (!error) {
      // Lo que se está guardando todavía no vuelve en la lectura: se conserva
      setAcciones(prev => ordenar([...(data || []), ...prev.filter(a => a._guardando && !(data || []).some(d => d.id === a.id))]));
      yaCargo.current = true;
    }
    setCargando(false);
  }, [id]);

  useEffect(() => { yaCargo.current = false; setAcciones([]); recargar(); }, [recargar]);
  useRealtimeAcciones(id, recargar);

  // visible_pas / visible_cliente / texto_cliente: solo se mandan si vienen (dependen de los SQL 35 y 43)
  const crear = useCallback(async ({ fecha, descripcion, ...extra }) => {
    if (!id || !descripcion?.trim()) return false;
    const fila = { id: nuevoId(), caso_id: id, tipo: "nota", fecha: fechaParaGuardar(fecha), descripcion: descripcion.trim(), ...extra };
    setAcciones(prev => ordenar([{ ...fila, _guardando: true }, ...prev]));
    const { error } = await supabase.from("acciones").insert(fila);
    if (error) {
      setAcciones(prev => prev.filter(a => a.id !== fila.id));
      avisar.current?.("No se guardó el movimiento: " + error.message);
      return false;
    }
    setAcciones(prev => prev.map(a => (a.id === fila.id ? { ...a, _guardando: false } : a)));
    return true;
  }, [id]);

  const actualizar = useCallback(async ({ id: accionId, fecha, descripcion, ...extra }) => {
    const cambios = { descripcion, tipo: "nota", ...extra, ...(fecha ? { fecha } : {}) };
    let anterior = null;
    setAcciones(prev => ordenar(prev.map(a => { if (a.id !== accionId) return a; anterior = a; return { ...a, ...cambios }; })));
    const { error } = await supabase.from("acciones").update(cambios).eq("id", accionId);
    if (error) {
      if (anterior) setAcciones(prev => ordenar(prev.map(a => (a.id === accionId ? anterior : a))));
      avisar.current?.("No se guardó el cambio: " + error.message);
      return false;
    }
    return true;
  }, []);

  const eliminar = useCallback(async accionId => {
    if (!window.confirm("¿Eliminar este movimiento?")) return false;
    let quitada = null;
    setAcciones(prev => prev.filter(a => { if (a.id === accionId) { quitada = a; return false; } return true; }));
    const { error } = await supabase.from("acciones").delete().eq("id", accionId);
    if (error) {
      if (quitada) setAcciones(prev => ordenar([quitada, ...prev]));
      avisar.current?.("No se eliminó: " + error.message);
      return false;
    }
    return true;
  }, []);

  return { acciones, cargando, crear, actualizar, eliminar, recargar };
}
