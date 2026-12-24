import { getRuleset } from "../rulesets/index.js";

export const ABILITIES = Object.freeze(["FUE", "DES", "CON", "INT", "SAB", "CAR"]);
export const CONDITIONS = Object.freeze([
  "Agarrado", "Apresado", "Asustado", "Aturdido", "Cegado", "Derribado",
  "Envenenado", "Encantado", "Ensordecido", "Exhausto", "Incapacitado",
  "Invisible", "Paralizado", "Petrificado"
]);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const asText = (value, fallback = "") => typeof value === "string" ? value.trim() : fallback;
const asList = value => Array.isArray(value) ? value : [];

export function abilityModifier(score) {
  const numeric = Number(score);
  if (!Number.isFinite(numeric)) throw new TypeError("La puntuación de característica debe ser numérica.");
  return Math.floor((numeric - 10) / 2);
}

export function proficiencyBonus(level, edition = "2014") {
  const numeric = Number(level);
  if (!Number.isInteger(numeric) || numeric < 1 || numeric > 20) {
    throw new RangeError("El nivel debe estar entre 1 y 20.");
  }
  return getRuleset(edition).proficiencyBonus(numeric);
}

export function createCharacter(overrides = {}) {
  const base = {
    id: globalThis.crypto?.randomUUID?.() ?? `character-${Date.now()}`,
    schemaVersion: 1,
    edition: "2014",
    identity: { name: "Aventurero", playerName: "", className: "", subclass: "", species: "", background: "", alignment: "" },
    progression: { level: 1, experience: 0 },
    abilities: { FUE: 10, DES: 10, CON: 10, INT: 10, SAB: 10, CAR: 10 },
    combat: { maxHp: 10, currentHp: 10, tempHp: 0, armorClass: 10, initiativeBonus: 0, speed: 30, hitDice: "1d8", deathSaves: { successes: 0, failures: 0 } },
    proficiencies: { savingThrows: [], skills: [], armor: [], weapons: [], tools: [], languages: [] },
    resources: [],
    conditions: [],
    traits: [],
    equipment: [],
    attacks: [],
    spells: { ability: null, saveDc: null, attackBonus: null, known: [], prepared: [], slots: {} },
    notes: ""
  };
  return mergeCharacter(base, overrides);
}

function mergeCharacter(base, overrides) {
  const result = { ...base, ...overrides };
  for (const key of ["identity", "progression", "abilities", "combat", "proficiencies", "spells"]) {
    result[key] = { ...base[key], ...(overrides[key] ?? {}) };
  }
  result.combat.deathSaves = { ...base.combat.deathSaves, ...(overrides.combat?.deathSaves ?? {}) };
  result.proficiencies = { ...base.proficiencies, ...(overrides.proficiencies ?? {}) };
  result.spells.slots = { ...base.spells.slots, ...(overrides.spells?.slots ?? {}) };
  return result;
}

export function validateCharacter(character) {
  const errors = [];
  if (!character || typeof character !== "object") return ["La ficha debe ser un objeto."];
  try { getRuleset(character.edition); } catch { errors.push("Edición no válida: usa 2014 o 2024."); }
  const level = Number(character.progression?.level);
  if (!Number.isInteger(level) || level < 1 || level > 20) errors.push("El nivel debe estar entre 1 y 20.");
  for (const ability of ABILITIES) {
    const score = Number(character.abilities?.[ability]);
    if (!Number.isInteger(score) || score < 1 || score > 30) errors.push(`${ability}: la puntuación debe estar entre 1 y 30.`);
  }
  const { maxHp, currentHp, tempHp, armorClass, speed } = character.combat ?? {};
  if (!Number.isFinite(Number(maxHp)) || Number(maxHp) < 1) errors.push("Los PG máximos deben ser al menos 1.");
  if (!Number.isFinite(Number(currentHp)) || Number(currentHp) < 0) errors.push("Los PG actuales no pueden ser negativos.");
  if (!Number.isFinite(Number(tempHp)) || Number(tempHp) < 0) errors.push("Los PG temporales no pueden ser negativos.");
  if (!Number.isFinite(Number(armorClass)) || Number(armorClass) < 0) errors.push("La CA debe ser un número no negativo.");
  if (!Number.isFinite(Number(speed)) || Number(speed) < 0) errors.push("La velocidad debe ser un número no negativo.");
  if (Number(currentHp) > Number(maxHp)) errors.push("Los PG actuales no pueden superar los PG máximos.");
  for (const condition of asList(character.conditions)) {
    if (!CONDITIONS.includes(condition)) errors.push(`Condición no reconocida: ${condition}.`);
  }
  return errors;
}

export function getSkillModifier(character, skillName) {
  const ruleset = getRuleset(character.edition);
  const skill = ruleset.skills.find(item => item.name === skillName);
  if (!skill) throw new RangeError(`Habilidad desconocida: ${skillName}`);
  const ability = abilityModifier(character.abilities[skill.ability]);
  const trained = asList(character.proficiencies?.skills).includes(skillName);
  return ability + (trained ? proficiencyBonus(character.progression.level, character.edition) : 0);
}

export function applyDamage(character, amount) {
  const damage = Math.max(0, Math.floor(Number(amount) || 0));
  const next = structuredClone(character);
  const absorbed = Math.min(Number(next.combat.tempHp) || 0, damage);
  next.combat.tempHp = (Number(next.combat.tempHp) || 0) - absorbed;
  next.combat.currentHp = Math.max(0, Number(next.combat.currentHp) - (damage - absorbed));
  return next;
}

export function applyHealing(character, amount) {
  const healing = Math.max(0, Math.floor(Number(amount) || 0));
  const next = structuredClone(character);
  next.combat.currentHp = Math.min(Number(next.combat.maxHp), Number(next.combat.currentHp) + healing);
  return next;
}

export function setCondition(character, condition, active = true) {
  if (!CONDITIONS.includes(condition)) throw new RangeError(`Condición desconocida: ${condition}`);
  const current = new Set(asList(character.conditions));
  if (active) current.add(condition); else current.delete(condition);
  return { ...character, conditions: [...current] };
}

export function normalizeCharacter(input) {
  const character = createCharacter(input);
  character.identity = Object.fromEntries(Object.entries(character.identity).map(([key, value]) => [key, asText(value)]));
  character.resources = asList(character.resources);
  character.conditions = [...new Set(asList(character.conditions))];
  character.traits = asList(character.traits);
  character.equipment = asList(character.equipment);
  character.attacks = asList(character.attacks);
  character.notes = asText(character.notes);
  const errors = validateCharacter(character);
  if (errors.length) throw new AggregateError(errors.map(message => new Error(message)), "La ficha contiene datos no válidos.");
  return character;
}
