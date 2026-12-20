// Zero-crash lazy KaTeX loader + ASCII-to-LaTeX upgrade helper.
// Dynamically imports `katex` only when math expressions are present so initial JS adds 0 KB.

let katexPromise = null;
let cachedKatex = null;

export function loadKatex() {
  if (cachedKatex) return Promise.resolve(cachedKatex);
  if (!katexPromise) {
    katexPromise = Promise.all([
      import("katex"),
      import("katex/dist/katex.min.css"),
    ])
      .then(([mod]) => {
        cachedKatex = mod.default || mod;
        return cachedKatex;
      })
      .catch(() => null);
  }
  return katexPromise;
}

export function getLoadedKatex() {
  return cachedKatex;
}

export function renderLatexToHtml(tex, displayMode = false) {
  if (!cachedKatex || !tex) return null;
  try {
    return cachedKatex.renderToString(String(tex).trim(), {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      trust: false,
      output: "htmlAndMathml",
    });
  } catch {
    return null;
  }
}

const SUPERSCRIPT_MAP = {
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
  "ⁿ": "n",
  "ˣ": "x",
};

const SUBSCRIPT_MAP = {
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
  "ₐ": "a",
  "ₑ": "e",
  "ₙ": "n",
};

// Upgrades plain STEM formula lines (e.g. "F = k|q₁||q₂| / r²") into clean LaTeX
// while leaving prose sentences and code lines untouched.
export function maybeFormulaToLatex(rawLine) {
  const s = String(rawLine || "").trim();
  if (!s) return null;
  if (s.includes("$")) return null;
  // Skip programming statements or long prose descriptions
  if (/\b(int|float|char|for|while|if|elif|else|print|return|#include|#define|START|END|SET|INPUT|OUTPUT)\b/.test(s)) {
    return null;
  }
  if (s.length > 96 || s.split(" ").length > 14) return null;

  const hasMathCue = /[=≈≠≤≥∫∑√Δ∂∇πθλμστΩε∞²³⁴⁻]|(\b(sin|cos|tan|ln|log|lim)\b)/.test(s);
  if (!hasMathCue) return null;

  // Split optional leading label like "Ohm's Law: V = IR"
  const colonIdx = s.indexOf(":");
  let prefix = "";
  let expr = s;
  if (colonIdx > 0 && colonIdx < 34 && !s.slice(0, colonIdx).includes("=")) {
    prefix = s.slice(0, colonIdx).trim();
    expr = s.slice(colonIdx + 1).trim();
  }
  // Strip trailing parenthetical English comment if present
  let suffix = "";
  const noteMatch = expr.match(/\s{2,}(\([^)]+\))$/);
  if (noteMatch) {
    suffix = noteMatch[1];
    expr = expr.slice(0, noteMatch.index).trim();
  }
  if (!/[=≈≠≤≥∫∑√Δ∂∇πθλμστΩε∞²³⁴]/.test(expr)) return null;

  // Guard against prose sentences that happen to mention an equation (e.g. "Always convert ... tau = R*C")
  const MATH_WORDS = /^(?:sin|cos|tan|csc|sec|cot|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|exp|lim|sqrt|max|min|det|mod|const|alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|rho|sigma|tau|omega|phi|psi|eta|zeta|kappa|deg|rad|mol|atm|bar|volt|amp|ohm|watt|hertz|joule|net|total|avg|rms|eq|eff|init|final|prev|next)$/i;
  const proseWords = (expr.match(/\b[A-Za-z]{4,}\b/g) || []).filter((w) => !MATH_WORDS.test(w));
  if (proseWords.length >= 2) return null;

  let tex = expr
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˣ]+)/g, (m) => `^{${[...m].map((c) => SUPERSCRIPT_MAP[c] || c).join("")}}`)
    .replace(/([₀₁₂₃₄₅₆₇₈₉ₐₑₙ]+)/g, (m) => `_{${[...m].map((c) => SUBSCRIPT_MAP[c] || c).join("")}}`)
    .replace(/×/g, " \\times ")
    .replace(/·/g, " \\cdot ")
    .replace(/÷/g, " \\div ")
    .replace(/±/g, " \\pm ")
    .replace(/≈/g, " \\approx ")
    .replace(/≠/g, " \\neq ")
    .replace(/≤/g, " \\le ")
    .replace(/≥/g, " \\ge ")
    .replace(/→/g, " \\to ")
    .replace(/∞/g, " \\infty ")
    .replace(/∫/g, "\\int ")
    .replace(/∑/g, "\\sum ")
    .replace(/√\(([^)]+)\)/g, "\\sqrt{$1}")
    .replace(/√([A-Za-z0-9]+)/g, "\\sqrt{$1}")
    .replace(/π/g, "\\pi ")
    .replace(/θ/g, "\\theta ")
    .replace(/λ/g, "\\lambda ")
    .replace(/μ/g, "\\mu ")
    .replace(/σ/g, "\\sigma ")
    .replace(/τ/g, "\\tau ")
    .replace(/ρ/g, "\\rho ")
    .replace(/ω/g, "\\omega ")
    .replace(/ε/g, "\\varepsilon ")
    .replace(/Δ/g, "\\Delta ")
    .replace(/∂/g, "\\partial ")
    .replace(/∇/g, "\\nabla ")
    .replace(/Ω/g, "\\Omega ")
    .replace(/½/g, "\\tfrac{1}{2}")
    .replace(/⅓/g, "\\tfrac{1}{3}")
    .replace(/¼/g, "\\tfrac{1}{4}")
    .replace(/−/g, "-")
    .replace(/\s*\*\s*/g, " \\cdot ")
    .replace(/\b(sin|cos|tan|csc|sec|cot|ln|log|exp|lim)\b/g, "\\$1")
    .replace(/\b(alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|rho|sigma|tau|omega|phi|psi)\b/g, "\\$1 ")
    .replace(/([A-Za-z])_([A-Za-z0-9]+)/g, "$1_{\\text{$2}}");

  return { prefix, tex, suffix };
}
