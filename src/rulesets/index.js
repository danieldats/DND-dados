import { dnd2014 } from "./2014.js";
import { dnd2024 } from "./2024.js";

export const RULESETS = Object.freeze({ "2014": dnd2014, "2024": dnd2024 });
export function getRuleset(id) {
  const ruleset = RULESETS[String(id)];
  if (!ruleset) throw new Error(`Edición de reglas no soportada: ${id}`);
  return ruleset;
}
