"use client";

import { useState } from "react";
import { X, Plus } from "lucide-react";
import { slugify } from "../data/courses";

export function CourseModal({ open, onClose, onCreateCourse }) {
  const [name, setName] = useState("");
  const [sub, setSub] = useState("");
  const [firstTopic, setFirstTopic] = useState("");

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const courseId = `custom-${slugify(cleanName)}-${Date.now().toString(36).slice(-4)}`;
    const topicTitle = firstTopic.trim() || `${cleanName} — Core Foundations`;

    onCreateCourse({
      id: courseId,
      name: cleanName.slice(0, 60),
      sub: (sub.trim() || "Custom Course").slice(0, 90),
      builtin: false,
      source: "manual",
      createdAt: new Date().toISOString(),
      topics: [
        {
          id: `${courseId}:01-${slugify(topicTitle)}`,
          title: topicTitle,
          concept: `Starter plate for ${cleanName}. Import lecture notes or ask Oris Tutor to populate formulas, exam traps, and worked examples for this course.`,
          formulas: ["Import notes (Ctrl+I) to extract equations and definitions automatically."],
          tips: ["Use the Recall Gate scratchpad to test yourself before revealing worked steps."],
          eg: {
            q: `Summarize the primary objective and key definitions of ${topicTitle}.`,
            a: `Use Oris Tutor or Import Lecture Notes to generate course-specific worked problems for ${cleanName}.`,
          },
        },
      ],
    });

    setName("");
    setSub("");
    setFirstTopic("");
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-[440px] overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-overlay)]"
      >
        <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
              NEW COURSE
            </div>
            <h2 id="course-modal-title" className="m-0 text-base font-bold text-ink">
              Add Course to Workspace
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add course modal"
            className="grid size-8 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div>
            <label
              htmlFor="new-course-name"
              className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
            >
              Course Code / Name *
            </label>
            <input
              id="new-course-name"
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. CHM 102 or STA 112"
              className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-course-sub"
              className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
            >
              Course Title / Subtitle
            </label>
            <input
              id="new-course-sub"
              type="text"
              maxLength={90}
              value={sub}
              onChange={(e) => setSub(e.target.value)}
              placeholder="e.g. Organic Chemistry"
              className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-course-topic"
              className="mb-1 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
            >
              First Topic Plate (Optional)
            </label>
            <input
              id="new-course-topic"
              type="text"
              maxLength={88}
              value={firstTopic}
              onChange={(e) => setFirstTopic(e.target.value)}
              placeholder="e.g. Reaction Mechanisms & Stereochemistry"
              className="w-full rounded-[9px] border border-border bg-surface px-3 py-2 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-subtle px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[9px] border border-border bg-surface px-3.5 py-2 text-xs font-medium text-muted hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-4 py-2 text-xs font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Plus size={14} />
            <span>Create Course</span>
          </button>
        </div>
      </form>
    </div>
  );
}
