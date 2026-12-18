# ATG Lex

App de un estudio jurídico de Argentina (reclamos por choques, expedientes, finanzas), con un portal para los productores de seguros (PAS) y una vista para los clientes. La app del estudio la uso yo solo, desde Chrome en la PC y en Android, así que cada pantalla tiene que andar bien en celular.

## Terminado quiere decir
- `bash scripts/check.sh` pasa (lint, compilación, convenciones y pantallas sin login). Mostrá la salida al final.
- Si cambió algo visible, seguiste `.claude/skills/verify/SKILL.md` y miraste las capturas.
- `docs/PENDIENTES.md` está al día: se borra lo que se cerró y se agrega lo que quedó abierto.

Trabajo solo, así que tomá vos las decisiones chicas y confirmá a medida que avanzás. Abrí un PR que diga cómo lo probaste, qué SQL corriste y cómo se revierte. El merge lo hago yo, porque merge a `main` publica en producción (Vercel).

## Base de datos (Supabase)
- Podés correr SQL con el conector de Supabase. Guardá cada cambio de estructura en `sql/AAAA-MM-DD_NN_nombre.sql` y actualizá `schema.sql`, porque es el único historial de la base.
- Antes de borrar o reescribir datos, hacé una copia en una tabla `backup_…`: la base es la de producción y no hay otra de prueba.
- Archivos SQL y de Edge Functions de menos de 100 líneas (si hace falta, partes b, c…): copiados desde el celular o pegados en el panel se cortan en la línea 100.
- En `pas_casos` usá `patente` y `compania_aseguradora`. Las columnas `dominio` y `compania` siguen en la base pero son viejas y no se actualizan.
- Los datos de una compañía salen siempre del directorio (`utils/companias.js`) y la ficha se abre con `abrirCompania(nombre)`, para que haya una sola versión de cada compañía.

## Textos públicos
En la página /reclamo y /consulta, la vista del cliente, el portal y la demo del PAS, los mensajes y los videos: nada sobre costos, honorarios ni gratuidad, y nada que prometa resultados. Lo exige el Código de Ética de la abogacía.

## Interfaz
- Limpia y con aire, clara antes que vistosa. Preferí filas en una sola superficie antes que tarjetas dentro de tarjetas.
- Colores, radios y sombras solo con los tokens de `src/index.css` (`var(--…)`, `alpha()` de `utils/theme.js`), porque hay temas claro/oscuro y cuatro acentos. El dorado `--marca` es solo para el logo.
- Nada importante aparece solo al pasar el mouse: en el celular no hay mouse.
- Tocar un ítem lo abre. Click derecho (mantener apretado en Android) abre sus acciones, con los ítems de `utils/menus.js` para que el menú sea igual en todas las pantallas. Sin arrastrar para reordenar: se probó y no se usaba.
- Pestañas con `lazy()` y librerías pesadas (xlsx, jsPDF, pdf.js, pdf-lib) con `await import()` al usarlas, porque la app se abre mucho desde el celular.
- Íconos con `<Icono>`, sin emojis. Textos, nombres y comentarios en español rioplatense (voseo).
