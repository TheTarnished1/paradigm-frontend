"use client";

import {
  FileUp,
  Plus,
  Trash2,
  X,
  HardDrive,
  FileText,
  RotateCcw,
  Calendar,
  Clock,
  AlertTriangle,
  Share2,
  Cloud,
  BarChart3,
  Printer,
  Smartphone,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { MasteryMatrix } from "./MasteryMatrix";
import { formatExamCountdown } from "../lib/retention";

export function SidebarRail({
  courses,
  activeCourse,
  activeTopicId,
  marks,
  totalTopics,
  masteredCount,
  flaggedCount,
  dueCount,
  drillMode,
  onSetDrillMode,
  examDate,
  onChangeExamDate,
  topWeakSpot,
  learnerMeta,
  syncConnected,
  syncStatus,
  onOpenCloudSync,
  onOpenAnalytics,
  onOpenCheatSheet,
  onOpenLegal,
  canInstallPwa,
  onInstallPwa,
  onSelectCourse,
  onSelectTopic,
  onOpenImport,
  onOpenAddCourse,
  onRemoveCourse,
  onExportCourseDeck,
  hiddenBuiltinCount,
  onRestoreBuiltins,
  pinnedSources,
  onUnpinSource,
  mobileOpen,
  onCloseMobile,
}) {
  const masteryPct = totalTopics > 0 ? Math.round((masteredCount / totalTopics) * 100) : 0;
  const countdown = formatExamCountdown(examDate);

  const railContent = (
    <div className="flex h-full flex-col bg-surface-subtle">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <BrandMark size={26} />
          <div>
            <div className="text-sm font-bold tracking-[-0.02em] text-ink">Oris</div>
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
              {learnerMeta?.department
                ? `${learnerMeta.level || ""} ${learnerMeta.department}`.trim()
                : "Study Workbench"}
            </div>
          </div>
        </div>
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close syllabus sidebar"
            className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink lg:hidden"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
        {/* Telemetry Progress */}
        <div className="rounded-[12px] border border-border bg-surface p-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
              Mastery
            </span>
            <div className="flex items-center gap-2">
              <span className="tabular font-mono text-xs font-semibold text-ink">
                {masteredCount}/{totalTopics} ({masteryPct}%)
              </span>
              <button
                type="button"
                onClick={() => {
                  onOpenAnalytics?.();
                  onCloseMobile?.();
                }}
                aria-label="Open study analytics"
                title="Study Analytics"
                className="inline-flex items-center gap-1 rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-accent-linen hover:border-ink hover:text-ink"
              >
                <BarChart3 size={10} />
                <span>Stats</span>
              </button>
            </div>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/70">
            <div
              className="h-full origin-left bg-ink transition-transform duration-200"
              style={{ transform: `scaleX(${totalTopics > 0 ? masteredCount / totalTopics : 0})` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenCloudSync?.();
              onCloseMobile?.();
            }}
            className="mt-2.5 flex w-full items-center justify-between gap-1.5 rounded-[7px] border border-border bg-surface-subtle px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <span className="inline-flex items-center gap-1.5">
              {syncConnected ? (
                <Cloud size={11} className="text-accent" />
              ) : (
                <HardDrive size={11} className="text-accent" />
              )}
              <span>
                {syncConnected
                  ? syncStatus === "syncing"
                    ? "Neon · Syncing..."
                    : "Neon Cloud Synced"
                  : "Local · Enable Sync"}
              </span>
            </span>
          </button>

          {dueCount > 0 && (
            <button
              type="button"
              onClick={() => onSetDrillMode(drillMode === "due" ? "all" : "due")}
              className={`mt-2.5 flex w-full items-center justify-between rounded-[8px] border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                drillMode === "due"
                  ? "border-ink bg-ink text-bg"
                  : "border-accent-rule/60 bg-surface-subtle text-accent-linen hover:border-ink hover:text-ink"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Clock size={12} />
                <span>Due Today</span>
              </span>
              <span className="tabular font-mono text-[10.5px]">{dueCount}</span>
            </button>
          )}
        </div>

        {/* Active Course Exam Countdown & Weak-Spot Radar */}
        {activeCourse && (
          <div className="space-y-2 rounded-[12px] border border-border bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                <Calendar size={11} className="text-accent" />
                <span>{activeCourse.name} Exam</span>
              </span>
              {countdown && (
                <span
                  className={`tabular font-mono text-[10px] font-semibold uppercase tracking-[0.06em] ${
                    countdown.urgent ? "text-accent-linen" : "text-ink"
                  }`}
                >
                  {countdown.label}
                </span>
              )}
            </div>
            <input
              type="date"
              aria-label={`Exam date for ${activeCourse.name}`}
              value={examDate || ""}
              onChange={(e) => onChangeExamDate(activeCourse.id, e.target.value)}
              className="w-full rounded-[7px] border border-border bg-surface-subtle px-2 py-1 font-mono text-[11px] text-ink focus:border-ink focus:bg-surface focus:outline-none"
            />
            {topWeakSpot && (
              <div className="flex items-start gap-1.5 rounded-[7px] border border-accent-rule/50 bg-surface-subtle px-2 py-1.5 text-[10.5px] leading-snug text-accent-linen">
                <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                <span>
                  <strong className="font-semibold">{topWeakSpot.tag}</strong> ({topWeakSpot.count}x)
                  — active in Tutor
                </span>
              </div>
            )}
          </div>
        )}

        {/* Courses List */}
        <section aria-label="Courses" className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
              Courses ({courses.length})
            </span>
            <button
              type="button"
              onClick={onOpenAddCourse}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-accent-linen hover:bg-accent/10"
            >
              <Plus size={12} />
              New
            </button>
          </div>

          {courses.length === 0 ? (
            <div className="rounded-[10px] border border-dashed border-border-strong bg-surface px-3 py-4 text-center">
              <div className="text-xs font-medium text-ink">No courses yet</div>
              <p className="mt-1 mb-0 text-[11px] leading-snug text-muted">
                Import lecture notes below or create a blank course to start.
              </p>
            </div>
          ) : (
            <ul className="m-0 list-none space-y-1 p-0">
              {courses.map((course) => {
                const isSelected = activeCourse?.id === course.id;
                const done = course.topics.filter((t) => marks[t.id] === "got").length;
                return (
                  <li key={course.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCourse(course.id);
                        onCloseMobile?.();
                      }}
                      className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-[10px] border px-2.5 py-2 text-left transition-colors ${
                        isSelected
                          ? "border-ink bg-ink text-bg"
                          : "border-transparent bg-transparent text-ink hover:border-border hover:bg-surface"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-semibold">
                            {course.name}
                          </span>
                          {!course.builtin && (
                            <span
                              className={`shrink-0 rounded px-1 py-0.2 font-mono text-[9px] uppercase tracking-[0.06em] ${
                                isSelected
                                  ? "bg-accent-rule/30 text-bg"
                                  : "bg-accent/12 text-accent-linen"
                              }`}
                            >
                              Notes
                            </span>
                          )}
                        </div>
                        <div
                          className={`truncate text-[11px] ${
                            isSelected ? "text-bg/75" : "text-muted"
                          }`}
                        >
                          {course.sub}
                        </div>
                      </div>
                      <span
                        className={`tabular shrink-0 font-mono text-[11px] ${
                          isSelected ? "text-bg/85" : "text-muted"
                        }`}
                      >
                        {done}/{course.topics.length}
                      </span>
                    </button>
                    {!course.builtin && (
                      <div className="flex shrink-0 items-center">
                        <button
                          type="button"
                          onClick={() => onOpenCheatSheet?.(course)}
                          aria-label={`Print formula sheet for ${course.name}`}
                          title={`Printable Formula Sheet (${course.name})`}
                          className="grid size-7 place-items-center rounded-md text-muted opacity-70 hover:bg-surface hover:text-ink hover:opacity-100"
                        >
                          <Printer size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportCourseDeck(course)}
                          aria-label={`Export ${course.name} deck`}
                          title={`Share / export ${course.name} (.json)`}
                          className="grid size-7 place-items-center rounded-md text-muted opacity-70 hover:bg-surface hover:text-ink hover:opacity-100"
                        >
                          <Share2 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveCourse(course.id)}
                          aria-label={`Delete course ${course.name}`}
                          title={`Delete ${course.name}`}
                          className="grid size-7 place-items-center rounded-md text-muted opacity-70 hover:bg-surface hover:text-ink hover:opacity-100"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {hiddenBuiltinCount > 0 && (
            <button
              type="button"
              onClick={onRestoreBuiltins}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-strong py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted hover:text-ink"
            >
              <RotateCcw size={11} />
              Restore {hiddenBuiltinCount} hidden course{hiddenBuiltinCount > 1 ? "s" : ""}
            </button>
          )}
        </section>

        {/* Active Course Plate Matrix */}
        {activeCourse && activeCourse.topics.length > 0 && (
          <div className="border-t border-border pt-4">
            <MasteryMatrix
              topics={activeCourse.topics}
              activeTopicId={activeTopicId}
              marks={marks}
              onSelectTopic={(tid) => {
                onSelectTopic(tid);
                onCloseMobile?.();
              }}
              flaggedCount={flaggedCount}
              drillFlaggedOnly={drillMode === "flagged"}
              onToggleDrillFlagged={() =>
                onSetDrillMode(drillMode === "flagged" ? "all" : "flagged")
              }
            />
          </div>
        )}

        {/* Pinned Reference Notes */}
        {pinnedSources.length > 0 && (
          <section aria-label="Pinned notes" className="space-y-2 border-t border-border pt-4">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
              Pinned Sources ({pinnedSources.length})
            </span>
            <ul className="m-0 list-none space-y-1.5 p-0">
              {pinnedSources.map((src, sIdx) => (
                <li
                  key={src.id}
                  className="flex items-center justify-between gap-2 rounded-[8px] border border-border bg-surface px-2.5 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 rounded border border-accent-rule/60 bg-surface-subtle px-1 py-0.5 font-mono text-[9.5px] font-semibold text-accent">
                      N{sIdx + 1}
                    </span>
                    <FileText size={12} className="shrink-0 text-muted" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-ink">{src.filename}</div>
                      <div className="tabular font-mono text-[10px] text-muted">
                        {src.chunks.length} section{src.chunks.length === 1 ? "" : "s"} ·{" "}
                        {src.charCount < 1000
                          ? `${src.charCount} chars`
                          : `${(src.charCount / 1000).toFixed(1)}k chars`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnpinSource(src.id)}
                    aria-label={`Remove pinned source ${src.filename}`}
                    className="grid size-6 shrink-0 place-items-center rounded text-muted hover:bg-bg hover:text-ink"
                  >
                    <X size={13} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Footer Primary Action: Import Notes + Optional PWA Install */}
      <div className="space-y-2 border-t border-border p-3.5">
        {canInstallPwa && (
          <button
            type="button"
            onClick={onInstallPwa}
            className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-accent-rule bg-surface px-3.5 py-2 text-xs font-semibold text-accent-linen transition-colors hover:border-ink hover:text-ink"
          >
            <Smartphone size={14} />
            <span>Install Studio App (Offline)</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onOpenImport();
            onCloseMobile?.();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-ink px-3.5 py-2.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
        >
          <FileUp size={15} />
          <span>Import Lecture Notes</span>
          <span className="ml-auto hidden rounded bg-bg/15 px-1.5 py-0.5 font-mono text-[10px] text-bg/85 sm:inline">
            Ctrl+I
          </span>
        </button>

        <div className="flex items-center justify-center gap-2 pt-0.5 font-mono text-[9.5px] uppercase tracking-[0.06em] text-muted">
          <button
            type="button"
            onClick={() => {
              onOpenLegal?.("terms");
              onCloseMobile?.();
            }}
            className="hover:text-ink hover:underline"
          >
            Terms
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              onOpenLegal?.("privacy");
              onCloseMobile?.();
            }}
            className="hover:text-ink hover:underline"
          >
            Privacy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              onOpenLegal?.("ai");
              onCloseMobile?.();
            }}
            className="hover:text-ink hover:underline"
          >
            AI Notice
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left rail */}
      <aside
        aria-label="Syllabus navigation"
        className="hidden h-screen sticky top-0 w-[264px] shrink-0 border-r border-border lg:block"
      >
        {railContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Syllabus navigation drawer"
        >
          <div
            className="fixed inset-0 bg-ink/35 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-[290px] max-w-[85vw] border-r border-border shadow-[var(--shadow-overlay)]">
            {railContent}
          </div>
        </div>
      )}
    </>
  );
}
