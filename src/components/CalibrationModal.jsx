"use client";

import { useRef, useState } from "react";
import {
  X,
  Sliders,
  RotateCcw,
  Check,
  Download,
  Upload,
  Compass,
  AlertCircle,
} from "lucide-react";
import {
  PRESET_LIST,
  TUTOR_VOICES,
  VOICE_STYLE_CHIPS,
  ANALOGY_DOMAINS,
  applyPresetToCalibration,
  DEFAULT_CALIBRATION,
  getTutorVoiceMeta,
} from "../lib/presets";

export function CalibrationModal({
  open,
  calibration,
  learnerMeta,
  onChangeCalibration,
  onChangeLearnerMeta,
  onExportBackup,
  onImportBackupFile,
  onReopenOnboarding,
  onOpenLegal,
  onResetAllData,
  onClose,
}) {
  const fileRef = useRef(null);
  const [importErr, setImportErr] = useState("");

  if (!open) return null;

  const update = (patch) => onChangeCalibration({ ...calibration, ...patch });

  const handleBackupUpload = async (e) => {
    const file = e.target.files?.[0];
    setImportErr("");
    if (!file) return;
    try {
      const text = await file.text();
      onImportBackupFile(text);
    } catch (err) {
      setImportErr(err.message || "Could not read backup file.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="calibration-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-[700px] flex-col overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sliders size={16} className="text-accent" />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                COGNITIVE &amp; TUTOR CALIBRATION
              </div>
              <h2 id="calibration-modal-title" className="m-0 text-base font-bold text-ink">
                Tailor Oris to How You Think &amp; Study
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calibration modal"
            className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* 1. Cognitive Presets */}
          <section aria-label="Cognitive presets" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                1. Cognitive Profile (UI Ergonomics + AI Pedagogy)
              </span>
              <button
                type="button"
                onClick={onReopenOnboarding}
                className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-accent-linen hover:underline"
              >
                <Compass size={11} />
                30s Guided Setup
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PRESET_LIST.map((preset) => {
                const selected = calibration.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChangeCalibration(applyPresetToCalibration(calibration, preset.id))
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
                    <p
                      className={`mt-1.5 mb-0 border-t pt-1.5 font-mono text-[10px] leading-relaxed ${
                        selected
                          ? "border-bg/15 text-bg/75"
                          : "border-border text-muted"
                      }`}
                    >
                      Tutor: {preset.tutorSummary}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Deep Tutor Pedagogy Controls */}
          <section aria-label="Tutor pedagogy" className="space-y-4 border-t border-border pt-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              2. Tutor Pedagogy &amp; Exam Style
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Tutor Speaking Voice
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {TUTOR_VOICES.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ tone: opt.id })}
                      className={`rounded-[8px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                        (calibration.tone || "natural") === opt.id
                          ? "border-ink bg-ink text-bg"
                          : "border-border bg-surface text-ink hover:border-border-strong"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="m-0 text-[11px] text-muted">
                  {getTutorVoiceMeta(calibration.tone).desc}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="oris-voice-style"
                  className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
                >
                  <span>Custom Speaking Style / Persona (Optional)</span>
                  <span className="tabular">{(calibration.voiceStyle || "").length}/400</span>
                </label>
                <textarea
                  id="oris-voice-style"
                  value={calibration.voiceStyle || ""}
                  onChange={(e) => update({ voiceStyle: e.target.value.slice(0, 400) })}
                  rows={2}
                  placeholder="e.g. Talk like a sharp coursemate, keep it chill and conversational, or use light Nigerian English phrasing."
                  className="w-full resize-y rounded-[10px] border border-border bg-surface-subtle p-2.5 text-xs leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:bg-surface focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {VOICE_STYLE_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => update({ voiceStyle: chip.text })}
                      className="rounded-[6px] border border-border bg-surface-subtle px-2 py-1 font-mono text-[10px] text-muted transition-colors hover:border-ink hover:text-ink"
                    >
                      + {chip.label}
                    </button>
                  ))}
                  {(calibration.voiceStyle || "").trim() && (
                    <button
                      type="button"
                      onClick={() => update({ voiceStyle: "" })}
                      className="rounded-[6px] border border-accent-rule/60 bg-surface px-2 py-1 font-mono text-[10px] text-accent-linen hover:border-ink"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Socratic Stance
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: "direct", label: "Direct" },
                    { id: "guided", label: "Guided" },
                    { id: "socratic", label: "Socratic" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ stance: opt.id })}
                      className={`rounded-[8px] border py-1.5 text-xs font-medium transition-colors ${
                        (calibration.stance || "guided") === opt.id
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
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Tutor Reply Density
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: "concise", label: "Concise" },
                    { id: "balanced", label: "Balanced" },
                    { id: "thorough", label: "Thorough" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ density: opt.id })}
                      className={`rounded-[8px] border py-1.5 text-xs font-medium transition-colors ${
                        calibration.density === opt.id
                          ? "border-ink bg-ink text-bg"
                          : "border-border bg-surface text-ink hover:border-border-strong"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Exam Format Target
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
                      onClick={() => update({ examFormat: opt.id })}
                      className={`rounded-[8px] border py-1.5 text-xs font-medium transition-colors ${
                        (calibration.examFormat || "theory") === opt.id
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
              <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                Analogy Domain{" "}
                {calibration.preset === "direct_literal" && "(overridden by Direct & Literal)"}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ANALOGY_DOMAINS.map((dom) => (
                  <button
                    key={dom.id}
                    type="button"
                    disabled={calibration.preset === "direct_literal"}
                    onClick={() => update({ analogyDomain: dom.id })}
                    className={`rounded-[8px] border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
                      (calibration.analogyDomain || "none") === dom.id
                        ? "border-ink bg-ink text-bg"
                        : "border-border bg-surface text-ink hover:border-border-strong"
                    }`}
                  >
                    {dom.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Reading Surface Controls */}
          <section aria-label="Reading ergonomics" className="space-y-4 border-t border-border pt-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              3. Reading Surface &amp; Ergonomics
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Reading Aid
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: "none", label: "None" },
                    { id: "anchors", label: "Anchors" },
                    { id: "focus_mask", label: "Mask" },
                    { id: "guide_rule", label: "Rule" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ readingAid: opt.id })}
                      className={`rounded-[8px] border py-1.5 text-xs font-medium transition-colors ${
                        calibration.readingAid === opt.id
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
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Plate Surface
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: "#FFFFFF", label: "White" },
                    { id: "#FAF8F4", label: "Linen" },
                    { id: "#F4EFE6", label: "Vellum" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ plateSurface: opt.id })}
                      className={`rounded-[8px] border py-1.5 text-xs font-medium transition-colors ${
                        calibration.plateSurface === opt.id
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
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Line Spacing
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { val: 1.5, label: "1.5" },
                    { val: 1.65, label: "1.65" },
                    { val: 1.9, label: "1.9" },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => update({ lineHeight: opt.val })}
                      className={`tabular rounded-[8px] border py-1.5 font-mono text-xs font-medium transition-colors ${
                        Math.abs(calibration.lineHeight - opt.val) < 0.08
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

            <div className="flex flex-wrap gap-2.5">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[9px] border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={calibration.viewLayout === "deck"}
                  onChange={(e) =>
                    update({ viewLayout: e.target.checked ? "deck" : "sheet" })
                  }
                  className="accent-[#18181B]"
                />
                <span>Step Deck (one zone at a time)</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[9px] border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={Boolean(calibration.ledgerEquations)}
                  onChange={(e) => update({ ledgerEquations: e.target.checked })}
                  className="accent-[#18181B]"
                />
                <span>Ledger Equation Rows</span>
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[9px] border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={Boolean(calibration.reducedMotion)}
                  onChange={(e) => update({ reducedMotion: e.target.checked })}
                  className="accent-[#18181B]"
                />
                <span>Reduced Motion</span>
              </label>
            </div>
          </section>

          {/* 4. University Context & Custom Note */}
          <section aria-label="Custom tutor instructions" className="space-y-3 border-t border-border pt-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              4. Personal University Context &amp; Custom Rules
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                aria-label="Learner name"
                value={learnerMeta?.name || ""}
                onChange={(e) =>
                  onChangeLearnerMeta({ ...learnerMeta, name: e.target.value.slice(0, 48) })
                }
                placeholder="Name / alias"
                className="rounded-[9px] border border-border bg-surface-subtle px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:bg-surface focus:outline-none"
              />
              <input
                type="text"
                aria-label="Department"
                value={learnerMeta?.department || ""}
                onChange={(e) =>
                  onChangeLearnerMeta({
                    ...learnerMeta,
                    department: e.target.value.slice(0, 64),
                  })
                }
                placeholder="Department (e.g. CS / EEE)"
                className="rounded-[9px] border border-border bg-surface-subtle px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:bg-surface focus:outline-none"
              />
              <select
                aria-label="Academic level"
                value={learnerMeta?.level || "100L"}
                onChange={(e) =>
                  onChangeLearnerMeta({ ...learnerMeta, level: e.target.value })
                }
                className="rounded-[9px] border border-border bg-surface-subtle px-3 py-2 text-xs text-ink focus:border-ink focus:bg-surface focus:outline-none"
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

            <div>
              <label
                htmlFor="oris-custom-note"
                className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
              >
                <span>Custom Tutor Rules (Optional)</span>
                <span className="tabular">{(calibration.customNote || "").length}/2000</span>
              </label>
              <textarea
                id="oris-custom-note"
                value={calibration.customNote || ""}
                onChange={(e) => update({ customNote: e.target.value.slice(0, 2000) })}
                rows={3}
                placeholder="e.g. Always show SI unit cancellations; quiz me on sign conventions; compare formulas to previous semester."
                className="w-full resize-y rounded-[10px] border border-border bg-surface-subtle p-3 text-xs leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:bg-surface focus:outline-none"
              />
            </div>
          </section>

          {/* 5. Portable Semester Backup (.oris.json) */}
          <section
            aria-label="Semester backup and portability"
            className="space-y-2.5 border-t border-border pt-5"
          >
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              5. Portable Semester Backup (.oris.json)
            </div>
            <p className="m-0 text-xs text-muted">
              Export your courses, edited plates, spaced-repetition schedule, mistake ledger, and
              tutor settings to move between laptop and phone — or import a shared course deck.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-ink"
              >
                <Download size={13} />
                <span>Export .oris.json</span>
              </button>

              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                onChange={handleBackupUpload}
                className="sr-only"
                id="oris-backup-import"
              />
              <label
                htmlFor="oris-backup-import"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink hover:border-ink"
              >
                <Upload size={13} />
                <span>Import Backup / Deck</span>
              </label>
            </div>
            {importErr && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-[8px] border border-accent-rule bg-surface-subtle px-3 py-2 text-xs text-accent-linen"
              >
                <AlertCircle size={13} />
                <span>{importErr}</span>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-subtle px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChangeCalibration(DEFAULT_CALIBRATION)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
            >
              <RotateCcw size={13} />
              <span>Reset Calibration</span>
            </button>
            <button
              type="button"
              onClick={onResetAllData}
              className="text-xs font-medium text-accent-linen hover:underline"
            >
              Clear All Saved Data
            </button>
            {onOpenLegal && (
              <button
                type="button"
                onClick={() => onOpenLegal("terms")}
                className="text-xs font-medium text-muted hover:text-ink hover:underline"
              >
                Terms &amp; Privacy
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-4 py-2 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
          >
            <Check size={14} />
            <span>Apply Calibration</span>
          </button>
        </div>
      </div>
    </div>
  );
}
