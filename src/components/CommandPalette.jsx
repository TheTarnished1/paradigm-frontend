"use client";

import { useState, useEffect, useRef } from "react";
import {
  Search,
  FileUp,
  Sliders,
  Flag,
  X,
  ArrowRight,
  BarChart3,
  Zap,
  Printer,
  Cloud,
} from "lucide-react";

export function CommandPalette({
  open,
  courses,
  marks,
  onClose,
  onSelectTopic,
  onOpenImport,
  onOpenCalibration,
  onOpenAnalytics,
  onLaunchSprint,
  onOpenCheatSheet,
  onOpenCloudSync,
  onDrillFlagged,
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();

  const matches = [];
  for (const course of courses) {
    course.topics.forEach((topic, idx) => {
      const matchedFormula = (topic.formulas || []).find((f) =>
        q ? f.toLowerCase().includes(q) : false
      );
      const hay = `${course.name} ${course.sub} ${topic.title} ${topic.concept}`.toLowerCase();
      if (!q || hay.includes(q) || matchedFormula) {
        matches.push({
          courseId: course.id,
          courseName: course.name,
          topicId: topic.id,
          topicIndex: idx,
          title: topic.title,
          matchedFormula: matchedFormula || topic.formulas?.[0] || "",
          status: marks[topic.id],
        });
      }
    });
  }

  const quickActions = [
    { id: "import", label: "Import Lecture Notes (PDF / TXT / Paste)", icon: FileUp, run: onOpenImport },
    { id: "calibrate", label: "Calibrate Reading Surface & Tutor Style", icon: Sliders, run: onOpenCalibration },
    { id: "sprint", label: "Launch 5-Minute Exam Sprint", icon: Zap, run: onLaunchSprint },
    { id: "analytics", label: "Open Study Analytics & Readiness", icon: BarChart3, run: onOpenAnalytics },
    { id: "print", label: "Print Course Formula Cheat Sheet (PDF)", icon: Printer, run: onOpenCheatSheet },
    { id: "sync", label: "Manage Neon Cloud Sync", icon: Cloud, run: onOpenCloudSync },
    { id: "flagged", label: "Filter Flagged Review Plates", icon: Flag, run: onDrillFlagged },
  ].filter((a) => a.run && (!q || a.label.toLowerCase().includes(q)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick jump command bar"
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh]"
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[600px] overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]">
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search size={15} className="shrink-0 text-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "Enter" && matches[0]) {
                onSelectTopic(matches[0].courseId, matches[0].topicId);
                onClose();
              }
            }}
            placeholder="Jump to any topic, formula (e.g. PV = nRT, Gauss, dy/dx), or action..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command bar"
            className="grid size-7 place-items-center rounded text-muted hover:text-ink"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {quickActions.length > 0 && (
            <div className="mb-2">
              <div className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                Workbench Actions
              </div>
              {quickActions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      act.run();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
                  >
                    <Icon size={14} className="text-accent" />
                    <span>{act.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div>
            <div className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
              Study Plates ({matches.length})
            </div>
            {matches.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted">
                No matching topic or formula found.
              </div>
            ) : (
              matches.slice(0, 14).map((m) => (
                <button
                  key={m.topicId}
                  type="button"
                  onClick={() => {
                    onSelectTopic(m.courseId, m.topicId);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-[9px] px-2.5 py-2 text-left transition-colors hover:bg-surface-subtle"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="tabular shrink-0 rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted">
                      {m.courseName} · {String(m.topicIndex + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-ink">{m.title}</div>
                      {m.matchedFormula && (
                        <div className="truncate font-mono text-[11px] text-muted">
                          {m.matchedFormula}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {m.status && (
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-accent">
                        {m.status === "got" ? "MASTERED" : "FLAGGED"}
                      </span>
                    )}
                    <ArrowRight size={13} className="text-muted" />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
