"use client";

import { useState } from "react";
import { X, Check, RotateCcw } from "lucide-react";

export function PlateEditorModal({
  open,
  topic,
  hasOverride,
  onSave,
  onRevertOverride,
  onClose,
}) {
  const [title, setTitle] = useState(topic?.title || "");
  const [concept, setConcept] = useState(topic?.concept || "");
  const [formulasText, setFormulasText] = useState((topic?.formulas || []).join("\n"));
  const [tipsText, setTipsText] = useState((topic?.tips || []).join("\n"));
  const [egQ, setEgQ] = useState(topic?.eg?.q || "");
  const [egA, setEgA] = useState(topic?.eg?.a || "");

  if (!open || !topic) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const formulas = formulasText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const tips = tipsText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    onSave({
      ...topic,
      title: title.trim() || topic.title,
      concept: concept.trim() || topic.concept,
      formulas: formulas.length ? formulas : topic.formulas,
      tips: tips.length ? tips : topic.tips,
      eg: {
        q: egQ.trim() || topic.eg?.q || "",
        a: egA.trim() || topic.eg?.a || "",
      },
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="plate-editor-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-[640px] overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]"
      >
        <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
              EDIT STUDY PLATE
            </div>
            <h2 id="plate-editor-title" className="m-0 text-base font-bold text-ink">
              Customize Lecturer Notation &amp; Notes
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close plate editor"
            className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-[72vh] space-y-4 overflow-y-auto px-5 py-5">
          <div>
            <label
              htmlFor="edit-plate-title"
              className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
            >
              Plate Title
            </label>
            <input
              id="edit-plate-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-plate-concept"
              className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
            >
              01 / Principle
            </label>
            <textarea
              id="edit-plate-concept"
              rows={3}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className="w-full resize-y rounded-[9px] border border-border bg-surface px-3 py-2 text-xs leading-relaxed text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-plate-formulas"
              className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
            >
              02 / Formulas &amp; Definitions (one per line)
            </label>
            <textarea
              id="edit-plate-formulas"
              rows={4}
              value={formulasText}
              onChange={(e) => setFormulasText(e.target.value)}
              className="w-full resize-y rounded-[9px] border border-border bg-surface-subtle px-3 py-2 font-mono text-xs leading-relaxed text-ink focus:border-ink focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-plate-tips"
              className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
            >
              03 / Field Invariants &amp; Exam Traps (one per line)
            </label>
            <textarea
              id="edit-plate-tips"
              rows={3}
              value={tipsText}
              onChange={(e) => setTipsText(e.target.value)}
              className="w-full resize-y rounded-[9px] border border-border bg-surface px-3 py-2 text-xs leading-relaxed text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-plate-egq"
                className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
              >
                04 / Problem Statement
              </label>
              <textarea
                id="edit-plate-egq"
                rows={4}
                value={egQ}
                onChange={(e) => setEgQ(e.target.value)}
                className="w-full resize-y rounded-[9px] border border-border bg-surface px-3 py-2 text-xs leading-relaxed text-ink focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-plate-ega"
                className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
              >
                04 / Canonical Proof
              </label>
              <textarea
                id="edit-plate-ega"
                rows={4}
                value={egA}
                onChange={(e) => setEgA(e.target.value)}
                className="w-full resize-y rounded-[9px] border border-border bg-surface-subtle px-3 py-2 font-mono text-xs leading-relaxed text-ink focus:border-ink focus:bg-surface focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-subtle px-5 py-3.5">
          {hasOverride ? (
            <button
              type="button"
              onClick={() => {
                onRevertOverride();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-linen hover:underline"
            >
              <RotateCcw size={13} />
              <span>Revert to Built-in Original</span>
            </button>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              Saved locally in browser
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[9px] border border-border bg-surface px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-4 py-2 text-xs font-semibold text-bg hover:opacity-90"
            >
              <Check size={14} />
              <span>Save Plate</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
