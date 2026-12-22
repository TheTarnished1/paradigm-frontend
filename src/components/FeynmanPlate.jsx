"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Lock,
  Unlock,
  Eye,
  Mic,
  MicOff,
  Sparkles,
  Square,
  Check,
  Flag,
  ArrowLeft,
  AlertCircle,
  RotateCcw,
  FileText,
} from "lucide-react";
import { RegistrationTicks } from "./BrandMark";
import { RichAcademicText, FormulaLine } from "./RichAcademicText";
import { useSpeechDictation } from "../lib/speechDictation";
import { streamTutorRequest } from "../lib/api";
import { namespaceSourceChunks, retrieveTopChunks } from "../lib/retriever";
import { COGNITIVE_PRESETS } from "../lib/presets";

function clampFidelity(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function FeynmanPlate({
  course,
  topic,
  calibration,
  pinnedSources,
  groundingMode,
  weakSpots,
  onLogMistake,
  onMark,
  onRecordActivity,
  onBackToPlate,
}) {
  const topicId = topic?.id || null;

  const [revealedTopicId, setRevealedTopicId] = useState(null);
  const [draftState, setDraftState] = useState({ topicId: null, text: "" });
  const [evalState, setEvalState] = useState({
    topicId: null,
    status: "idle", // "idle" | "streaming" | "done" | "error"
    text: "",
    diagnostic: null,
    error: "",
    autoLoggedTag: "",
  });

  const abortRef = useRef(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const explanation = draftState.topicId === topicId ? draftState.text : "";

  const updateExplanation = useCallback(
    (updater) => {
      if (!topicId) return;
      setDraftState((prev) => {
        const cur = prev.topicId === topicId ? prev.text : "";
        const next = typeof updater === "function" ? updater(cur) : updater;
        return { topicId, text: next };
      });
    },
    [topicId]
  );

  const handleTranscript = useCallback(
    (spoken) => {
      const chunk = String(spoken || "").trim();
      if (!chunk) return;
      updateExplanation((prev) => {
        if (!prev.trim()) return chunk;
        const needsSpace = !/\s$/.test(prev);
        return `${prev}${needsSpace ? " " : ""}${chunk}`;
      });
    },
    [updateExplanation]
  );

  const {
    supported: speechSupported,
    listening,
    interim,
    error: speechError,
    stop: stopDictation,
    toggle: toggleDictation,
  } = useSpeechDictation({ onTranscript: handleTranscript });

  if (!course || !topic) {
    return (
      <article className="oris-plate relative rounded-[16px] border border-border px-6 py-8 sm:px-8">
        <RegistrationTicks />
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
          FEYNMAN TEACH-BACK
        </div>
        <h1
          className="mt-2 mb-2 font-bold tracking-[-0.025em] text-ink"
          style={{ fontSize: "clamp(1.35rem, 2.3vw, 1.9rem)", lineHeight: 1.14 }}
        >
          Select a study plate to teach back.
        </h1>
        <p className="oris-reading-prose m-0 text-sm text-muted">
          Choose a course and topic first, then explain the principle in plain language without
          peeking at your notes.
        </p>
        {onBackToPlate && (
          <button
            type="button"
            onClick={onBackToPlate}
            className="mt-5 inline-flex items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
          >
            <ArrowLeft size={14} />
            <span>Back to Study Plate</span>
          </button>
        )}
      </article>
    );
  }

  const preset = COGNITIVE_PRESETS[calibration?.preset] || COGNITIVE_PRESETS.deep_academic;
  const notesRevealed = revealedTopicId === topic.id;
  const isCurrentEval = evalState.topicId === topic.id;
  const activeStatus = isCurrentEval ? evalState.status : "idle";
  const activeText = isCurrentEval ? evalState.text : "";
  const activeDiagnostic = isCurrentEval ? evalState.diagnostic : null;
  const activeError = isCurrentEval ? evalState.error : "";
  const activeAutoLoggedTag = isCurrentEval ? evalState.autoLoggedTag : "";

  const allChunks = namespaceSourceChunks(pinnedSources);
  const activeGrounding =
    allChunks.length > 0 && groundingMode !== "syllabus"
      ? retrieveTopChunks(`${topic.title} ${topic.concept || ""}`, allChunks, 4)
      : [];

  const wordCount = explanation.trim() ? explanation.trim().split(/\s+/).length : 0;
  const fidelityPct = clampFidelity(activeDiagnostic?.fidelity);
  const gapTag = activeDiagnostic?.gap_tag || activeDiagnostic?.gapTag || "None";

  const handleEvaluate = async () => {
    const trimmed = explanation.trim();
    if (trimmed.length < 15 || activeStatus === "streaming") return;

    if (listening) {
      stopDictation();
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const currentTopicId = topic.id;
    const currentTopicTitle = topic.title;
    let loggedThisRun = false;

    setEvalState({
      topicId: currentTopicId,
      status: "streaming",
      text: "",
      diagnostic: null,
      error: "",
      autoLoggedTag: "",
    });

    const payload = {
      task: "feynman_evaluate",
      message: [
        `Topic: ${topic.title}`,
        `Student Feynman Explanation (in own words):\n${trimmed}`,
        `Canonical Plate Reference:`,
        `- Principle: ${topic.concept || ""}`,
        `- Formulas: ${(topic.formulas || []).join("; ")}`,
        `- Key Invariants & Traps: ${(topic.tips || []).join("; ")}`,
      ].join("\n\n"),
      history: [],
      context: `Course: ${course.name} (${course.sub || ""}). Topic: ${topic.title}. Concept: ${topic.concept || ""}. Key formulas: ${(topic.formulas || []).join("; ")}.`,
      profile: {
        preset: calibration?.preset || "deep_academic",
        density: calibration?.density || "balanced",
        stance: calibration?.stance || "direct",
        tone: calibration?.tone || "natural",
        voice_style: String(calibration?.voiceStyle || "").trim().slice(0, 400),
        exam_format: calibration?.examFormat || "theory",
        analogy_domain: calibration?.analogyDomain || "none",
        custom_note: calibration?.customNote || "",
      },
      groundingMode: activeGrounding.length > 0 ? groundingMode : "syllabus",
      groundingChunks: activeGrounding,
      weakSpots: Array.isArray(weakSpots) ? weakSpots : [],
    };

    const applyDiagnostic = (diag) => {
      if (!diag || typeof diag !== "object") return;
      const pct = clampFidelity(diag.fidelity);
      const tag = diag.gap_tag || diag.gapTag || "None";
      let loggedTag = "";

      if (pct !== null && pct < 85 && tag && tag !== "None" && !loggedThisRun) {
        loggedThisRun = true;
        loggedTag = tag;
        onLogMistake?.(
          tag,
          `Feynman audit (${pct}% fidelity) on ${currentTopicTitle}`
        );
      }

      setEvalState((prev) => {
        if (prev.topicId !== currentTopicId) return prev;
        return {
          ...prev,
          diagnostic: diag,
          autoLoggedTag: loggedTag || prev.autoLoggedTag,
        };
      });
    };

    try {
      const result = await streamTutorRequest(
        payload,
        {
          onToken: (token, full) => {
            if (!token && typeof full !== "string") return;
            setEvalState((prev) => {
              if (prev.topicId !== currentTopicId) return prev;
              return {
                ...prev,
                text: typeof full === "string" ? full : prev.text + token,
              };
            });
          },
          onDiagnostic: (diag) => {
            applyDiagnostic(diag);
          },
          onMeta: (meta) => {
            if (meta?.diagnostic) {
              applyDiagnostic(meta.diagnostic);
            }
          },
        },
        controller.signal
      );

      if (result?.diagnostic) {
        applyDiagnostic(result.diagnostic);
      }

      setEvalState((prev) => {
        if (prev.topicId !== currentTopicId) return prev;
        return {
          ...prev,
          text: prev.text || result?.reply || "",
          status: "done",
        };
      });
      onRecordActivity?.("feynman");
    } catch (err) {
      if (err?.name === "AbortError") {
        setEvalState((prev) => {
          if (prev.topicId !== currentTopicId) return prev;
          return {
            ...prev,
            status: prev.text ? "done" : "idle",
          };
        });
        return;
      }
      setEvalState((prev) => {
        if (prev.topicId !== currentTopicId) return prev;
        return {
          ...prev,
          status: "error",
          error: err?.message || "Could not evaluate your Feynman explanation.",
        };
      });
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
  };

  const handleReset = () => {
    abortRef.current?.abort();
    if (listening) stopDictation();
    updateExplanation("");
    setEvalState({
      topicId: topic.id,
      status: "idle",
      text: "",
      diagnostic: null,
      error: "",
      autoLoggedTag: "",
    });
    setRevealedTopicId(null);
  };

  return (
    <article
      aria-label={`Feynman teach-back for ${topic.title}`}
      className="oris-plate relative rounded-[16px] border border-border"
    >
      <RegistrationTicks />

      <header className="border-b border-border px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <span className="font-semibold text-accent">
            FEYNMAN TEACH-BACK · {course.name}
          </span>
          <span>PROFILE: {preset.shortTag}</span>
        </div>

        <h1
          className="m-0 font-bold tracking-[-0.025em] text-ink"
          style={{ fontSize: "clamp(1.35rem, 2.3vw, 1.9rem)", lineHeight: 1.14 }}
        >
          {topic.title}
        </h1>

        <p className="oris-reading-prose mt-2 mb-0 text-xs text-muted">
          Explain this concept from memory as if teaching a peer. Keep jargon minimal and state the
          conditions where the governing relation holds.
        </p>

        {activeGrounding.length > 0 && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-[6px] border border-accent-rule/60 bg-surface-subtle px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-accent-linen">
            <FileText size={11} />
            <span>
              Grounded in {pinnedSources.length} pinned note source
              {pinnedSources.length > 1 ? "s" : ""} ({groundingMode.replace("_", " ")})
            </span>
          </div>
        )}
      </header>

      <div className="space-y-5 px-5 py-6 sm:px-7">
        {/* Sealed Reference Notes Shutter */}
        <section aria-label="Sealed reference notes">
          {!notesRevealed ? (
            <div className="recall-hatch rounded-[12px] border border-dashed border-accent-rule p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent-linen">
                  <Lock size={13} />
                  <span>Reference Notes Sealed · Teach from Memory</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRevealedTopicId(topic.id)}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
                >
                  <Eye size={13} />
                  <span>Peek Reference Notes</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-[12px] border border-border bg-surface-subtle p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                  <Unlock size={12} />
                  <span>Reference Notes Unsealed</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRevealedTopicId(null)}
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted transition-colors hover:text-ink"
                >
                  <Lock size={11} />
                  <span>Re-seal</span>
                </button>
              </div>

              {topic.concept && (
                <p className="oris-reading-prose m-0 text-xs text-ink">{topic.concept}</p>
              )}

              {Array.isArray(topic.formulas) && topic.formulas.length > 0 && (
                <ul className="m-0 list-none space-y-1.5 p-0">
                  {topic.formulas.map((f, idx) => (
                    <li
                      key={idx}
                      className="rounded-[8px] border border-border bg-surface px-3 py-1.5"
                    >
                      <FormulaLine formula={f} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Teach-Back Input + Dictation */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`feynman-input-${topic.id}`}
              className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted"
            >
              Your Plain-Words Explanation
            </label>
            <div className="flex items-center gap-2">
              <span className="tabular font-mono text-[10.5px] text-muted">
                {wordCount} {wordCount === 1 ? "WORD" : "WORDS"}
              </span>
              <button
                type="button"
                onClick={toggleDictation}
                disabled={!speechSupported}
                title={
                  speechSupported
                    ? listening
                      ? "Stop voice dictation"
                      : "Dictate explanation using your microphone"
                    : "Voice dictation is unavailable in this browser"
                }
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1 text-xs font-semibold transition-colors ${
                  listening
                    ? "border-accent bg-accent text-surface"
                    : "border-border-strong bg-surface text-ink hover:border-ink disabled:cursor-not-allowed disabled:opacity-45"
                }`}
              >
                {listening ? <MicOff size={13} /> : <Mic size={13} className="text-accent" />}
                <span>{listening ? "Stop Dictating" : "Dictate"}</span>
              </button>
            </div>
          </div>

          <textarea
            id={`feynman-input-${topic.id}`}
            rows={6}
            value={explanation}
            onChange={(e) => updateExplanation(e.target.value)}
            placeholder={`Explain ${topic.title} in plain words: what is the core mechanism, what equation governs it, and when does it break down?`}
            className="w-full resize-y rounded-[12px] border border-border bg-surface px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
          />

          {listening && (
            <div className="rounded-[9px] border border-accent-rule/60 bg-surface-subtle px-3 py-2 font-mono text-[11px] text-accent-linen">
              <span className="font-semibold uppercase tracking-[0.06em]">Listening</span>
              {interim ? `: "${interim}"` : "... speak naturally in your own words."}
            </div>
          )}

          {!speechSupported && (
            <div className="font-mono text-[10.5px] text-muted">
              Voice dictation unavailable in this browser — type your explanation above.
            </div>
          )}

          {speechError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[9px] border border-accent-rule bg-surface-subtle px-3 py-2 text-xs text-accent-linen"
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{speechError}</span>
            </div>
          )}
        </section>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleEvaluate}
              disabled={explanation.trim().length < 15 || activeStatus === "streaming"}
              className="inline-flex items-center gap-2 rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-45"
            >
              <Sparkles size={14} />
              <span>
                {activeStatus === "streaming" ? "Auditing Teach-Back..." : "Evaluate Teach-Back"}
              </span>
            </button>

            {activeStatus === "streaming" && (
              <button
                type="button"
                onClick={handleStopStream}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
              >
                <Square size={12} />
                <span>Stop</span>
              </button>
            )}

            {(explanation.trim() || activeText) && activeStatus !== "streaming" && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface-subtle px-3.5 py-2.5 text-xs font-medium text-muted transition-colors hover:border-ink hover:text-ink"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            )}
          </div>

          {onBackToPlate && (
            <button
              type="button"
              onClick={onBackToPlate}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 py-2 text-xs font-medium text-muted transition-colors hover:border-ink hover:text-ink"
            >
              <ArrowLeft size={13} />
              <span>Back to Plate</span>
            </button>
          )}
        </div>

        {/* Error Alert */}
        {activeError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[10px] border border-accent-rule bg-surface-subtle p-3.5 text-xs text-accent-linen"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <div className="font-semibold">Evaluation Notice</div>
              <div className="mt-0.5">{activeError}</div>
            </div>
          </div>
        )}

        {/* Conceptual Fidelity Meter + Evaluation Stream */}
        {(fidelityPct !== null || activeText) && (
          <section
            aria-label="Feynman evaluation result"
            className="space-y-4 rounded-[14px] border border-border bg-surface-subtle p-4 sm:p-5"
          >
            {fidelityPct !== null && (
              <div className="space-y-2.5 border-b border-border pb-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                      Conceptual Fidelity Meter
                    </div>
                    <div className="mt-0.5 text-xs text-muted">
                      {fidelityPct >= 85
                        ? "Strong grasp — accurate mechanism and boundary conditions."
                        : "Partial fidelity — review highlighted gap below."}
                    </div>
                  </div>
                  <div
                    className={`tabular font-mono text-2xl font-bold tracking-[-0.02em] ${
                      fidelityPct >= 85 ? "text-ink" : "text-accent-linen"
                    }`}
                  >
                    {fidelityPct}%
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={fidelityPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Conceptual fidelity score"
                  className="h-2 w-full overflow-hidden rounded-full border border-border bg-surface"
                >
                  <div
                    className={`h-full w-full origin-left transition-transform duration-300 ${
                      fidelityPct >= 85 ? "bg-ink" : "bg-accent"
                    }`}
                    style={{ transform: `scaleX(${fidelityPct / 100})` }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {gapTag && gapTag !== "None" && (
                    <span className="rounded-[6px] border border-accent-rule bg-surface px-2 py-0.5 font-mono text-[10.5px] font-semibold text-accent-linen">
                      Gap: {gapTag}
                    </span>
                  )}

                  {activeAutoLoggedTag && (
                    <span className="inline-flex items-center gap-1 rounded-[6px] border border-ink bg-ink px-2 py-0.5 font-mono text-[10.5px] font-semibold text-bg">
                      <Check size={11} />
                      <span>Logged &ldquo;{activeAutoLoggedTag}&rdquo; to Mistake Ledger</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            {activeText && (
              <RichAcademicText
                text={activeText}
                className="oris-reading-prose text-sm text-ink"
              />
            )}

            {activeStatus === "done" && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted">
                  Update mastery ledger
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onMark?.("review")}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-accent-rule bg-surface px-3 py-1.5 text-xs font-semibold text-accent-linen transition-colors hover:bg-accent/10"
                  >
                    <Flag size={12} />
                    <span>Flag for Review</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onMark?.("got")}
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-ink px-3.5 py-1.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
                  >
                    <Check size={12} />
                    <span>Mark Mastered</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </article>
  );
}
