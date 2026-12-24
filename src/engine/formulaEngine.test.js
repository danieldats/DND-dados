import test from "node:test";
import assert from "node:assert/strict";
import { evaluateFormula } from "./formulaEngine.js";

test("resuelve dados con un generador inyectado", () => {
  const result = evaluateFormula("1d20 + 4", [], [], {}, { rng: sides => sides });
  assert.equal(result.total, 24);
  assert.deepEqual(result.diceResults, [{ sides: 20, value: 20 }]);
});

test("mantiene solo el dado más alto", () => {
  const values = [2, 5];
  const result = evaluateFormula("2d6kh1", [], [], {}, { rng: () => values.shift() });
  assert.equal(result.total, 5);
  assert.deepEqual(result.diceResults, [{ sides: 6, value: 5 }]);
});

test("resuelve variables, asignaciones y funciones", () => {
  const result = evaluateFormula("base = FUE + COMP; max(base, 4) + floor(2.9)", [], [], { FUE: 3, COMP: 2 });
  assert.equal(result.total, 7);
});

test("rechaza funciones desconocidas", () => {
  assert.throws(() => evaluateFormula("noExiste(2)", [], [], {}), /Función desconocida/);
});
