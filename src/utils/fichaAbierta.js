// Una sola ficha de caso abierta en toda la app: la última que se tocó. La ficha puede abrirse desde la pestaña
// o desde App (buscador, ficha de compañía, links), cada una con su propio estado; al abrir una se cierra la otra.
let actual = null;

// La llama CasoOverlay al aparecer: qué caso muestra (función, porque cambia con anterior / siguiente) y cómo cerrarlo.
// Devuelve cómo liberar el lugar al desaparecer.
export function ocuparFicha(casoId, cerrar) {
  // El mismo caso ya está abierto: queda esa ficha, que puede tener algo escrito sin guardar
  if (actual && casoId() && actual.casoId() === casoId()) { cerrar(); return () => {}; }
  const anterior = actual;
  const esta = { casoId, cerrar };
  actual = esta;
  anterior?.cerrar();
  return () => { if (actual === esta) actual = null; };
}
