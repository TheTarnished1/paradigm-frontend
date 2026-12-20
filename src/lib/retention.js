// Spaced Repetition (SM-2 lite), Mistake Ledger, Exam Countdown, and .oris.json Backup utilities.

export const MISTAKE_TAGS = [
  "Wrong Formula",
  "Sign / Algebra Error",
  "Unit Conversion",
  "Concept Gap",
  "Skipped Condition",
];

const INTERVAL_DAYS = [1, 3, 7, 14, 30];

export function recordReviewSchedule(scheduleMap, topicId, level) {
  const prev = scheduleMap[topicId] || { step: 0, reviews: 0 };
  const now = Date.now();
  const nextStep =
    level === "got" ? Math.min(prev.step + 1, INTERVAL_DAYS.length - 1) : 0;
  const days = level === "got" ? INTERVAL_DAYS[nextStep] : 1;
  const nextDueAt = new Date(now + days * 24 * 60 * 60 * 1000).toISOString();

  return {
    ...scheduleMap,
    [topicId]: {
      step: nextStep,
      reviews: (prev.reviews || 0) + 1,
      lastReviewedAt: new Date(now).toISOString(),
      nextDueAt,
    },
  };
}

export function isTopicDue(topicId, markStatus, scheduleMap, nowMs = Date.now()) {
  if (markStatus === "review") return true;
  const entry = scheduleMap[topicId];
  if (!entry?.nextDueAt) return false;
  const dueMs = Date.parse(entry.nextDueAt);
  return !Number.isNaN(dueMs) && dueMs <= nowMs;
}

export function getDueTopicIds(courses, marks, scheduleMap) {
  const nowMs = Date.now();
  const due = [];
  for (const course of courses) {
    for (const topic of course.topics) {
      if (isTopicDue(topic.id, marks[topic.id], scheduleMap, nowMs)) {
        due.push(topic.id);
      }
    }
  }
  return due;
}

export function formatNextReview(entry) {
  if (!entry?.nextDueAt) return null;
  const diffMs = Date.parse(entry.nextDueAt) - Date.now();
  if (Number.isNaN(diffMs)) return null;
  if (diffMs <= 0) return "Due today";
  const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return days === 1 ? "Due tomorrow" : `Due in ${days}d`;
}

export function logMistakeEntry(ledger, { courseId, courseName, topicId, topicTitle, tag, note = "" }) {
  const entry = {
    id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    courseId,
    courseName,
    topicId,
    topicTitle,
    tag,
    note: String(note || "").slice(0, 180),
    createdAt: new Date().toISOString(),
  };
  return [entry, ...(Array.isArray(ledger) ? ledger : [])].slice(0, 120);
}

export function summarizeWeakSpots(ledger, courseId = null) {
  if (!Array.isArray(ledger) || ledger.length === 0) return [];
  const relevant = courseId
    ? ledger.filter((m) => m.courseId === courseId)
    : ledger;
  const list = relevant.length > 0 ? relevant : ledger;

  const counts = new Map();
  for (const m of list) {
    const key = `${m.courseName || "Course"}: ${m.tag}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, count]) => `${label} (${count}x)`.slice(0, 110));
}

export function getCourseTopMistake(ledger, courseId) {
  if (!Array.isArray(ledger) || !courseId) return null;
  const counts = new Map();
  for (const m of ledger) {
    if (m.courseId !== courseId) continue;
    counts.set(m.tag, (counts.get(m.tag) || 0) + 1);
  }
  if (counts.size === 0) return null;
  const [tag, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return { tag, count, total: [...counts.values()].reduce((a, b) => a + b, 0) };
}

export function formatExamCountdown(isoDate) {
  if (!isoDate) return null;
  const target = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return { label: `Exam ${Math.abs(diffDays)}d ago`, urgent: false, days: diffDays };
  if (diffDays === 0) return { label: "Exam today", urgent: true, days: 0 };
  if (diffDays === 1) return { label: "Exam tomorrow", urgent: true, days: 1 };
  return { label: `Exam in ${diffDays}d`, urgent: diffDays <= 7, days: diffDays };
}

export function downloadJsonFile(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function buildWorkspaceBackup(state) {
  return {
    format: "oris-workspace-backup",
    version: 3,
    exportedAt: new Date().toISOString(),
    data: {
      marks: state.marks || {},
      schedule: state.schedule || {},
      mistakes: state.mistakes || [],
      examDates: state.examDates || {},
      plateOverrides: state.plateOverrides || {},
      customCourses: state.customCourses || [],
      hiddenBuiltins: state.hiddenBuiltins || [],
      pinnedSources: state.pinnedSources || [],
      calibration: state.calibration || {},
      learnerMeta: state.learnerMeta || {},
    },
  };
}

export function parseBackupFile(rawText) {
  const parsed = JSON.parse(rawText);
  if (parsed?.format === "oris-workspace-backup" && parsed?.data && typeof parsed.data === "object") {
    return { kind: "workspace", data: parsed.data };
  }
  if (parsed?.format === "oris-course-deck" && parsed?.course && Array.isArray(parsed.course.topics)) {
    return { kind: "course", course: parsed.course };
  }
  throw new Error("Unrecognized file format. Expected an .oris.json workspace backup or course deck.");
}
