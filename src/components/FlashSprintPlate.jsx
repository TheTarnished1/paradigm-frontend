"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Zap,
  RotateCw,
  Check,
  AlertCircle,
  Flag,
  ArrowLeft,
  Eye,
  RotateCcw,
  Clock,
} from "lucide-react";
import { RegistrationTicks } from "./BrandMark";
import { RichAcademicText } from "./RichAcademicText";
import { buildSprintDeck } from "../lib/sprintEngine";
import { MISTAKE_TAGS } from "../lib/retention";

const SPRINT_DURATION_SECONDS = 300;

const KIND_LABELS = {
  formula: "FORMULA RECALL",
  trap: "EXAM TRAP CHECK",
  proof: "PROOF SETUP",
  concept: "CONCEPT CHECK",
};

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function FlashSprintPlate({
  courses,
  activeCourse,
  marks,
  schedule,
  mistakes,
  examDates,
  initialFilterTag = null,
  onGradeTopic,
  onLogMistake,
  onRecordActivity,
  onExit,
}) {
  const [filterTag, setFilterTag] = useState(initialFilterTag);
  const [deck, setDeck] = useState(() =>
    buildSprintDeck({
      courses,
      activeCourseId: activeCourse?.id || null,
      marks,
      schedule,
      mistakes,
      examDates,
      filterTag: initialFilterTag,
      maxCards: 15,
    })
  );
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [results, setResults] = useState([]);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [loggedCardTags, setLoggedCardTags] = useState({});

  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [targetEnd, setTargetEnd] = useState(
    () => Date.now() + SPRINT_DURATION_SECONDS * 1000
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [finished, setFinished] = useState(false);

  // Wall-clock 5-minute countdown (250ms tick keeps display crisp across tab throttling)
  useEffect(() => {
    if (finished || deck.length === 0) return;
    const id = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now >= targetEnd) {
        setFinished(true);
      }
    }, 250);
    return () => clearInterval(id);
  }, [finished, targetEnd, deck.length]);

  const currentCard = !finished && cardIndex < deck.length ? deck[cardIndex] : null;

  const gradeCurrentCard = useCallback(
    (grade) => {
      if (!currentCard || finished) return;

      const level = grade === "crisp" ? "got" : "review";
      onGradeTopic?.(currentCard.topicId, level);
      onRecordActivity?.("sprint");

      setResults((prev) => [
        ...prev,
        {
          card: currentCard,
          grade,
        },
      ]);

      setStreak((prevStreak) => {
        const nextStreak =
          grade === "crisp" ? prevStreak + 1 : grade === "shaky" ? prevStreak : 0;
        setBestStreak((prevBest) => Math.max(prevBest, nextStreak));
        return nextStreak;
      });

      if (cardIndex + 1 >= deck.length) {
        setNowMs(Date.now());
        setFinished(true);
      } else {
        setCardIndex((idx) => idx + 1);
        setFlipped(false);
        setShowHint(false);
      }
    },
    [currentCard, finished, onGradeTopic, onRecordActivity, cardIndex, deck.length]
  );

  // Keyboard shortcuts: Space to flip, 1/2/3 for rapid grading
  useEffect(() => {
    if (finished || !currentCard) return;

    const onKeyDown = (e) => {
      if (document.querySelector('[role="dialog"]')) return;
      const tag = (e.target?.tagName || "").toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        e.target?.isContentEditable
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "Space" || e.key === " ") {
        if (tag === "button" || tag === "a") return;
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key === "1") {
        e.preventDefault();
        gradeCurrentCard("missed");
      } else if (e.key === "2") {
        e.preventDefault();
        gradeCurrentCard("shaky");
      } else if (e.key === "3") {
        e.preventDefault();
        gradeCurrentCard("crisp");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finished, currentCard, gradeCurrentCard]);

  const restartSprint = (nextTag = filterTag, customCards = null) => {
    const nextDeck =
      customCards ||
      buildSprintDeck({
        courses,
        activeCourseId: activeCourse?.id || null,
        marks,
        schedule,
        mistakes,
        examDates,
        filterTag: nextTag,
        maxCards: 15,
      });
    const now = Date.now();
    setFilterTag(nextTag);
    setDeck(nextDeck);
    setCardIndex(0);
    setFlipped(false);
    setShowHint(false);
    setResults([]);
    setStreak(0);
    setBestStreak(0);
    setLoggedCardTags({});
    setStartedAt(now);
    setTargetEnd(now + SPRINT_DURATION_SECONDS * 1000);
    setNowMs(now);
    setFinished(false);
  };

  const handleLogSummaryMistake = (card, tag) => {
    if (!card || !tag) return;
    onLogMistake?.(
      tag,
      `Flash Sprint (${KIND_LABELS[card.kind] || card.kind}): ${card.topicTitle}`
    );
    setLoggedCardTags((prev) => ({ ...prev, [card.id]: tag }));
  };

  // Telemetry derivations
  const remainingSeconds = Math.max(0, Math.ceil((targetEnd - nowMs) / 1000));
  const elapsedSeconds = Math.max(
    1,
    Math.min(SPRINT_DURATION_SECONDS, Math.round((nowMs - startedAt) / 1000))
  );
  const elapsedMinutes = Math.max(1 / 60, elapsedSeconds / 60);
  const gradedCount = results.length;
  const crispCount = results.filter((r) => r.grade === "crisp").length;
  const shakyCount = results.filter((r) => r.grade === "shaky").length;
  const missedOrShaky = results.filter((r) => r.grade !== "crisp");

  const accuracyPct =
    gradedCount > 0
      ? Math.round(((crispCount + shakyCount * 0.5) / gradedCount) * 100)
      : 100;
  const cardsPerMin =
    gradedCount > 0 ? (gradedCount / elapsedMinutes).toFixed(1) : "0.0";
  const streakStr = String(streak).padStart(2, "0");
  const accStr = gradedCount > 0 ? `${accuracyPct}%` : "--%";

  if (deck.length === 0) {
    return (
      <article className="oris-plate relative rounded-[16px] border border-border px-6 py-8 sm:px-8">
        <RegistrationTicks />
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
          FLASH SPRINT · 05:00 DRILL
        </div>
        <h1
          className="mt-2 mb-2 font-bold tracking-[-0.025em] text-ink"
          style={{ fontSize: "clamp(1.35rem, 2.3vw, 1.9rem)", lineHeight: 1.14 }}
        >
          No cards available for sprint yet.
        </h1>
        <p className="oris-reading-prose m-0 text-sm text-muted">
          Add a course or import lecture notes first so Oris can compile offline formula, exam
          trap, and proof-setup cards.
        </p>
        {onExit && (
          <button
            type="button"
            onClick={onExit}
            className="mt-5 inline-flex items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
          >
            <ArrowLeft size={14} />
            <span>Back to Study Plate</span>
          </button>
        )}
      </article>
    );
  }

  return (
    <article
      aria-label="5-minute Flash Sprint active recall session"
      className="oris-plate relative rounded-[16px] border border-border"
    >
      <RegistrationTicks />

      {/* Live Mono Telemetry Header */}
      <header className="border-b border-border px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
            <Zap size={13} />
            <span>FLASH SPRINT · OFFLINE DECK</span>
          </div>

          <div
            className={`tabular inline-flex items-center gap-1.5 rounded-[7px] border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] ${
              remainingSeconds <= 45 && !finished
                ? "border-accent bg-accent text-surface"
                : "border-ink bg-ink text-bg"
            }`}
          >
            <Clock size={11} />
            <span>
              {formatClock(remainingSeconds)} LEFT · {accStr} ACC · {cardsPerMin}/MIN · STREAK{" "}
              {streakStr}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1
            className="m-0 font-bold tracking-[-0.025em] text-ink"
            style={{ fontSize: "clamp(1.3rem, 2.2vw, 1.8rem)", lineHeight: 1.15 }}
          >
            {finished
              ? "Sprint Summary"
              : `${currentCard.courseName} · ${currentCard.topicTitle}`}
          </h1>

          <div className="flex items-center gap-2">
            {!finished && (
              <button
                type="button"
                onClick={() => {
                  setNowMs(Date.now());
                  setFinished(true);
                }}
                className="rounded-[8px] border border-border bg-surface-subtle px-2.5 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted transition-colors hover:border-ink hover:text-ink"
              >
                End Sprint
              </button>
            )}
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1 rounded-[8px] border border-border bg-surface px-2.5 py-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted transition-colors hover:border-ink hover:text-ink"
              >
                <ArrowLeft size={12} />
                <span>Exit</span>
              </button>
            )}
          </div>
        </div>

        {/* Weak-Spot Filter Strip */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => restartSprint(null)}
            className={`rounded-[7px] border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors ${
              !filterTag
                ? "border-ink bg-ink text-bg"
                : "border-border bg-surface-subtle text-muted hover:text-ink"
            }`}
          >
            All Priority
          </button>
          {MISTAKE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => restartSprint(tag)}
              className={`rounded-[7px] border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                filterTag === tag
                  ? "border-accent bg-accent text-surface"
                  : "border-border bg-surface-subtle text-muted hover:border-border-strong hover:text-ink"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </header>

      {/* Active Card Stage */}
      {!finished && currentCard && (
        <div className="space-y-5 px-5 py-6 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-[6px] border border-accent-rule/70 bg-surface-subtle px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent-linen">
              {KIND_LABELS[currentCard.kind] || "RECALL CARD"}
            </span>
            <span className="tabular font-mono text-[11px] font-semibold text-muted">
              CARD {String(cardIndex + 1).padStart(2, "0")} OF{" "}
              {String(deck.length).padStart(2, "0")}
            </span>
          </div>

          {/* Prompt Surface */}
          <div className="rounded-[14px] border border-border bg-surface-subtle p-5">
            <RichAcademicText
              text={currentCard.prompt}
              className="oris-reading-prose text-[15px] text-ink"
            />

            {currentCard.hint && !flipped && (
              <div className="mt-4 border-t border-border pt-3">
                {!showHint ? (
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-accent-linen transition-colors hover:text-ink"
                  >
                    <Eye size={12} />
                    <span>Show Cue</span>
                  </button>
                ) : (
                  <div className="font-mono text-xs text-muted">
                    <span className="font-semibold text-accent">Cue: </span>
                    {currentCard.hint}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Flip Control or Revealed Answer */}
          {!flipped ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="inline-flex items-center gap-2 rounded-[10px] bg-ink px-5 py-2.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
              >
                <RotateCw size={14} />
                <span>Flip Card</span>
                <kbd className="hidden rounded bg-bg/15 px-1.5 py-0.5 font-mono text-[10px] text-bg/90 sm:inline">
                  Space
                </kbd>
              </button>
              <span className="font-mono text-[10.5px] text-muted">
                Shortcuts: Space Flip · 1 Missed · 2 Shaky · 3 Crisp
              </span>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-[14px] border border-accent-rule bg-surface p-5">
                <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
                    Canonical Answer
                  </span>
                  <button
                    type="button"
                    onClick={() => setFlipped(false)}
                    className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted transition-colors hover:text-ink"
                  >
                    Hide
                  </button>
                </div>
                <RichAcademicText
                  text={currentCard.answer}
                  className="oris-reading-prose text-sm text-ink"
                />
              </div>

              {/* Rapid 1 / 2 / 3 Grading Bar */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => gradeCurrentCard("missed")}
                  className="inline-flex items-center justify-between rounded-[10px] border border-accent-rule bg-surface px-4 py-2.5 text-xs font-semibold text-accent-linen transition-colors hover:bg-accent/10"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <AlertCircle size={13} />
                    <span>Missed</span>
                  </span>
                  <kbd className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted">
                    1
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={() => gradeCurrentCard("shaky")}
                  className="inline-flex items-center justify-between rounded-[10px] border border-border-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Flag size={13} className="text-accent" />
                    <span>Shaky</span>
                  </span>
                  <kbd className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted">
                    2
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={() => gradeCurrentCard("crisp")}
                  className="inline-flex items-center justify-between rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Check size={13} />
                    <span>Crisp</span>
                  </span>
                  <kbd className="rounded bg-bg/15 px-1.5 py-0.5 font-mono text-[10px] text-bg/90">
                    3
                  </kbd>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* End-of-Sprint Summary Card */}
      {finished && (
        <div className="space-y-6 px-5 py-6 sm:px-7">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "ACCURACY", value: gradedCount > 0 ? `${accuracyPct}%` : "0%" },
              { label: "PACE", value: `${cardsPerMin}/MIN` },
              { label: "CARDS GRADED", value: String(gradedCount).padStart(2, "0") },
              { label: "BEST STREAK", value: String(bestStreak).padStart(2, "0") },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-[12px] border border-border bg-surface-subtle p-3.5"
              >
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
                  {stat.label}
                </div>
                <div className="tabular mt-1 font-mono text-xl font-bold text-ink">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          {/* Weak-Spot Review Shortcut */}
          <div className="rounded-[12px] border border-border bg-surface-subtle p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
              <div>
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                  Weak-Spot Review
                </div>
                <div className="mt-0.5 text-xs text-muted">
                  {missedOrShaky.length > 0
                    ? `${missedOrShaky.length} card${missedOrShaky.length === 1 ? "" : "s"} marked Missed or Shaky — scheduled for priority review.`
                    : "Clean sweep — every graded card was marked Crisp."}
                </div>
              </div>

              {missedOrShaky.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    restartSprint(
                      filterTag,
                      missedOrShaky.map((r) => r.card)
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-[8px] bg-ink px-3 py-1.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
                >
                  <Zap size={12} />
                  <span>Re-Sprint Missed ({missedOrShaky.length})</span>
                </button>
              )}
            </div>

            {missedOrShaky.length > 0 && (
              <ul className="m-0 list-none space-y-2.5 p-0">
                {missedOrShaky.map(({ card, grade }) => {
                  const loggedTag = loggedCardTags[card.id];
                  return (
                    <li
                      key={card.id}
                      className="rounded-[10px] border border-border bg-surface p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          {card.courseName} · {card.topicTitle}
                        </span>
                        <span className="rounded-[5px] border border-accent-rule/70 bg-surface-subtle px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-accent-linen">
                          {grade}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                          {loggedTag ? `Logged: ${loggedTag}` : "Tag gap:"}
                        </span>
                        {!loggedTag &&
                          MISTAKE_TAGS.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => handleLogSummaryMistake(card, tag)}
                              className="rounded-[6px] border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-ink transition-colors hover:border-ink"
                            >
                              {tag}
                            </button>
                          ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => restartSprint(filterTag)}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-ink px-4 py-2.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90"
            >
              <RotateCcw size={13} />
              <span>Run Another 05:00 Sprint</span>
            </button>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition-colors hover:border-ink"
              >
                <ArrowLeft size={13} />
                <span>Return to Study Plate</span>
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
