function tokenize(input) {
  const tokens = [];
  const s = input;
  let i = 0;
  while (i < s.length) {
    if (/\s/.test(s[i])) {
      i += 1;
      continue;
    }
    const rest = s.slice(i);
    let m;
    if ((m = rest.match(/^"((?:[^"\\]|\\.)*)"/))) {
      const text = m[1].replace(/\\(.)/g, "$1");
      tokens.push({ type: "string", value: text });
      i += m[0].length;
      continue;
    }
    if ((m = rest.match(/^(\d*)d(\d+)((?:r{1,2}\d+|k[hl]\d+)*)/i))) {
      tokens.push({
        type: "dice",
        count: m[1] ? parseInt(m[1], 10) : 1,
        hasCount: m[1] !== "",
        sides: parseInt(m[2], 10),
        mods: m[3] || "",
      });
      i += m[0].length;
      continue;
    }
    if ((m = rest.match(/^\d+(\.\d+)?/))) {
      tokens.push({ type: "number", value: parseFloat(m[0]) });
      i += m[0].length;
      continue;
    }
    // Referencias a objetos: objetos:espada, objetos:"espada larga", objetos:botas.ataque
    if ((m = rest.match(/^objetos:(?:"[^"]*"|[A-Za-z0-9ÁÉÍÓÚÑáéíóúñ_]+)(?:\.[A-Za-z_][A-Za-z0-9_]*)?/i))) {
      tokens.push({ type: "ident", value: m[0] });
      i += m[0].length;
      continue;
    }
    if ((m = rest.match(/^[A-Za-zÁÉÍÓÚÑáéíóúñ_][A-Za-z0-9ÁÉÍÓÚÑáéíóúñ_.:]*/))) {
      tokens.push({ type: "ident", value: m[0] });
      i += m[0].length;
      continue;
    }
    if ((m = rest.match(/^(==|!=|>=|<=|&&|\|\|)/))) {
      tokens.push({ type: "op", value: m[0] });
      i += m[0].length;
      continue;
    }
    if ("+-*/(),<>;=".includes(rest[0])) {
      tokens.push({ type: "op", value: rest[0] });
      i += 1;
      continue;
    }
    throw new Error(`Símbolo no reconocido cerca de "${rest.slice(0, 6)}"`);
  }
  return tokens;
}

function rollDice(count, sides, modsStr, trace, diceResults, rng) {
  const mods = [...modsStr.matchAll(/r{1,2}\d+|k[hl]\d+/gi)].map((m) => m[0]);
  let rerollAlways = null,
    rerollOnce = null,
    keepHigh = null,
    keepLow = null;
  for (const t of mods) {
    if (/^rr/i.test(t)) rerollAlways = parseInt(t.slice(2), 10);
    else if (/^r/i.test(t)) rerollOnce = parseInt(t.slice(1), 10);
    else if (/^kh/i.test(t)) keepHigh = parseInt(t.slice(2), 10);
    else if (/^kl/i.test(t)) keepLow = parseInt(t.slice(2), 10);
  }

  const rolls = [];
  for (let n = 0; n < count; n++) {
    let val = rng(sides);
    let history = [val];
    if (rerollAlways !== null) {
      let attempts = 0;
      while (val === rerollAlways && attempts < 100) {
        val = rng(sides);
        history.push(val);
        attempts++;
      }
    } else if (rerollOnce !== null && val === rerollOnce) {
      val = 1 + Math.floor(Math.random() * sides);
      history.push(val);
    }
    rolls.push({ value: val, history });
  }

  let kept = rolls;
  let note = "";
  if (keepHigh !== null) {
    kept = [...rolls].sort((a, b) => b.value - a.value).slice(0, keepHigh);
    note = ` → se queda con ${kept.map((r) => r.value).join(", ")}`;
  } else if (keepLow !== null) {
    kept = [...rolls].sort((a, b) => a.value - b.value).slice(0, keepLow);
    note = ` → se queda con ${kept.map((r) => r.value).join(", ")}`;
  }
  const total = kept.reduce((s, r) => s + r.value, 0);
  const rollsText = rolls
    .map((r) => (r.history.length > 1 ? r.history.join("→") : `${r.value}`))
    .join(", ");
  trace.push(`${count}d${sides}${modsStr} → [${rollsText}]${note} = ${total}`);
  if (diceResults) {
    kept.forEach((r) => diceResults.push({ sides, value: r.value }));
  }
  return total;
}

function parseExpr(tokens, getVar, trace, diceResults, rng) {
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseArgs() {
    const args = [parseOr()];
    while (peek() && peek().type === "op" && peek().value === ",") {
      next();
      args.push(parseOr());
    }
    return args;
  }

  function parsePrimary() {
    const t = peek();
    if (!t) throw new Error("Fórmula incompleta");
    if (t.type === "number") {
      next();
      return t.value;
    }
    if (t.type === "string") {
      next();
      return t.value;
    }
    if (t.type === "dice") {
      next();
      return rollDice(t.count, t.sides, t.mods, trace, diceResults, rng);
    }
    if (t.type === "op" && t.value === "(") {
      next();
      const v = parseOr();
      if (!peek() || peek().value !== ")") throw new Error("Falta un paréntesis de cierre");
      next();
      if (peek() && peek().type === "dice" && !peek().hasCount) {
        const diceTok = next();
        if (typeof v === "string") throw new Error("No se puede usar texto como número de dados");
        const count = Math.max(0, Math.min(1000, Math.round(v)));
        return rollDice(count, diceTok.sides, diceTok.mods, trace, diceResults, rng);
      }
      return v;
    }
    if (t.type === "op" && t.value === "-") {
      next();
      const v = parsePrimary();
      if (typeof v === "string") throw new Error('No se puede poner "-" delante de texto');
      return -v;
    }
    if (t.type === "ident") {
      next();
      const name = t.value;
      if (peek() && peek().type === "op" && peek().value === "(") {
        next();
        const args = peek() && peek().value === ")" ? [] : parseArgs();
        if (!peek() || peek().value !== ")") throw new Error(`Falta ")" en ${name}(...)`);
        next();
        return callFunction(name, args);
      }
      return getVar(name);
    }
    throw new Error(`Token inesperado: ${JSON.stringify(t)}`);
  }

  function callFunction(name, args) {
    const fn = name.toLowerCase();
    const nums = (label) =>
      args.map((a) => {
        if (typeof a === "string") throw new Error(`${label} no acepta texto, solo números`);
        return a;
      });
    switch (fn) {
      case "max":
        return Math.max(...nums("max()"));
      case "min":
        return Math.min(...nums("min()"));
      case "sum":
        return nums("sum()").reduce((a, b) => a + b, 0);
      case "floor":
        return Math.floor(nums("floor()")[0]);
      case "ceil":
        return Math.ceil(nums("ceil()")[0]);
      case "round":
        return Math.round(nums("round()")[0]);
      case "abs":
        return Math.abs(nums("abs()")[0]);
      case "profbonus": {
        if (args.length !== 2) throw new Error("profbonus(nivel, comp) necesita 2 argumentos");
        const [nivel, comp] = nums("profbonus()");
        const lvl = Math.round(nivel);
        if (lvl === 1) return comp; // con competencia
        if (lvl === 2) return comp * 2; // con pericia
        if (lvl === 3) return Math.floor(comp / 2); // media competencia, redondeada hacia abajo
        return 0; // sin competencia
      }
      case "if":
        if (args.length !== 3) throw new Error("if(condición, siValor, sinoValor) necesita 3 argumentos");
        return args[0] ? args[1] : args[2];
      case "case": {
        if (args.length < 3 || args.length % 2 === 0)
          throw new Error("case(cond1,val1, cond2,val2, ..., porDefecto) necesita número impar de argumentos");
        for (let i = 0; i < args.length - 1; i += 2) {
          if (args[i]) return args[i + 1];
        }
        return args[args.length - 1];
      }
      default:
        throw new Error(`Función desconocida: ${name}`);
    }
  }

  function parseUnary() {
    return parsePrimary();
  }
  function parseTerm() {
    let v = parseUnary();
    while (peek() && peek().type === "op" && (peek().value === "*" || peek().value === "/")) {
      const op = next().value;
      const r = parseUnary();
      if (typeof v === "string" || typeof r === "string") {
        throw new Error(`No se puede usar "${op}" con texto`);
      }
      v = op === "*" ? v * r : v / r;
    }
    return v;
  }
  function parseAdd() {
    let v = parseTerm();
    while (peek() && peek().type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = next().value;
      const r = parseTerm();
      if (op === "-") {
        if (typeof v === "string" || typeof r === "string") {
          throw new Error('No se puede usar "-" con texto, "+" es lo que concatena');
        }
        v = v - r;
      } else if (typeof v === "string" || typeof r === "string") {
        v = `${v}${r}`;
      } else {
        v = v + r;
      }
    }
    return v;
  }
  function parseCompare() {
    let v = parseAdd();
    while (
      peek() &&
      peek().type === "op" &&
      ["==", "!=", ">=", "<=", ">", "<"].includes(peek().value)
    ) {
      const op = next().value;
      const r = parseAdd();
      if (op === "==") v = v === r ? 1 : 0;
      else if (op === "!=") v = v !== r ? 1 : 0;
      else if (op === ">=") v = v >= r ? 1 : 0;
      else if (op === "<=") v = v <= r ? 1 : 0;
      else if (op === ">") v = v > r ? 1 : 0;
      else if (op === "<") v = v < r ? 1 : 0;
    }
    return v;
  }
  function parseAnd() {
    let v = parseCompare();
    while (peek() && peek().value === "&&") {
      next();
      const r = parseCompare();
      v = v && r ? 1 : 0;
    }
    return v;
  }
  function parseOr() {
    let v = parseAnd();
    while (peek() && peek().value === "||") {
      next();
      const r = parseAnd();
      v = v || r ? 1 : 0;
    }
    return v;
  }

  const result = parseOr();
  if (pos < tokens.length) throw new Error(`Sobra texto en la fórmula cerca de "${tokens[pos].value ?? ""}"`);
  return result;
}

function evaluateFormula(formula, stats, flags, extraVars, context = {}) {
  const { objectProvider } = context;
  // El servidor puede inyectar un generador criptográfico; el cliente solo usa este fallback de preview.
  const rng = context.rng || ((sides) => 1 + Math.floor(Math.random() * sides));
  const trace = [];
  const diceResults = [];
  const statLookup = {};
  stats.forEach((s) => {
    statLookup[s.name.trim().toLowerCase()] = Number(s.value) || 0;
  });
  flags.forEach((f) => {
    statLookup[f.name.trim().toLowerCase()] = f.value ? 1 : 0;
  });
  if (extraVars) {
    Object.entries(extraVars).forEach(([k, v]) => {
      statLookup[k.trim().toLowerCase()] = v;
    });
  }
  // variables locales: solo viven durante esta tirada, no se guardan en la ficha
  const locals = {};
  const getVar = (name) => {
    const key = name.trim().toLowerCase();
    if (key in locals) return locals[key];
    if (key in statLookup) return statLookup[key];
    // Objetos: objetos:espada, objetos:espada.ataque, objetos:espada.danio...
    if (objectProvider) {
      const objectValue = objectProvider(key, { diceResults, trace });
      if (objectValue !== undefined) return objectValue;
    }
    trace.push(`⚠ variable "${name}" no existe en la ficha, se usó 0`);
    return 0;
  };

  const tokens = tokenize(formula);

  // separar en sentencias por ';' (nivel superior)
  const statements = [];
  let current = [];
  for (const t of tokens) {
    if (t.type === "op" && t.value === ";") {
      statements.push(current);
      current = [];
    } else {
      current.push(t);
    }
  }
  statements.push(current);

  let total = 0;
  statements.forEach((stmt) => {
    if (stmt.length === 0) return;
    const isAssignment =
      stmt[0].type === "ident" && stmt[1] && stmt[1].type === "op" && stmt[1].value === "=";
    if (isAssignment) {
      const name = stmt[0].value;
      const exprTokens = stmt.slice(2);
      if (exprTokens.length === 0) throw new Error(`Falta una expresión tras "${name} ="`);
      const value = parseExpr(exprTokens, getVar, trace, diceResults, rng);
      locals[name.trim().toLowerCase()] = value;
      trace.push(`${name} = ${value}`);
      total = value;
    } else {
      total = parseExpr(stmt, getVar, trace, diceResults, rng);
    }
  });

  return { total, trace, diceResults };
}
export {
  tokenize,
  rollDice,
  parseExpr,
  evaluateFormula,
};