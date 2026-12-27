// Pruebas de los recordatorios a PAS interesados (src/utils/recordatoriosPas.js) — correr con:
//   node docs/plan-funciones/codigo/recordatoriosPas.test.mjs
// Todos los nombres y teléfonos son inventados.
import assert from "node:assert/strict";
import { proximoRecordatorio, recordatorioPendiente, pendientesDeRecordar, fueInteresado, recordatorioSinContestar, textoRecordatorio } from "../../../src/utils/recordatoriosPas.js";
import { cambiosRespuesta, contactoSinRespuesta, deshacerRespuesta } from "../../../src/utils/respuestasPas.js";
globalThis.window = { location: { origin: "https://ejemplo.test" } };

const interes = { id: "a", fecha: "2026-01-01", resultados: ["interesado"], canal: null };
const mandado = (fecha, k, contesto = fecha) => {
  const e = { id: fecha, fecha, canal: "whatsapp", respuesta: null, resultados: ["recordatorio_interesado"] };
  return k ? { ...e, ...cambiosRespuesta(e, k, contesto) } : e;
};
const salteado = fecha => ({ id: fecha, fecha, resultados: ["recordatorio_salteado"], canal: null });
const prox = (...e) => { const r = proximoRecordatorio([interes, ...e]); return r && [r.etapa, r.vence]; };

// 10 días, 30 días, cada 90
assert.deepEqual(prox(), [1, "2026-01-11"]);
assert.equal(recordatorioPendiente([interes], "2026-01-10"), null);
assert.equal(recordatorioPendiente([interes], "2026-01-11").etapa, 1);
assert.equal(recordatorioPendiente([interes], "2026-03-01").etapa, 2, "si ya pasaron 30 días va directo el segundo");
assert.deepEqual(prox(mandado("2026-01-11", "no_respondio")), [2, "2026-01-31"]);
assert.deepEqual(prox(mandado("2026-01-28", "no_respondio")), [2, "2026-02-07"], "nunca a menos de 10 días del anterior");
assert.deepEqual(prox(mandado("2026-01-11", "interesado"), mandado("2026-01-31", "interesado")), [3, "2026-05-01"]);
// contar desde que contestó, no desde que se le escribió
assert.equal(proximoRecordatorio([{ ...interes, respuesta_fecha: "2026-01-05" }]).vence, "2026-01-15");
// cortes
assert.equal(prox(mandado("2026-01-11", "no_respondio"), mandado("2026-01-31", "no_respondio")), null, "dos seguidos sin contestar");
assert.deepEqual(prox(mandado("2026-01-11", "no_respondio"), mandado("2026-01-31", "interesado"), mandado("2026-05-01", "no_respondio")), [3, "2026-07-30"], "no son seguidos");
assert.equal(prox(mandado("2026-01-11", "no_respondio"), salteado("2026-01-31"), mandado("2026-05-01", "no_respondio")), null, "saltear no corta la racha");
assert.equal(prox(mandado("2026-01-11", "no_quiso")), null);
assert.equal(prox({ id: "x", fecha: "2026-01-11", resultados: ["sin_recordatorios"] }), null);
assert.equal(prox({ id: "x", fecha: "2026-01-31", resultados: ["recordatorio_interesado"], canal: null }), null, "recordatorio viejo: decía que no le volvía a escribir");
assert.equal(prox(mandado("2026-01-11")), null, "falta marcar qué contestó");
// saltear pasa al siguiente
assert.deepEqual(prox(salteado("2026-01-11")), [2, "2026-01-31"]);
// un "Interesado" nuevo vuelve a empezar
assert.deepEqual(prox(mandado("2026-01-11", "no_quiso"), { ...interes, id: "b", fecha: "2026-06-01" }), [1, "2026-06-11"]);
assert.equal(proximoRecordatorio([]), null);
assert.equal(proximoRecordatorio(undefined), null);

// la lista de la tarde pregunta por el recordatorio, y marcar o deshacer conserva que lo fue
const m = mandado("2026-01-11");
assert.equal(contactoSinRespuesta([interes, m]), m);
assert.deepEqual(cambiosRespuesta(m, "no_quiso").resultados, ["recordatorio_interesado", "respondio_negativo"]);
assert.deepEqual(deshacerRespuesta(mandado("2026-01-11", "interesado")).resultados, ["recordatorio_interesado"]);
assert.deepEqual(cambiosRespuesta({ resultados: [] }, "interesado").resultados, ["interesado"]);
assert.ok(recordatorioSinContestar([interes, mandado("2026-01-11", "no_respondio")]));
assert.equal(recordatorioSinContestar([interes, m]), null);
assert.equal(fueInteresado([interes, mandado("2026-01-11", "no_quiso")]), false);
assert.equal(fueInteresado([interes, mandado("2026-01-11", "no_respondio")]), true);

// no aparecen los que derivan, los descartados ni los que ya tienen un caso
const pas = ["1", "2", "3", "4"].map(id => ({ id, nombre: "PRUEBA ROBERTO" }));
const historial = Object.fromEntries(pas.map(p => [p.id, [interes]]));
assert.deepEqual(pendientesDeRecordar({ pas, historial, derivadores: { 1: true }, descartados: { 2: true }, casos: { 3: [{ id: 9 }] }, hoy: "2026-01-20" }).map(x => x.pas.id), ["4"]);

// textos: sin costos ni comisión, y tres motivos distintos
const textos = [{ etapa: 1 }, { etapa: 2 }, ...[2, 3, 4].map(vuelta => ({ etapa: 3, vuelta }))].map(r => textoRecordatorio("PRUEBA ROBERTO", r));
assert.equal(new Set(textos).size, 5);
textos.forEach(t => { assert.match(t, /^Hola Roberto, /); assert.doesNotMatch(t, /comisi|honorario|gratis|gratuit|costo|adelanta|\$|%/i); });
console.log("Recordatorios a PAS: todo bien");
