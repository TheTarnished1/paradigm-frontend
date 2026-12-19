"use client";

import { Flag } from "lucide-react";

export function MasteryMatrix({
  topics,
  activeTopicId,
  marks,
  onSelectTopic,
  flaggedCount,
  drillFlaggedOnly,
  onToggleDrillFlagged,
}) {
  return (
    <section aria-label="Plate mastery matrix" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
          Plate Matrix
        </span>
        <span className="tabular font-mono text-[11px] text-muted">
          {topics.filter((t) => marks[t.id] === "got").length}/{topics.length}
        </span>
      </div>

      <div className="grid grid-cols-6 gap-1.5" role="list">
        {topics.map((topic, idx) => {
          const status = marks[topic.id];
          const isActive = topic.id === activeTopicId;
          const num = String(idx + 1).padStart(2, "0");

          let stateClass =
            "border-border bg-surface text-muted hover:border-border-strong hover:text-ink";
          if (status === "got") {
            stateClass = "border-ink bg-ink text-bg hover:opacity-90";
          } else if (status === "review") {
            stateClass =
              "border-accent bg-accent/10 text-accent-linen hover:bg-accent/15";
          }
          if (isActive && status !== "got") {
            stateClass =
              "border-ink bg-bg text-ink ring-1 ring-ink";
          } else if (isActive && status === "got") {
            stateClass =
              "border-ink bg-ink text-bg ring-2 ring-accent-rule ring-offset-1 ring-offset-bg";
          }

          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => onSelectTopic(topic.id)}
              title={`${num}. ${topic.title}${status === "got" ? " (Mastered)" : status === "review" ? " (Flagged for review)" : ""}`}
              aria-current={isActive ? "true" : undefined}
              className={`tabular relative flex h-8 items-center justify-center rounded-[6px] border font-mono text-[11px] font-medium transition-colors ${stateClass}`}
            >
              {num}
              {status === "review" && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-0 size-1.5 rounded-bl-[2px] rounded-tr-[4px] bg-accent"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Compact legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-[2px] bg-ink" />
          Mastered
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="relative inline-block size-2.5 rounded-[2px] border border-accent bg-accent/15">
            <span className="absolute top-0 right-0 size-1 bg-accent" />
          </span>
          Review
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-[2px] border border-border bg-surface" />
          Unseen
        </span>
      </div>

      {flaggedCount > 0 && (
        <button
          type="button"
          onClick={onToggleDrillFlagged}
          className={`flex w-full items-center justify-between rounded-[10px] border px-3 py-2 text-left text-xs font-medium transition-colors ${
            drillFlaggedOnly
              ? "border-accent bg-accent text-surface"
              : "border-accent-rule/60 bg-surface text-accent-linen hover:bg-accent/10"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Flag size={13} />
            Drill Flagged Plates
          </span>
          <span className="tabular font-mono text-[11px]">{flaggedCount}</span>
        </button>
      )}
    </section>
  );
}
