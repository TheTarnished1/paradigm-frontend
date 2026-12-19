"use client";

import { X, Sliders, RotateCcw, Check } from "lucide-react";
import { PRESET_LIST, applyPresetToCalibration, DEFAULT_CALIBRATION } from "../lib/presets";

export function CalibrationModal({
  open,
  calibration,
  onChangeCalibration,
  onResetAllData,
  onClose,
}) {
  if (!open) return null;

  const update = (patch) => onChangeCalibration({ ...calibration, ...patch });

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

      <div className="relative z-10 w-full max-w-[680px] overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sliders size={16} className="text-accent" />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                COGNITIVE &amp; READING CALIBRATION
              </div>
              <h2 id="calibration-modal-title" className="m-0 text-base font-bold text-ink">
                Adapt Oris Tutor &amp; Reading Surface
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

        <div className="max-h-[76vh] space-y-6 overflow-y-auto px-5 py-5">
          {/* 5 Cognitive Presets */}
          <section aria-label="Cognitive presets" className="space-y-2.5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              1. Choose Cognitive Profile (Adapts Both UI &amp; AI Tutor)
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

          {/* Fine-Grain Reading Controls */}
          <section aria-label="Reading ergonomics" className="space-y-4 border-t border-border pt-5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
              2. Fine-Tune Reading Surface &amp; Pacing
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Reading Aid */}
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Reading Aid
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: "none", label: "None" },
                    { id: "anchors", label: "Lead Anchors" },
                    { id: "focus_mask", label: "Focus Mask" },
                    { id: "guide_rule", label: "Guide Rule" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ readingAid: opt.id })}
                      className={`rounded-[8px] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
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

              {/* Plate Surface */}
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
                      className={`rounded-[8px] border px-2 py-1.5 text-xs font-medium transition-colors ${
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

              {/* Line Spacing */}
              <div className="space-y-1.5">
                <span className="block font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Line Spacing
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { val: 1.5, label: "Compact" },
                    { val: 1.65, label: "Editorial" },
                    { val: 1.9, label: "Spacious" },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => update({ lineHeight: opt.val })}
                      className={`rounded-[8px] border px-2 py-1.5 text-xs font-medium transition-colors ${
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

              {/* Tutor Density */}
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
                      className={`rounded-[8px] border px-2 py-1.5 text-xs font-medium transition-colors ${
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
            </div>

            {/* Toggles */}
            <div className="flex flex-wrap gap-3 pt-1">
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
                <span>Ledger Equation Rows (sign highlights)</span>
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

          {/* Custom Learner Note */}
          <section aria-label="Custom tutor instructions" className="space-y-1.5 border-t border-border pt-5">
            <label
              htmlFor="oris-custom-note"
              className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted"
            >
              <span>3. Custom Tutor Instructions (Optional)</span>
              <span className="tabular">{(calibration.customNote || "").length}/2000</span>
            </label>
            <textarea
              id="oris-custom-note"
              value={calibration.customNote || ""}
              onChange={(e) => update({ customNote: e.target.value.slice(0, 2000) })}
              rows={3}
              placeholder="e.g. Use mechanical engineering analogies; quiz me before giving final numbers; explain SI units explicitly."
              className="w-full resize-y rounded-[10px] border border-border bg-surface-subtle p-3 text-xs leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:bg-surface focus:outline-none"
            />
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
