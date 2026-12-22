"use client";

import { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Menu,
  Search,
  Sliders,
  MessageSquare,
  BookOpen,
  Brain,
  List,
  FileUp,
  RotateCcw,
  X,
} from "lucide-react";

import { BUILTIN_COURSES, slugify } from "./data/courses";
import { COGNITIVE_PRESETS, DEFAULT_CALIBRATION } from "./lib/presets";
import {
  STORAGE_KEYS,
  readStorage,
  writeStorage,
  clearOrisStorage,
} from "./lib/storage";
import {
  checkApiHealth,
  streamTutorRequest,
  buildOfflineFallbackReply,
  createCloudWorkspace,
  pullCloudWorkspace,
  pushCloudWorkspace,
  deleteCloudWorkspace,
} from "./lib/api";
import {
  getConnectionSnapshot,
  subscribeConnectionTelemetry,
} from "./lib/connectionTelemetry";
import {
  namespaceSourceChunks,
  retrieveTopChunks,
  retrieveBalancedMultiSourceChunks,
} from "./lib/retriever";
import {
  recordReviewSchedule,
  getDueTopicIds,
  isTopicDue,
  logMistakeEntry,
  summarizeWeakSpots,
  getCourseTopMistake,
  logStudyActivity,
  buildWorkspaceBackup,
  parseBackupFile,
  downloadJsonFile,
} from "./lib/retention";
import { usePwaInstall } from "./lib/pwa";

import { SidebarRail } from "./components/SidebarRail";
import { StudyPlate } from "./components/StudyPlate";
import { TutorDock } from "./components/TutorDock";
import { FocusTimerPill } from "./components/FocusTimerPill";

const QuizPlate = lazy(() =>
  import("./components/QuizPlate").then((m) => ({ default: m.QuizPlate }))
);
const SyllabusView = lazy(() =>
  import("./components/SyllabusView").then((m) => ({ default: m.SyllabusView }))
);
const SourceIntakeModal = lazy(() =>
  import("./components/SourceIntakeModal").then((m) => ({ default: m.SourceIntakeModal }))
);
const CalibrationModal = lazy(() =>
  import("./components/CalibrationModal").then((m) => ({ default: m.CalibrationModal }))
);
const CommandPalette = lazy(() =>
  import("./components/CommandPalette").then((m) => ({ default: m.CommandPalette }))
);
const CourseModal = lazy(() =>
  import("./components/CourseModal").then((m) => ({ default: m.CourseModal }))
);
const OnboardingModal = lazy(() =>
  import("./components/OnboardingModal").then((m) => ({ default: m.OnboardingModal }))
);
const PlateEditorModal = lazy(() =>
  import("./components/PlateEditorModal").then((m) => ({ default: m.PlateEditorModal }))
);
const CloudSyncModal = lazy(() =>
  import("./components/CloudSyncModal").then((m) => ({ default: m.CloudSyncModal }))
);
const AnalyticsDrawer = lazy(() =>
  import("./components/AnalyticsDrawer").then((m) => ({ default: m.AnalyticsDrawer }))
);
const FormulaCheatSheet = lazy(() =>
  import("./components/FormulaCheatSheet").then((m) => ({ default: m.FormulaCheatSheet }))
);
const LegalModal = lazy(() =>
  import("./components/LegalModal").then((m) => ({ default: m.LegalModal }))
);

const MODES = [
  { id: "learn", label: "Study Plate", shortLabel: "Plate", icon: BookOpen },
  { id: "quiz", label: "Active Quiz", shortLabel: "Quiz", icon: Brain },
  { id: "syllabus", label: "Syllabus", shortLabel: "Syllabus", icon: List },
];

export default function App() {
  const sysReduced = useReducedMotion();
  const { canInstall: canInstallPwa, promptInstall: promptInstallPwa } = usePwaInstall();

  // Persisted workspace state with corruption recovery
  const [marks, setMarks] = useState(() =>
    readStorage(STORAGE_KEYS.marks, {}, (v) => v && typeof v === "object" && !Array.isArray(v))
  );
  const [schedule, setSchedule] = useState(() =>
    readStorage(STORAGE_KEYS.schedule, {}, (v) => v && typeof v === "object" && !Array.isArray(v))
  );
  const [mistakes, setMistakes] = useState(() =>
    readStorage(STORAGE_KEYS.mistakes, [], (v) => Array.isArray(v))
  );
  const [activityLog, setActivityLog] = useState(() =>
    readStorage(STORAGE_KEYS.activity, {}, (v) => v && typeof v === "object" && !Array.isArray(v))
  );
  const [examDates, setExamDates] = useState(() =>
    readStorage(STORAGE_KEYS.examDates, {}, (v) => v && typeof v === "object" && !Array.isArray(v))
  );
  const [plateOverrides, setPlateOverrides] = useState(() =>
    readStorage(STORAGE_KEYS.plateOverrides, {}, (v) => v && typeof v === "object" && !Array.isArray(v))
  );
  const [customCourses, setCustomCourses] = useState(() =>
    readStorage(STORAGE_KEYS.customCourses, [], (v) => Array.isArray(v))
  );
  const [hiddenBuiltins, setHiddenBuiltins] = useState(() =>
    readStorage(STORAGE_KEYS.hiddenCourses, [], (v) => Array.isArray(v))
  );
  const [pinnedSources, setPinnedSources] = useState(() =>
    readStorage(STORAGE_KEYS.sources, [], (v) => Array.isArray(v))
  );
  const [learnerMeta, setLearnerMeta] = useState(() =>
    readStorage(
      STORAGE_KEYS.learnerMeta,
      { name: "", department: "", level: "100L" },
      (v) => v && typeof v === "object" && !Array.isArray(v)
    )
  );
  const [calibration, setCalibration] = useState(() => {
    const saved = readStorage(
      STORAGE_KEYS.calibration,
      DEFAULT_CALIBRATION,
      (v) => v && typeof v === "object" && typeof v.preset === "string"
    );
    const validPreset = COGNITIVE_PRESETS[saved.preset] ? saved.preset : "deep_academic";
    return { ...DEFAULT_CALIBRATION, ...saved, preset: validPreset };
  });
  const [chatMessages, setChatMessages] = useState(() =>
    readStorage(STORAGE_KEYS.chat, [], (v) => Array.isArray(v))
  );
  const [syncCreds, setSyncCreds] = useState(() =>
    readStorage(
      STORAGE_KEYS.syncCreds,
      null,
      (v) => v && typeof v === "object" && typeof v.workspaceId === "string"
    )
  );
  const [syncStatus, setSyncStatus] = useState("idle");
  const [syncError, setSyncError] = useState("");
  const [connection, setConnection] = useState(() => getConnectionSnapshot());

  // Merge courses + local plate overrides
  const courses = useMemo(() => {
    const applyOverrides = (course) => ({
      ...course,
      topics: course.topics.map((topic) =>
        plateOverrides[topic.id] ? { ...topic, ...plateOverrides[topic.id], id: topic.id } : topic
      ),
    });
    const visibleBuiltins = BUILTIN_COURSES.filter((c) => !hiddenBuiltins.includes(c.id)).map(
      applyOverrides
    );
    return [...visibleBuiltins, ...customCourses.map(applyOverrides)];
  }, [hiddenBuiltins, customCourses, plateOverrides]);

  const initialNav = useMemo(() => {
    const saved = readStorage(STORAGE_KEYS.nav, null, (v) => v && typeof v === "object");
    return saved || {};
  }, []);

  const [activeCourseId, setActiveCourseId] = useState(
    () => initialNav.courseId || BUILTIN_COURSES[0]?.id || null
  );
  const [activeTopicId, setActiveTopicId] = useState(
    () => initialNav.topicId || BUILTIN_COURSES[0]?.topics?.[0]?.id || null
  );
  const [mode, setMode] = useState("learn");
  const [quizConfig, setQuizConfig] = useState({ tab: "recall", excerpt: "", filterTag: null, seq: 0 });
  const [drillMode, setDrillMode] = useState("all");

  // Panels & modals
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [desktopTutorOpen, setDesktopTutorOpen] = useState(true);
  const [mobileTutorOpen, setMobileTutorOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [plateEditorOpen, setPlateEditorOpen] = useState(false);
  const [cloudSyncOpen, setCloudSyncOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [cheatSheetCourse, setCheatSheetCourse] = useState(null);
  const [legalTab, setLegalTab] = useState(null); // null | "terms" | "privacy" | "ai"
  const [onboardingOpen, setOnboardingOpen] = useState(() => {
    const seen = readStorage(STORAGE_KEYS.onboarded, false, (v) => typeof v === "boolean");
    return !seen;
  });

  // Grounding & inline AI states
  const [groundingMode, setGroundingMode] = useState("hybrid");
  const [explainState, setExplainState] = useState({
    topicId: null,
    loading: false,
    text: "",
    error: "",
  });
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState("");
  const [highlightedFormulaIdx, setHighlightedFormulaIdx] = useState(null);
  const [toast, setToast] = useState(null);

  const explainAbortRef = useRef(null);
  const tutorAbortRef = useRef(null);
  const lastTutorPromptRef = useRef("");
  const toastTimerRef = useRef(null);

  // Resolve active course & topic safely
  const activeCourse = useMemo(() => {
    if (courses.length === 0) return null;
    return courses.find((c) => c.id === activeCourseId) || courses[0];
  }, [courses, activeCourseId]);

  const activeTopics = useMemo(() => {
    if (!activeCourse) return [];
    if (drillMode === "flagged") {
      const flagged = activeCourse.topics.filter((t) => marks[t.id] === "review");
      return flagged.length > 0 ? flagged : activeCourse.topics;
    }
    if (drillMode === "due") {
      const due = activeCourse.topics.filter((t) => isTopicDue(t.id, marks[t.id], schedule));
      return due.length > 0 ? due : activeCourse.topics;
    }
    return activeCourse.topics;
  }, [activeCourse, drillMode, marks, schedule]);

  const activeTopicIndex = useMemo(() => {
    if (!activeTopics.length) return 0;
    const found = activeTopics.findIndex((t) => t.id === activeTopicId);
    return found >= 0 ? found : 0;
  }, [activeTopics, activeTopicId]);

  const activeTopic = activeTopics[activeTopicIndex] || null;

  // Derived counters & retention summaries
  const totalTopics = useMemo(
    () => courses.reduce((sum, c) => sum + c.topics.length, 0),
    [courses]
  );
  const masteredCount = useMemo(
    () => courses.reduce((sum, c) => sum + c.topics.filter((t) => marks[t.id] === "got").length, 0),
    [courses, marks]
  );
  const flaggedCount = useMemo(
    () =>
      courses.reduce((sum, c) => sum + c.topics.filter((t) => marks[t.id] === "review").length, 0),
    [courses, marks]
  );
  const dueTopicIds = useMemo(
    () => getDueTopicIds(courses, marks, schedule),
    [courses, marks, schedule]
  );
  const activeWeakSpots = useMemo(
    () => summarizeWeakSpots(mistakes, activeCourse?.id),
    [mistakes, activeCourse?.id]
  );
  const topCourseMistake = useMemo(
    () => getCourseTopMistake(mistakes, activeCourse?.id),
    [mistakes, activeCourse?.id]
  );

  // Background health warm-up ping + connection telemetry subscription
  useEffect(() => {
    const unsub = subscribeConnectionTelemetry(setConnection);
    const controller = new AbortController();
    if (typeof navigator === "undefined" || navigator.onLine) {
      checkApiHealth(controller.signal).catch(() => {});
    }
    return () => {
      unsub();
      controller.abort();
    };
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    writeStorage(STORAGE_KEYS.marks, marks);
  }, [marks]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.schedule, schedule);
  }, [schedule]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.mistakes, mistakes);
  }, [mistakes]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.activity, activityLog);
  }, [activityLog]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.examDates, examDates);
  }, [examDates]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.plateOverrides, plateOverrides);
  }, [plateOverrides]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.customCourses, customCourses);
  }, [customCourses]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.hiddenCourses, hiddenBuiltins);
  }, [hiddenBuiltins]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.sources, pinnedSources);
  }, [pinnedSources]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.learnerMeta, learnerMeta);
  }, [learnerMeta]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.calibration, calibration);
  }, [calibration]);
  useEffect(() => {
    writeStorage(
      STORAGE_KEYS.chat,
      chatMessages.slice(-24).map((m) => ({ ...m, streaming: false }))
    );
  }, [chatMessages]);

  useEffect(() => {
    if (syncCreds) {
      writeStorage(STORAGE_KEYS.syncCreds, syncCreds);
    } else {
      try {
        window.localStorage.removeItem(STORAGE_KEYS.syncCreds);
      } catch {
        // Ignore restricted storage
      }
    }
  }, [syncCreds]);

  const buildCloudSnapshot = useCallback(
    () => ({
      learnerMeta,
      calibration,
      examDates,
      customCourses,
      marks,
      schedule,
      plateOverrides,
      mistakes,
      pinnedSources,
      activityLog,
    }),
    [
      learnerMeta,
      calibration,
      examDates,
      customCourses,
      marks,
      schedule,
      plateOverrides,
      mistakes,
      pinnedSources,
      activityLog,
    ]
  );

  const syncWorkspaceId = syncCreds?.workspaceId || "";
  const syncToken = syncCreds?.syncToken || "";

  useEffect(() => {
    if (!syncWorkspaceId || !syncToken) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSyncStatus("syncing");
      setSyncError("");
      try {
        const res = await pushCloudWorkspace(
          { workspaceId: syncWorkspaceId, syncToken },
          buildCloudSnapshot(),
          controller.signal
        );
        setSyncStatus("synced");
        setSyncCreds((prev) =>
          prev ? { ...prev, lastSyncedAt: res.updated_at || new Date().toISOString() } : prev
        );
      } catch (err) {
        if (err.name === "AbortError") return;
        setSyncStatus("error");
        setSyncError(err.message || "Auto-sync failed.");
      }
    }, 2500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [syncWorkspaceId, syncToken, buildCloudSnapshot]);

  useEffect(() => {
    if (activeCourse && activeTopic) {
      writeStorage(STORAGE_KEYS.nav, {
        courseId: activeCourse.id,
        topicId: activeTopic.id,
      });
    }
  }, [activeCourse, activeTopic]);

  // Apply Cognitive Calibration CSS custom properties live
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--plate-surface", calibration.plateSurface || "#FFFFFF");
    root.style.setProperty("--reading-measure", `${calibration.measureCh || 60}ch`);
    root.style.setProperty("--reading-lh", String(calibration.lineHeight || 1.65));
    root.style.setProperty("--reading-size", `${calibration.fontSizeRem || 1}rem`);
    root.style.setProperty("--reading-tracking", `${calibration.letterSpacingEm || 0}em`);
    root.style.setProperty("--reading-word-spacing", `${calibration.wordSpacingEm || 0}em`);
  }, [calibration]);

  useEffect(() => {
    return () => {
      explainAbortRef.current?.abort();
    };
  }, [activeTopic?.id]);

  useEffect(() => {
    return () => {
      explainAbortRef.current?.abort();
      tutorAbortRef.current?.abort();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, undoAction = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undoAction });
    toastTimerRef.current = setTimeout(() => setToast(null), 5000);
  }, []);

  const recordActivity = useCallback((kind = "review", weight = 1) => {
    setActivityLog((prev) => logStudyActivity(prev, kind, weight));
  }, []);

  const buildTutorProfilePayload = useCallback(() => {
    const metaParts = [
      learnerMeta?.name ? `Learner: ${learnerMeta.name}` : "",
      learnerMeta?.level || learnerMeta?.department
        ? `Academic context: ${[learnerMeta.level, learnerMeta.department].filter(Boolean).join(" ")}`
        : "",
    ].filter(Boolean);
    const mergedNote = [metaParts.join(" · "), calibration.customNote || ""]
      .filter(Boolean)
      .join("\n")
      .slice(0, 2000);

    return {
      preset: calibration.preset,
      density: calibration.density,
      stance: calibration.stance || "direct",
      tone: calibration.tone || "natural",
      voice_style: String(calibration.voiceStyle || "").trim().slice(0, 400),
      exam_format: calibration.examFormat || "theory",
      analogy_domain: calibration.analogyDomain || "none",
      custom_note: mergedNote,
    };
  }, [calibration, learnerMeta]);

  const navigateTo = useCallback((courseId, topicId, nextMode = "learn") => {
    setActiveCourseId(courseId);
    if (topicId) setActiveTopicId(topicId);
    if (nextMode) setMode(nextMode);
  }, []);

  const handleSelectCourse = useCallback(
    (courseId) => {
      const target = courses.find((c) => c.id === courseId);
      setActiveCourseId(courseId);
      setDrillMode("all");
      if (target?.topics?.[0]) {
        setActiveTopicId(target.topics[0].id);
      }
      if (mode === "syllabus") setMode("learn");
    },
    [courses, mode]
  );

  const handleGradeTopic = useCallback(
    (topicId, level) => {
      setMarks((prev) => ({ ...prev, [topicId]: level }));
      setSchedule((prev) => recordReviewSchedule(prev, topicId, level));
      recordActivity("review", 1);
    },
    [recordActivity]
  );

  const handleMarkTopic = useCallback(
    (level) => {
      if (!activeTopic) return;
      handleGradeTopic(activeTopic.id, level);
      showToast(
        level === "got"
          ? `Mastered "${activeTopic.title}" — scheduled for spaced review.`
          : `Flagged "${activeTopic.title}" for review tomorrow.`
      );
      if (activeTopicIndex + 1 < activeTopics.length) {
        setActiveTopicId(activeTopics[activeTopicIndex + 1].id);
      }
    },
    [activeTopic, activeTopicIndex, activeTopics, handleGradeTopic, showToast]
  );

  const handleLogMistake = useCallback(
    (tag, note = "") => {
      if (!activeCourse || !activeTopic) return;
      setMistakes((prev) =>
        logMistakeEntry(prev, {
          courseId: activeCourse.id,
          courseName: activeCourse.name,
          topicId: activeTopic.id,
          topicTitle: activeTopic.title,
          tag,
          note,
        })
      );
      showToast(`Logged "${tag}" to Mistake Ledger — Oris Tutor will watch for it.`);
    },
    [activeCourse, activeTopic, showToast]
  );

  const handleSavePlateEdit = useCallback(
    (updatedTopic) => {
      if (!activeCourse || !activeTopic) return;
      if (!activeCourse.builtin) {
        setCustomCourses((prev) =>
          prev.map((c) =>
            c.id === activeCourse.id
              ? {
                  ...c,
                  topics: c.topics.map((t) =>
                    t.id === updatedTopic.id ? updatedTopic : t
                  ),
                }
              : c
          )
        );
      } else {
        setPlateOverrides((prev) => ({
          ...prev,
          [updatedTopic.id]: updatedTopic,
        }));
      }
      showToast(`Saved edits to "${updatedTopic.title}".`);
    },
    [activeCourse, activeTopic, showToast]
  );

  const handlePrevTopic = useCallback(() => {
    if (activeTopicIndex > 0) {
      setActiveTopicId(activeTopics[activeTopicIndex - 1].id);
    }
  }, [activeTopicIndex, activeTopics]);

  const handleNextTopic = useCallback(() => {
    if (activeTopicIndex + 1 < activeTopics.length) {
      setActiveTopicId(activeTopics[activeTopicIndex + 1].id);
    }
  }, [activeTopicIndex, activeTopics]);

  // Keyboard shortcuts
  useEffect(() => {
    const anyModalOpen =
      paletteOpen ||
      importOpen ||
      calibrationOpen ||
      courseModalOpen ||
      plateEditorOpen ||
      cloudSyncOpen ||
      analyticsOpen ||
      Boolean(cheatSheetCourse) ||
      Boolean(legalTab) ||
      onboardingOpen;

    const onKeyDown = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      const isEditable =
        tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "i") {
        e.preventDefault();
        setImportOpen(true);
        return;
      }
      if (e.altKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setCalibrationOpen(true);
        return;
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setImportOpen(false);
        setCalibrationOpen(false);
        setCourseModalOpen(false);
        setPlateEditorOpen(false);
        setCloudSyncOpen(false);
        setAnalyticsOpen(false);
        setCheatSheetCourse(null);
        setLegalTab(null);
        setOnboardingOpen(false);
        setMobileNavOpen(false);
        setMobileTutorOpen(false);
        return;
      }

      if (isEditable || anyModalOpen) return;

      if (e.key === "/") {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (e.key.toLowerCase() === "j" && mode === "learn") {
        handleNextTopic();
      } else if (e.key.toLowerCase() === "k" && mode === "learn") {
        handlePrevTopic();
      } else if (e.key.toLowerCase() === "m" && mode === "learn") {
        handleMarkTopic("got");
      } else if (e.key.toLowerCase() === "r" && mode === "learn") {
        handleMarkTopic("review");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    mode,
    paletteOpen,
    importOpen,
    calibrationOpen,
    courseModalOpen,
    plateEditorOpen,
    cloudSyncOpen,
    analyticsOpen,
    cheatSheetCourse,
    legalTab,
    onboardingOpen,
    handleNextTopic,
    handlePrevTopic,
    handleMarkTopic,
  ]);

  // Course management
  const addCourse = useCallback(
    (courseObj) => {
      setCustomCourses((prev) => [...prev, courseObj]);
      setActiveCourseId(courseObj.id);
      if (courseObj.topics?.[0]) {
        setActiveTopicId(courseObj.topics[0].id);
      }
      setMode("learn");
      showToast(
        `Added "${courseObj.name}" (${courseObj.topics.length} plate${
          courseObj.topics.length === 1 ? "" : "s"
        }).`
      );
    },
    [showToast]
  );

  const removeCourseById = useCallback(
    (courseId) => {
      const targetCustom = customCourses.find((c) => c.id === courseId);
      if (targetCustom) {
        setCustomCourses((prev) => prev.filter((c) => c.id !== courseId));
        showToast(`Removed "${targetCustom.name}".`, () => {
          setCustomCourses((prev) => [...prev, targetCustom]);
        });
        return;
      }
      const targetBuiltin = BUILTIN_COURSES.find((c) => c.id === courseId);
      if (targetBuiltin) {
        setHiddenBuiltins((prev) => (prev.includes(courseId) ? prev : [...prev, courseId]));
        showToast(`Hid "${targetBuiltin.name}" from workspace.`, () => {
          setHiddenBuiltins((prev) => prev.filter((id) => id !== courseId));
        });
      }
    },
    [customCourses, showToast]
  );

  const executeTutorAction = useCallback(
    (action) => {
      if (!action || !action.type || !action.payload?.name) return;
      const targetName = String(action.payload.name).trim();
      if (!targetName) return;

      if (action.type === "ADD_COURSE") {
        const exists = courses.some((c) => c.name.toLowerCase() === targetName.toLowerCase());
        if (exists) {
          showToast(`"${targetName}" is already in your workspace.`);
          return;
        }
        const id = `custom-${slugify(targetName)}-${Date.now().toString(36).slice(-4)}`;
        addCourse({
          id,
          name: targetName.slice(0, 60),
          sub: "Created via Oris Tutor",
          builtin: false,
          source: "tutor-action",
          createdAt: new Date().toISOString(),
          topics: [
            {
              id: `${id}:01-foundations`,
              title: `${targetName} — Foundations`,
              concept: `Created by Oris Tutor. Upload lecture notes or ask questions in the Tutor dock to build out study plates for ${targetName}.`,
              formulas: ["Use Import Lecture Notes (Ctrl+I) to extract key relations."],
              tips: ["Ask Oris Tutor to break down specific syllabus modules."],
              eg: {
                q: `List the foundational principles of ${targetName}.`,
                a: `Import notes or quiz yourself in Active Quiz mode to practice ${targetName}.`,
              },
            },
          ],
        });
      } else if (action.type === "REMOVE_COURSE") {
        const match = courses.find(
          (c) =>
            c.name.toLowerCase() === targetName.toLowerCase() ||
            c.name.toLowerCase().includes(targetName.toLowerCase())
        );
        if (match) {
          removeCourseById(match.id);
        } else {
          showToast(`No course matching "${targetName}" found.`);
        }
      }
    },
    [courses, addCourse, removeCourseById, showToast]
  );

  // Explain Simpler (streaming)
  const handleExplainSimpler = async () => {
    if (!activeCourse || !activeTopic) return;
    explainAbortRef.current?.abort();
    const controller = new AbortController();
    explainAbortRef.current = controller;

    const targetTopicId = activeTopic.id;
    setExplainState({ topicId: targetTopicId, loading: true, text: "", error: "" });
    try {
      const res = await streamTutorRequest(
        {
          task: "explain_selection",
          message: `Re-explain this concept clearly according to my study profile:\n\n${activeTopic.concept}`,
          history: [],
          context: `Course: ${activeCourse.name} (${activeCourse.sub}). Topic: ${activeTopic.title}.`,
          profile: buildTutorProfilePayload(),
          groundingMode: "syllabus",
          groundingChunks: [],
          weakSpots: activeWeakSpots,
        },
        {
          onToken: (_t, full) =>
            setExplainState({ topicId: targetTopicId, loading: true, text: full, error: "" }),
        },
        controller.signal
      );
      setExplainState({ topicId: targetTopicId, loading: false, text: res.reply, error: "" });
    } catch (err) {
      if (err.name === "AbortError") return;
      setExplainState({
        topicId: targetTopicId,
        loading: false,
        text: "",
        error: err.message || "Could not reach Oris Tutor.",
      });
    }
  };

  // Frontier Streaming Tutor Message (with Stop/Resume, zero-duplicate Retry, and Offline fallback)
  const runTutorStream = async (
    userMessage,
    { task = "tutor_chat", appendUser = true, customChunks = null } = {}
  ) => {
    const trimmed = String(userMessage || "").trim();
    if (!trimmed || tutorLoading) return;

    tutorAbortRef.current?.abort();
    const controller = new AbortController();
    tutorAbortRef.current = controller;
    lastTutorPromptRef.current = trimmed;

    const priorHistory = chatMessages
      .filter((m) => !m.streaming)
      .slice(-10)
      .map((m) => ({
        role: m.role === "user" ? "user" : "ai",
        text: m.text,
      }));

    if (appendUser) {
      setChatMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    }
    setTutorLoading(true);
    setTutorError("");

    const allChunks = namespaceSourceChunks(pinnedSources);
    const activeChunks =
      customChunks ||
      (allChunks.length > 0 && groundingMode !== "syllabus"
        ? retrieveTopChunks(`${trimmed} ${activeTopic?.title || ""}`, allChunks, 4)
        : []);

    // Offline Local Studio Synthesis when completely offline
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const localReply = buildOfflineFallbackReply({
        topic: activeTopic,
        groundingChunks: activeChunks,
      });
      setChatMessages((prev) => [
        ...prev,
        { role: "ai", text: localReply, preset: calibration.preset, offline: true },
      ]);
      setTutorLoading(false);
      return;
    }

    const formulaList = (activeTopic?.formulas || [])
      .map((f, idx) => `[PLATE·F${idx + 1}] ${f}`)
      .join("\n");
    const studyContext =
      activeCourse && activeTopic
        ? `Active Course: ${activeCourse.name} (${activeCourse.sub}). Active Plate: ${activeTopic.title}.\nConcept: ${activeTopic.concept}\nFormulas:\n${formulaList}\nExisting courses: ${courses.map((c) => c.name).join(", ")}.`
        : `Existing courses: ${courses.map((c) => c.name).join(", ")}.`;

    let startedStreaming = false;
    try {
      const res = await streamTutorRequest(
        {
          task,
          message: trimmed,
          history: priorHistory,
          context: studyContext,
          profile: buildTutorProfilePayload(),
          groundingMode:
            task === "compare_sources"
              ? "hybrid"
              : activeChunks.length > 0
                ? groundingMode
                : "syllabus",
          groundingChunks: activeChunks,
          weakSpots: activeWeakSpots,
        },
        {
          onToken: (_tok, full) => {
            if (!startedStreaming) {
              startedStreaming = true;
              setChatMessages((prev) => [
                ...prev,
                { role: "ai", text: full, preset: calibration.preset, streaming: true },
              ]);
            } else {
              setChatMessages((prev) => {
                if (prev.length === 0) return prev;
                const copy = [...prev];
                const last = copy[copy.length - 1];
                if (last?.streaming) {
                  copy[copy.length - 1] = { ...last, text: full };
                }
                return copy;
              });
            }
          },
          onAction: (act) => executeTutorAction(act),
        },
        controller.signal
      );

      setChatMessages((prev) => {
        if (startedStreaming && prev[prev.length - 1]?.streaming) {
          const copy = [...prev];
          copy[copy.length - 1] = {
            role: "ai",
            text: res.reply,
            preset: res.preset || calibration.preset,
            streaming: false,
          };
          return copy;
        }
        return [
          ...prev,
          { role: "ai", text: res.reply, preset: res.preset || calibration.preset },
        ];
      });
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) {
        // Preserve partial reply with a Resume chip
        setChatMessages((prev) => {
          if (prev.length > 0 && prev[prev.length - 1]?.streaming) {
            const copy = [...prev];
            copy[copy.length - 1] = {
              ...copy[copy.length - 1],
              streaming: false,
              paused: true,
            };
            return copy;
          }
          return prev;
        });
      } else {
        setTutorError(err.message || "Could not reach Oris Tutor. Tap Retry.");
      }
    } finally {
      setTutorLoading(false);
    }
  };

  const handleSendTutorMessage = (msg) => runTutorStream(msg, { appendUser: true });

  const handleStopStreaming = () => {
    tutorAbortRef.current?.abort();
  };

  const handleRetryLastTutor = () => {
    const lastUser =
      lastTutorPromptRef.current ||
      [...chatMessages].reverse().find((m) => m.role === "user")?.text;
    if (!lastUser) return;
    runTutorStream(lastUser, { appendUser: false });
  };

  const handleCompareSources = () => {
    if (pinnedSources.length < 2) return;
    const query = activeTopic ? `${activeTopic.title} ${activeTopic.concept}` : "key definitions formulas concepts";
    const balanced = retrieveBalancedMultiSourceChunks(query, pinnedSources, 3);
    runTutorStream(
      `Compare N1 (${pinnedSources[0].filename}) and N2 (${pinnedSources[1].filename}) for ${activeTopic?.title || "these study notes"}. Highlight notation conflicts, emphasis differences, and a unified exam strategy.`,
      { task: "compare_sources", appendUser: true, customChunks: balanced }
    );
  };

  const openTutorPanel = () => {
    if (window.innerWidth >= 1280) {
      setDesktopTutorOpen(true);
    } else {
      setMobileTutorOpen(true);
    }
  };

  const openTutorAndAsk = (prompt) => {
    openTutorPanel();
    handleSendTutorMessage(prompt);
  };

  const handleJumpFormula = (idx) => {
    setMode("learn");
    setHighlightedFormulaIdx(idx);
    setTimeout(() => setHighlightedFormulaIdx(null), 1600);
  };

  const launchQuizMode = (tab, { excerpt = "", filterTag = null } = {}) => {
    setQuizConfig((prev) => ({
      tab,
      excerpt,
      filterTag,
      seq: prev.seq + 1,
    }));
    setMode("quiz");
  };

  // Backup Export / Import & Course Deck Sharing
  const handleExportBackup = () => {
    const payload = buildWorkspaceBackup({
      marks,
      schedule,
      mistakes,
      examDates,
      plateOverrides,
      customCourses,
      hiddenBuiltins,
      pinnedSources,
      calibration,
      learnerMeta,
      activityLog,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(`oris-semester-backup-${stamp}.oris.json`, payload);
    showToast("Exported workspace backup (.oris.json).");
  };

  const handleExportCourseDeck = (course) => {
    const payload = {
      format: "oris-course-deck",
      version: 1,
      exportedAt: new Date().toISOString(),
      course: { ...course, builtin: false },
    };
    downloadJsonFile(`${slugify(course.name)}.oris.json`, payload);
    showToast(`Exported "${course.name}" deck to share.`);
  };

  const applyRemoteWorkspaceData = useCallback((d) => {
    if (!d || typeof d !== "object") return;
    if (d.marks && typeof d.marks === "object") setMarks(d.marks);
    if (d.schedule && typeof d.schedule === "object") setSchedule(d.schedule);
    if (Array.isArray(d.mistakes)) setMistakes(d.mistakes);
    if (d.activityLog && typeof d.activityLog === "object") setActivityLog(d.activityLog);
    if (d.examDates && typeof d.examDates === "object") setExamDates(d.examDates);
    if (d.plateOverrides && typeof d.plateOverrides === "object")
      setPlateOverrides(d.plateOverrides);
    if (Array.isArray(d.customCourses)) setCustomCourses(d.customCourses);
    if (Array.isArray(d.pinnedSources)) setPinnedSources(d.pinnedSources);
    if (d.calibration && typeof d.calibration === "object") {
      setCalibration({ ...DEFAULT_CALIBRATION, ...d.calibration });
    }
    if (d.learnerMeta && typeof d.learnerMeta === "object") {
      setLearnerMeta(d.learnerMeta);
    }
  }, []);

  const handleImportBackupFile = (rawText) => {
    const parsed = parseBackupFile(rawText);
    if (parsed.kind === "course") {
      const imported = {
        ...parsed.course,
        id: `custom-${slugify(parsed.course.name)}-${Date.now().toString(36).slice(-4)}`,
        builtin: false,
      };
      addCourse(imported);
      setCalibrationOpen(false);
      return;
    }
    applyRemoteWorkspaceData(parsed.data);
    setCalibrationOpen(false);
    showToast("Restored Oris semester backup.");
  };

  const handleEnableCloudSync = async () => {
    const res = await createCloudWorkspace(buildCloudSnapshot());
    setSyncCreds({
      workspaceId: res.workspace_id,
      syncToken: res.sync_token,
      lastSyncedAt: res.updated_at || new Date().toISOString(),
    });
    setSyncStatus("synced");
    setSyncError("");
    showToast("Neon Cloud Sync enabled — copy your Sync Code for your other device.");
  };

  const handleConnectCloudSync = async ({ workspaceId, syncToken: token }) => {
    const res = await pullCloudWorkspace({ workspaceId, syncToken: token });
    applyRemoteWorkspaceData(res.data);
    setSyncCreds({
      workspaceId,
      syncToken: token,
      lastSyncedAt: res.updated_at || new Date().toISOString(),
    });
    setSyncStatus("synced");
    setSyncError("");
    showToast("Connected & synced from Neon Lakebase Postgres.");
  };

  const handlePushCloudNow = async () => {
    if (!syncCreds) return;
    setSyncStatus("syncing");
    const res = await pushCloudWorkspace(syncCreds, buildCloudSnapshot());
    setSyncCreds((prev) =>
      prev ? { ...prev, lastSyncedAt: res.updated_at || new Date().toISOString() } : prev
    );
    setSyncStatus("synced");
    setSyncError("");
    showToast("Pushed workspace to Neon Postgres.");
  };

  const handlePullCloudNow = async () => {
    if (!syncCreds) return;
    setSyncStatus("syncing");
    const res = await pullCloudWorkspace(syncCreds);
    applyRemoteWorkspaceData(res.data);
    setSyncCreds((prev) =>
      prev ? { ...prev, lastSyncedAt: res.updated_at || new Date().toISOString() } : prev
    );
    setSyncStatus("synced");
    setSyncError("");
    showToast("Pulled latest workspace from Neon Postgres.");
  };

  const handleDeleteCloudWorkspace = async () => {
    if (!syncCreds) return;
    await deleteCloudWorkspace(syncCreds);
    setSyncCreds(null);
    setSyncStatus("idle");
    setSyncError("");
    setCloudSyncOpen(false);
    showToast("Permanently deleted cloud workspace from Neon Postgres (local data kept).");
  };

  const handleResetAllData = () => {
    clearOrisStorage();
    setSyncCreds(null);
    setSyncStatus("idle");
    setSyncError("");
    setMarks({});
    setSchedule({});
    setMistakes([]);
    setActivityLog({});
    setExamDates({});
    setPlateOverrides({});
    setCustomCourses([]);
    setHiddenBuiltins([]);
    setPinnedSources([]);
    setLearnerMeta({ name: "", department: "", level: "100L" });
    setCalibration(DEFAULT_CALIBRATION);
    setChatMessages([]);
    setActiveCourseId(BUILTIN_COURSES[0]?.id || null);
    setActiveTopicId(BUILTIN_COURSES[0]?.topics?.[0]?.id || null);
    setCalibrationOpen(false);
    showToast("Workspace cleared.");
  };

  const activePreset =
    COGNITIVE_PRESETS[calibration.preset] || COGNITIVE_PRESETS.deep_academic;
  const skipMotion = calibration.reducedMotion || sysReduced;

  return (
    <div className="min-h-screen bg-bg text-ink">
      <div className="flex min-h-screen w-full">
        {/* Left Syllabus Rail */}
        <SidebarRail
          courses={courses}
          activeCourse={activeCourse}
          activeTopicId={activeTopic?.id}
          marks={marks}
          totalTopics={totalTopics}
          masteredCount={masteredCount}
          flaggedCount={flaggedCount}
          dueCount={dueTopicIds.length}
          drillMode={drillMode}
          onSetDrillMode={setDrillMode}
          examDate={activeCourse ? examDates[activeCourse.id] : ""}
          onChangeExamDate={(cid, dateStr) =>
            setExamDates((prev) => ({ ...prev, [cid]: dateStr }))
          }
          topWeakSpot={topCourseMistake}
          learnerMeta={learnerMeta}
          syncConnected={Boolean(syncCreds?.workspaceId)}
          syncStatus={syncStatus}
          onOpenCloudSync={() => setCloudSyncOpen(true)}
          onOpenAnalytics={() => setAnalyticsOpen(true)}
          onOpenCheatSheet={(c) => setCheatSheetCourse(c || activeCourse)}
          onOpenLegal={(tab) => setLegalTab(tab || "terms")}
          canInstallPwa={canInstallPwa}
          onInstallPwa={promptInstallPwa}
          onSelectCourse={handleSelectCourse}
          onSelectTopic={(tid) => {
            setActiveTopicId(tid);
            setMode("learn");
          }}
          onOpenImport={() => setImportOpen(true)}
          onOpenAddCourse={() => setCourseModalOpen(true)}
          onRemoveCourse={removeCourseById}
          onExportCourseDeck={handleExportCourseDeck}
          hiddenBuiltinCount={hiddenBuiltins.length}
          onRestoreBuiltins={() => {
            setHiddenBuiltins([]);
            showToast("Restored all built-in courses.");
          }}
          pinnedSources={pinnedSources}
          onUnpinSource={(srcId) => {
            setPinnedSources((prev) => prev.filter((s) => s.id !== srcId));
            showToast("Removed pinned note source.");
          }}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        {/* Center Workbench Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Workbench Bar */}
          <header className="no-print sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur-sm">
            <div className="mx-auto flex max-w-[880px] items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open course syllabus"
                  className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-ink lg:hidden"
                >
                  <Menu size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Search plates, formulas and actions"
                  className="flex min-w-0 items-center gap-2 rounded-[10px] border border-border bg-surface px-2.5 py-2 text-left text-xs text-muted transition-colors hover:border-border-strong hover:text-ink sm:px-3"
                >
                  <Search size={14} className="shrink-0" />
                  <span className="hidden truncate sm:inline">
                    {totalTopics > 0
                      ? `Search ${totalTopics} ${totalTopics === 1 ? "plate" : "plates"} & formulas...`
                      : "Search plates, formulas & actions..."}
                  </span>
                  <kbd className="ml-2 hidden rounded border border-border bg-bg px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline">
                    Ctrl+K
                  </kbd>
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <FocusTimerPill
                  onCompleteMinutes={(mins) => {
                    recordActivity("focus_minute", mins);
                    showToast(`Logged ${mins}-minute study block.`);
                  }}
                />

                <button
                  type="button"
                  onClick={() => setCalibrationOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-accent-rule/70 bg-surface px-2.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
                >
                  <Sliders size={13} className="text-accent" />
                  <span className="hidden sm:inline">{activePreset.label}</span>
                  <span className="font-mono text-[10px] text-accent-linen sm:hidden">
                    Mode
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (window.innerWidth >= 1280) {
                      setDesktopTutorOpen((v) => !v);
                    } else {
                      setMobileTutorOpen(true);
                    }
                  }}
                  aria-label="Toggle Oris Tutor"
                  className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-2 text-xs font-semibold ${
                    desktopTutorOpen
                      ? "border-border-strong bg-surface text-ink hover:border-ink"
                      : "border-ink bg-ink text-bg hover:opacity-90"
                  }`}
                >
                  <MessageSquare size={14} className={desktopTutorOpen ? "text-accent" : ""} />
                  <span className="hidden sm:inline">Tutor</span>
                </button>
              </div>
            </div>

            {/* Mode Tabs */}
            <nav
              aria-label="Workspace views"
              className="mx-auto flex max-w-[880px] items-center justify-between gap-2 border-t border-border/70 px-4 sm:px-6"
            >
              <div className="flex shrink-0 items-center gap-1">
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2.5 text-xs font-semibold transition-colors sm:px-3 ${
                        active ? "text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      <Icon size={14} className={active ? "text-accent" : ""} />
                      <span className="sm:hidden">{m.shortLabel}</span>
                      <span className="hidden sm:inline">{m.label}</span>
                      {active && (
                        <motion.span
                          layoutId="oris-mode-underline"
                          transition={
                            skipMotion
                              ? { duration: 0.01 }
                              : { duration: 0.2, ease: [0.2, 0, 0, 1] }
                          }
                          className="absolute right-0 bottom-0 left-0 h-[2px] bg-ink"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {activeCourse && (
                <span className="shrink-0 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.06em] text-muted lg:hidden">
                  {activeCourse.name} · {String(activeTopicIndex + 1).padStart(2, "0")}/
                  {String(activeTopics.length).padStart(2, "0")}
                </span>
              )}
            </nav>
          </header>

          {/* Main Study Canvas */}
          <main className="mx-auto w-full max-w-[840px] flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 xl:pb-12">
            {mode === "learn" && (
              <StudyPlate
                key={activeTopic?.id || "empty"}
                course={activeCourse}
                topic={activeTopic}
                topicIndex={activeTopicIndex}
                topicCount={activeTopics.length}
                markStatus={activeTopic ? marks[activeTopic.id] : undefined}
                scheduleEntry={activeTopic ? schedule[activeTopic.id] : undefined}
                isEdited={Boolean(activeTopic && plateOverrides[activeTopic.id])}
                calibration={calibration}
                highlightedFormulaIdx={highlightedFormulaIdx}
                onMark={handleMarkTopic}
                onLogMistake={handleLogMistake}
                onEditPlate={() => setPlateEditorOpen(true)}
                onPrevTopic={handlePrevTopic}
                onNextTopic={handleNextTopic}
                onSwitchToQuiz={() => launchQuizMode("recall")}
                onSwitchToFeynman={() => launchQuizMode("feynman")}
                onExplainSimpler={handleExplainSimpler}
                explainState={
                  explainState.topicId === activeTopic?.id
                    ? explainState
                    : { loading: false, text: "", error: "" }
                }
                onAskAboutFormula={(formula, num) =>
                  openTutorAndAsk(
                    `Explain formula [PLATE·F${num}] (${formula}) in ${activeTopic?.title}, including what every symbol and unit means.`
                  )
                }
                onAskExcerpt={(excerpt) =>
                  openTutorAndAsk(`In ${activeTopic?.title}, explain this passage clearly:\n"${excerpt}"`)
                }
                onUnpackExcerpt={(excerpt) =>
                  openTutorAndAsk(
                    `Break down this exact passage from ${activeTopic?.title} symbol by symbol and condition by condition:\n"${excerpt}"`
                  )
                }
                onQuizExcerpt={(excerpt) => launchQuizMode("recall", { excerpt })}
                onVerifyWorking={(working) =>
                  openTutorAndAsk(
                    `Check my working for the worked example in ${activeTopic?.title}:\n\nProblem: ${activeTopic?.eg?.q}\n\nMy attempt:\n${working}\n\nTell me specifically what is right and where any step or unit went wrong.`
                  )
                }
                onToggleLayout={() =>
                  setCalibration((prev) => ({
                    ...prev,
                    viewLayout: prev.viewLayout === "deck" ? "sheet" : "deck",
                  }))
                }
                onOpenImport={() => setImportOpen(true)}
                onOpenAddCourse={() => setCourseModalOpen(true)}
                onOpenCalibration={() => setCalibrationOpen(true)}
                onOpenCheatSheet={(c) => setCheatSheetCourse(c || activeCourse)}
              />
            )}

            <Suspense
              fallback={
                <div className="oris-plate rounded-[16px] border border-border p-8 text-center font-mono text-xs uppercase tracking-[0.08em] text-muted">
                  Loading view...
                </div>
              }
            >
              {mode === "quiz" && (
                <QuizPlate
                  key={`${activeTopic?.id || "quiz-empty"}-${quizConfig.seq}`}
                  courses={courses}
                  course={activeCourse}
                  topic={activeTopic}
                  marks={marks}
                  schedule={schedule}
                  mistakes={mistakes}
                  examDates={examDates}
                  calibration={calibration}
                  pinnedSources={pinnedSources}
                  groundingMode={groundingMode}
                  weakSpots={activeWeakSpots}
                  initialSubTab={quizConfig.tab}
                  initialExcerpt={quizConfig.excerpt}
                  sprintFilterTag={quizConfig.filterTag}
                  onBackToPlate={() => setMode("learn")}
                  onMark={handleMarkTopic}
                  onGradeTopic={handleGradeTopic}
                  onLogMistake={handleLogMistake}
                  onRecordActivity={recordActivity}
                  onOpenImport={() => setImportOpen(true)}
                />
              )}

              {mode === "syllabus" && (
                <SyllabusView
                  courses={courses}
                  activeTopicId={activeTopic?.id}
                  marks={marks}
                  onSelectTopic={(cid, tid) => navigateTo(cid, tid, "learn")}
                  onOpenImport={() => setImportOpen(true)}
                />
              )}
            </Suspense>

            {/* Desktop Keyboard HUD */}
            <div className="no-print mt-6 hidden flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted lg:flex">
              <span>J / K Next-Prev Plate</span>
              <span>·</span>
              <span>P Peek Setup</span>
              <span>·</span>
              <span>M Mastered</span>
              <span>·</span>
              <span>R Flag Review</span>
              <span>·</span>
              <span>Ctrl+I Import</span>
              <span>·</span>
              <span>Alt+P Calibrate</span>
              <span>·</span>
              <span>/ Jump</span>
            </div>
          </main>
        </div>

        {/* Right Grounded Streaming Tutor Dock */}
        <TutorDock
          course={activeCourse}
          topic={activeTopic}
          calibration={calibration}
          weakSpots={activeWeakSpots}
          connection={connection}
          messages={chatMessages}
          loading={tutorLoading}
          error={tutorError}
          pinnedSources={pinnedSources}
          groundingMode={groundingMode}
          onChangeGroundingMode={setGroundingMode}
          onSendMessage={handleSendTutorMessage}
          onStopStreaming={handleStopStreaming}
          onRetryLast={handleRetryLastTutor}
          onCompareSources={handleCompareSources}
          onClearChat={() => {
            setChatMessages([]);
            setTutorError("");
          }}
          onUpdateCalibration={(patch) =>
            setCalibration((prev) => ({ ...prev, ...patch }))
          }
          onOpenCalibration={() => setCalibrationOpen(true)}
          onOpenImport={() => setImportOpen(true)}
          onJumpFormula={handleJumpFormula}
          desktopOpen={desktopTutorOpen}
          onCloseDesktop={() => setDesktopTutorOpen(false)}
          mobileOpen={mobileTutorOpen}
          onCloseMobile={() => setMobileTutorOpen(false)}
        />
      </div>

      {/* Mobile Sticky 4-Action Workbench Bar */}
      <nav
        aria-label="Mobile quick actions"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-surface/95 px-2 py-1.5 backdrop-blur-sm xl:hidden"
      >
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium text-muted hover:text-ink"
        >
          <List size={16} />
          <span>Courses</span>
        </button>
        <button
          type="button"
          onClick={() => setMode((m) => (m === "quiz" ? "learn" : "quiz"))}
          className="flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium text-muted hover:text-ink"
        >
          {mode === "quiz" ? <BookOpen size={16} /> : <Brain size={16} />}
          <span>{mode === "quiz" ? "Plate" : "Quiz"}</span>
        </button>
        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium text-muted hover:text-ink"
        >
          <FileUp size={16} />
          <span>Import</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTutorOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold text-accent-linen"
        >
          <MessageSquare size={16} />
          <span>Tutor</span>
        </button>
      </nav>

      {/* Action / Undo Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-16 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-ink bg-ink px-4 py-2 text-xs font-medium text-bg shadow-[var(--shadow-overlay)] xl:bottom-6"
        >
          <span>{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction();
                setToast(null);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-bg/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-bg hover:bg-bg/25"
            >
              <RotateCcw size={11} />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-bg/70 hover:text-bg"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Lazy-Loaded Modals & Drawers */}
      <Suspense fallback={null}>
        {onboardingOpen && (
          <OnboardingModal
            open={onboardingOpen}
            calibration={calibration}
            learnerMeta={learnerMeta}
            onComplete={(nextCal, nextMeta) => {
              setCalibration(nextCal);
              setLearnerMeta(nextMeta);
              writeStorage(STORAGE_KEYS.onboarded, true);
              setOnboardingOpen(false);
              showToast(`Calibrated for ${COGNITIVE_PRESETS[nextCal.preset]?.label || "Oris"}.`);
            }}
            onSkip={() => {
              writeStorage(STORAGE_KEYS.onboarded, true);
              setOnboardingOpen(false);
            }}
            onOpenLegal={(tab) => setLegalTab(tab || "terms")}
          />
        )}

        {importOpen && (
          <SourceIntakeModal
            open={importOpen}
            onClose={() => setImportOpen(false)}
            onOpenLegal={(tab) => setLegalTab(tab || "privacy")}
            onPinSource={(src) => {
              setPinnedSources((prev) => [src, ...prev.slice(0, 4)]);
              setGroundingMode("hybrid");
              showToast(
                `Pinned "${src.filename}" (${src.chunks.length} section${
                  src.chunks.length === 1 ? "" : "s"
                }).`
              );
            }}
            onAddCompiledCourse={addCourse}
          />
        )}

        {calibrationOpen && (
          <CalibrationModal
            open={calibrationOpen}
            calibration={calibration}
            learnerMeta={learnerMeta}
            onChangeCalibration={setCalibration}
            onChangeLearnerMeta={setLearnerMeta}
            onExportBackup={handleExportBackup}
            onImportBackupFile={handleImportBackupFile}
            onReopenOnboarding={() => {
              setCalibrationOpen(false);
              setOnboardingOpen(true);
            }}
            onOpenLegal={(tab) => setLegalTab(tab || "terms")}
            onResetAllData={handleResetAllData}
            onClose={() => setCalibrationOpen(false)}
          />
        )}

        {plateEditorOpen && activeTopic && (
          <PlateEditorModal
            key={activeTopic.id}
            open={plateEditorOpen}
            topic={activeTopic}
            hasOverride={Boolean(plateOverrides[activeTopic.id])}
            onSave={handleSavePlateEdit}
            onRevertOverride={() => {
              setPlateOverrides((prev) => {
                const next = { ...prev };
                delete next[activeTopic.id];
                return next;
              });
              showToast("Reverted plate to original curriculum.");
            }}
            onClose={() => setPlateEditorOpen(false)}
          />
        )}

        {paletteOpen && (
          <CommandPalette
            open={paletteOpen}
            courses={courses}
            marks={marks}
            onClose={() => setPaletteOpen(false)}
            onSelectTopic={(cid, tid) => navigateTo(cid, tid, "learn")}
            onOpenImport={() => setImportOpen(true)}
            onOpenCalibration={() => setCalibrationOpen(true)}
            onOpenAnalytics={() => setAnalyticsOpen(true)}
            onLaunchSprint={() => launchQuizMode("sprint")}
            onOpenCheatSheet={activeCourse ? () => setCheatSheetCourse(activeCourse) : null}
            onOpenCloudSync={() => setCloudSyncOpen(true)}
            onDrillFlagged={() => {
              setDrillMode("flagged");
              setMode("learn");
            }}
          />
        )}

        {courseModalOpen && (
          <CourseModal
            open={courseModalOpen}
            onClose={() => setCourseModalOpen(false)}
            onCreateCourse={addCourse}
          />
        )}

        {cloudSyncOpen && (
          <CloudSyncModal
            open={cloudSyncOpen}
            syncCreds={syncCreds}
            syncStatus={syncStatus}
            syncError={syncError}
            onEnableSync={handleEnableCloudSync}
            onConnectSyncCode={handleConnectCloudSync}
            onPushNow={handlePushCloudNow}
            onPullNow={handlePullCloudNow}
            onDisconnect={() => {
              setSyncCreds(null);
              setSyncStatus("idle");
              setSyncError("");
              setCloudSyncOpen(false);
              showToast("Disconnected from Neon Cloud Sync (local data kept).");
            }}
            onDeleteCloudWorkspace={handleDeleteCloudWorkspace}
            onOpenLegal={(tab) => setLegalTab(tab || "privacy")}
            onClose={() => setCloudSyncOpen(false)}
          />
        )}

        {analyticsOpen && (
          <AnalyticsDrawer
            open={analyticsOpen}
            courses={courses}
            marks={marks}
            schedule={schedule}
            mistakes={mistakes}
            examDates={examDates}
            activityLog={activityLog}
            onLaunchSprint={(tag) => {
              setAnalyticsOpen(false);
              launchQuizMode("sprint", { filterTag: tag || null });
            }}
            onSelectCourse={(cid) => {
              setAnalyticsOpen(false);
              handleSelectCourse(cid);
            }}
            onClose={() => setAnalyticsOpen(false)}
          />
        )}

        {cheatSheetCourse && (
          <FormulaCheatSheet
            open={Boolean(cheatSheetCourse)}
            course={cheatSheetCourse}
            mistakes={mistakes}
            examDate={examDates[cheatSheetCourse.id]}
            learnerMeta={learnerMeta}
            onClose={() => setCheatSheetCourse(null)}
          />
        )}

        {legalTab && (
          <LegalModal
            key={legalTab}
            open={Boolean(legalTab)}
            initialTab={legalTab}
            onClose={() => setLegalTab(null)}
          />
        )}
      </Suspense>
    </div>
  );
}
