"use client";

import { useState } from "react";
import { Search, ArrowRight, Flag, Check, Circle, FileUp } from "lucide-react";

const FILTERS = [
  { id: "all", label: "All Plates" },
  { id: "review", label: "Flagged" },
  { id: "got", label: "Mastered" },
  { id: "unseen", label: "Unseen" },
];

export function SyllabusView({
  courses,
  activeTopicId,
  marks,
  onSelectTopic,
  onOpenImport,
}) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const matchesFilter = (topicId) => {
    const m = marks[topicId];
    if (filter === "review") return m === "review";
    if (filter === "got") return m === "got";
    if (filter === "unseen") return !m;
    return true;
  };

  const matchesQuery = (course, topic) => {
    if (!q) return true;
    const hay = [
      course.name,
      course.sub,
      topic.title,
      topic.concept,
      ...(topic.formulas || []),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  };

  const totalTopics = courses.reduce((acc, c) => acc + c.topics.length, 0);
  const gotTotal = courses.reduce(
    (acc, c) => acc + c.topics.filter((t) => marks[t.id] === "got").length,
    0
  );
  const reviewTotal = courses.reduce(
    (acc, c) => acc + c.topics.filter((t) => marks[t.id] === "review").length,
    0
  );

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="oris-plate rounded-[16px] border border-border p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
              SYLLABUS INDEX
            </div>
            <h1
              className="mt-1 mb-0 font-bold tracking-[-0.025em] text-ink"
              style={{ fontSize: "clamp(1.4rem, 2.4vw, 2rem)", lineHeight: 1.12 }}
            >
              All Study Plates
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-muted">
            <span className="tabular">
              <strong className="text-ink">{gotTotal}</strong>/{totalTopics} Mastered
            </span>
            <span className="tabular">
              <strong className="text-accent-linen">{reviewTotal}</strong> Flagged
            </span>
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-ink px-3 py-1.5 font-sans text-xs font-semibold text-bg transition-opacity hover:opacity-90"
            >
              <FileUp size={13} />
              <span>Import Notes</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter topics, concepts, or formulas (e.g. Kirchhoff, Gauss, Bernoulli)..."
              className="w-full rounded-[10px] border border-border bg-surface-subtle py-2 pr-3 pl-9 text-xs text-ink placeholder:text-muted/70 focus:border-ink focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status filter">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-[8px] border px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] transition-colors ${
                  filter === f.id
                    ? "border-ink bg-ink text-bg"
                    : "border-border bg-surface text-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Course Sections */}
      {courses.length === 0 ? (
        <div className="oris-plate rounded-[16px] border border-border px-6 py-10 text-center">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
            EMPTY SYLLABUS
          </div>
          <p className="mx-auto mt-2 mb-0 max-w-md text-sm text-muted">
            Import a PDF, Markdown file, or pasted class notes to compile your first set of study
            plates.
          </p>
          <button
            type="button"
            onClick={onOpenImport}
            className="mt-5 inline-flex items-center gap-1.5 rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-bg hover:opacity-90"
          >
            <FileUp size={14} />
            <span>Import Lecture Notes</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {courses.map((course) => {
            const visibleTopics = course.topics.filter(
              (t) => matchesFilter(t.id) && matchesQuery(course, t)
            );
            if (visibleTopics.length === 0) return null;

            const done = course.topics.filter((t) => marks[t.id] === "got").length;

            return (
              <section
                key={course.id}
                aria-label={course.name}
                className="oris-plate overflow-hidden rounded-[16px] border border-border"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle px-5 py-3.5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-ink">
                      {course.name}
                    </span>
                    <span className="text-xs text-muted">{course.sub}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-border sm:block">
                      <div
                        className="h-full origin-left bg-ink transition-transform duration-200"
                        style={{
                          transform: `scaleX(${course.topics.length ? done / course.topics.length : 0})`,
                        }}
                      />
                    </div>
                    <span className="tabular font-mono text-[11px] text-muted">
                      {done}/{course.topics.length}
                    </span>
                  </div>
                </div>

                <ul className="m-0 list-none divide-y divide-border p-0">
                  {visibleTopics.map((topic) => {
                    const idx = course.topics.findIndex((t) => t.id === topic.id);
                    const status = marks[topic.id];
                    const isActive = topic.id === activeTopicId;

                    return (
                      <li key={topic.id}>
                        <button
                          type="button"
                          onClick={() => onSelectTopic(course.id, topic.id)}
                          className={`flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors ${
                            isActive ? "bg-accent/10" : "hover:bg-surface-subtle"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="tabular w-6 shrink-0 font-mono text-[11px] text-muted">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="shrink-0">
                              {status === "got" ? (
                                <Check size={14} className="text-ink" />
                              ) : status === "review" ? (
                                <Flag size={13} className="text-accent" />
                              ) : (
                                <Circle size={12} className="text-border-strong" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-medium text-ink">
                                {topic.title}
                              </div>
                              <div className="tabular font-mono text-[10px] text-muted">
                                {topic.formulas.length} formulas · {topic.tips.length} invariants
                              </div>
                            </div>
                          </div>
                          <ArrowRight size={14} className="shrink-0 text-muted" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
