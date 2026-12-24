export const dnd2014 = Object.freeze({
  id: "2014",
  label: "D&D 5e (2014)",
  abilityScores: ["FUE","DES","CON","INT","SAB","CAR"],
  proficiencyBonus(level) { return Math.floor((Math.max(1, Math.min(20, Number(level))) - 1) / 4) + 2; },
  skills: [
  {
    "name": "Acrobacias",
    "ability": "DES"
  },
  {
    "name": "Trato con animales",
    "ability": "SAB"
  },
  {
    "name": "Arcanos",
    "ability": "INT"
  },
  {
    "name": "Atletismo",
    "ability": "FUE"
  },
  {
    "name": "Engaño",
    "ability": "CAR"
  },
  {
    "name": "Historia",
    "ability": "INT"
  },
  {
    "name": "Interpretación",
    "ability": "CAR"
  },
  {
    "name": "Intimidación",
    "ability": "CAR"
  },
  {
    "name": "Investigación",
    "ability": "INT"
  },
  {
    "name": "Medicina",
    "ability": "SAB"
  },
  {
    "name": "Naturaleza",
    "ability": "INT"
  },
  {
    "name": "Percepción",
    "ability": "SAB"
  },
  {
    "name": "Perspicacia",
    "ability": "SAB"
  },
  {
    "name": "Persuasión",
    "ability": "CAR"
  },
  {
    "name": "Religión",
    "ability": "INT"
  },
  {
    "name": "Juego de manos",
    "ability": "DES"
  },
  {
    "name": "Sigilo",
    "ability": "DES"
  },
  {
    "name": "Supervivencia",
    "ability": "SAB"
  }
],
  character: { maxLevel: 20, spellcastingAbilityKey: "spellcastingAbility" }
});
