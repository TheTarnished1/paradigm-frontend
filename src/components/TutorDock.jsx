"use client";

import { useState, useRef, useEffect } from "react";
import {
  X,
  Send,
  FileText,
  Sliders,
  Trash2,
  FileUp,
  AlertCircle,
  BookOpen,
} from "lucide-react";
import { COGNITIVE_PRESETS } from "../lib/presets";

function renderMessageWithCitations(text, onCitationClick) {
  // Matches inline citations like [S1·p.1], [S2], [PLATE·F2], [PHY102.03·F1]
  const parts = String(text || "").split(/(\[[A-Za-z0-9._-]+\s*(?:·|-|\s)\s*[A-Za-z0-9._-]+\]|\[S\d+\]|\[F\d+\])/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    const isCitation = /^\[(?:S\d+|F\d+|[A-Za-z0-9._-]+\s*(?:·|-|\s)\s*[A-Za-z0-9._-]+)\]$/.test(
      part
    );
    if (!isCitation) return <span key={idx}>{part}</span>;
    const label = part.slice(1, -1);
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
  });
}

export function TutorDock({
  course,
  topic,
  calibration,
  weakSpots,
  messages,
  loading,
  error,
  pinnedSources,
  groundingMode,
  onChangeGroundingMode,
  onSendMessage,
  onClearChat,
  onOpenCalibration,
  onOpenImport,
  onJumpFormula,
  desktopOpen,
  onCloseDesktop,
  mobileOpen,
  onCloseMobile,
}) {
  const [draft, setDraft] = useState("");
  const [previewChunk, setPreviewChunk] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  const preset = COGNITIVE_PRESETS[calibration.preset] || COGNITIVE_PRESETS.deep_academic;
  const allChunks = pinnedSources.flatMap((s) =>
    (s.chunks || []).map((c) => ({ ...c, filename: s.filename }))
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim() || loading) return;
    onSendMessage(draft.trim());
    setDraft("");
  };

  const handleCitationClick = (label) => {
    // Check if it references a formula like F1, F2, PLATE·F2
    const formulaMatch = label.match(/F(\d+)/i);
    if (formulaMatch) {
      const idx = Number(formulaMatch[1]) - 1;
      if (!Number.isNaN(idx) && idx >= 0) {
        onJumpFormula(idx);
        return;
      }
    }
    // Check if it references an imported source chunk like S1 or S2·p.4
    const chunkMatch = label.match(/(S\d+)/i);
    if (chunkMatch) {
      const found = allChunks.find(
        (c) => c.id.toUpperCase() === chunkMatch[1].toUpperCase()
      );
      if (found) {
        setPreviewChunk(found);
      }
    }
  };

  const quickChips = topic
    ? [
        {
          label: "Derive F1",
          prompt: `Walk me through ${topic.formulas?.[0] || topic.title} step by step.`,
        },
        {
          label: "Exam trap",
          prompt: `What is the #1 mistake students make on ${topic.title} and how do I avoid it?`,
        },
        {
          label: "Test me",
          prompt: `Give me a quick 1-minute conceptual check on ${topic.title} without giving the answer yet.`,
        },
      ]
    : [];

  const body = (
    <div className="flex h-full flex-col bg-surface-subtle">
      {/* Dock Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold tracking-[-0.01em] text-ink">Oris Tutor</span>
            <button
              type="button"
              onClick={onOpenCalibration}
              title="Change cognitive profile"
              className="inline-flex items-center gap-1 rounded-[6px] border border-accent-rule/60 bg-surface px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-accent-linen hover:border-ink"
            >
              <Sliders size={10} />
              <span>{preset.shortTag}</span>
            </button>
          </div>
          {course && topic && (
            <div className="mt-0.5 truncate font-mono text-[10px] text-muted">
              {course.name} · {(calibration.stance || "guided").toUpperCase()} ·{" "}
              {(calibration.examFormat || "theory").toUpperCase()}
            </div>
          )}
          {Array.isArray(weakSpots) && weakSpots.length > 0 && (
            <div className="mt-1 truncate font-mono text-[9.5px] text-accent-linen">
              Watching: {weakSpots[0]}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              title="Clear thread"
              aria-label="Clear tutor conversation"
              className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface hover:text-ink"
            >
              <Trash2 size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={mobileOpen ? onCloseMobile : onCloseDesktop}
            aria-label="Close Oris Tutor"
            className="grid size-7 place-items-center rounded-md border border-border bg-surface text-muted hover:text-ink"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Grounding Bar */}
      <div className="border-b border-border bg-surface px-4 py-2.5">
        {pinnedSources.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-ink">
                <FileText size={12} className="shrink-0 text-accent" />
                <span className="truncate">
                  {pinnedSources[0].filename}
                  {pinnedSources.length > 1 ? ` +${pinnedSources.length - 1}` : ""}
                </span>
              </span>
              <button
                type="button"
                onClick={onOpenImport}
                className="shrink-0 font-mono text-[10px] uppercase tracking-[0.06em] text-accent-linen hover:underline"
              >
                + Add
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: "strict_notes", label: "Strict Notes" },
                { id: "hybrid", label: "Notes + Plate" },
                { id: "syllabus", label: "Plate Only" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeGroundingMode(m.id)}
                  className={`rounded-[6px] border py-1 font-mono text-[9.5px] uppercase tracking-[0.05em] transition-colors ${
                    groundingMode === m.id
                      ? "border-ink bg-ink text-bg"
                      : "border-border bg-surface-subtle text-muted hover:text-ink"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              <BookOpen size={12} className="text-accent" />
              <span>Grounded in active plate</span>
            </span>
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface-subtle px-2 py-1 font-mono text-[10px] font-medium text-ink hover:border-ink"
            >
              <FileUp size={11} />
              <span>Pin Notes</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline Citation Excerpt Preview Drawer */}
      {previewChunk && (
        <div className="border-b border-accent-rule/60 bg-bg px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
              {previewChunk.id} · {previewChunk.locator} ({previewChunk.filename})
            </span>
            <button
              type="button"
              onClick={() => setPreviewChunk(null)}
              aria-label="Close source excerpt"
              className="text-muted hover:text-ink"
            >
              <X size={13} />
            </button>
          </div>
          <p className="mt-1.5 mb-0 max-h-28 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-ink">
            {previewChunk.text}
          </p>
        </div>
      )}

      {/* Lab-Notebook Margin Thread */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="space-y-3 rounded-[12px] border border-border bg-surface p-4">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
              READY · {preset.label.toUpperCase()}
            </div>
            <p className="m-0 text-xs leading-relaxed text-muted">
              {preset.tutorSummary} You can also ask me to add or remove a course by name.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {quickChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={loading}
                  onClick={() => onSendMessage(chip.prompt)}
                  className="rounded-[8px] border border-border bg-surface-subtle px-2.5 py-1.5 text-[11px] font-medium text-ink transition-colors hover:border-ink disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`border-l-2 pl-3 ${
              msg.role === "user" ? "border-ink" : "border-accent-rule"
            }`}
          >
            <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em]">
              <span className={msg.role === "user" ? "text-ink" : "text-accent"}>
                {msg.role === "user" ? "YOU" : "ORIS TUTOR"}
              </span>
              {msg.preset && msg.role !== "user" && (
                <span className="text-muted">{msg.preset.replace("_", " ")}</span>
              )}
            </div>
            <div className="whitespace-pre-wrap break-words text-[13px] leading-[1.68] text-ink">
              {msg.role === "user"
                ? msg.text
                : renderMessageWithCitations(msg.text, handleCitationClick)}
            </div>
          </div>
        ))}

        {loading && (
          <div className="border-l-2 border-accent-rule pl-3">
            <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-accent">
              ORIS TUTOR
            </div>
            <div className="mt-1 font-mono text-xs text-muted">Working through your question...</div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2 rounded-[10px] border border-accent-rule bg-surface p-3 text-xs text-accent-linen"
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
            {messages.length > 0 && messages[messages.length - 1]?.role === "user" && (
              <button
                type="button"
                disabled={loading}
                onClick={() => onSendMessage(messages[messages.length - 1].text)}
                className="shrink-0 rounded-[6px] border border-accent-rule px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-ink hover:bg-bg disabled:opacity-40"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-border bg-surface p-3"
      >
        {messages.length > 0 && quickChips.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {quickChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={loading}
                onClick={() => onSendMessage(chip.prompt)}
                className="rounded-[6px] border border-border bg-surface-subtle px-2 py-1 font-mono text-[10px] text-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <label htmlFor="oris-tutor-input" className="sr-only">
            Ask Oris Tutor
          </label>
          <textarea
            id="oris-tutor-input"
            ref={inputRef}
            rows={1}
            value={draft}
            disabled={loading}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder={loading ? "Waiting for reply..." : "Ask about this plate or pinned notes..."}
            className="max-h-28 flex-1 resize-none rounded-[10px] border border-border bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:bg-surface focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !draft.trim()}
            aria-label="Send message to Oris Tutor"
            className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ink text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={14} />
          </button>
        </div>
      </form>
    </div>
  );

  return (
    <>
      {/* Desktop persistent right workbench column */}
      {desktopOpen && (
        <aside
          aria-label="Oris Tutor workbench dock"
          className="hidden h-screen sticky top-0 w-[372px] shrink-0 border-l border-border xl:block"
        >
          {body}
        </aside>
      )}

      {/* Tablet/Mobile sheet overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Oris Tutor sheet"
        >
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-[84svh] w-full max-w-[600px] overflow-hidden rounded-t-[20px] border-t border-border shadow-[var(--shadow-overlay)]">
            {body}
          </div>
        </div>
      )}
    </>
  );
}
