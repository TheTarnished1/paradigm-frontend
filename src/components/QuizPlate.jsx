"use client";

import { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  RotateCcw,
  Check,
  AlertCircle,
  ArrowLeft,
  FileText,
} from "lucide-react";
import { RegistrationTicks } from "./BrandMark";
import { COGNITIVE_PRESETS } from "../lib/presets";
import { sendTutorRequest } from "../lib/api";
import { retrieveTopChunks } from "../lib/retriever";

export function QuizPlate({
  course,
  topic,
  calibration,
  pinnedSources,
  groundingMode,
  onBackToPlate,
  onMark,
}) {
  const [stage, setStage] = useState("idle"); // "idle" | "loading" | "ready" | "checking" | "done" | "error"
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const abortRef = useRef(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  if (!course || !topic) return null;

  const preset = COGNITIVE_PRESETS[calibration.preset] || COGNITIVE_PRESETS.deep_academic;
  const allChunks = pinnedSources.flatMap((s) => s.chunks || []);
  const activeGrounding =
    allChunks.length > 0 && groundingMode !== "syllabus"
      ? retrieveTopChunks(`${topic.title} ${topic.concept}`, allChunks, 4)
      : [];

  const profilePayload = {
    preset: calibration.preset,
    density: calibration.density,
    custom_note: calibration.customNote || "",
  };

  const courseContext = `Course: ${course.name} (${course.sub}). Topic: ${topic.title}. Concept: ${topic.concept}. Key formulas: ${topic.formulas.join("; ")}.`;

  const generateQuestion = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStage("loading");
    setErrorMsg("");
    setFeedback("");
    setAnswer("");

    try {
      const res = await sendTutorRequest(
        {
          task: "quiz_generate",
          message: `Generate one exam-style active recall question for ${course.name}: ${topic.title}. Include concrete numbers or a code trace where appropriate.`,
          history: [],
          context: courseContext,
          profile: profilePayload,
          groundingMode: activeGrounding.length > 0 ? groundingMode : "syllabus",
          groundingChunks: activeGrounding,
        },
        controller.signal
      );
      setQuestion(res.reply);
      setStage("ready");
    } catch (err) {
      if (err.name === "AbortError") return;
      setErrorMsg(err.message || "Could not generate a question.");
      setStage("error");
    }
  };

  const checkAnswer = async () => {
    if (!answer.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStage("checking");
    setErrorMsg("");

    try {
      const res = await sendTutorRequest(
        {
          task: "quiz_evaluate",
          message: `Question:\n${question}\n\nStudent Working:\n${answer}\n\nReference worked pattern:\n${topic.eg?.a || ""}`,
          history: [],
          context: courseContext,
          profile: profilePayload,
          groundingMode: activeGrounding.length > 0 ? groundingMode : "syllabus",
          groundingChunks: activeGrounding,
        },
        controller.signal
      );
      setFeedback(res.reply);
      setStage("done");
    } catch (err) {
      if (err.name === "AbortError") return;
      setErrorMsg(err.message || "Could not evaluate your answer.");
      setStage("ready");
    }
  };

  return (
    <article
      aria-label={`Active recall quiz for ${topic.title}`}
      className="oris-plate relative rounded-[16px] border border-border"
    >
      <RegistrationTicks />

      <header className="border-b border-border px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <span className="font-semibold text-accent">ACTIVE RECALL · {course.name}</span>
          <span>MODE: {preset.shortTag}</span>
        </div>
        <h1
          className="m-0 font-bold tracking-[-0.025em] text-ink"
          style={{ fontSize: "clamp(1.35rem, 2.3vw, 1.9rem)", lineHeight: 1.14 }}
        >
          {topic.title}
        </h1>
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
        <p className="oris-reading-prose m-0 text-sm text-muted">
          Active recall builds stronger retention than re-reading. Attempt the setup even if you
          are unsure — Oris grades your steps using your active{" "}
          <strong className="font-semibold text-ink">{preset.label}</strong> profile.
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[10px] border border-accent-rule bg-surface-subtle p-3.5 text-xs text-accent-linen"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <div className="font-semibold">Tutor connection issue</div>
              <div className="mt-0.5">{errorMsg}</div>
            </div>
          </div>
        )}

        {(stage === "idle" || stage === "error") && (
          <button
            type="button"
            onClick={generateQuestion}
            className="inline-flex items-center gap-2 rounded-[10px] bg-ink px-5 py-3 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
          >
            <Sparkles size={15} />
            <span>Generate Exam Question</span>
          </button>
        )}

        {stage === "loading" && (
          <div className="rounded-[12px] border border-border bg-surface-subtle px-4 py-8 text-center">
            <div className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
              Drafting calibrated question for {topic.title}...
            </div>
          </div>
        )}

        {["ready", "checking", "done"].includes(stage) && (
          <div className="space-y-4">
            <div className="rounded-[12px] border border-accent-rule/60 bg-surface-subtle p-4">
              <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                Question Prompt
              </div>
              <div className="oris-reading-prose whitespace-pre-wrap text-ink">{question}</div>
            </div>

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
                rows={5}
                placeholder="Write formulas, substitutions, units, or code trace..."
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
                  <span>Evaluate My Working</span>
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

            {stage === "checking" && (
              <div className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
                Checking equations, units, and reasoning...
              </div>
            )}

            {stage === "done" && feedback && (
              <div className="space-y-4">
                <div className="rounded-[12px] border border-ink/20 bg-surface-subtle p-4">
                  <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink">
                    Tutor Diagnostic ({preset.shortTag})
                  </div>
                  <div className="oris-reading-prose whitespace-pre-wrap text-ink">{feedback}</div>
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
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
