import { useState, useEffect, useRef, useCallback } from "react";

// Converts STEM notation, LaTeX, and markdown into natural spoken English
// so offline Web Speech read-aloud sounds clear instead of reading raw symbols.
export function toSpokenAcademicText(raw) {
  let s = String(raw || "");
  if (!s.trim()) return "";

  // Strip code fences while preserving readable prose
  s = s.replace(/```[\w-]*\n([\s\S]*?)```/g, (_, code) => ` Code snippet: ${code.replace(/\n+/g, "; ")}. `);

  // Strip citation chips like [PLATE·F1], [N1·p.2], [S1·photo.1]
  s = s.replace(/\[(?:PLATE|N\d+|S\d+)[^\]]*\]/g, "");

  // Normalize LaTeX commands into spoken phrases
  s = s
    .replace(/\$\$([\s\S]+?)\$\$/g, " $1 ")
    .replace(/\$([^$\n]+?)\$/g, " $1 ")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 over $2")
    .replace(/\\sqrt\{([^}]+)\}/g, "square root of $1")
    .replace(/\\times|\\cdot/g, " times ")
    .replace(/\\div/g, " divided by ")
    .replace(/\\pm/g, " plus or minus ")
    .replace(/\\approx/g, " is approximately ")
    .replace(/\\neq/g, " is not equal to ")
    .replace(/\\le/g, " is less than or equal to ")
    .replace(/\\ge/g, " is greater than or equal to ")
    .replace(/\\to|\\rightarrow/g, " goes to ")
    .replace(/\\infty/g, " infinity ")
    .replace(/\\int/g, " the integral of ")
    .replace(/\\sum/g, " the sum of ")
    .replace(/\\partial/g, " partial ")
    .replace(/\\Delta/g, " delta ")
    .replace(/\\(alpha|beta|gamma|delta|epsilon|varepsilon|theta|lambda|mu|pi|rho|sigma|tau|omega|phi|psi|Omega)\b/g, " $1 ")
    .replace(/\\(sin|cos|tan|ln|log|exp|lim)\b/g, " $1 ")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\vec\{([^}]+)\}/g, "vector $1")
    .replace(/\\[a-zA-Z]+/g, " ");

  // Unicode STEM symbols & powers
  s = s
    .replace(/²/g, " squared")
    .replace(/³/g, " cubed")
    .replace(/\^2\b/g, " squared")
    .replace(/\^3\b/g, " cubed")
    .replace(/\^\{([^}]+)\}/g, " to the power of $1")
    .replace(/\^([A-Za-z0-9-]+)/g, " to the power of $1")
    .replace(/([A-Za-z])_\{([^}]+)\}/g, "$1 sub $2")
    .replace(/([A-Za-z])_([A-Za-z0-9]+)/g, "$1 sub $2")
    .replace(/₀/g, " naught")
    .replace(/₁/g, " one")
    .replace(/₂/g, " two")
    .replace(/₃/g, " three")
    .replace(/×|·/g, " times ")
    .replace(/÷/g, " divided by ")
    .replace(/±/g, " plus or minus ")
    .replace(/≈/g, " is approximately ")
    .replace(/≠/g, " is not equal to ")
    .replace(/≤/g, " is less than or equal to ")
    .replace(/≥/g, " is greater than or equal to ")
    .replace(/→/g, " implies ")
    .replace(/∞/g, " infinity ")
    .replace(/∫/g, " the integral of ")
    .replace(/∑/g, " the sum of ")
    .replace(/√/g, " square root of ")
    .replace(/π/g, " pi ")
    .replace(/θ/g, " theta ")
    .replace(/λ/g, " lambda ")
    .replace(/μ/g, " micro ")
    .replace(/σ/g, " sigma ")
    .replace(/τ/g, " tau ")
    .replace(/ρ/g, " rho ")
    .replace(/ω/g, " omega ")
    .replace(/ε/g, " epsilon ")
    .replace(/Δ/g, " delta ")
    .replace(/Ω/g, " ohms ")
    .replace(/½/g, " one half ")
    .replace(/\s*\*\s*/g, " times ")
    .replace(/\s*=\s*/g, " equals ")
    .replace(/\|([^|\n]+)\|/g, " magnitude of $1 ");

  // Strip residual markdown & brackets
  s = s
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,4}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/[{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return s;
}

export function buildPlateSpokenSections(topic) {
  if (!topic) {
    return { all: "", principle: "", formulas: "", tips: "", proof: "" };
  }

  const principle = topic.concept
    ? `Topic: ${topic.title}. Core principle: ${toSpokenAcademicText(topic.concept)}`
    : `Topic: ${topic.title}.`;

  const formulas =
    Array.isArray(topic.formulas) && topic.formulas.length > 0
      ? `Key formulas. ${topic.formulas
          .map((f, i) => `Formula ${i + 1}: ${toSpokenAcademicText(f)}.`)
          .join(" ")}`
      : "";

  const tips =
    Array.isArray(topic.tips) && topic.tips.length > 0
      ? `Exam traps and invariants. ${topic.tips
          .map((t, i) => `Point ${i + 1}: ${toSpokenAcademicText(t)}.`)
          .join(" ")}`
      : "";

  const proof =
    topic.eg?.q || topic.eg?.a
      ? `Worked proof. Problem: ${toSpokenAcademicText(topic.eg?.q || "")}. Solution: ${toSpokenAcademicText(topic.eg?.a || "")}.`
      : "";

  const all = [principle, formulas, tips, proof].filter(Boolean).join(" ");
  return { all, principle, formulas, tips, proof };
}

export function splitIntoSpeechChunks(text, maxChars = 220) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks = [];
  let buf = "";

  for (const sent of sentences) {
    if (!sent) continue;
    if (sent.length > maxChars) {
      if (buf) {
        chunks.push(buf.trim());
        buf = "";
      }
      const words = sent.split(" ");
      let part = "";
      for (const w of words) {
        if ((part + " " + w).trim().length > maxChars && part) {
          chunks.push(part.trim());
          part = w;
        } else {
          part = part ? `${part} ${w}` : w;
        }
      }
      if (part) chunks.push(part.trim());
    } else if ((buf + " " + sent).trim().length > maxChars && buf) {
      chunks.push(buf.trim());
      buf = sent;
    } else {
      buf = buf ? `${buf} ${sent}` : sent;
    }
  }
  if (buf) chunks.push(buf.trim());
  return chunks;
}

export function isSpeechSynthesisSupported() {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

function pickPreferredVoice(voices) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const english = voices.filter((v) => /^en/i.test(v.lang || ""));
  const pool = english.length > 0 ? english : voices;
  return (
    pool.find((v) => /natural|neural|google|samantha|aria|guy|jenny/i.test(v.name || "")) ||
    pool.find((v) => v.default) ||
    pool[0]
  );
}

export function useAudioStudy() {
  const supported = isSpeechSynthesisSupported();
  const [status, setStatus] = useState("idle"); // "idle" | "playing" | "paused"
  const [rate, setRate] = useState(1.0);
  const [voices, setVoices] = useState([]);
  const [voiceURI, setVoiceURI] = useState("");
  const [activeKey, setActiveKey] = useState(null);
  const [progressPct, setProgressPct] = useState(0);

  const sessionRef = useRef(0);
  const chunksRef = useRef([]);
  const indexRef = useRef(0);
  const rateRef = useRef(rate);
  const voiceURIRef = useRef(voiceURI);
  const voicesRef = useRef(voices);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  useEffect(() => {
    voiceURIRef.current = voiceURI;
  }, [voiceURI]);

  useEffect(() => {
    voicesRef.current = voices;
  }, [voices]);

  useEffect(() => {
    if (!supported) return undefined;
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const list = synth.getVoices() || [];
      if (list.length === 0) return;
      const english = list.filter((v) => /^en/i.test(v.lang || ""));
      const usable = english.length > 0 ? english : list;
      setVoices(usable.slice(0, 16));
      setVoiceURI((prev) => {
        if (prev && usable.some((v) => v.voiceURI === prev)) return prev;
        const best = pickPreferredVoice(usable);
        return best ? best.voiceURI : "";
      });
    };

    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
    return () => {
      synth.removeEventListener?.("voiceschanged", loadVoices);
    };
  }, [supported]);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    chunksRef.current = [];
    indexRef.current = 0;
    if (supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synth cancellation errors
      }
    }
    setStatus("idle");
    setActiveKey(null);
    setProgressPct(0);
  }, [supported]);

  useEffect(() => {
    return () => {
      if (supported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore unmount cleanup error
        }
      }
    };
  }, [supported]);

  const speakChunkAt = useCallback((startIdx, sid) => {
    const runChunk = (idx) => {
      if (!supported || sid !== sessionRef.current) return;
      const chunks = chunksRef.current;
      if (idx >= chunks.length) {
        setStatus("idle");
        setActiveKey(null);
        setProgressPct(100);
        return;
      }

      indexRef.current = idx;
      setProgressPct(Math.round((idx / chunks.length) * 100));

      const utter = new window.SpeechSynthesisUtterance(chunks[idx]);
      utter.rate = rateRef.current;
      const chosenVoice = voicesRef.current.find((v) => v.voiceURI === voiceURIRef.current);
      if (chosenVoice) {
        utter.voice = chosenVoice;
        utter.lang = chosenVoice.lang;
      }

      utter.onend = () => {
        if (sid !== sessionRef.current) return;
        runChunk(idx + 1);
      };
      utter.onerror = (ev) => {
        if (sid !== sessionRef.current) return;
        if (ev?.error === "canceled" || ev?.error === "interrupted") return;
        setStatus("idle");
        setActiveKey(null);
      };

      window.speechSynthesis.speak(utter);
    };

    runChunk(startIdx);
  }, [supported]);

  const speak = useCallback(
    (rawText, key = "default", { alreadySpoken = false } = {}) => {
      if (!supported) return;
      const spoken = alreadySpoken ? String(rawText || "").trim() : toSpokenAcademicText(rawText);
      const chunks = splitIntoSpeechChunks(spoken);
      if (chunks.length === 0) return;

      sessionRef.current += 1;
      const sid = sessionRef.current;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }

      chunksRef.current = chunks;
      indexRef.current = 0;
      setActiveKey(key);
      setStatus("playing");
      setProgressPct(0);
      speakChunkAt(0, sid);
    },
    [supported, speakChunkAt]
  );

  const pause = useCallback(() => {
    if (!supported || status !== "playing") return;
    try {
      window.speechSynthesis.pause();
      setStatus("paused");
    } catch {
      stop();
    }
  }, [supported, status, stop]);

  const resume = useCallback(() => {
    if (!supported || status !== "paused") return;
    try {
      window.speechSynthesis.resume();
      setStatus("playing");
    } catch {
      const sid = sessionRef.current;
      setStatus("playing");
      speakChunkAt(indexRef.current, sid);
    }
  }, [supported, status, speakChunkAt]);

  return {
    supported,
    status,
    rate,
    setRate,
    voices,
    voiceURI,
    setVoiceURI,
    activeKey,
    progressPct,
    speak,
    pause,
    resume,
    stop,
  };
}
