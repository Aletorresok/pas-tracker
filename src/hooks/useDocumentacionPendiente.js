import { useEffect, useMemo, useState } from "react";
import { useControlDocumentos } from "../utils/controlDocumentos.js";
import { faltantesDe } from "../utils/documentacion.js";
import { pendientesRecepcion, escucharRecepcion } from "../utils/subidasCliente.js";
import { tiposAdjuntos } from "../utils/adjuntosPas.js";

// Casos con documentación pendiente, según la última revisión de la carpeta: los que se están juntando (Documentación
// pendiente) y los que tienen un ofrecimiento sin la constancia de CBU. No vuelve a pedir lo que el cliente o el PAS ya
// subieron y todavía está en la nube (recibidos).
// Devuelve { filas: [{ caso, control, faltan, recibidos }], sinCarpeta: [{ caso, control }] }
export function useDocumentacionPendiente(allCasos) {
  const { porCaso } = useControlDocumentos();
  const [subidos, setSubidos] = useState({});   // { [caso]: [tipos] } que mandó el cliente
  const [adjuntos, setAdjuntos] = useState({}); // { [caso]: [tipos] } que adjuntó el PAS

  useEffect(() => {
    const cargar = () => pendientesRecepcion().then(lista => {
      const porId = {};
      (lista || []).forEach(s => { (porId[s.caso_id] ||= []).push(s.tipo); });
      setSubidos(porId);
    });
    cargar();
    return escucharRecepcion(cargar);
  }, []);

  const base = useMemo(() => allCasos.filter(c => ["doc_pendiente", "con_ofrecimiento"].includes(c.estado) && porCaso[c.id]), [allCasos, porCaso]);

  // Lo que el PAS adjuntó en el portal: solo se consulta en los casos donde falta algo de lo suyo
  const aConsultar = base.filter(c => c.origen === "portal" && c.estado === "doc_pendiente" && porCaso[c.id].encontrada && faltantesDe(c, porCaso[c.id].tipos).pas.length)
    .map(c => `${c._pasId}/${c.id}`).sort().join(",");
  useEffect(() => {
    if (!aConsultar) return;
    let vivo = true;
    Promise.all(aConsultar.split(",").map(async par => { const [pas, id] = par.split("/"); return [id, await tiposAdjuntos(pas, id)]; }))
      .then(pares => { if (vivo) setAdjuntos(Object.fromEntries(pares)); });
    return () => { vivo = false; };
  }, [aConsultar]);

  return useMemo(() => {
    const filas = [], sinCarpeta = [];
    base.forEach(caso => {
      const control = porCaso[caso.id];
      const juntando = caso.estado === "doc_pendiente";
      if (!control.encontrada) { if (juntando) sinCarpeta.push({ caso, control }); return; }
      const nube = [...new Set([...(subidos[caso.id] || []), ...(adjuntos[caso.id] || [])])];
      const recibidos = nube.filter(t => t !== "OTRO" && !(control.tipos[t] > 0));
      let faltan = faltantesDe(caso, control.tipos, recibidos);
      if (!juntando) faltan = { pas: [], cliente: faltan.cliente.filter(t => t === "CBU"), bloquean: [], total: faltan.cliente.includes("CBU") ? 1 : 0 };
      if (faltan.total || (juntando && recibidos.length)) filas.push({ caso, control, faltan, recibidos });
    });
    // Primero los que están más cerca de poder presentarse
    filas.sort((a, b) => a.faltan.bloquean.length - b.faltan.bloquean.length || a.faltan.total - b.faltan.total || String(a.caso.asegurado).localeCompare(String(b.caso.asegurado)));
    return { filas, sinCarpeta };
  }, [base, porCaso, subidos, adjuntos]);
}
