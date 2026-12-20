"use client";

import { useState, useRef, useEffect } from "react";
import {
  X,
  Send,
  Square,
  FileText,
  Sliders,
  Trash2,
  FileUp,
  AlertCircle,
  BookOpen,
  GitCompare,
  Play,
  Quote,
  Volume2,
} from "lucide-react";
import {
  COGNITIVE_PRESETS,
  TUTOR_VOICES,
  VOICE_STYLE_CHIPS,
  getTutorVoiceMeta,
} from "../lib/presets";
import { findChunkByCitation } from "../lib/retriever";
import { useAudioStudy } from "../lib/audioStudy";
import { RichAcademicText } from "./RichAcademicText";

export function TutorDock({
  course,
  topic,
  calibration,
  weakSpots,
  connection,
  messages,
  loading,
  error,
  pinnedSources,
  groundingMode,
  onChangeGroundingMode,
  onSendMessage,
  onStopStreaming,
  onRetryLast,
  onCompareSources,
  onClearChat,
  onUpdateCalibration,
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
  const [voiceOpen, setVoiceOpen] = useState(false);
  const audio = useAudioStudy();
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  const preset = COGNITIVE_PRESETS[calibration.preset] || COGNITIVE_PRESETS.deep_academic;
  const activeVoice = getTutorVoiceMeta(calibration.tone);
  const hasCustomVoice = Boolean((calibration.voiceStyle || "").trim());

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim() || loading) return;
    onSendMessage(draft.trim());
    setDraft("");
  };

  const handleCitationClick = (label) => {
    const formulaMatch = label.match(/F(\d+)/i);
    if (formulaMatch) {
      const idx = Number(formulaMatch[1]) - 1;
      if (!Number.isNaN(idx) && idx >= 0) {
        onJumpFormula(idx);
        return;
      }
    }
    const found = findChunkByCitation(label, pinnedSources);
    if (found) {
      setPreviewChunk(found);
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
          prompt: `What is the main mistake students make on ${topic.title} and how do I avoid it?`,
        },
        {
          label: "Quick check",
          prompt: `Give me a quick 1-minute conceptual check on ${topic.title} without spoiling the answer.`,
        },
      ]
    : [];

  const connLabel =
    connection?.state === "offline"
      ? "OFFLINE · LOCAL"
      : connection?.state === "reconnecting"
        ? `RECONNECTING (${connection.attempt}/${connection.maxAttempts})`
        : connection?.ttftMs
          ? `ONLINE · ${connection.ttftMs}ms`
          : "ONLINE";

  const body = (
    <div className="flex h-full flex-col bg-surface-subtle">
      {/* Dock Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold tracking-[-0.01em] text-ink">Oris Tutor</span>
            <button
              type="button"
              onClick={() => setVoiceOpen((v) => !v)}
              aria-expanded={voiceOpen}
              title="Customize how Oris Tutor speaks"
              className={`inline-flex items-center gap-1 rounded-[6px] border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] transition-colors ${
                voiceOpen || hasCustomVoice
                  ? "border-ink bg-ink text-bg"
                  : "border-accent-rule/60 bg-surface text-accent-linen hover:border-ink"
              }`}
            >
              <Quote size={10} />
              <span>{hasCustomVoice ? "Custom Voice" : activeVoice.shortLabel}</span>
            </button>
            <button
              type="button"
              onClick={onOpenCalibration}
              title="Full cognitive & reading calibration (Alt+P)"
              className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-muted transition-colors hover:border-ink hover:text-ink"
            >
              <Sliders size={10} />
              <span>{preset.shortTag}</span>
            </button>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-muted">
            <span
              className={`tabular ${
                connection?.state === "offline"
                  ? "text-accent-linen"
                  : connection?.state === "reconnecting"
                    ? "text-accent"
                    : "text-muted"
              }`}
            >
              {connLabel}
            </span>
            {course && topic && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {course.name} · {(calibration.stance || "guided").toUpperCase()}
                </span>
              </>
            )}
          </div>
          {Array.isArray(weakSpots) && weakSpots.length > 0 && (
            <div className="mt-1 truncate font-mono text-[9.5px] text-accent-linen">
              Watching: {weakSpots[0]}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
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

      {/* Inline Tutor Voice Customizer */}
      {voiceOpen && (
        <div className="border-b border-accent-rule/60 bg-bg px-4 py-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                TUTOR VOICE &amp; SPEAKING STYLE
              </div>
              <div className="text-[11px] text-muted">
                Changes apply immediately on your next message.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setVoiceOpen(false)}
              className="rounded-[6px] border border-border bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-ink hover:border-ink"
            >
              Done
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TUTOR_VOICES.map((v) => {
              const selected = (calibration.tone || "natural") === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onUpdateCalibration?.({ tone: v.id })}
                  className={`rounded-[7px] border px-2 py-1 text-[11px] font-medium transition-colors ${
                    selected
                      ? "border-ink bg-ink text-bg"
                      : "border-border bg-surface text-ink hover:border-border-strong"
                  }`}
                >
                  {v.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="rounded-[8px] border border-border bg-surface px-2.5 py-2 text-[11px] leading-relaxed text-muted">
            <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-accent">
              Preview · {activeVoice.label}:{" "}
            </span>
            <span>&ldquo;{activeVoice.sample}&rdquo;</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="oris-dock-voice-style"
                className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted"
              >
                Speak Like This (Custom Style)
              </label>
              <div className="flex items-center gap-2">
                {hasCustomVoice && (
                  <button
                    type="button"
                    onClick={() => onUpdateCalibration?.({ voiceStyle: "" })}
                    className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-accent-linen hover:underline"
                  >
                    Clear
                  </button>
                )}
                <span className="tabular font-mono text-[9.5px] text-muted">
                  {(calibration.voiceStyle || "").length}/400
                </span>
              </div>
            </div>
            <textarea
              id="oris-dock-voice-style"
              rows={3}
              value={calibration.voiceStyle || ""}
              onChange={(e) =>
                onUpdateCalibration?.({ voiceStyle: e.target.value.slice(0, 400) })
              }
              placeholder="e.g. Talk like a sharp coursemate — casual, clear, use contractions, zero robotic stiffness..."
              className="w-full resize-none rounded-[8px] border border-border bg-surface px-2.5 py-2 text-[11.5px] leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
            />
            <div className="flex flex-wrap gap-1">
              {VOICE_STYLE_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => onUpdateCalibration?.({ voiceStyle: chip.text })}
                  className="rounded-[6px] border border-border bg-surface px-2 py-0.5 font-mono text-[9.5px] text-muted transition-colors hover:border-ink hover:text-ink"
                >
                  + {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border pt-2.5">
            <div className="space-y-1">
              <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                Push Level
              </span>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: "direct", label: "Direct" },
                  { id: "guided", label: "Guided" },
                  { id: "socratic", label: "Ask" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateCalibration?.({ stance: opt.id })}
                    className={`rounded-[6px] border py-1 font-mono text-[9.5px] transition-colors ${
                      (calibration.stance || "guided") === opt.id
                        ? "border-ink bg-ink text-bg"
                        : "border-border bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <span className="block font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                Reply Length
              </span>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: "concise", label: "Short" },
                  { id: "balanced", label: "Mid" },
                  { id: "thorough", label: "Deep" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateCalibration?.({ density: opt.id })}
                    className={`rounded-[6px] border py-1 font-mono text-[9.5px] transition-colors ${
                      (calibration.density || "balanced") === opt.id
                        ? "border-ink bg-ink text-bg"
                        : "border-border bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Source Grounding Bar */}
      <div className="border-b border-border bg-surface px-4 py-2.5">
        {pinnedSources.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                {pinnedSources.slice(0, 2).map((src, sIdx) => (
                  <span
                    key={src.id}
                    className="inline-flex max-w-[140px] items-center gap-1 rounded-[5px] border border-border bg-surface-subtle px-1.5 py-0.5 text-[10.5px] font-medium text-ink"
                  >
                    <span className="font-mono text-[9.5px] font-semibold text-accent">
                      N{sIdx + 1}
                    </span>
                    <span className="truncate">{src.filename}</span>
                  </span>
                ))}
                {pinnedSources.length > 2 && (
                  <span className="font-mono text-[10px] text-muted">
                    +{pinnedSources.length - 2}
                  </span>
                )}
              </div>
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
            {pinnedSources.length >= 2 && (
              <button
                type="button"
                disabled={loading}
                onClick={() => onCompareSources?.()}
                className="flex w-full items-center justify-center gap-1.5 rounded-[7px] border border-accent-rule/60 bg-surface-subtle py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-accent-linen transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
              >
                <GitCompare size={12} />
                <span>Compare N1 vs N2 Notes</span>
              </button>
            )}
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
            <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
              <FileText size={11} className="shrink-0" />
              <span className="truncate">
                {previewChunk.id} ({previewChunk.filename})
              </span>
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
            {quickChips.length > 0 && (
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
            )}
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
                {msg.role === "user" ? "YOU" : msg.offline ? "ORIS LOCAL STUDIO" : "ORIS TUTOR"}
              </span>
              {msg.role !== "user" && (
                <div className="flex items-center gap-2">
                  {audio.supported && !msg.streaming && msg.text && (
                    <button
                      type="button"
                      onClick={() => {
                        const key = `tutor-msg-${i}`;
                        if (audio.activeKey === key && audio.status === "playing") {
                          audio.stop();
                        } else {
                          audio.speak(msg.text, key);
                        }
                      }}
                      aria-label={
                        audio.activeKey === `tutor-msg-${i}` && audio.status === "playing"
                          ? "Stop reading reply aloud"
                          : "Listen to reply aloud"
                      }
                      title="Listen aloud (0 KB offline)"
                      className="inline-flex items-center gap-1 rounded border border-border bg-surface px-1.5 py-0.5 text-[9px] text-muted transition-colors hover:border-ink hover:text-ink"
                    >
                      {audio.activeKey === `tutor-msg-${i}` && audio.status === "playing" ? (
                        <>
                          <Square size={8} fill="currentColor" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 size={9} />
                          <span>Listen</span>
                        </>
                      )}
                    </button>
                  )}
                  {msg.preset && (
                    <span className="text-muted">
                      {msg.streaming ? "STREAMING" : msg.preset.replace("_", " ")}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="text-[13px] leading-[1.68] text-ink">
              {msg.role === "user" ? (
                <div className="whitespace-pre-wrap break-words">{msg.text}</div>
              ) : (
                <>
                  <RichAcademicText text={msg.text} onCitationClick={handleCitationClick} />
                  {msg.streaming && <span className="oris-stream-caret" aria-hidden="true" />}
                  {msg.paused && !loading && (
                    <button
                      type="button"
                      onClick={() =>
                        onSendMessage("Continue smoothly from where you left off.")
                      }
                      className="mt-2 inline-flex items-center gap-1 rounded-[6px] border border-accent-rule/70 bg-surface px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-accent-linen hover:border-ink hover:text-ink"
                    >
                      <Play size={10} />
                      <span>Paused · Continue</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}

        {loading && !messages[messages.length - 1]?.streaming && (
          <div className="border-l-2 border-accent-rule pl-3">
            <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-accent">
              ORIS TUTOR
            </div>
            <div className="mt-1 font-mono text-xs text-muted">Connecting to tutor...</div>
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
            {messages.length > 0 && (
              <button
                type="button"
                disabled={loading}
                onClick={() => onRetryLast?.()}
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
            placeholder={
              loading ? "Streaming reply — tap Stop to pause..." : "Ask about this plate or pinned notes..."
            }
            className="max-h-28 flex-1 resize-none rounded-[10px] border border-border bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:bg-surface focus:outline-none disabled:opacity-60"
          />
          {loading ? (
            <button
              type="button"
              onClick={onStopStreaming}
              aria-label="Stop streaming reply"
              title="Stop reply"
              className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-ink bg-surface text-ink transition-transform hover:bg-bg active:scale-[0.97]"
            >
              <Square size={12} fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message to Oris Tutor"
              className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ink text-bg transition-transform hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={14} />
            </button>
          )}
        </div>
      </form>
    </div>
  );

  return (
    <>
      {desktopOpen && (
        <aside
          aria-label="Oris Tutor workbench dock"
          className="no-print sticky top-0 hidden h-screen w-[376px] shrink-0 border-l border-border xl:block"
        >
          {body}
        </aside>
      )}

      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-center xl:hidden"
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
