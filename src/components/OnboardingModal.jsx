"use client";

import { useState } from "react";
import { X, Check, ArrowRight } from "lucide-react";
import { BrandMark } from "./BrandMark";
import {
  PRESET_LIST,
  TUTOR_VOICES,
  ANALOGY_DOMAINS,
  applyPresetToCalibration,
} from "../lib/presets";

export function OnboardingModal({
  open,
  calibration,
  learnerMeta,
  onComplete,
  onSkip,
  onOpenLegal,
}) {
  const [step, setStep] = useState(0); // 0=Focus mode, 1=Tutor pedagogy, 2=Semester profile
  const [localCal, setLocalCal] = useState(calibration);
  const [name, setName] = useState(learnerMeta?.name || "");
  const [department, setDepartment] = useState(learnerMeta?.department || "");
  const [level, setLevel] = useState(learnerMeta?.level || "100L");

  if (!open) return null;

  const finish = () => {
    onComplete(localCal, {
      name: name.trim().slice(0, 48),
      department: department.trim().slice(0, 64),
      level,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
        onClick={onSkip}
      />

      <div className="relative z-10 w-full max-w-[620px] overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BrandMark size={24} />
            <div>
              <div className="tabular font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                CALIBRATE YOUR WORKBENCH · STEP {step + 1} OF 3
              </div>
              <h2 id="onboarding-title" className="m-0 text-base font-bold text-ink">
                {step === 0 && "How does your brain read and focus best?"}
                {step === 1 && "How should Oris Tutor push you?"}
                {step === 2 && "Your university context (optional)"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Skip setup"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <span>Skip</span>
            <X size={14} />
          </button>
        </div>

        {/* Step Body */}
        <div className="max-h-[72vh] space-y-4 overflow-y-auto px-5 py-5">
          {step === 0 && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PRESET_LIST.map((preset) => {
                const selected = localCal.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setLocalCal((prev) => applyPresetToCalibration(prev, preset.id))
                    }
                    className={`flex flex-col rounded-[12px] border p-3.5 text-left transition-colors ${
                      selected
                        ? "border-ink bg-ink text-bg"
                        : "border-border bg-surface-subtle text-ink hover:border-border-strong"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{preset.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${
                          selected
                            ? "bg-accent-rule/30 text-bg"
                            : "bg-accent/12 text-accent-linen"
                        }`}
                      >
                        {preset.badge}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 mb-0 text-[11.5px] leading-relaxed ${
                        selected ? "text-bg/80" : "text-muted"
                      }`}
                    >
                      {preset.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Socratic Stance
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    { id: "direct", title: "Direct Answer", sub: "Full formula + solution immediately" },
                    { id: "guided", title: "Guided Hints", sub: "Setup first, nudge next step" },
                    { id: "socratic", title: "Strict Socratic", sub: "Questions first, zero spoilers" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLocalCal((prev) => ({ ...prev, stance: opt.id }))}
                      className={`rounded-[10px] border p-3 text-left transition-colors ${
                        localCal.stance === opt.id
                          ? "border-ink bg-ink text-bg"
                          : "border-border bg-surface-subtle text-ink hover:border-border-strong"
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.title}</div>
                      <div
                        className={`mt-0.5 text-[11px] ${
                          localCal.stance === opt.id ? "text-bg/75" : "text-muted"
                        }`}
                      >
                        {opt.sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                    How Should Oris Speak?
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {TUTOR_VOICES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLocalCal((prev) => ({ ...prev, tone: opt.id }))}
                        className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                          (localCal.tone || "natural") === opt.id
                            ? "border-ink bg-ink text-bg"
                            : "border-border bg-surface text-ink hover:border-border-strong"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                    Primary Exam Format
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "cbt", label: "CBT / MCQ" },
                      { id: "theory", label: "Theory" },
                      { id: "viva", label: "Oral / Viva" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setLocalCal((prev) => ({ ...prev, examFormat: opt.id }))
                        }
                        className={`rounded-[8px] border py-2 text-xs font-medium transition-colors ${
                          localCal.examFormat === opt.id
                            ? "border-ink bg-ink text-bg"
                            : "border-border bg-surface text-ink hover:border-border-strong"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Analogy Domain{" "}
                  {localCal.preset === "direct_literal" && "(disabled in Direct & Literal)"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ANALOGY_DOMAINS.map((dom) => (
                    <button
                      key={dom.id}
                      type="button"
                      disabled={localCal.preset === "direct_literal"}
                      onClick={() =>
                        setLocalCal((prev) => ({ ...prev, analogyDomain: dom.id }))
                      }
                      className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                        localCal.analogyDomain === dom.id
                          ? "border-ink bg-ink text-bg"
                          : "border-border bg-surface text-ink hover:border-border-strong"
                      }`}
                    >
                      {dom.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="m-0 text-xs leading-relaxed text-muted">
                Stored only in your browser so Oris stays personal across your semester without
                requiring an account. You can change this anytime via <strong className="text-ink">Alt+P</strong>.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="onboard-name"
                    className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
                  >
                    First Name / Alias
                  </label>
                  <input
                    id="onboard-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="onboard-level"
                    className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
                  >
                    Academic Level
                  </label>
                  <select
                    id="onboard-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                  >
                    {["100L", "200L", "300L", "400L", "500L", "Postgrad", "Self-Study"].map(
                      (lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="onboard-dept"
                  className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
                >
                  Department / Major
                </label>
                <input
                  id="onboard-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Computer Science, Mechanical Engineering, Physics"
                  className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
                />
              </div>

              <p className="m-0 pt-1 text-[11px] leading-relaxed text-muted">
                Local-first by default with zero ad trackers. By using Oris, you agree to our{" "}
                <button
                  type="button"
                  onClick={() => onOpenLegal?.("terms")}
                  className="font-medium text-accent-linen underline underline-offset-2 hover:text-ink"
                >
                  Terms of Use
                </button>{" "}
                and{" "}
                <button
                  type="button"
                  onClick={() => onOpenLegal?.("privacy")}
                  className="font-medium text-accent-linen underline underline-offset-2 hover:text-ink"
                >
                  Privacy Policy
                </button>
                .
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border bg-surface-subtle px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full ${
                  i === step ? "w-5 bg-ink" : "w-1.5 bg-border-strong"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-[9px] border border-border bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:border-ink"
              >
                Back
              </button>
            )}
            {step < 2 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-4 py-2 text-xs font-semibold text-bg hover:opacity-90"
              >
                <span>Continue</span>
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-4 py-2 text-xs font-semibold text-bg hover:opacity-90"
              >
                <Check size={14} />
                <span>Start Studying</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
