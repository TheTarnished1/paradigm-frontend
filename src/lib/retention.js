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
      activityLog: state.activityLog || {},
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

// --- Frontier Study Analytics Helpers ---

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function logStudyActivity(activityLog, kind = "review", weight = 1) {
  const key = getTodayKey();
  const prev = activityLog && typeof activityLog === "object" ? activityLog : {};
  const day = prev[key] || { total: 0, minutes: 0, reviews: 0, sprints: 0, feynman: 0 };

  const updated = {
    ...day,
    total: (day.total || 0) + weight,
    minutes: (day.minutes || 0) + (kind === "focus_minute" ? weight : 0),
    reviews: (day.reviews || 0) + (kind === "review" ? 1 : 0),
    sprints: (day.sprints || 0) + (kind === "sprint" ? 1 : 0),
    feynman: (day.feynman || 0) + (kind === "feynman" ? 1 : 0),
  };

  // Prune to latest 45 days to stay compact in localStorage & Neon JSONB
  const merged = { ...prev, [key]: updated };
  const keys = Object.keys(merged).sort().slice(-45);
  const pruned = {};
  keys.forEach((k) => {
    pruned[k] = merged[k];
  });
  return pruned;
}

export function build14DayConsistency(activityLog) {
  const log = activityLog && typeof activityLog === "object" ? activityLog : {};
  const days = [];
  const now = new Date();
  for (let offset = 13; offset >= 0; offset -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = getTodayKey(d);
    const entry = log[key] || { total: 0, minutes: 0 };
    const count = entry.total || 0;
    const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;
    days.push({
      key,
      label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      count,
      minutes: entry.minutes || 0,
      level,
    });
  }
  return days;
}

export function computeCourseReadiness(course, marks, schedule, mistakes, examDate) {
  const total = course?.topics?.length || 0;
  if (total === 0) return { score: 0, mastered: 0, due: 0, mistakeCount: 0, countdown: null };

  const mastered = course.topics.filter((t) => marks[t.id] === "got").length;
  const due = course.topics.filter((t) => isTopicDue(t.id, marks[t.id], schedule)).length;
  const courseMistakes = (Array.isArray(mistakes) ? mistakes : []).filter(
    (m) => m.courseId === course.id
  );

  const masteryRatio = mastered / total;
  const freshnessPenalty = Math.min(0.25, (due / total) * 0.35);
  const mistakePenalty = Math.min(0.2, courseMistakes.length * 0.03);
  const rawScore = Math.max(0, Math.min(1, masteryRatio - freshnessPenalty - mistakePenalty));

  return {
    score: Math.round(rawScore * 100),
    mastered,
    total,
    due,
    mistakeCount: courseMistakes.length,
    countdown: formatExamCountdown(examDate),
  };
}
