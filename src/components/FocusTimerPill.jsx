"use client";

import { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Volume2, VolumeX, ChevronDown } from "lucide-react";

const BLOCKS = [
  { id: "rapid", label: "Rapid Block 15/3", workMin: 15, breakMin: 3 },
  { id: "deep", label: "Deep Block 25/5", workMin: 25, breakMin: 5 },
  { id: "exam", label: "Exam Block 45/10", workMin: 45, breakMin: 10 },
];

function playHarmonicChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const trigger = () => {
      [440, 660].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + idx * 0.16 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.16 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.16);
        osc.stop(ctx.currentTime + idx * 0.16 + 0.5);
      });
      setTimeout(() => {
        ctx.close?.().catch(() => {});
      }, 900);
    };
    if (ctx.state === "suspended") {
      ctx.resume().then(trigger).catch(() => {
        ctx.close?.().catch(() => {});
      });
    } else {
      trigger();
    }
  } catch {
    // Audio unavailable
  }
}

function formatClock(sec) {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.max(0, sec) % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function FocusTimerPill({ onCompleteMinutes }) {
  const [blockId, setBlockId] = useState("deep");
  const [phase, setPhase] = useState("work"); // "work" | "break"
  const [running, setRunning] = useState(false);
  const [remainingSec, setRemainingSec] = useState(25 * 60);
  const [muted, setMuted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const containerRef = useRef(null);
  const targetEndRef = useRef(null);
  const remainingSecRef = useRef(remainingSec);
  useEffect(() => {
    remainingSecRef.current = remainingSec;
  }, [remainingSec]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);
  const block = BLOCKS.find((b) => b.id === blockId) || BLOCKS[1];

  useEffect(() => {
    if (!running) return undefined;
    if (!targetEndRef.current) {
      targetEndRef.current = Date.now() + remainingSecRef.current * 1000;
    }

    const id = setInterval(() => {
      const left = Math.ceil((targetEndRef.current - Date.now()) / 1000);
      if (left <= 0) {
        targetEndRef.current = null;
        setRunning(false);
        if (!muted) playHarmonicChime();
        if (phase === "work") {
          onCompleteMinutes?.(block.workMin);
          setPhase("break");
          setRemainingSec(block.breakMin * 60);
        } else {
          setPhase("work");
          setRemainingSec(block.workMin * 60);
        }
      } else {
        setRemainingSec(left);
      }
    }, 500);

    return () => clearInterval(id);
  }, [running, phase, block.workMin, block.breakMin, muted, onCompleteMinutes]);

  const toggleRun = () => {
    if (running) {
      targetEndRef.current = null;
      setRunning(false);
    } else {
      targetEndRef.current = Date.now() + remainingSec * 1000;
      setRunning(true);
    }
  };

  const resetTimer = (nextBlock = block, nextPhase = "work") => {
    targetEndRef.current = null;
    setRunning(false);
    setPhase(nextPhase);
    setRemainingSec((nextPhase === "work" ? nextBlock.workMin : nextBlock.breakMin) * 60);
  };

  return (
    <div ref={containerRef} className="relative hidden md:block">
      <div className="flex items-center rounded-[10px] border border-border bg-surface text-xs">
        <button
          type="button"
          onClick={toggleRun}
          aria-label={running ? "Pause focus block" : "Start focus block"}
          className="inline-flex items-center gap-1.5 px-2.5 py-2 font-mono text-[11px] font-semibold text-ink transition-transform active:scale-[0.97]"
        >
          {running ? (
            <Pause size={12} className="text-accent" />
          ) : (
            <Play size={12} className="text-accent" />
          )}
          <span className="tabular">{formatClock(remainingSec)}</span>
          {phase === "break" && (
            <span className="rounded bg-accent/15 px-1 font-mono text-[9px] uppercase text-accent-linen">
              Rest
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Configure focus block duration"
          className="grid size-8 place-items-center border-l border-border text-muted hover:text-ink"
        >
          <ChevronDown size={13} />
        </button>
      </div>

      {menuOpen && (
        <div className="absolute top-11 right-0 z-40 w-52 rounded-[12px] border border-border bg-surface p-2 shadow-[var(--shadow-overlay)]">
          <div className="px-2 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted">
            Study Block Cadence
          </div>
          {BLOCKS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setBlockId(b.id);
                resetTimer(b, "work");
                setMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-left text-xs font-medium ${
                b.id === blockId ? "bg-ink text-bg" : "text-ink hover:bg-surface-subtle"
              }`}
            >
              <span>{b.label}</span>
            </button>
          ))}
          <div className="mt-1.5 flex items-center justify-between border-t border-border pt-1.5 px-1">
            <button
              type="button"
              onClick={() => {
                resetTimer(block, "work");
                setMenuOpen(false);
              }}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-muted hover:text-ink"
            >
              <RotateCcw size={11} />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-muted hover:text-ink"
            >
              {muted ? <VolumeX size={11} /> : <Volume2 size={11} />}
              <span>{muted ? "Muted" : "Chime"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
