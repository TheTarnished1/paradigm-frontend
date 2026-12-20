"use client";

import { useState, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Eye,
  Lock,
  Unlock,
  Check,
  Flag,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { LedgerProof } from "./LeadAnchorText";
import { RichAcademicText } from "./RichAcademicText";
import { MISTAKE_TAGS } from "../lib/retention";

export function RecallGate({
  topic,
  markStatus,
  ledgerEquations,
  reducedMotion,
  onMark,
  onLogMistake,
  onVerifyWorking,
}) {
  const sysReduced = useReducedMotion();
  const skipMotion = reducedMotion || sysReduced;

  const [scratchpad, setScratchpad] = useState("");
  const [stage, setStage] = useState("locked"); // "locked" | "peek" | "unlocked"
  const [showTagPicker, setShowTagPicker] = useState(false);

  const solutionLines = String(topic.eg?.a || "")
    .split("\n")
    .filter((l) => l.trim().length > 0);
  const setupLine = solutionLines[0] || "";

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === "p" && stage === "locked" && setupLine) {
        e.preventDefault();
        setStage("peek");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, setupLine]);

  const handleReset = () => {
    setStage("locked");
  };

  return (
    <div className="space-y-4">
      {/* Problem Statement */}
      <div className="rounded-[12px] border border-border bg-surface-subtle p-4">
        <div className="mb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-accent-linen">
          Problem Statement
        </div>
        <RichAcademicText text={topic.eg?.q} className="oris-reading-prose text-ink" />
      </div>

      {/* Stage 1 & 2: Scratchpad + Hatch Shutter */}
      {stage !== "unlocked" && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor={`scratchpad-${topic.id}`}
              className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
            >
              <span>Local Scratchpad (0 KB offline)</span>
              <span>Attempt before unlock</span>
            </label>
            <textarea
              id={`scratchpad-${topic.id}`}
              value={scratchpad}
              onChange={(e) => setScratchpad(e.target.value)}
              rows={2}
              placeholder="Write your governing formula, setup, or numerical answer with units..."
              className="w-full resize-y rounded-[10px] border border-border bg-surface px-3.5 py-2.5 font-mono text-[13px] leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
            />
          </div>

          <div className="recall-hatch rounded-[12px] border border-dashed border-accent-rule p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent-linen">
                <Lock size={13} />
                <span>Recall Gate · Solution Sealed</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {stage === "locked" && setupLine && (
                  <button
                    type="button"
                    onClick={() => setStage("peek")}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink"
                  >
                    <Eye size={13} />
                    <span>Peek Setup</span>
                    <kbd className="hidden rounded bg-bg px-1 font-mono text-[10px] text-muted sm:inline">
                      P
                    </kbd>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStage("unlocked")}
                  className="inline-flex items-center gap-1.5 rounded-[8px] bg-ink px-3.5 py-1.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
                >
                  <Unlock size={13} />
                  <span>{scratchpad.trim() ? "Unlock & Compare" : "Unlock Proof"}</span>
                </button>
              </div>
            </div>

            {stage === "peek" && setupLine && (
              <motion.div
                initial={skipMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                className="mt-3 rounded-[8px] border border-accent-rule/50 bg-surface px-3 py-2.5"
              >
                <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.08em] text-accent">
                  Setup Line (1 of {solutionLines.length})
                </div>
                <div className="font-mono text-[13px] text-ink">{setupLine}</div>
              </motion.div>
            )}
          </div>
        </div>
      )}

      {/* Stage 3: Unlocked Canonical Proof */}
      {stage === "unlocked" && (
        <motion.div
          initial={skipMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
          className="space-y-3"
        >
          {scratchpad.trim() && (
            <div className="rounded-[10px] border border-border bg-surface-subtle p-3.5">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Your Attempt
                </span>
                <button
                  type="button"
                  onClick={() => onVerifyWorking?.(scratchpad)}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-accent-rule/60 bg-surface px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-accent-linen hover:bg-accent/10"
                >
                  <Sparkles size={11} />
                  Verify with Tutor
                </button>
              </div>
              <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-ink">
                {scratchpad}
              </pre>
            </div>
          )}

          <div className="rounded-[12px] border border-border bg-surface p-4">
            <div className="mb-2.5 flex items-center justify-between border-b border-border pb-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                Canonical Worked Proof
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted hover:text-ink"
              >
                <RotateCcw size={11} />
                Re-seal
              </button>
            </div>
            <LedgerProof text={topic.eg?.a} enabled={ledgerEquations} />
          </div>

          {/* Mastery Ledger Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted">
              Record plate outcome
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTagPicker((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-[9px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  markStatus === "review" || showTagPicker
                    ? "border-accent bg-accent text-surface"
                    : "border-accent-rule bg-surface text-accent-linen hover:bg-accent/10"
                }`}
              >
                <Flag size={13} />
                <span>Flag for Review</span>
                <kbd className="hidden rounded bg-current/10 px-1 font-mono text-[10px] sm:inline">
                  R
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => onMark("got")}
                className={`inline-flex items-center gap-1.5 rounded-[9px] border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  markStatus === "got"
                    ? "border-ink bg-ink text-bg"
                    : "border-ink bg-surface text-ink hover:bg-ink hover:text-bg"
                }`}
              >
                <Check size={14} />
                <span>Mark Mastered</span>
                <kbd className="hidden rounded bg-current/10 px-1 font-mono text-[10px] sm:inline">
                  M
                </kbd>
              </button>
            </div>
          </div>

          {showTagPicker && (
            <div className="rounded-[10px] border border-accent-rule/70 bg-surface-subtle p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent-linen">
                  Tag what tripped you up (feeds Oris Tutor)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowTagPicker(false);
                    onMark("review");
                  }}
                  className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted hover:text-ink"
                >
                  Skip tag →
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MISTAKE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      onLogMistake?.(tag, scratchpad.slice(0, 120));
                      setShowTagPicker(false);
                      onMark("review");
                    }}
                    className="rounded-[7px] border border-border-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-bg"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
