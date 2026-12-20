import { useState, useRef, useEffect, useCallback } from "react";

function getSpeechRecognitionCtor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function mapSpeechError(code) {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Allow mic access in browser settings to dictate.";
    case "no-speech":
      return "No speech detected. Check your microphone and try speaking again.";
    case "audio-capture":
      return "No microphone device was found.";
    case "network":
      return "Speech recognition requires a network connection in this browser.";
    default:
      return code ? `Dictation stopped (${code}).` : "Voice dictation could not start.";
  }
}

/**
 * Browser SpeechRecognition wrapper with graceful degradation and en-GB -> en-US fallback.
 */
export function useSpeechDictation({ onTranscript } = {}) {
  const supported = Boolean(getSpeechRecognitionCtor());
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);
  const manualStopRef = useRef(false);
  const fallbackAttemptedRef = useRef(false);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const launchRecognition = useCallback((initialLang) => {
    function startWithLang(lang) {
      const SpeechRec = getSpeechRecognitionCtor();
      if (!SpeechRec) {
        setError("Voice dictation is not supported in this browser.");
        setListening(false);
        return false;
      }

      try {
        const rec = new SpeechRec();
        rec.lang = lang;
        rec.continuous = true;
        rec.interimResults = true;

        rec.onstart = () => {
          setListening(true);
          setError("");
        };

        rec.onresult = (event) => {
          let finalText = "";
          let interimText = "";
          const startIdx = typeof event.resultIndex === "number" ? event.resultIndex : 0;

          for (let i = startIdx; i < event.results.length; i += 1) {
            const result = event.results[i];
            const transcript = result?.[0]?.transcript || "";
            if (!transcript) continue;
            if (result.isFinal) {
              finalText += `${transcript} `;
            } else {
              interimText += `${transcript} `;
            }
          }

          const cleanedFinal = finalText.trim();
          if (cleanedFinal) {
            onTranscriptRef.current?.(cleanedFinal);
          }
          setInterim(interimText.trim());
        };

        rec.onerror = (event) => {
          const code = event?.error || "";
          if (code === "aborted" && manualStopRef.current) {
            return;
          }
          if (code === "language-not-supported" && lang === "en-GB" && !fallbackAttemptedRef.current) {
            fallbackAttemptedRef.current = true;
            recognitionRef.current = null;
            try {
              rec.abort();
            } catch {
              // Ignore abort error
            }
            startWithLang("en-US");
            return;
          }
          setError(mapSpeechError(code));
          setListening(false);
          setInterim("");
        };

        rec.onend = () => {
          if (recognitionRef.current === rec) {
            recognitionRef.current = null;
          }
          setListening(false);
          setInterim("");
        };

        recognitionRef.current = rec;
        rec.start();
        return true;
      } catch (err) {
        recognitionRef.current = null;
        setListening(false);
        setInterim("");
        setError(err?.message || "Could not start voice dictation.");
        return false;
      }
    }

    return startWithLang(initialLang);
  }, []);

  const start = useCallback(() => {
    if (!supported) {
      setError("Voice dictation is not supported in this browser.");
      return false;
    }
    if (recognitionRef.current) {
      return true;
    }
    manualStopRef.current = false;
    fallbackAttemptedRef.current = false;
    setError("");
    setInterim("");
    return launchRecognition("en-GB");
  }, [supported, launchRecognition]);

  const stop = useCallback(() => {
    manualStopRef.current = true;
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // Ignore stop error
        }
      }
    }
    setListening(false);
    setInterim("");
  }, []);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
    } else {
      start();
    }
  }, [listening, start, stop]);

  return {
    supported,
    listening,
    interim,
    error,
    start,
    stop,
    toggle,
  };
}
