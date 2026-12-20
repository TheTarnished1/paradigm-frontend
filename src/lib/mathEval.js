// Safe Shunting-Yard mathematical expression tokenizer, RPN compiler, and calculus helpers.
// Supports +, -, *, /, ^, unary +/-, parentheses, variables (x, a, b, k),
// constants (pi, e), and standard STEM functions without dynamic code execution.

const CONSTANTS = Object.freeze({
  pi: Math.PI,
  e: Math.E,
});

const VARIABLES = new Set(["x", "a", "b", "k"]);

const FUNCTIONS = Object.freeze({
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  abs: Math.abs,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
});

const OPERATORS = Object.freeze({
  "+": { prec: 1, assoc: "L", arity: 2 },
  "-": { prec: 1, assoc: "L", arity: 2 },
  "*": { prec: 2, assoc: "L", arity: 2 },
  "/": { prec: 2, assoc: "L", arity: 2 },
  "u-": { prec: 3, assoc: "R", arity: 1 },
  "u+": { prec: 3, assoc: "R", arity: 1 },
  "^": { prec: 4, assoc: "R", arity: 2 },
});

const SUPERSCRIPT_DIGITS = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
  "⁻": "-",
  "⁺": "+",
};

export function normalizeMathInput(raw) {
  let s = String(raw ?? "").trim();
  if (!s) return "";

  // Strip optional leading assignment like "f(x) =", "y =", "V(t) ="
  const eqMatch = s.match(/^[A-Za-z_][A-Za-z0-9_]*\s*(?:\([A-Za-z]\))?\s*=\s*(.+)$/);
  if (eqMatch) {
    s = eqMatch[1].trim();
  }

  s = s
    .replace(/−/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/π/g, "pi")
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)/g, (m) => {
      const mapped = [...m].map((ch) => SUPERSCRIPT_DIGITS[ch] ?? ch).join("");
      return `^(${mapped})`;
    });

  return s.trim();
}

function shouldInsertImplicitMultiply(prev, next) {
  if (!prev || !next) return false;
  const prevProducesValue =
    prev.type === "number" ||
    prev.type === "variable" ||
    prev.type === "constant" ||
    prev.type === "rparen";
  if (!prevProducesValue) return false;

  const nextStartsTerm =
    next.type === "lparen" ||
    next.type === "func" ||
    next.type === "variable" ||
    next.type === "constant" ||
    next.type === "number";
  return nextStartsTerm;
}

export function tokenizeExpression(rawExpr) {
  const src = normalizeMathInput(rawExpr);
  if (!src) {
    throw new Error("Enter an expression in x.");
  }

  const rawTokens = [];
  let i = 0;

  while (i < src.length) {
    const ch = src[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Numeric literal (supports 12, 12.34, .5, 1.2e-3)
    if (/\d/.test(ch) || (ch === "." && /\d/.test(src[i + 1] || ""))) {
      let start = i;
      let hasDot = false;
      while (i < src.length && (/\d/.test(src[i]) || (!hasDot && src[i] === "."))) {
        if (src[i] === ".") hasDot = true;
        i += 1;
      }
      if (i < src.length && (src[i] === "e" || src[i] === "E")) {
        const expNext = src[i + 1] || "";
        const expAfterSign = src[i + 2] || "";
        if (/\d/.test(expNext) || ((expNext === "+" || expNext === "-") && /\d/.test(expAfterSign))) {
          i += 1;
          if (src[i] === "+" || src[i] === "-") i += 1;
          while (i < src.length && /\d/.test(src[i])) i += 1;
        }
      }
      const literal = src.slice(start, i);
      const value = Number(literal);
      if (!Number.isFinite(value)) {
        throw new Error(`Invalid number '${literal}'.`);
      }
      rawTokens.push({ type: "number", value });
      continue;
    }

    // Identifier: function, constant, or allowed variable
    if (/[A-Za-z_]/.test(ch)) {
      let start = i;
      while (i < src.length && /[A-Za-z0-9_]/.test(src[i])) {
        i += 1;
      }
      const ident = src.slice(start, i).toLowerCase();
      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, ident)) {
        rawTokens.push({ type: "func", name: ident });
      } else if (Object.prototype.hasOwnProperty.call(CONSTANTS, ident)) {
        rawTokens.push({ type: "constant", name: ident, value: CONSTANTS[ident] });
      } else if (VARIABLES.has(ident)) {
        rawTokens.push({ type: "variable", name: ident });
      } else if (ident === "t") {
        // Treat independent time variable 't' in STEM formulas as horizontal axis 'x'
        rawTokens.push({ type: "variable", name: "x" });
      } else {
        throw new Error(`Unknown identifier '${ident}'. Allowed: x, a, b, k, pi, e.`);
      }
      continue;
    }

    if (ch === "(") {
      rawTokens.push({ type: "lparen" });
      i += 1;
      continue;
    }

    if (ch === ")") {
      rawTokens.push({ type: "rparen" });
      i += 1;
      continue;
    }

    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^") {
      rawTokens.push({ type: "op", op: ch });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected character '${ch}'.`);
  }

  // Insert implicit multiplication and classify unary +/-
  const tokens = [];
  for (let idx = 0; idx < rawTokens.length; idx += 1) {
    const tok = rawTokens[idx];
    const prev = tokens[tokens.length - 1] || null;

    if (shouldInsertImplicitMultiply(prev, tok)) {
      tokens.push({ type: "op", op: "*" });
    }

    const effectivePrev = tokens[tokens.length - 1] || null;
    if (
      tok.type === "op" &&
      (tok.op === "+" || tok.op === "-") &&
      (!effectivePrev ||
        effectivePrev.type === "op" ||
        effectivePrev.type === "lparen" ||
        effectivePrev.type === "func")
    ) {
      tokens.push({ type: "op", op: tok.op === "-" ? "u-" : "u+" });
    } else {
      tokens.push(tok);
    }
  }

  return tokens;
}

export function toRpn(tokens) {
  const output = [];
  const stack = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];

    if (tok.type === "number" || tok.type === "constant" || tok.type === "variable") {
      output.push(tok);
      continue;
    }

    if (tok.type === "func") {
      const next = tokens[i + 1];
      if (!next || next.type !== "lparen") {
        throw new Error(`Function '${tok.name}' must be followed by '('.`);
      }
      stack.push(tok);
      continue;
    }

    if (tok.type === "op") {
      const info = OPERATORS[tok.op];
      if (!info) {
        throw new Error(`Unsupported operator '${tok.op}'.`);
      }

      // Prefix unary operators push directly onto the operator stack
      if (info.arity === 1) {
        stack.push(tok);
        continue;
      }

      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        if (top.type === "func") {
          output.push(stack.pop());
          continue;
        }
        if (top.type === "op") {
          const topInfo = OPERATORS[top.op];
          const shouldPop =
            (info.assoc === "L" && info.prec <= topInfo.prec) ||
            (info.assoc === "R" && info.prec < topInfo.prec);
          if (shouldPop) {
            output.push(stack.pop());
            continue;
          }
        }
        break;
      }

      stack.push(tok);
      continue;
    }

    if (tok.type === "lparen") {
      stack.push(tok);
      continue;
    }

    if (tok.type === "rparen") {
      let foundOpen = false;
      while (stack.length > 0) {
        const top = stack.pop();
        if (top.type === "lparen") {
          foundOpen = true;
          break;
        }
        output.push(top);
      }
      if (!foundOpen) {
        throw new Error("Mismatched closing parenthesis ')'.");
      }
      if (stack.length > 0 && stack[stack.length - 1].type === "func") {
        output.push(stack.pop());
      }
    }
  }

  while (stack.length > 0) {
    const top = stack.pop();
    if (top.type === "lparen" || top.type === "rparen") {
      throw new Error("Unclosed parenthesis '('.");
    }
    output.push(top);
  }

  // Verify stack depth of the resulting RPN program so incomplete inputs fail cleanly at parse time
  let depth = 0;
  for (const instruction of output) {
    if (
      instruction.type === "number" ||
      instruction.type === "constant" ||
      instruction.type === "variable"
    ) {
      depth += 1;
    } else if (instruction.type === "func") {
      if (depth < 1) throw new Error(`Missing argument for '${instruction.name}()'.`);
    } else if (instruction.type === "op") {
      const arity = OPERATORS[instruction.op].arity;
      if (depth < arity) {
        throw new Error("Incomplete operator expression.");
      }
      depth -= arity - 1;
    }
  }

  if (depth !== 1) {
    throw new Error("Malformed mathematical expression.");
  }

  return output;
}

export function evaluateRpn(rpn, vars = {}) {
  const stack = [];
  const env = typeof vars === "number" ? { x: vars } : vars || {};

  for (let i = 0; i < rpn.length; i += 1) {
    const tok = rpn[i];

    if (tok.type === "number" || tok.type === "constant") {
      stack.push(tok.value);
      continue;
    }

    if (tok.type === "variable") {
      const rawVal = env[tok.name];
      const fallback = tok.name === "a" || tok.name === "k" ? 1 : 0;
      stack.push(typeof rawVal === "number" ? rawVal : Number(rawVal ?? fallback));
      continue;
    }

    if (tok.type === "func") {
      const arg = stack.pop();
      const fn = FUNCTIONS[tok.name];
      stack.push(fn(arg));
      continue;
    }

    if (tok.type === "op") {
      if (tok.op === "u-") {
        stack.push(-stack.pop());
      } else if (tok.op === "u+") {
        stack.push(+stack.pop());
      } else {
        const right = stack.pop();
        const left = stack.pop();
        if (tok.op === "+") stack.push(left + right);
        else if (tok.op === "-") stack.push(left - right);
        else if (tok.op === "*") stack.push(left * right);
        else if (tok.op === "/") stack.push(right === 0 ? Number.NaN : left / right);
        else if (tok.op === "^") stack.push(Math.pow(left, right));
      }
    }
  }

  return stack.length === 1 ? stack[0] : Number.NaN;
}

export function compileExpression(expr, defaultParams = {}) {
  const tokens = tokenizeExpression(expr);
  const rpn = toRpn(tokens);
  return (arg = {}) => {
    const merged =
      typeof arg === "number"
        ? { ...defaultParams, x: arg }
        : { ...defaultParams, ...arg };
    return evaluateRpn(rpn, merged);
  };
}

export function parseExpression(expr, defaultParams = {}) {
  try {
    const normalized = normalizeMathInput(expr);
    const tokens = tokenizeExpression(normalized);
    const rpn = toRpn(tokens);
    const fn = (arg = {}) => {
      const merged =
        typeof arg === "number"
          ? { ...defaultParams, x: arg }
          : { ...defaultParams, ...arg };
      return evaluateRpn(rpn, merged);
    };
    return { ok: true, fn, rpn, normalized, error: null };
  } catch (err) {
    return {
      ok: false,
      fn: () => Number.NaN,
      rpn: [],
      normalized: "",
      error: err instanceof Error ? err.message : "Invalid expression.",
    };
  }
}

export function evaluateExpression(expr, vars = {}) {
  const parsed = parseExpression(expr);
  if (!parsed.ok) return Number.NaN;
  return parsed.fn(vars);
}

export function numericalDerivative(fn, x, h = 1e-5) {
  if (typeof fn !== "function" || !Number.isFinite(x)) return Number.NaN;
  const step = Math.max(1e-8, Math.abs(h) * Math.max(1, Math.abs(x)));
  const fPlus = fn(x + step);
  const fMinus = fn(x - step);
  if (!Number.isFinite(fPlus) || !Number.isFinite(fMinus)) {
    return Number.NaN;
  }
  return (fPlus - fMinus) / (2 * step);
}

export function simpsonIntegral(fn, a, b, n = 80) {
  if (typeof fn !== "function" || !Number.isFinite(a) || !Number.isFinite(b)) {
    return Number.NaN;
  }
  if (a === b) return 0;

  const rawSteps = Math.max(2, Math.floor(Number(n) || 80));
  const steps = rawSteps % 2 === 0 ? rawSteps : rawSteps + 1;
  const h = (b - a) / steps;

  const safeSample = (pt) => {
    const val = fn(pt);
    if (Number.isFinite(val)) return val;
    const nudged = fn(pt + h * 1e-6);
    return Number.isFinite(nudged) ? nudged : Number.NaN;
  };

  const y0 = safeSample(a);
  const yn = safeSample(b);
  if (!Number.isFinite(y0) || !Number.isFinite(yn)) return Number.NaN;

  let sumOdd = 0;
  let sumEven = 0;

  for (let i = 1; i < steps; i += 1) {
    const yi = safeSample(a + i * h);
    if (!Number.isFinite(yi)) return Number.NaN;
    if (i % 2 === 1) {
      sumOdd += yi;
    } else {
      sumEven += yi;
    }
  }

  return (h / 3) * (y0 + 4 * sumOdd + 2 * sumEven + yn);
}

export const STEM_PRESETS = Object.freeze([
  {
    id: "rc-step",
    label: "RC Step",
    expr: "10*(1 - exp(-x/1.5))",
    domain: [0, 10],
  },
  {
    id: "damped-wave",
    label: "Damped Wave",
    expr: "sin(a*x)*exp(-0.2*x)",
    domain: [0, 10],
  },
  {
    id: "quadratic",
    label: "Quadratic",
    expr: "a*x^2 + b*x",
    domain: [-5, 5],
  },
  {
    id: "resonance",
    label: "Lorentzian",
    expr: "k/(x^2 + 0.5)",
    domain: [-5, 5],
  },
]);

export function detectExpressionFromTopic(topic, initialExpression = "") {
  const direct = String(initialExpression || "").trim();
  if (direct) {
    const parsed = parseExpression(direct);
    if (parsed.ok) {
      return {
        expr: parsed.normalized,
        source: "selection",
      };
    }
  }

  const formulas = Array.isArray(topic?.formulas) ? topic.formulas : [];
  for (const rawLine of formulas) {
    const line = String(rawLine || "").trim();
    if (!line) continue;
    const colonSplit = line.includes(":") && !line.slice(0, line.indexOf(":")).includes("=")
      ? line.slice(line.indexOf(":") + 1).trim()
      : line;
    const candidate = normalizeMathInput(colonSplit);
    if (!candidate) continue;
    const parsed = parseExpression(candidate);
    if (parsed.ok && /\b[xt]\b/i.test(candidate)) {
      return {
        expr: parsed.normalized,
        source: "formula",
      };
    }
  }

  const corpus = `${topic?.title || ""} ${topic?.concept || ""} ${formulas.join(" ")}`.toLowerCase();
  if (/\b(capacitor|rc\b|charging|discharging|transient|time constant)\b/.test(corpus)) {
    return { expr: "10*(1 - exp(-x/1.5))", source: "topic" };
  }
  if (/\b(damped|harmonic|oscillat|wave|sinusoid|resonance)\b/.test(corpus)) {
    return { expr: "sin(a*x)*exp(-0.2*x)", source: "topic" };
  }
  if (/\b(lorentz|coulomb|inverse|potential|field|bell)\b/.test(corpus)) {
    return { expr: "k/(x^2 + 0.5)", source: "topic" };
  }
  if (/\b(parabol|quadratic|projectile|kinematic|taylor|derivative|integral)\b/.test(corpus)) {
    return { expr: "a*x^2 + b*x", source: "topic" };
  }

  return {
    expr: direct || "sin(a*x)*exp(-0.2*x)",
    source: direct ? "selection" : "preset",
  };
}
