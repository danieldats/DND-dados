import test from "node:test";
import assert from "node:assert/strict";
import {
  abilityModifier, applyDamage, applyHealing, createCharacter, getSkillModifier,
  normalizeCharacter, proficiencyBonus, setCondition, validateCharacter
} from "./character.js";

test("modificadores de característica usan redondeo hacia abajo", () => {
  assert.equal(abilityModifier(9), -1);
  assert.equal(abilityModifier(10), 0);
  assert.equal(abilityModifier(18), 4);
});

test("bonificador de competencia respeta niveles y edición", () => {
  assert.equal(proficiencyBonus(1, "2014"), 2);
  assert.equal(proficiencyBonus(5, "2024"), 3);
  assert.equal(proficiencyBonus(17, "2014"), 6);
  assert.throws(() => proficiencyBonus(0), RangeError);
});

test("ficha completa tiene estructura estable y permite extensiones", () => {
  const character = createCharacter({ identity: { name: "Aria", className: "Pícara" }, progression: { level: 5 } });
  assert.equal(character.identity.name, "Aria");
  assert.equal(character.identity.className, "Pícara");
  assert.equal(character.progression.level, 5);
  assert.ok(Array.isArray(character.equipment));
  assert.ok(character.spells.slots);
  assert.deepEqual(validateCharacter(character), []);
});

test("habilidades suman competencia solo si está entrenada", () => {
  const character = createCharacter({
    edition: "2014",
    progression: { level: 5 },
    abilities: { DES: 16 },
    proficiencies: { skills: ["Sigilo"] }
  });
  assert.equal(getSkillModifier(character, "Sigilo"), 6);
  assert.equal(getSkillModifier(character, "Acrobacias"), 3);
});

test("daño consume PG temporales antes que PG reales y curación no supera máximo", () => {
  const character = createCharacter({ combat: { maxHp: 20, currentHp: 15, tempHp: 4 } });
  const damaged = applyDamage(character, 7);
  assert.equal(damaged.combat.tempHp, 0);
  assert.equal(damaged.combat.currentHp, 12);
  assert.equal(applyHealing(damaged, 50).combat.currentHp, 20);
  assert.equal(character.combat.currentHp, 15);
});

test("condiciones se añaden y eliminan sin duplicados", () => {
  const character = createCharacter();
  const affected = setCondition(setCondition(character, "Envenenado"), "Envenenado");
  assert.deepEqual(affected.conditions, ["Envenenado"]);
  assert.deepEqual(setCondition(affected, "Envenenado", false).conditions, []);
  assert.throws(() => setCondition(character, "Confuso"), RangeError);
});

test("normalización rechaza fichas inválidas", () => {
  assert.throws(() => normalizeCharacter({ progression: { level: 30 } }), AggregateError);
});
