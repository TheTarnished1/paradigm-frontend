"use client";

import { useState, useEffect, useRef, lazy, Suspense } from "react";
import {
  Sparkles,
  RotateCcw,
  Check,
  AlertCircle,
  ArrowLeft,
  FileText,
  Clock,
  Lock,
  Play,
  Flag,
  FileUp,
  Mic,
  Zap,
} from "lucide-react";
import { RegistrationTicks } from "./BrandMark";
import { RichAcademicText } from "./RichAcademicText";
import { COGNITIVE_PRESETS } from "../lib/presets";
import { streamTutorRequest } from "../lib/api";
import { namespaceSourceChunks, retrieveTopChunks } from "../lib/retriever";
import { MISTAKE_TAGS } from "../lib/retention";

const FeynmanPlate = lazy(() =>
  import("./FeynmanPlate").then((m) => ({ default: m.FeynmanPlate }))
);
const FlashSprintPlate = lazy(() =>
  import("./FlashSprintPlate").then((m) => ({ default: m.FlashSprintPlate }))
);

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizPlate({
  courses,
  course,
  topic,
  marks,
  schedule,
  mistakes,
  examDates,
  calibration,
  pinnedSources,
  groundingMode,
  weakSpots,
  initialSubTab = "recall",
  initialExcerpt = "",
  sprintFilterTag = null,
  onBackToPlate,
  onMark,
  onGradeTopic,
  onLogMistake,
  onRecordActivity,
  onOpenImport,
}) {
  const [quizTab, setQuizTab] = useState(initialSubTab); // "recall" | "exam" | "feynman" | "sprint"
  const [stage, setStage] = useState("idle"); // "idle" | "loading" | "ready" | "checking" | "done" | "error"
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loggedTag, setLoggedTag] = useState("");

  // Timed Exam Simulator state
  const [durationMins, setDurationMins] = useState(10);
  const [closedBook, setClosedBook] = useState(true);
  const [customPastQ, setCustomPastQ] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const abortRef = useRef(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  if (!course || !topic) {
    return (
      <article className="oris-plate relative rounded-[16px] border border-border px-6 py-8 sm:px-8">
        <RegistrationTicks />
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
          ACTIVE RECALL, FEYNMAN &amp; TIMED EXAM
        </div>
        <h1
          className="mt-2 mb-2 font-bold tracking-[-0.025em] text-ink"
          style={{ fontSize: "clamp(1.35rem, 2.3vw, 1.9rem)", lineHeight: 1.14 }}
        >
          No study plates to drill yet.
        </h1>
        <p className="oris-reading-prose m-0 text-sm text-muted">
          Import your lecture notes or create a course first, then drill individual plates, run
          Feynman teach-back checks, 5-minute sprints, or timed 6-mark past-question exams.
        </p>
        <button
          type="button"
          onClick={onOpenImport}
          className="mt-5 inline-flex items-center gap-2 rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-bg hover:opacity-90"
        >
          <FileUp size={14} />
          <span>Import Lecture Notes</span>
        </button>
      </article>
    );
  }

  const preset = COGNITIVE_PRESETS[calibration.preset] || COGNITIVE_PRESETS.deep_academic;
  const allChunks = namespaceSourceChunks(pinnedSources);
  const activeGrounding =
    allChunks.length > 0 && groundingMode !== "syllabus"
      ? retrieveTopChunks(`${topic.title} ${topic.concept}`, allChunks, 4)
      : [];

  const profilePayload = {
    preset: calibration.preset,
    density: calibration.density,
    stance: calibration.stance || "direct",
    tone: calibration.tone || "natural",
    voice_style: String(calibration.voiceStyle || "").trim().slice(0, 400),
    exam_format: calibration.examFormat || "theory",
    analogy_domain: calibration.analogyDomain || "none",
    custom_note: calibration.customNote || "",
  };

  const courseContext = `Course: ${course.name} (${course.sub}). Topic: ${topic.title}. Concept: ${topic.concept}. Key formulas: ${topic.formulas.join("; ")}.`;

  const generateQuestion = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStage("loading");
    setErrorMsg("");
    setQuestion("");
    setFeedback("");
    setAnswer("");
    setLoggedTag("");

    try {
      const focusFocus = initialExcerpt
        ? ` Focus specifically on this highlighted passage: "${initialExcerpt.slice(0, 260)}".`
        : "";
      const promptText =
        quizTab === "exam"
          ? `Generate ONE rigorous university examination question (worth 6 marks) for ${course.name}: ${topic.title}.${focusFocus} Include concrete numerical values or code trace and require step-by-step method + units. Output only the question.`
          : `Generate one exam-style active recall question for ${course.name}: ${topic.title}.${focusFocus} Include concrete numbers or a code trace where appropriate.`;

      const res = await streamTutorRequest(
        {
          task: "quiz_generate",
          message: promptText,
          history: [],
          context: courseContext,
          profile: profilePayload,
          groundingMode: activeGrounding.length > 0 ? groundingMode : "syllabus",
          groundingChunks: activeGrounding,
          weakSpots,
        },
        {
          onToken: (_tok, full) => setQuestion(full),
        },
        controller.signal
      );
      setQuestion(res.reply);
      setStage("ready");
      if (quizTab === "exam") {
        setSecondsLeft(durationMins * 60);
        setTimerRunning(true);
      }
    } catch (err) {
      if (err.name === "AbortError") return;
      setErrorMsg(err.message || "Could not generate a question.");
      setStage("error");
    }
  };

  const startCustomPastQuestion = () => {
    if (customPastQ.trim().length < 15) {
      setErrorMsg("Paste a complete past question (at least 15 characters) first.");
      return;
    }
    setErrorMsg("");
    setQuestion(customPastQ.trim());
    setAnswer("");
    setFeedback("");
    setLoggedTag("");
    setStage("ready");
    setSecondsLeft(durationMins * 60);
    setTimerRunning(true);
  };

  const checkAnswer = async () => {
    if (!answer.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setTimerRunning(false);
    setStage("checking");
    setErrorMsg("");
    setFeedback("");

    try {
      const res = await streamTutorRequest(
        {
          task: quizTab === "exam" ? "exam_grade" : "quiz_evaluate",
          message: `Question:\n${question}\n\nStudent Working:\n${answer}\n\nReference worked pattern:\n${topic.eg?.a || ""}`,
          history: [],
          context: courseContext,
          profile: profilePayload,
          groundingMode: activeGrounding.length > 0 ? groundingMode : "syllabus",
          groundingChunks: activeGrounding,
          weakSpots,
        },
        {
          onToken: (_tok, full) => setFeedback(full),
        },
        controller.signal
      );
      setFeedback(res.reply);
      setStage("done");
      onRecordActivity?.("review", 2);
    } catch (err) {
      if (err.name === "AbortError") return;
      setErrorMsg(err.message || "Could not evaluate your answer.");
      setStage("ready");
    }
  };

  const switchTab = (next) => {
    abortRef.current?.abort();
    setQuizTab(next);
    setStage("idle");
    setQuestion("");
    setAnswer("");
    setFeedback("");
    setErrorMsg("");
    setTimerRunning(false);
    setLoggedTag("");
  };

  const subTabs = [
    { id: "recall", label: "Plate Recall", icon: Sparkles },
    { id: "exam", label: "Timed Exam", icon: Clock },
    { id: "feynman", label: "Feynman Teach-Back", icon: Mic },
    { id: "sprint", label: "5-Min Sprint", icon: Zap },
  ];

  // Sub-tabs with their own dedicated studio surfaces
  if (quizTab === "feynman" || quizTab === "sprint") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {subTabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  quizTab === t.id
                    ? "border-ink bg-ink text-bg"
                    : "border-border bg-surface text-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                <Icon size={12} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <Suspense
          fallback={
            <div className="oris-plate rounded-[16px] border border-border p-8 text-center font-mono text-xs uppercase tracking-[0.08em] text-muted">
              Loading drill module...
            </div>
          }
        >
          {quizTab === "feynman" ? (
            <FeynmanPlate
              key={topic.id}
              course={course}
              topic={topic}
              calibration={calibration}
              pinnedSources={pinnedSources}
              groundingMode={groundingMode}
              weakSpots={weakSpots}
              onLogMistake={onLogMistake}
              onMark={onMark}
              onRecordActivity={onRecordActivity}
              onBackToPlate={onBackToPlate}
            />
          ) : (
            <FlashSprintPlate
              courses={courses}
              activeCourse={course}
              marks={marks}
              schedule={schedule}
              mistakes={mistakes}
              examDates={examDates}
              initialFilterTag={sprintFilterTag}
              onGradeTopic={onGradeTopic}
              onLogMistake={onLogMistake}
              onRecordActivity={onRecordActivity}
              onExit={onBackToPlate}
            />
          )}
        </Suspense>
      </div>
    );
  }

  return (
    <article
      aria-label={`Active recall quiz for ${topic.title}`}
      className="oris-plate relative rounded-[16px] border border-border"
    >
      <RegistrationTicks />

      <header className="border-b border-border px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <span className="font-semibold text-accent">
            {quizTab === "exam" ? "TIMED EXAM DRILL" : "ACTIVE RECALL"} · {course.name}
          </span>
          <div className="flex items-center gap-2">
            {quizTab === "exam" && stage === "ready" && (
              <span
                className={`tabular inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[10.5px] font-semibold ${
                  secondsLeft <= 60
                    ? "border-accent bg-accent text-surface"
                    : "border-ink bg-ink text-bg"
                }`}
              >
                <Clock size={11} />
                {formatTimer(secondsLeft)}
              </span>
            )}
            <span>MODE: {preset.shortTag}</span>
          </div>
        </div>

        <h1
          className="m-0 font-bold tracking-[-0.025em] text-ink"
          style={{ fontSize: "clamp(1.35rem, 2.3vw, 1.9rem)", lineHeight: 1.14 }}
        >
          {topic.title}
        </h1>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          {subTabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => switchTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  quizTab === t.id
                    ? "border-ink bg-ink text-bg"
                    : "border-border bg-surface-subtle text-muted hover:text-ink"
                }`}
              >
                <Icon size={12} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {activeGrounding.length > 0 && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-[6px] border border-accent-rule/60 bg-surface-subtle px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-accent-linen">
            <FileText size={11} />
            <span>
              Grounded in {pinnedSources.length} pinned note source
              {pinnedSources.length > 1 ? "s" : ""} ({groundingMode.replace("_", " ")})
            </span>
          </div>
        )}
      </header>

      <div className="space-y-5 px-5 py-6 sm:px-7">
        {initialExcerpt && stage === "idle" && (
          <div className="rounded-[10px] border border-accent-rule/60 bg-surface-subtle px-3.5 py-2.5 text-xs text-ink">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
              Focused Excerpt:
            </span>{" "}
            &ldquo;{initialExcerpt.slice(0, 180)}&rdquo;
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[10px] border border-accent-rule bg-surface-subtle p-3.5 text-xs text-accent-linen"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <div className="font-semibold">Notice</div>
              <div className="mt-0.5">{errorMsg}</div>
            </div>
          </div>
        )}

        {(stage === "idle" || stage === "error") && quizTab === "recall" && (
          <div className="space-y-4">
            <p className="oris-reading-prose m-0 text-sm text-muted">
              Active recall builds stronger retention than re-reading. Attempt the setup even if you
              are unsure — Oris grades your steps using your{" "}
              <strong className="font-semibold text-ink">{preset.label}</strong> profile.
            </p>
            <button
              type="button"
              onClick={generateQuestion}
              className="inline-flex items-center gap-2 rounded-[10px] bg-ink px-5 py-3 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
            >
              <Sparkles size={15} />
              <span>Generate Exam Question</span>
            </button>
          </div>
        )}

        {(stage === "idle" || stage === "error") && quizTab === "exam" && (
          <div className="space-y-4">
            <p className="oris-reading-prose m-0 text-sm text-muted">
              Simulate exam pressure with a live timer, closed-book lock, and strict university
              marking-scheme scoring (<strong className="font-mono text-xs text-ink">Method /3 · Working /2 · Units /1</strong>).
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Timer:
                </span>
                {[5, 10, 20, 30].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMins(mins)}
                    className={`tabular rounded-[7px] border px-2.5 py-1 font-mono text-xs font-medium ${
                      durationMins === mins
                        ? "border-ink bg-ink text-bg"
                        : "border-border bg-surface text-ink hover:border-border-strong"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={closedBook}
                  onChange={(e) => setClosedBook(e.target.checked)}
                  className="accent-[#18181B]"
                />
                <Lock size={11} className="text-accent" />
                <span>Closed-Book Lock</span>
              </label>
            </div>

            <div className="space-y-3 rounded-[12px] border border-border bg-surface-subtle p-4">
              <label
                htmlFor="oris-past-question"
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted"
              >
                Option A — Paste a Past Question Paper Problem
              </label>
              <textarea
                id="oris-past-question"
                rows={3}
                value={customPastQ}
                onChange={(e) => setCustomPastQ(e.target.value)}
                placeholder="Paste a real past question from your department..."
                className="w-full resize-y rounded-[9px] border border-border bg-surface p-3 text-xs text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={startCustomPastQuestion}
                  className="inline-flex items-center gap-1.5 rounded-[9px] border border-ink bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-bg"
                >
                  <Play size={13} />
                  <span>Start Timed Past Question</span>
                </button>
                <span className="font-mono text-[10px] uppercase text-muted">or</span>
                <button
                  type="button"
                  onClick={generateQuestion}
                  className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-4 py-2 text-xs font-semibold text-bg hover:opacity-90"
                >
                  <Sparkles size={13} />
                  <span>Generate 6-Mark Exam Problem</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {stage === "loading" && !question && (
          <div className="rounded-[12px] border border-border bg-surface-subtle px-4 py-8 text-center">
            <div className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
              Drafting calibrated question for {topic.title}...
            </div>
          </div>
        )}

        {(["ready", "checking", "done"].includes(stage) || (stage === "loading" && question)) && (
          <div className="space-y-4">
            <div className="rounded-[12px] border border-accent-rule/60 bg-surface-subtle p-4">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                  {quizTab === "exam" ? "Examination Prompt (6 Marks)" : "Question Prompt"}
                </span>
                {quizTab === "exam" && closedBook && stage === "ready" && (
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-muted">
                    <Lock size={10} /> Closed-Book Active
                  </span>
                )}
              </div>
              <RichAcademicText text={question} className="oris-reading-prose text-ink" />
            </div>

            {quizTab === "exam" && !closedBook && stage === "ready" && (
              <div className="rounded-[10px] border border-border bg-surface-subtle p-3">
                <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  Open-Book Formula Reference
                </div>
                <div className="space-y-1 font-mono text-xs text-ink">
                  {topic.formulas.slice(0, 4).map((f, idx) => (
                    <div key={idx}>{f}</div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="oris-quiz-answer"
                className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.08em] text-muted"
              >
                Your Step-by-Step Working
              </label>
              <textarea
                id="oris-quiz-answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                disabled={stage !== "ready"}
                rows={6}
                placeholder="State formula, show substitutions, track signs, and include final SI units..."
                className="w-full resize-y rounded-[12px] border border-border bg-surface p-3.5 font-mono text-[13.5px] leading-relaxed text-ink placeholder:text-muted/65 focus:border-ink focus:outline-none disabled:bg-surface-subtle"
              />
            </div>

            {stage === "ready" && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={checkAnswer}
                  disabled={!answer.trim()}
                  className="inline-flex items-center gap-2 rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Check size={14} />
                  <span>
                    {quizTab === "exam" ? "Submit for Marking Scheme" : "Evaluate My Working"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={generateQuestion}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 py-2.5 text-xs font-medium text-ink transition-colors hover:border-ink"
                >
                  <RotateCcw size={13} />
                  <span>New Question</span>
                </button>
              </div>
            )}

            {stage === "checking" && !feedback && (
              <div className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
                {quizTab === "exam"
                  ? "Grading against method, substitution, and units rubric..."
                  : "Checking equations, units, and reasoning..."}
              </div>
            )}

            {(stage === "done" || (stage === "checking" && feedback)) && (
              <div className="space-y-4">
                <div className="rounded-[12px] border border-ink/20 bg-surface-subtle p-4">
                  <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                    {quizTab === "exam"
                      ? "Marking Scheme Breakdown"
                      : `Tutor Diagnostic (${preset.shortTag})`}
                  </div>
                  <RichAcademicText text={feedback} className="oris-reading-prose text-ink" />
                </div>

                {stage === "done" && (
                  <>
                    <div className="rounded-[10px] border border-border bg-surface p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                          <Flag size={11} className="text-accent" />
                          <span>Missed marks? Log to Mistake Ledger (trains Tutor)</span>
                        </span>
                        {loggedTag && (
                          <span className="font-mono text-[10px] font-semibold text-accent-linen">
                            Logged: {loggedTag}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {MISTAKE_TAGS.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => {
                              onLogMistake?.(tag, question.slice(0, 120));
                              setLoggedTag(tag);
                            }}
                            className={`rounded-[7px] border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              loggedTag === tag
                                ? "border-accent bg-accent text-surface"
                                : "border-border bg-surface-subtle text-ink hover:border-ink"
                            }`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={generateQuestion}
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
                      >
                        <RotateCcw size={13} />
                        <span>Next Question</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMark("got")}
                        className="inline-flex items-center gap-1.5 rounded-[10px] border border-ink bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors hover:bg-ink hover:text-bg"
                      >
                        <Check size={13} />
                        <span>Mark Plate Mastered</span>
                      </button>
                      <button
                        type="button"
                        onClick={onBackToPlate}
                        className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 py-2.5 text-xs font-medium text-muted transition-colors hover:border-ink hover:text-ink"
                      >
                        <ArrowLeft size={13} />
                        <span>Back to Study Plate</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
