"use client";

import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Copy,
  Check,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Layers,
  FileText,
  AlertCircle,
  MessageSquare,
  Pencil,
  FileUp,
  Plus,
  Sliders,
  Activity,
  Printer,
  Mic,
  Volume2,
} from "lucide-react";
import { RegistrationTicks } from "./BrandMark";
import { LeadAnchorText } from "./LeadAnchorText";
import { RecallGate } from "./RecallGate";
import { FormulaLine, RichAcademicText } from "./RichAcademicText";
import { SelectionActionPill } from "./SelectionActionPill";
import { getZoneLabels } from "../lib/presets";
import { formatNextReview } from "../lib/retention";

const DiagramLab = lazy(() =>
  import("./DiagramLab").then((m) => ({ default: m.DiagramLab }))
);
const AudioStudyBar = lazy(() =>
  import("./AudioStudyBar").then((m) => ({ default: m.AudioStudyBar }))
);

export function StudyPlate({
  course,
  topic,
  topicIndex,
  topicCount,
  markStatus,
  scheduleEntry,
  isEdited,
  calibration,
  highlightedFormulaIdx,
  onMark,
  onLogMistake,
  onEditPlate,
  onPrevTopic,
  onNextTopic,
  onSwitchToQuiz,
  onSwitchToFeynman,
  onExplainSimpler,
  explainState,
  onAskAboutFormula,
  onAskExcerpt,
  onUnpackExcerpt,
  onQuizExcerpt,
  onVerifyWorking,
  onToggleLayout,
  onOpenImport,
  onOpenAddCourse,
  onOpenCalibration,
  onOpenCheatSheet,
}) {
  const sysReduced = useReducedMotion();
  const skipMotion = calibration.reducedMotion || sysReduced;

  const [copiedIdx, setCopiedIdx] = useState(null);
  const [deckStep, setDeckStep] = useState(0); // 0=Principle, 1=Formulas, 2=Invariants, 3=Proof
  const [focusedZone, setFocusedZone] = useState(0);
  const [diagramOpen, setDiagramOpen] = useState(false);
  const [diagramExpr, setDiagramExpr] = useState("");
  const [audioOpen, setAudioOpen] = useState(false);
  const formulaRefs = useRef({});
  const plateRef = useRef(null);
  const progressBarRef = useRef(null);

  // Smooth scroll to formula when a Tutor citation chip is clicked
  useEffect(() => {
    if (highlightedFormulaIdx == null) return;
    const el = formulaRefs.current[highlightedFormulaIdx];
    if (el) {
      el.scrollIntoView({ behavior: skipMotion ? "auto" : "smooth", block: "center" });
    }
  }, [highlightedFormulaIdx, skipMotion]);

  // GPU-composited 2px brass Reading Progress Rule (zero React re-renders per scroll frame)
  const isDeck = calibration.viewLayout === "deck";
  useEffect(() => {
    const bar = progressBarRef.current;
    if (!bar) return undefined;

    if (isDeck) {
      bar.style.transform = `scaleX(${(deckStep + 1) / 4})`;
      return undefined;
    }

    let rafId = 0;
    const updateScrollBar = () => {
      rafId = 0;
      const el = plateRef.current;
      if (!el || !progressBarRef.current) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight * 0.55);
      const passed = Math.max(0, -rect.top + 80);
      const ratio = Math.max(0.08, Math.min(1, passed / scrollable));
      progressBarRef.current.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScrollBar);
    };

    updateScrollBar();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isDeck, deckStep, topic?.id]);

  if (!course || !topic) {
    return (
      <article
        aria-label="Empty Oris study studio"
        className="oris-plate relative rounded-[16px] border border-border px-6 py-8 sm:px-9 sm:py-10"
      >
        <RegistrationTicks />

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <span className="font-semibold text-accent">PLATE 00.00 · CLEAN WORKBENCH</span>
          <span>0 COURSES LOADED</span>
        </div>

        <h1
          className="mt-5 mb-2 font-bold tracking-[-0.025em] text-ink"
          style={{ fontSize: "clamp(1.6rem, 3vw, 2.35rem)", lineHeight: 1.1 }}
        >
          Your study studio is clear.
        </h1>

        <p className="oris-reading-prose m-0 text-sm text-muted">
          Oris ships with zero pre-loaded notes so every workspace belongs strictly to your courses,
          your lecturer&apos;s notation, and how your brain works best.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-bg transition-transform hover:opacity-90 active:scale-[0.97]"
          >
            <FileUp size={14} />
            <span>Import Lecture Notes</span>
            <kbd className="hidden rounded bg-bg/15 px-1.5 py-0.5 font-mono text-[10px] text-bg/85 sm:inline">
              Ctrl+I
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenAddCourse}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
          >
            <Plus size={14} />
            <span>Create Course</span>
          </button>

          <button
            type="button"
            onClick={onOpenCalibration}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface-subtle px-3.5 py-2.5 text-xs font-medium text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <Sliders size={13} className="text-accent" />
            <span>Calibrate Tutor</span>
          </button>
        </div>

        <ol className="mt-8 grid list-none grid-cols-1 gap-3 border-t border-border p-0 pt-6 sm:grid-cols-3">
          {[
            {
              step: "01",
              title: "Import any notes",
              body: "Upload PDF, TXT, or Markdown — or paste class notes offline at 0 KB.",
            },
            {
              step: "02",
              title: "Compile study plates",
              body: "Principles, KaTeX formulas, interactive diagrams, traps, and Recall Gate proofs.",
            },
            {
              step: "03",
              title: "Adapt Oris Tutor",
              body: "Tune your reading ergonomics, Socratic stance, Feynman checks, and weak-spot tracking.",
            },
          ].map((item) => (
            <li
              key={item.step}
              className="rounded-[12px] border border-border bg-surface-subtle p-3.5"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                {item.step}
              </div>
              <div className="mt-1 text-xs font-bold text-ink">{item.title}</div>
              <p className="mt-1 mb-0 text-[11.5px] leading-relaxed text-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </article>
    );
  }

  const labels = getZoneLabels(calibration.preset);
  const plateCode = `${course.name.toUpperCase().replace(/\s+/g, "-")}.${String(topicIndex + 1).padStart(2, "0")}`;
  const statusLabel =
    markStatus === "got" ? "MASTERED" : markStatus === "review" ? "FLAGGED" : "IN PROGRESS";
  const dueLabel = formatNextReview(scheduleEntry);

  const effectiveDeckStep = highlightedFormulaIdx != null ? 1 : deckStep;
  const anchorsOn = calibration.readingAid === "anchors";
  const aidClass =
    calibration.readingAid === "focus_mask"
      ? "oris-focus-mask"
      : calibration.readingAid === "guide_rule"
        ? "oris-guide-rule"
        : "";

  const copyFormula = async (formula, idx) => {
    try {
      await navigator.clipboard.writeText(formula);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const openPlotForFormula = (formula) => {
    setDiagramExpr(formula || "");
    setDiagramOpen(true);
  };

  const zoneSteps = [
    { key: "concept", short: "01 Principle" },
    { key: "formulas", short: "02 Formulas" },
    { key: "tips", short: "03 Invariants" },
    { key: "proof", short: "04 Proof" },
  ];

  const showZone = (idx) => !isDeck || effectiveDeckStep === idx;

  return (
    <article
      ref={plateRef}
      aria-label={`${course.name} — ${topic.title}`}
      className={`oris-plate relative rounded-[16px] border border-border ${aidClass}`}
    >
      <RegistrationTicks />

      {/* 2px GPU-composited Reading Progress Hairline Rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-4 left-4 h-[2px] overflow-hidden rounded-full bg-border/40"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-accent transition-transform duration-150"
          style={{ transform: "scaleX(0.15)" }}
        />
      </div>

      {/* Inline Highlight-to-Ask Selection Floating Pill */}
      <SelectionActionPill
        containerRef={plateRef}
        onAskTutor={(excerpt) => onAskExcerpt?.(excerpt)}
        onUnpack={(excerpt) => onUnpackExcerpt?.(excerpt)}
        onQuizExcerpt={(excerpt) => onQuizExcerpt?.(excerpt)}
      />

      {/* Architectural Title Block */}
      <header className="border-b border-border px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold text-accent">PLATE {plateCode}</span>
            <span aria-hidden="true" className="text-border-strong">|</span>
            <span className="tabular">
              TOPIC {String(topicIndex + 1).padStart(2, "0")} OF{" "}
              {String(topicCount).padStart(2, "0")}
            </span>
            <span aria-hidden="true" className="hidden text-border-strong sm:inline">|</span>
            <span className="tabular hidden sm:inline">
              {topic.formulas.length} FORMULAS · 1 PROOF
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {dueLabel && (
              <span className="rounded-[6px] border border-accent-rule/50 bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-accent-linen">
                {dueLabel}
              </span>
            )}
            {isEdited && (
              <span className="rounded-[6px] border border-border bg-surface-subtle px-1.5 py-0.5 text-[9.5px] font-medium text-muted">
                EDITED
              </span>
            )}
            <span
              className={`rounded-[6px] border px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] ${
                markStatus === "got"
                  ? "border-ink bg-ink text-bg"
                  : markStatus === "review"
                    ? "border-accent bg-accent/12 text-accent-linen"
                    : "border-border bg-surface-subtle text-muted"
              }`}
            >
              {statusLabel}
            </span>

            <button
              type="button"
              onClick={() => setAudioOpen((v) => !v)}
              title="Listen to this study plate aloud (0 KB offline audio)"
              className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                audioOpen
                  ? "border-ink bg-ink text-bg"
                  : "border-border bg-surface-subtle text-ink hover:border-ink"
              }`}
            >
              <Volume2 size={10} />
              <span>Listen</span>
            </button>

            <button
              type="button"
              onClick={() => setDiagramOpen((v) => !v)}
              title="Open interactive SVG Diagram & Graph Lab"
              className={`inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                diagramOpen
                  ? "border-ink bg-ink text-bg"
                  : "border-border bg-surface-subtle text-ink hover:border-ink"
              }`}
            >
              <Activity size={10} />
              <span>Lab</span>
            </button>

            <button
              type="button"
              onClick={onSwitchToFeynman}
              title="Feynman Teach-Back (explain in your own words)"
              className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-ink transition-colors hover:border-ink"
            >
              <Mic size={10} />
              <span className="hidden sm:inline">Teach Back</span>
            </button>

            <button
              type="button"
              onClick={onEditPlate}
              title="Edit plate notation or formulas"
              className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-ink transition-colors hover:border-ink"
            >
              <Pencil size={10} />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCheatSheet?.(course)}
              title="Printable A4 Formula Specification Sheet"
              aria-label="Open printable formula sheet"
              className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-ink transition-colors hover:border-ink"
            >
              <Printer size={10} />
              <span className="hidden md:inline">Sheet</span>
            </button>

            <button
              type="button"
              onClick={onToggleLayout}
              title={isDeck ? "Switch to Unified Sheet View" : "Switch to Step Deck View"}
              className="inline-flex items-center gap-1 rounded-[6px] border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-ink transition-colors hover:border-ink"
            >
              {isDeck ? <FileText size={11} /> : <Layers size={11} />}
              <span>{isDeck ? "Full" : "Steps"}</span>
            </button>
          </div>
        </div>

        <h1
          className="m-0 font-bold tracking-[-0.025em] text-ink"
          style={{
            fontSize: "clamp(1.45rem, 2.6vw, 2.15rem)",
            lineHeight: 1.12,
          }}
        >
          {topic.title}
        </h1>

        {Array.isArray(topic.sourceRefs) && topic.sourceRefs.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {topic.sourceRefs.map((ref) => (
              <span
                key={ref}
                className="rounded-[6px] border border-accent-rule/50 bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-accent-linen"
              >
                {ref}
              </span>
            ))}
          </div>
        )}

        {isDeck && (
          <nav
            aria-label="Study step progression"
            className="mt-4 grid grid-cols-4 gap-1.5 border-t border-border pt-3.5"
          >
            {zoneSteps.map((z, idx) => (
              <button
                key={z.key}
                type="button"
                onClick={() => setDeckStep(idx)}
                className={`rounded-[8px] border px-2 py-1.5 text-left font-mono text-[10px] uppercase tracking-[0.06em] transition-colors ${
                  effectiveDeckStep === idx
                    ? "border-ink bg-ink text-bg"
                    : idx < effectiveDeckStep
                      ? "border-accent-rule/60 bg-accent/10 text-accent-linen"
                      : "border-border bg-surface-subtle text-muted hover:text-ink"
                }`}
              >
                <span className="block truncate">{z.short}</span>
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Expandable Audio Study Bar (0 KB Offline Read-Aloud) */}
      {audioOpen && (
        <Suspense fallback={null}>
          <AudioStudyBar key={topic.id} topic={topic} onClose={() => setAudioOpen(false)} />
        </Suspense>
      )}

      {/* Expandable Interactive Blueprint Diagram Lab (Lazy-Loaded) */}
      {diagramOpen && (
        <div className="border-b border-border bg-surface-subtle px-5 py-5 sm:px-7">
          <Suspense
            fallback={
              <div className="rounded-[12px] border border-border bg-surface p-6 text-center font-mono text-xs text-muted">
                Loading Interactive Diagram Lab...
              </div>
            }
          >
            <DiagramLab
              key={diagramExpr || topic.id}
              topic={topic}
              initialExpression={diagramExpr}
              onClose={() => setDiagramOpen(false)}
            />
          </Suspense>
        </div>
      )}

      {/* Specification Zones */}
      <div className="divide-y divide-border">
        <AnimatePresence mode={isDeck ? "wait" : "sync"}>
          {/* ZONE 1: PRINCIPLE */}
          {showZone(0) && (
            <motion.section
              key={`${topic.id}-z0`}
              initial={skipMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              data-focused={focusedZone === 0}
              onClick={() => setFocusedZone(0)}
              className="oris-focus-block px-5 py-5 sm:px-7 sm:py-6"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  {labels.concept}
                </h2>
                <button
                  type="button"
                  onClick={onExplainSimpler}
                  disabled={explainState.loading}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-ink disabled:opacity-50"
                >
                  <Sparkles size={12} className="text-accent" />
                  <span>
                    {explainState.loading ? "Reframing..." : "Explain in plain words"}
                  </span>
                </button>
              </div>

              <p className="oris-reading-prose m-0 text-ink">
                <LeadAnchorText text={topic.concept} enabled={anchorsOn} />
              </p>

              {explainState.error && (
                <div
                  role="alert"
                  className="mt-3.5 flex items-start gap-2 rounded-[10px] border border-accent-rule bg-surface-subtle p-3 text-xs text-accent-linen"
                >
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  <span>{explainState.error}</span>
                </div>
              )}

              {explainState.text && (
                <div className="mt-4 rounded-[12px] border border-accent-rule/60 bg-surface-subtle p-4">
                  <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                    Adapted Breakdown ({calibration.preset.replace("_", " ")})
                  </div>
                  <RichAcademicText
                    text={explainState.text}
                    className="oris-reading-prose text-ink"
                  />
                </div>
              )}
            </motion.section>
          )}

          {/* ZONE 2: FORMULA SPECIFICATION TABLE (KaTeX + Plot + Ask + Copy) */}
          {showZone(1) && (
            <motion.section
              key={`${topic.id}-z1`}
              initial={skipMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              data-focused={focusedZone === 1}
              onClick={() => setFocusedZone(1)}
              className="oris-focus-block px-5 py-5 sm:px-7 sm:py-6"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  {labels.formulas}
                </h2>
                <span className="tabular font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  {topic.formulas.length} entries
                </span>
              </div>

              <div className="overflow-hidden rounded-[12px] border border-border">
                <ul className="m-0 list-none divide-y divide-border p-0">
                  {topic.formulas.map((formula, idx) => {
                    const isFlashed = highlightedFormulaIdx === idx;
                    return (
                      <li
                        key={idx}
                        ref={(el) => {
                          formulaRefs.current[idx] = el;
                        }}
                        className={`flex items-start justify-between gap-3 bg-surface px-3.5 py-3 ${
                          isFlashed ? "citation-flash" : ""
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="tabular mt-0.5 shrink-0 font-mono text-[11px] font-semibold text-accent">
                            F{idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <FormulaLine formula={formula} />
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openPlotForFormula(formula)}
                            title={`Open F${idx + 1} in Diagram Lab`}
                            aria-label={`Plot formula F${idx + 1} in Diagram Lab`}
                            className="grid size-7 place-items-center rounded-[6px] text-muted transition-colors hover:bg-bg hover:text-ink"
                          >
                            <Activity size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onAskAboutFormula(formula, idx + 1)}
                            title={`Ask Tutor to unpack F${idx + 1}`}
                            aria-label={`Ask Tutor to unpack formula F${idx + 1}`}
                            className="grid size-7 place-items-center rounded-[6px] text-muted transition-colors hover:bg-bg hover:text-ink"
                          >
                            <MessageSquare size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => copyFormula(formula, idx)}
                            title="Copy formula"
                            aria-label={`Copy formula F${idx + 1}`}
                            className="grid size-7 place-items-center rounded-[6px] text-muted transition-colors hover:bg-bg hover:text-ink"
                          >
                            {copiedIdx === idx ? (
                              <Check size={13} className="text-accent" />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </motion.section>
          )}

          {/* ZONE 3: INVARIANTS & EXAM TRAPS */}
          {showZone(2) && (
            <motion.section
              key={`${topic.id}-z2`}
              initial={skipMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              data-focused={focusedZone === 2}
              onClick={() => setFocusedZone(2)}
              className="oris-focus-block px-5 py-5 sm:px-7 sm:py-6"
            >
              <h2 className="mb-3.5 mt-0 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                {labels.tips}
              </h2>

              <ol className="m-0 list-none space-y-2.5 p-0">
                {topic.tips.map((tip, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 border-l-2 border-accent-rule py-0.5 pl-3.5"
                  >
                    <span className="tabular mt-0.5 shrink-0 font-mono text-[11px] font-semibold text-accent">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <p className="oris-reading-prose m-0 text-ink">
                      <LeadAnchorText text={tip} enabled={anchorsOn} />
                    </p>
                  </li>
                ))}
              </ol>
            </motion.section>
          )}

          {/* ZONE 4: WORKED PROOF + RECALL GATE */}
          {showZone(3) && (
            <motion.section
              key={`${topic.id}-z3`}
              initial={skipMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              data-focused={focusedZone === 3}
              onClick={() => setFocusedZone(3)}
              className="oris-focus-block px-5 py-5 sm:px-7 sm:py-6"
            >
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <h2 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  {labels.proof}
                </h2>
                <button
                  type="button"
                  onClick={onSwitchToQuiz}
                  className="font-mono text-[11px] font-medium text-accent-linen hover:underline"
                >
                  Open full active-recall quiz →
                </button>
              </div>

              <RecallGate
                key={topic.id}
                topic={topic}
                markStatus={markStatus}
                ledgerEquations={calibration.ledgerEquations}
                reducedMotion={calibration.reducedMotion}
                onMark={onMark}
                onLogMistake={onLogMistake}
                onVerifyWorking={onVerifyWorking}
              />
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Plate Footer Controls */}
      <footer className="flex flex-wrap items-center justify-between gap-2 rounded-b-[16px] border-t border-border bg-surface-subtle px-5 py-3.5 sm:px-7">
        {isDeck ? (
          <>
            <button
              type="button"
              onClick={() =>
                deckStep > 0 ? setDeckStep((s) => s - 1) : onPrevTopic()
              }
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-border bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-ink"
            >
              <ArrowLeft size={14} />
              <span>{deckStep > 0 ? "Previous Step" : "Previous Plate"}</span>
            </button>
            <span className="tabular font-mono text-[11px] text-muted">
              Step {effectiveDeckStep + 1} / 4
            </span>
            <button
              type="button"
              onClick={() =>
                deckStep < 3 ? setDeckStep((s) => s + 1) : onNextTopic()
              }
              className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-3.5 py-2 text-xs font-semibold text-bg transition-transform hover:opacity-90 active:scale-[0.97]"
            >
              <span>{deckStep < 3 ? "Next Step" : "Next Plate"}</span>
              <ArrowRight size={14} />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onPrevTopic}
              disabled={topicIndex <= 0}
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-border bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={14} />
              <span>Previous Plate</span>
            </button>

            <span className="tabular hidden font-mono text-[11px] text-muted sm:inline">
              {course.name} · {String(topicIndex + 1).padStart(2, "0")}/
              {String(topicCount).padStart(2, "0")}
            </span>

            <button
              type="button"
              onClick={onNextTopic}
              disabled={topicIndex >= topicCount - 1}
              className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-3.5 py-2 text-xs font-semibold text-bg transition-transform hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Next Plate</span>
              <ArrowRight size={14} />
            </button>
          </>
        )}
      </footer>
    </article>
  );
}
