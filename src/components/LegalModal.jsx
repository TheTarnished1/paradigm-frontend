"use client";

import { useState, useEffect } from "react";
import { X, Scale, ShieldCheck, BookOpen } from "lucide-react";

const LEGAL_TABS = [
  { id: "terms", label: "Terms of Use", icon: Scale },
  { id: "privacy", label: "Privacy Policy", icon: ShieldCheck },
  { id: "ai", label: "AI & Academic Notice", icon: BookOpen },
];

const EFFECTIVE_DATE = "December 20, 2026";

export function LegalModal({ open, initialTab = "terms", onClose }) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-[680px] flex-col overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Scale size={16} className="text-accent" />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                ORIS LEGAL &amp; DATA DISCLOSURE · EFFECTIVE {EFFECTIVE_DATE.toUpperCase()}
              </div>
              <h2 id="legal-modal-title" className="m-0 text-base font-bold text-ink">
                Terms, Privacy &amp; Academic Integrity
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal information"
            className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab Strip */}
        <div
          role="tablist"
          aria-label="Legal sections"
          className="flex shrink-0 flex-wrap gap-1.5 border-b border-border bg-surface px-5 py-2.5"
        >
          {LEGAL_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-ink bg-ink text-bg"
                    : "border-border bg-surface-subtle text-muted hover:text-ink"
                }`}
              >
                <Icon size={13} className={active ? "text-accent-rule" : ""} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 text-xs leading-relaxed text-ink">
          {tab === "terms" && (
            <>
              <p className="m-0 text-muted">
                By using the Oris Study App (&ldquo;Oris&rdquo;), you agree to these plain-language
                Terms of Use. They exist to keep expectations clear for students and protect the
                project.
              </p>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  01 / Study Aid Only — Verify Before Exams
                </h3>
                <p className="m-0 text-ink">
                  Oris Tutor, Quiz Generation, Feynman Teach-Back, and AI Deck Compilation are
                  powered by third-party large language models. AI outputs can contain mistakes,
                  sign errors, outdated conventions, or incomplete derivations. You are responsible
                  for checking formulas, constants, and definitions against your lecturer&apos;s
                  official notes and textbooks before exams or coursework submissions.
                </p>
              </section>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  02 / Academic Integrity
                </h3>
                <p className="m-0 text-ink">
                  Oris is designed for comprehension, active recall, and exam preparation. Do not
                  use Oris to cheat during proctored or closed-book assessments, or to submit
                  AI-generated output as original graded coursework where prohibited by your
                  university&apos;s academic conduct policy.
                </p>
              </section>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  03 / Your Notes &amp; Content Ownership
                </h3>
                <p className="m-0 text-ink">
                  You retain ownership of all notes, study plates, and files you import into Oris.
                  By uploading or pasting material, you confirm that you have the right to use it
                  for personal study and that you will not upload unlawful, infringing, or
                  confidential third-party records (such as sensitive personal IDs, passwords, or
                  private medical/financial documents).
                </p>
              </section>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  04 / Non-Medical &amp; Non-Clinical Notice
                </h3>
                <p className="m-0 text-ink">
                  Oris&apos;s reading and focus profiles (such as One Step at a Time, Easy Reading,
                  Zero Ambiguity, and Guided Steps) are general typography, layout, and tutoring
                  preferences. They are not medical, psychological, or clinical tools, and Oris
                  does not provide medical advice, diagnosis, or treatment.
                </p>
              </section>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  05 / As-Is Service &amp; Limitation of Liability
                </h3>
                <p className="m-0 text-ink">
                  Oris is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without
                  warranties of uptime, uninterrupted access, or specific academic grades. Because
                  browser storage can be cleared by your device, export periodic{" "}
                  <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[11px]">
                    .oris.json
                  </code>{" "}
                  backups of important semester decks. To the maximum extent permitted by law, the
                  creators of Oris are not liable for exam results, data loss, or third-party API
                  outages.
                </p>
              </section>
            </>
          )}

          {tab === "privacy" && (
            <>
              <p className="m-0 text-muted">
                Oris is built local-first. We collect the absolute minimum needed to make AI
                tutoring and optional cross-device sync work — with zero ad trackers and zero
                behavioral selling.
              </p>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  01 / Local-First Browser Storage (Default)
                </h3>
                <p className="m-0 text-ink">
                  By default, your courses, study plates, spaced-repetition schedule, mistake
                  ledger, study timer logs, and tutor voice preferences stay strictly inside your
                  browser&apos;s{" "}
                  <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[11px]">
                    localStorage
                  </code>
                  . We do not use advertising pixels, cross-site trackers, or third-party analytics
                  cookies.
                </p>
              </section>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  02 / AI Requests (Vercel API + Groq)
                </h3>
                <p className="m-0 text-ink">
                  When you send a message to Oris Tutor, generate or grade a quiz, run a Feynman
                  evaluation, or run AI Deck Compilation, your prompt, relevant plate/note excerpts,
                  and tutor style settings are sent over HTTPS through our Vercel serverless API to{" "}
                  <strong>Groq</strong> for inference. Offline features (0 KB raw-note paste,
                  Interactive Diagram Lab, 5-Min Flash Sprint, and A4 Formula Sheet) run completely
                  on your device.
                </p>
              </section>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  03 / Optional Cloud Sync (Neon Postgres)
                </h3>
                <p className="m-0 text-ink">
                  Cloud Sync is strictly opt-in. If you enable it, your workspace snapshot (courses,
                  progress, mistakes, pinned excerpts, calibration, and optional nickname/department
                  you enter) is stored in our <strong>Neon Postgres (eu-central-1)</strong>{" "}
                  database under a random Workspace ID protected by a SHA-256 hashed Sync Token. No
                  email address, password, or legal name is required. Keep your Sync Code private —
                  anyone with the code can read or update that synced workspace.
                </p>
              </section>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  04 / Voice Dictation
                </h3>
                <p className="m-0 text-ink">
                  Optional microphone dictation in Feynman Teach-Back uses your browser&apos;s
                  built-in Web Speech API. Oris does not record or store raw audio files; speech
                  recognition is handled by your browser vendor under its own privacy terms.
                </p>
              </section>

              <section className="space-y-1.5 border-t border-border pt-3.5">
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  05 / Export &amp; Permanent Deletion
                </h3>
                <p className="m-0 text-ink">
                  You stay in full control of your data: export everything anytime as{" "}
                  <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[11px]">
                    .oris.json
                  </code>{" "}
                  in Calibration, wipe local device data with <em>Clear All Saved Data</em>, or
                  permanently delete your Neon cloud workspace and all synced rows in one click
                  using <em>Delete Cloud Copy</em> inside the Cloud Sync modal.
                </p>
              </section>
            </>
          )}

          {tab === "ai" && (
            <>
              <p className="m-0 text-muted">
                Quick transparency snapshot of what stays on your device versus what touches an
                external server.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[12px] border border-border bg-surface-subtle p-3.5 space-y-2">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                    Runs 100% On Your Device (0 KB)
                  </div>
                  <ul className="m-0 list-disc space-y-1 pl-4 text-xs text-ink">
                    <li>Study Plates, inline edits &amp; Recall Gate scratchpad</li>
                    <li>Paste Raw Notes + Instant Offline Deck Compiler</li>
                    <li>Interactive Blueprint Diagram Lab (calculus, vectors, circuits)</li>
                    <li>5-Min Flash Sprint, SM-2 queue &amp; 14-day Analytics</li>
                    <li>Focus Timer &amp; A4 Printable Formula Cheat Sheet</li>
                  </ul>
                </div>

                <div className="rounded-[12px] border border-border bg-surface-subtle p-3.5 space-y-2">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                    Sent Only When You Trigger It
                  </div>
                  <ul className="m-0 list-disc space-y-1 pl-4 text-xs text-ink">
                    <li>Oris Tutor chat, Explain Simpler &amp; Compare N1 vs N2 (Groq)</li>
                    <li>AI Active Quiz, Timed Exam grading &amp; Feynman audit (Groq)</li>
                    <li>PDF text extraction &amp; AI Deck Compile (Vercel API / Groq)</li>
                    <li>Optional Cloud Sync snapshot (Neon Postgres eu-central-1)</li>
                  </ul>
                </div>
              </div>

              <div className="rounded-[12px] border border-accent-rule/70 bg-surface-subtle p-3.5 space-y-1">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent-linen">
                  Student Verification Rule
                </div>
                <p className="m-0 text-xs text-ink">
                  Treat AI replies as a study partner, not an infallible answer key. Always check
                  sign conventions, SI units, and lecturer-specific definitions against your
                  official course syllabus before an exam.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-border bg-surface-subtle px-5 py-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
            Local-First · Zero Ad Trackers
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[9px] bg-ink px-4 py-1.5 text-xs font-semibold text-bg hover:opacity-90"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
