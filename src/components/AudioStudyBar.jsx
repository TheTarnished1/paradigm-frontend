"use client";

import { useState, useMemo } from "react";
import { Play, Pause, Square, Volume2, Download, X } from "lucide-react";
import { buildPlateSpokenSections, useAudioStudy } from "../lib/audioStudy";

const SECTIONS = [
  { id: "all", label: "Full Plate" },
  { id: "principle", label: "Principle" },
  { id: "formulas", label: "Formulas" },
  { id: "tips", label: "Traps" },
  { id: "proof", label: "Proof" },
];

const SPEEDS = [0.85, 1.0, 1.25, 1.5];

export function AudioStudyBar({ topic, onClose }) {
  const [section, setSection] = useState("all");
  const {
    supported,
    status,
    rate,
    setRate,
    voices,
    voiceURI,
    setVoiceURI,
    progressPct,
    speak,
    pause,
    resume,
    stop,
  } = useAudioStudy();

  const spokenSections = useMemo(() => buildPlateSpokenSections(topic), [topic]);
  const activeScript = spokenSections[section] || spokenSections.all;

  const handlePlayToggle = () => {
    if (status === "playing") {
      pause();
      return;
    }
    if (status === "paused") {
      resume();
      return;
    }
    speak(activeScript, `plate:${topic?.id}:${section}`, { alreadySpoken: true });
  };

  const handleSwitchSection = (nextId) => {
    setSection(nextId);
    if (status !== "idle") {
      const nextText = spokenSections[nextId] || spokenSections.all;
      if (nextText) {
        speak(nextText, `plate:${topic?.id}:${nextId}`, { alreadySpoken: true });
      }
    }
  };

  const handleDownloadScript = () => {
    const text = spokenSections.all || "";
    if (!text) return;
    const blob = new Blob([`${topic?.title || "Oris Study Plate"}\n\n${text}\n`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(topic?.title || "oris-plate").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-audio-script.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="region"
      aria-label="Audio study player"
      className="border-b border-border bg-surface-subtle px-5 py-3.5 sm:px-7 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
          <Volume2 size={13} className="shrink-0" />
          <span className="truncate">AUDIO STUDY · 0 KB OFFLINE</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadScript}
            title="Download clean spoken-English study script (.txt)"
            className="inline-flex items-center gap-1 rounded-[7px] border border-border bg-surface px-2 py-1 font-mono text-[10px] text-muted transition-colors hover:border-ink hover:text-ink"
          >
            <Download size={11} />
            <span className="hidden sm:inline">Script .txt</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stop();
              onClose?.();
            }}
            aria-label="Close audio study bar"
            className="grid size-7 place-items-center rounded-md border border-border bg-surface text-muted hover:text-ink"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {!supported ? (
        <p className="m-0 text-xs text-muted">
          Your browser does not support offline speech playback. You can still download the clean
          spoken script above.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Play / Pause / Stop */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePlayToggle}
                disabled={!activeScript}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-ink px-3.5 py-1.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                {status === "playing" ? <Pause size={13} /> : <Play size={13} />}
                <span>
                  {status === "playing"
                    ? "Pause"
                    : status === "paused"
                      ? "Resume"
                      : "Listen Now"}
                </span>
              </button>

              {status !== "idle" && (
                <button
                  type="button"
                  onClick={stop}
                  aria-label="Stop audio playback"
                  className="inline-flex items-center gap-1 rounded-[9px] border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:border-ink"
                >
                  <Square size={11} />
                  <span>Stop</span>
                </button>
              )}
            </div>

            {/* Section Selector */}
            <div className="flex flex-wrap items-center gap-1">
              {SECTIONS.map((s) => {
                const available = Boolean(spokenSections[s.id]);
                const active = section === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!available}
                    onClick={() => handleSwitchSection(s.id)}
                    className={`rounded-[7px] border px-2 py-1 font-mono text-[10px] transition-colors disabled:opacity-35 ${
                      active
                        ? "border-ink bg-ink text-bg"
                        : "border-border bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Speed & Voice Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1">
              <span className="mr-1 font-mono text-[9.5px] uppercase tracking-[0.06em] text-muted">
                Speed
              </span>
              {SPEEDS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setRate(sp)}
                  className={`tabular rounded-[6px] border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                    rate === sp
                      ? "border-accent bg-accent text-surface"
                      : "border-border bg-surface text-muted hover:text-ink"
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>

            {voices.length > 0 && (
              <div className="flex min-w-0 max-w-full items-center gap-1.5">
                <label
                  htmlFor="oris-audio-voice"
                  className="shrink-0 font-mono text-[9.5px] uppercase tracking-[0.06em] text-muted"
                >
                  Voice
                </label>
                <select
                  id="oris-audio-voice"
                  value={voiceURI}
                  onChange={(e) => setVoiceURI(e.target.value)}
                  className="min-w-0 max-w-[190px] truncate rounded-[7px] border border-border bg-surface px-2 py-1 text-[11px] text-ink focus:border-ink focus:outline-none sm:max-w-[220px]"
                >
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Playback Progress Hairline */}
          <div
            aria-hidden="true"
            className="h-1 w-full overflow-hidden rounded-full border border-border bg-surface"
          >
            <div
              className="h-full w-full origin-left bg-accent transition-transform duration-200"
              style={{ transform: `scaleX(${Math.max(0, Math.min(1, progressPct / 100))})` }}
            />
          </div>
        </>
      )}
    </div>
  );
}
