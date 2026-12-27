// Una sola ficha de caso abierta en toda la app: la última que se tocó. La ficha puede abrirse desde la pestaña
// o desde App (buscador, ficha de compañía, links), cada una con su propio estado; al abrir una se cierra la otra.
let actual = null;

// La llama CasoOverlay al aparecer, con la función que lo cierra. Devuelve cómo liberar el lugar al desaparecer.
export function ocuparFicha(cerrar) {
  const anterior = actual;
  const esta = { cerrar };
  actual = esta;
  anterior?.cerrar();
  return () => { if (actual === esta) actual = null; };
}
