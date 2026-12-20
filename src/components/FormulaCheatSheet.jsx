"use client";

import { Printer, X } from "lucide-react";
import { FormulaLine } from "./RichAcademicText";
import { formatExamCountdown } from "../lib/retention";

export function FormulaCheatSheet({
  open,
  course,
  mistakes,
  examDate,
  learnerMeta,
  onClose,
}) {
  if (!open || !course) return null;

  const courseMistakes = (Array.isArray(mistakes) ? mistakes : [])
    .filter((m) => m.courseId === course.id)
    .slice(0, 8);
  const countdown = formatExamCountdown(examDate);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cheat-sheet-title"
      className="oris-print-root fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px] print:static print:block print:bg-white print:p-0"
    >
      <div className="oris-print-sheet relative flex max-h-[90vh] w-full max-w-[900px] flex-col overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)] print:max-h-none print:max-w-none print:rounded-none print:border-none print:shadow-none">
        {/* Screen-only toolbar */}
        <div className="no-print flex shrink-0 items-center justify-between border-b border-border bg-surface-subtle px-5 py-3.5">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
              A4 BLUEPRINT SPECIFICATION SHEET
            </div>
            <h2 id="cheat-sheet-title" className="m-0 text-sm font-bold text-ink">
              {course.name} — Printable Formula &amp; Trap Sheet
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-3.5 py-2 text-xs font-semibold text-bg hover:opacity-90"
            >
              <Printer size={14} />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close printable sheet"
              className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 print:overflow-visible print:px-0 print:py-0">
          {/* Architectural Title Block */}
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                ORIS FORMULA &amp; INVARIANT SPECIFICATION
              </div>
              <div className="mt-0.5 text-xl font-bold tracking-[-0.02em] text-ink">
                {course.name} — {course.sub}
              </div>
            </div>
            <div className="text-right font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              {learnerMeta?.name && <div>{learnerMeta.name}</div>}
              {learnerMeta?.department && (
                <div>
                  {[learnerMeta.level, learnerMeta.department].filter(Boolean).join(" · ")}
                </div>
              )}
              {countdown && <div className="font-semibold text-ink">{countdown.label}</div>}
            </div>
          </div>

          {/* 2-Column Formula Index */}
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 print:grid-cols-2">
            {(course.topics || []).map((topic, idx) => (
              <section
                key={topic.id}
                className="break-inside-avoid rounded-[10px] border border-border p-3.5 print:rounded-none print:border-ink/40"
              >
                <div className="mb-2 flex items-baseline justify-between gap-2 border-b border-border pb-1.5">
                  <span className="text-xs font-bold text-ink">{topic.title}</span>
                  <span className="tabular font-mono text-[10px] font-semibold text-accent">
                    P.{String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <ul className="m-0 list-none space-y-1.5 p-0">
                  {(topic.formulas || []).map((f, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-2 text-xs">
                      <span className="tabular mt-0.5 shrink-0 font-mono text-[10px] text-accent">
                        F{fIdx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <FormulaLine formula={f} />
                      </div>
                    </li>
                  ))}
                </ul>
                {topic.tips?.[0] && (
                  <div className="mt-2 border-t border-border/70 pt-1.5 text-[11px] text-muted">
                    <strong className="font-mono text-[9.5px] uppercase text-ink">Trap: </strong>
                    {String(topic.tips[0]).replace(/^trap\s*:\s*/i, "")}
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Personal Mistake Reminders */}
          {courseMistakes.length > 0 && (
            <section className="mt-5 break-inside-avoid rounded-[10px] border border-accent-rule p-3.5 print:border-ink">
              <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent-linen print:text-ink">
                PERSONAL MISTAKE LEDGER REMINDERS ({course.name})
              </div>
              <ul className="m-0 grid list-none grid-cols-1 gap-1.5 p-0 sm:grid-cols-2">
                {courseMistakes.map((m) => (
                  <li key={m.id} className="text-[11px] text-ink">
                    <strong className="font-mono text-[10px] uppercase text-accent-linen print:text-ink">
                      [{m.tag}]
                    </strong>{" "}
                    {m.topicTitle}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
