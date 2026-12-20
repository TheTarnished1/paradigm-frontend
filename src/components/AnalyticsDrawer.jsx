"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  X,
  BarChart3,
  Zap,
  ArrowUpRight,
  Calendar,
  AlertCircle,
} from "lucide-react";
import {
  MISTAKE_TAGS,
  build14DayConsistency,
  computeCourseReadiness,
  formatExamCountdown,
} from "../lib/retention";

const TIER_CLASSES = [
  "border-border bg-surface-subtle text-muted",
  "border-accent-rule/45 bg-accent/10 text-accent-linen",
  "border-accent-rule/75 bg-accent/25 text-ink",
  "border-accent bg-accent/70 text-surface",
  "border-ink bg-ink text-bg",
];

function normalizeConsistencyCells(raw) {
  const list = Array.isArray(raw) ? raw.slice(-14) : [];
  return list.map((cell, idx) => {
    const count = Math.max(0, Number(cell?.count ?? cell?.total ?? 0) || 0);
    const tier =
      typeof cell?.level === "number"
        ? Math.max(0, Math.min(4, cell.level))
        : typeof cell?.tier === "number"
          ? Math.max(0, Math.min(4, cell.tier))
          : count === 0
            ? 0
            : count <= 2
              ? 1
              : count <= 5
                ? 2
                : count <= 10
                  ? 3
                  : 4;
    const dateKey = String(cell?.key || cell?.date || "");
    const minutes = Math.max(0, Number(cell?.minutes || 0) || 0);
    let weekday = cell?.weekday || "";
    if (!weekday && dateKey) {
      const parsed = new Date(`${dateKey}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        weekday = parsed.toLocaleDateString("en-US", { weekday: "narrow" });
      }
    }
    return {
      key: dateKey || `day-${idx}`,
      label: cell?.label || (dateKey ? dateKey.slice(5) : `D${idx + 1}`),
      weekday,
      count,
      minutes,
      tier,
    };
  });
}

function normalizeReadinessScore(raw) {
  const value =
    typeof raw === "number"
      ? raw
      : Number(raw?.readiness ?? raw?.score ?? raw?.percent ?? 0);
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function AnalyticsDrawer({
  open,
  courses,
  marks,
  schedule,
  mistakes,
  examDates,
  activityLog,
  onLaunchSprint,
  onSelectCourse,
  onClose,
}) {
  const sysReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const rawCells = build14DayConsistency(activityLog);
  const consistencyCells = normalizeConsistencyCells(rawCells);
  const total14DayReps = consistencyCells.reduce((sum, c) => sum + c.count, 0);
  const activeDaysCount = consistencyCells.filter((c) => c.count > 0).length;

  // Weak-spot counts across the 5 MISTAKE_TAGS
  const safeMistakes = Array.isArray(mistakes) ? mistakes : [];
  const tagCounts = MISTAKE_TAGS.map((tag) => {
    const count = safeMistakes.filter((m) => m?.tag === tag).length;
    return { tag, count };
  });
  const totalTagHits = tagCounts.reduce((sum, t) => sum + t.count, 0);
  const maxTagHits = Math.max(0, ...tagCounts.map((t) => t.count));
  const sortedTags = [...tagCounts].sort((a, b) => b.count - a.count);
  const topWeakSpot = sortedTags[0]?.count > 0 ? sortedTags[0] : null;

  // Per-course exam readiness
  const safeCourses = Array.isArray(courses) ? courses : [];
  const courseRows = safeCourses.map((course) => {
    const examDate = examDates?.[course.id];
    const rawReadiness = computeCourseReadiness(
      course,
      marks,
      schedule,
      mistakes,
      examDate
    );
    const readiness = normalizeReadinessScore(rawReadiness);
    const countdown = rawReadiness?.countdown ?? formatExamCountdown(examDate);
    const masteredCount =
      typeof rawReadiness?.mastered === "number"
        ? rawReadiness.mastered
        : (course.topics || []).filter((t) => marks?.[t.id] === "got").length;
    return {
      course,
      readiness,
      countdown,
      masteredCount,
      totalTopics:
        typeof rawReadiness?.total === "number"
          ? rawReadiness.total
          : (course.topics || []).length,
    };
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="analytics-drawer-title"
      className="fixed inset-0 z-50 flex justify-end"
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <motion.aside
        initial={sysReduced ? { opacity: 0 } : { x: 28, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-border bg-surface shadow-[var(--shadow-overlay)]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BarChart3 size={16} className="text-accent" />
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                STUDY TELEMETRY · READINESS
              </div>
              <h2
                id="analytics-drawer-title"
                className="m-0 text-base font-bold tracking-[-0.015em] text-ink"
              >
                Retention &amp; Weak-Spot Ledger
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close analytics drawer"
            className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* (a) 14-Day Study Consistency Matrix */}
          <section aria-label="14-day study consistency matrix" className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                  01 / 14-Day Study Consistency
                </h3>
                <p className="mt-0.5 mb-0 text-xs text-muted">
                  <span className="tabular font-mono font-semibold text-ink">
                    {total14DayReps}
                  </span>{" "}
                  logged sessions across{" "}
                  <span className="tabular font-mono font-semibold text-ink">
                    {activeDaysCount}/14
                  </span>{" "}
                  days
                </p>
              </div>

              <div className="flex items-center gap-1" aria-label="Activity intensity legend">
                <span className="font-mono text-[9.5px] text-muted">0</span>
                {TIER_CLASSES.map((cls, idx) => (
                  <span
                    key={idx}
                    className={`size-2.5 rounded-[3px] border ${cls}`}
                    aria-hidden="true"
                  />
                ))}
                <span className="font-mono text-[9.5px] text-muted">4+</span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 rounded-[12px] border border-border bg-surface-subtle p-3">
              {consistencyCells.map((cell) => (
                <div
                  key={cell.key}
                  title={`${cell.label}: ${cell.count} session${cell.count === 1 ? "" : "s"}${cell.minutes ? ` (${cell.minutes}m)` : ""}`}
                  className="flex flex-col items-center gap-1"
                >
                  <div
                    className={`tabular flex h-9 w-full items-center justify-center rounded-[7px] border font-mono text-[11px] font-semibold ${
                      TIER_CLASSES[cell.tier] || TIER_CLASSES[0]
                    }`}
                  >
                    {cell.count}
                  </div>
                  <span className="tabular font-mono text-[9px] text-muted">
                    {cell.weekday || cell.label}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* (b) Weak-Spot Breakdown */}
          <section aria-label="Weak-spot breakdown" className="space-y-3 border-t border-border pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                  02 / Weak-Spot Breakdown
                </h3>
                <p className="mt-0.5 mb-0 text-xs text-muted">
                  {totalTagHits > 0
                    ? `${totalTagHits} logged diagnostic hit${totalTagHits === 1 ? "" : "s"} across 5 categories`
                    : "No gaps logged yet — Flag cards or run Feynman audits."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onLaunchSprint?.(topWeakSpot ? topWeakSpot.tag : null);
                  onClose?.();
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-ink px-3 py-1.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
              >
                <Zap size={12} />
                <span>
                  {topWeakSpot ? "Sprint Top Weak Spot" : "Launch Flash Sprint"}
                </span>
              </button>
            </div>

            <div className="space-y-2.5 rounded-[12px] border border-border bg-surface-subtle p-3.5">
              {tagCounts.map(({ tag, count }) => {
                const ratio = maxTagHits > 0 ? count / maxTagHits : 0;
                const sharePct =
                  totalTagHits > 0 ? Math.round((count / totalTagHits) * 100) : 0;
                const isTop = topWeakSpot && topWeakSpot.tag === tag;

                return (
                  <div key={tag} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-medium ${
                          isTop ? "font-semibold text-accent-linen" : "text-ink"
                        }`}
                      >
                        {tag}
                      </span>
                      <span className="tabular font-mono text-[11px] text-muted">
                        {count}x · {sharePct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full border border-border bg-surface">
                      <div
                        className={`h-full w-full origin-left transition-transform duration-300 ${
                          isTop ? "bg-accent" : "bg-ink/75"
                        }`}
                        style={{ transform: `scaleX(${ratio})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* (c) Per-Course Exam Readiness */}
          <section
            aria-label="Per-course exam readiness"
            className="space-y-3 border-t border-border pt-5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="m-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted">
                03 / Per-Course Exam Readiness
              </h3>
              <span className="tabular font-mono text-[10.5px] text-muted">
                {courseRows.length} COURSE{courseRows.length === 1 ? "" : "S"}
              </span>
            </div>

            {courseRows.length === 0 ? (
              <div className="flex items-start gap-2 rounded-[12px] border border-border bg-surface-subtle p-3.5 text-xs text-muted">
                <AlertCircle size={14} className="mt-0.5 shrink-0 text-accent" />
                <span>Import lecture notes or add a course to track exam readiness.</span>
              </div>
            ) : (
              <ul className="m-0 list-none space-y-2.5 p-0">
                {courseRows.map(({ course, readiness, countdown, masteredCount, totalTopics }) => (
                  <li key={course.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCourse?.(course.id);
                        onClose?.();
                      }}
                      className="w-full rounded-[12px] border border-border bg-surface-subtle p-3.5 text-left transition-colors hover:border-ink"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-ink">
                              {course.name}
                            </span>
                            <ArrowUpRight size={12} className="shrink-0 text-muted" />
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] text-muted">
                            <span className="tabular">
                              {masteredCount}/{totalTopics} MASTERED
                            </span>
                            {countdown ? (
                              <span
                                className={`inline-flex items-center gap-1 ${
                                  countdown.urgent ? "font-semibold text-accent-linen" : ""
                                }`}
                              >
                                <Calendar size={10} />
                                {countdown.label}
                              </span>
                            ) : (
                              <span>No exam date set</span>
                            )}
                          </div>
                        </div>

                        <span
                          className={`tabular shrink-0 font-mono text-lg font-bold ${
                            readiness >= 80 ? "text-ink" : "text-accent-linen"
                          }`}
                        >
                          {readiness}%
                        </span>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full border border-border bg-surface">
                        <div
                          className={`h-full w-full origin-left transition-transform duration-300 ${
                            readiness >= 80 ? "bg-ink" : "bg-accent"
                          }`}
                          style={{ transform: `scaleX(${readiness / 100})` }}
                        />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </motion.aside>
    </div>
  );
}
