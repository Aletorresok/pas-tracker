# Instrucciones de revisión

Acá una falla grave es: que un PAS o un cliente vea datos de otro (RLS, filtros por `pas_id`, links a fichas), que un monto, honorario o plazo procesal se calcule mal, o que un texto público hable de costos, honorarios o gratuidad o prometa resultados. Eso es siempre Importante.

- Cada afirmación sobre el comportamiento necesita archivo y línea como prueba.
- Si un error es parte de un patrón, decilo, para que se arreglen todos los casos.
- Cuando cambia un SQL o una función de Supabase, revisá que las políticas RLS sigan cubriendo al portal y a la vista del cliente.
- Cuando cambia algo de plazos, intereses o finanzas (`utils/plazos.js`, `intereses.js`, `finanzas.js`), revisá días hábiles, redondeos y fechas vacías.
- Salteá `package-lock.json`, `dist/`, `docs/archivo/` y lo que ya revisa `scripts/check.sh` (lint, colores, radios, emojis).
- Estilo y nombres son Detalle. Informá cinco como máximo.
