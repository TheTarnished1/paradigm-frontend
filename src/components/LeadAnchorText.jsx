// Renders prose with optional Lead-Clause Anchors (Focus & Flow mode)
// or Ledger Equation rows (Step Scaffolding mode) without gimmicky syllable splitting.

export function LeadAnchorText({ text, enabled = false }) {
  if (!enabled || !text) return <>{text}</>;

  // Split into sentences preserving punctuation/spaces
  const sentences = String(text).split(/(?<=[.!?])\s+/);

  return (
    <>
      {sentences.map((sentence, idx) => {
        const words = sentence.trim().split(/\s+/);
        const anchorCount = words.length > 6 ? 3 : Math.min(2, words.length);
        const lead = words.slice(0, anchorCount).join(" ");
        const rest = words.slice(anchorCount).join(" ");

        return (
          <span key={idx}>
            <strong className="font-semibold text-ink">{lead}</strong>
            {rest ? ` ${rest}` : ""}
            {idx < sentences.length - 1 ? " " : ""}
          </span>
        );
      })}
    </>
  );
}

function highlightMathOperators(line) {
  // Subtle accent highlight on negative signs and scientific exponents for Step Scaffolding
  const parts = String(line || "").split(/((?:10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹+-]+)|(?:\s−\s)|(?:−(?=\d|[a-zA-Z])))/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^(?:10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹+-]+|\s?−\s?)$/.test(part)) {
      return (
        <span
          key={idx}
          className="rounded bg-accent-rule/15 px-0.5 font-semibold text-accent-linen"
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function LedgerProof({ text, enabled = false }) {
  const lines = String(text || "").split("\n");
  if (!enabled) {
    return (
      <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[13.5px] leading-[1.85] text-ink">
        {text}
      </pre>
    );
  }

  const numberedRows = lines.reduce((acc, line, index) => {
    const trimmed = line.trim();
    if (!trimmed) {
      acc.push({ key: index, blank: true });
      return acc;
    }
    const prevSteps = acc.filter((r) => !r.blank).length;
    acc.push({ key: index, blank: false, trimmed, step: prevSteps + 1 });
    return acc;
  }, []);

  return (
    <ol className="m-0 list-none divide-y divide-border p-0">
      {numberedRows.map((row) => {
        if (row.blank) {
          return <li key={row.key} className="h-2.5 border-none" aria-hidden="true" />;
        }
        const hasUnit = /\b(N\/C|V\/m|N|V|A|Ω|W|J|Pa|K|Hz|m\/s|m|cm|mm|μC|μF|nC|mT|μT|mol|s|rad|°)\b/.test(row.trimmed);
        const hasEq = row.trimmed.includes("=") || row.trimmed.includes("→");

        return (
          <li
            key={row.key}
            className="flex items-start justify-between gap-3 py-2 font-mono text-[13px] leading-[1.75] text-ink"
          >
            <div className="flex min-w-0 items-start gap-3">
              <span className="tabular mt-0.5 shrink-0 text-[11px] font-medium text-muted">
                {String(row.step).padStart(2, "0")}
              </span>
              <span className="min-w-0 break-words whitespace-pre-wrap">
                {highlightMathOperators(row.trimmed)}
              </span>
            </div>
            {(hasUnit || hasEq) && (
              <span className="shrink-0 rounded border border-border bg-surface-subtle px-1.5 py-0.5 text-[10px] uppercase tracking-[0.06em] text-muted">
                {hasUnit ? "SI / VAL" : "STEP"}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
