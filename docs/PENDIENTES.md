# Pendientes

Lo que sigue abierto (pasado de `Context.md` el 18/12/2026; el historial completo quedó en `docs/archivo/Context.md`). Al cerrar algo, se borra de acá: el detalle queda en el PR.

## Del lado del usuario
- Cargar los expedientes reales (borrador del Drive, carpeta "Causas"): confirmar cuáles siguen en trámite y pasar número, juzgado y jurisdicción.
  - Civil: Dorta Vargas Sucesión · Sucesión Lescano / Perez · Bustos Joaquín c/ Sancor Salud · Gaveglio Quiebra · Salomone (ejecución de honorarios) · Vogel Valeria Sucesión · Venier Sucesión.
  - Familia: Cafardo Mariana · Godoy Lourdes · Alegre Irene Soledad c/ Rodas Jorge Gabriel s/ Alimentos · Cisternas Eyeralde Ramiro · Atala Micaela s/ Divorcio · Bogado Daiana Soledad.
  - Consumidor: Torres Gaveglio c/ BNA · Sanchez Guillermo c/ Telecom.
  - Laboral: Zapata Bruno c/ Coop. Nueva Generación Ltda. · Laco Juan Pablo · CEV.
  - Después, ver si a la ficha de expediente le falta algo (partes, audiencias, honorarios regulados).
- Probar /reclamo en el celular con una consulta real: que llegue el mail y aparezca en Hoy.
- Revisar en Herramientas → Calculadora de plazos → Catálogo los plazos que dicen "Revisar norma".
- Pegar el encabezado `public/mail/encabezado.png` en las plantillas de EmailJS.
- Video de presentación de 1 minuto como máximo: guion y tomas.

## Ideas
- Captación: link personal para que el cliente recomiende (`?ref=`), pedido de reseña en Google al cobrar, bandeja con historial de consultas.
- Biblioteca: "Fallos útiles" en la ficha del caso con "Citar" en el escrito; pegar un link de SAIJ/JUBA y armar la ficha. Huecos del relevamiento en `docs/biblioteca/README.md`.
- Vista del cliente (patente + DNI): hacerla más cómoda que escribir por WhatsApp.
- Carga del caso desde la denuncia con IA: descartada por ahora (costo).

## Deuda técnica
- IDs de PAS inconsistentes: `pas_contactos.id` es texto; `pas_id` en el resto es integer.
- Faltan claves primarias e índices en `schema.sql` (el export no los incluyó).
- PIN fijo en `LoginGate.jsx` y el repo es público: hoy la seguridad real es la cuenta de Supabase + RLS.
- Muchos avisos de ESLint (`exhaustive-deps`): no rompen, pero conviene revisarlos al tocar cada archivo.
