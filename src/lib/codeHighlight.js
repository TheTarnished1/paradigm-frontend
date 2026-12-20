// <1.5 KB Blueprint-palette syntax tokenizer (Python, C, JS, SQL, Pseudocode).
// Zero external highlighter dependencies; uses Oris ink/brass/muted tokens only.

const KEYWORDS = new Set([
  "def", "class", "return", "if", "elif", "else", "for", "while", "break", "continue",
  "import", "from", "as", "in", "not", "and", "or", "True", "False", "None", "try",
  "except", "with", "yield", "async", "await", "const", "let", "var", "function",
  "int", "float", "double", "char", "void", "struct", "include", "define", "printf",
  "SELECT", "FROM", "WHERE", "INSERT", "UPDATE", "DELETE", "CREATE", "TABLE", "JOIN",
  "START", "END", "INPUT", "OUTPUT", "SET", "THEN", "ENDIF", "DO", "ENDFOR", "ENDWHILE",
]);

const TOKEN_RE =
  /(#.*$|\/\/.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;

export function tokenizeCodeLine(line) {
  const tokens = [];
  let lastIdx = 0;
  const text = String(line || "");

  for (const match of text.matchAll(TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > lastIdx) {
      tokens.push({ type: "plain", value: text.slice(lastIdx, start) });
    }
    const val = match[0];
    if (val.startsWith("#") || val.startsWith("//")) {
      tokens.push({ type: "comment", value: val });
    } else if (val.startsWith('"') || val.startsWith("'")) {
      tokens.push({ type: "string", value: val });
    } else if (/^\d/.test(val)) {
      tokens.push({ type: "number", value: val });
    } else if (KEYWORDS.has(val)) {
      tokens.push({ type: "keyword", value: val });
    } else {
      tokens.push({ type: "plain", value: val });
    }
    lastIdx = start + val.length;
  }

  if (lastIdx < text.length) {
    tokens.push({ type: "plain", value: text.slice(lastIdx) });
  }
  return tokens;
}
