"use client";

import { useState, useEffect } from "react";
import { Copy, Check } from "lucide-react";
import { loadKatex, getLoadedKatex, renderLatexToHtml, maybeFormulaToLatex } from "../lib/mathTypeset";
import { tokenizeCodeLine } from "../lib/codeHighlight";

function CodePlate({ lang, code }) {
  const [copied, setCopied] = useState(false);
  const lines = String(code || "").split("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-[10px] border border-border bg-surface-subtle">
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
          {lang || "CODE"}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code snippet"
          className="inline-flex items-center gap-1 font-mono text-[10px] text-muted hover:text-ink"
        >
          {copied ? <Check size={11} className="text-accent" /> : <Copy size={11} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="m-0 overflow-x-auto p-3 font-mono text-[12.5px] leading-[1.7] text-ink">
        {lines.map((line, i) => (
          <div key={i}>
            {tokenizeCodeLine(line).map((tok, j) => {
              if (tok.type === "keyword") {
                return (
                  <span key={j} className="font-semibold text-ink">
                    {tok.value}
                  </span>
                );
              }
              if (tok.type === "number") {
                return (
                  <span key={j} className="text-accent">
                    {tok.value}
                  </span>
                );
              }
              if (tok.type === "string") {
                return (
                  <span key={j} className="text-accent-linen">
                    {tok.value}
                  </span>
                );
              }
              if (tok.type === "comment") {
                return (
                  <span key={j} className="italic text-muted">
                    {tok.value}
                  </span>
                );
              }
              return <span key={j}>{tok.value}</span>;
            })}
          </div>
        ))}
      </pre>
    </div>
  );
}

// Renders inline tokens: $math$, `code`, **bold**, and [N1·p.2] / [PLATE·F1] / [S1·p.1] citations.
function renderInlineTokens(text, katexReady, onCitationClick) {
  const regex =
    /((?<!\\)\$(?!\s)[^$\n]+?(?<!\s)\$(?!\d)|`[^`\n]+`|\*\*[^*\n]+?\*\*|\[(?:N\d+|S\d+|F\d+|[A-Za-z0-9._-]+\s*(?:·|-|\s)\s*[A-Za-z0-9._-]+)\])/g;
  const parts = String(text || "").split(regex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
      const tex = part.slice(1, -1);
      const html = katexReady ? renderLatexToHtml(tex, false) : null;
      if (html) {
        return (
          <span
            key={idx}
            className="oris-katex-inline"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      }
      return (
        <code key={idx} className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[0.9em] text-ink">
          {tex}
        </code>
      );
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded border border-border bg-surface-subtle px-1 py-0.5 font-mono text-[0.88em] text-ink"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (
      part.startsWith("[") &&
      part.endsWith("]") &&
      /^\[(?:N\d+|S\d+|F\d+|[A-Za-z0-9._-]+\s*(?:·|-|\s)\s*[A-Za-z0-9._-]+)\]$/.test(part)
    ) {
      const label = part.slice(1, -1);
      if (onCitationClick) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onCitationClick(label)}
            className="mx-0.5 inline-flex items-center rounded-[5px] border border-accent-rule/70 bg-surface px-1.5 py-0.5 align-baseline font-mono text-[10.5px] font-medium text-accent transition-colors hover:border-ink hover:text-ink"
          >
            {label}
          </button>
        );
      }
      return (
        <span
          key={idx}
          className="mx-0.5 inline-flex items-center rounded-[5px] border border-accent-rule/60 bg-surface-subtle px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-accent"
        >
          {label}
        </span>
      );
    }

    return <span key={idx}>{part}</span>;
  });
}

export function FormulaLine({ formula }) {
  const [katexReady, setKatexReady] = useState(() => Boolean(getLoadedKatex()));
  const converted = maybeFormulaToLatex(formula);

  useEffect(() => {
    if (katexReady || !converted) return;
    let mounted = true;
    loadKatex().then((k) => {
      if (mounted && k) setKatexReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [katexReady, converted]);

  if (converted && katexReady) {
    const html = renderLatexToHtml(converted.tex, false);
    if (html) {
      return (
        <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1 text-ink">
          {converted.prefix && (
            <span className="font-sans text-xs font-semibold text-muted">{converted.prefix}:</span>
          )}
          <span
            className="oris-katex-inline max-w-full"
            dangerouslySetInnerHTML={{ __html: html }}
          />
          {converted.suffix && (
            <span className="font-sans text-[11.5px] text-muted">{converted.suffix}</span>
          )}
        </span>
      );
    }
  }

  return (
    <code className="min-w-0 whitespace-pre-wrap break-words font-mono text-[13.5px] leading-[1.7] text-ink">
      {formula}
    </code>
  );
}

function normalizeLatexDelimiters(input) {
  // Normalize \[...\] and \(...\) outside fenced code blocks into $$...$$ and $...$
  return String(input || "")
    .split(/(```[\w-]*\n[\s\S]*?```)/g)
    .map((seg) => {
      if (seg.startsWith("```") && seg.endsWith("```")) return seg;
      return seg
        .replace(/\\\[([\s\S]+?)\\\]/g, (_, inner) => `$$${inner}$$`)
        .replace(/\\\(([^\n]+?)\\\)/g, (_, inner) => `$${inner.trim()}$`);
    })
    .join("");
}

export function RichAcademicText({ text, onCitationClick, className = "" }) {
  const raw = normalizeLatexDelimiters(text);
  const hasMath = /\$[^$]+\$|^\s*\$\$/m.test(raw);
  const [katexReady, setKatexReady] = useState(() => Boolean(getLoadedKatex()));

  useEffect(() => {
    if (!hasMath || katexReady) return;
    let mounted = true;
    loadKatex().then((k) => {
      if (mounted && k) setKatexReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [hasMath, katexReady]);

  // Split fenced code blocks and $$...$$ display math blocks first
  const blocks = raw.split(/(```[\w-]*\n[\s\S]*?```|\$\$[\s\S]+?\$\$)/g);

  return (
    <div className={`space-y-2 break-words ${className}`}>
      {blocks.map((block, i) => {
        if (!block) return null;

        if (block.startsWith("```") && block.endsWith("```")) {
          const firstNl = block.indexOf("\n");
          const lang = firstNl > 3 ? block.slice(3, firstNl).trim() : "";
          const code = firstNl > 0 ? block.slice(firstNl + 1, -3).replace(/\n$/, "") : block.slice(3, -3);
          return <CodePlate key={i} lang={lang} code={code} />;
        }

        if (block.startsWith("$$") && block.endsWith("$$") && block.length > 4) {
          const tex = block.slice(2, -2).trim();
          const html = katexReady ? renderLatexToHtml(tex, true) : null;
          if (html) {
            return (
              <div
                key={i}
                className="oris-katex-display my-2 overflow-x-auto rounded-[8px] border border-border bg-surface-subtle px-3 py-2"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          }
          return (
            <pre
              key={i}
              className="my-2 overflow-x-auto rounded-[8px] border border-border bg-surface-subtle p-2.5 font-mono text-xs text-ink"
            >
              {tex}
            </pre>
          );
        }

        // Preserve line structure while rendering headings, lists, and inline tokens
        const lines = block.split("\n");
        return (
          <div key={i} className="space-y-1">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lIdx} className="h-1.5" aria-hidden="true" />;

              const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
              if (headingMatch) {
                return (
                  <div
                    key={lIdx}
                    className="pt-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-accent"
                  >
                    {renderInlineTokens(headingMatch[1], katexReady, onCitationClick)}
                  </div>
                );
              }

              const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
              if (bulletMatch) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-1">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-accent-rule" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      {renderInlineTokens(bulletMatch[1], katexReady, onCitationClick)}
                    </span>
                  </div>
                );
              }

              return (
                <div key={lIdx}>
                  {renderInlineTokens(line, katexReady, onCitationClick)}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
