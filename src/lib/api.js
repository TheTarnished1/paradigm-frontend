// Resilient API client for Oris Frontier:
// - Always routes same-origin /api/* (immune to stale external Render env vars)
// - SSE streaming via /api/chat/stream with automatic JSON /api/chat fallback
// - Per-attempt timeout, exponential backoff + jitter on 429/500/502/503/504/network drops
// - Deterministic Offline Local Studio Synthesis when network is completely unavailable

import { updateConnectionTelemetry } from "./connectionTelemetry";

const EXTERNAL_BASE = (import.meta.env.VITE_ORIS_EXTERNAL_API || "").trim().replace(/\/+$/, "");

function apiUrl(path) {
  return `${EXTERNAL_BASE}${path}`;
}

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function extractError(res, payload) {
  if (payload && typeof payload.detail === "string") return payload.detail;
  if (payload && typeof payload.error === "string") return payload.error;
  if (res.status === 413) return "File exceeds the 4 MB upload limit.";
  if (res.status === 422) return "Request could not be processed. Check input length or file format.";
  if (res.status === 503) return "Tutor backend is not configured yet (missing API key).";
  if (res.status >= 500) return "Tutor service is temporarily unavailable. Try again in a moment.";
  return `Request failed (HTTP ${res.status}).`;
}

function createTimedSignal(parentSignal, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), timeoutMs);

  const onParentAbort = () => controller.abort(parentSignal.reason);
  if (parentSignal) {
    if (parentSignal.aborted) {
      clearTimeout(timer);
      controller.abort(parentSignal.reason);
    } else {
      parentSignal.addEventListener("abort", onParentAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (parentSignal) parentSignal.removeEventListener("abort", onParentAbort);
    },
  };
}

async function fetchWithRetry(
  url,
  options,
  { retries = 2, baseDelayMs = 400, timeoutMs = 24000 } = {}
) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (attempt > 0) {
      updateConnectionTelemetry({
        state: "reconnecting",
        attempt,
        maxAttempts: retries,
      });
    }
    const timed = createTimedSignal(options?.signal, timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: timed.signal });
      timed.cleanup();

      if ([429, 500, 502, 503, 504].includes(res.status) && attempt < retries) {
        const retryAfterSec = Number(res.headers.get("retry-after"));
        const jitter = Math.floor(Math.random() * 200);
        const delay = Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(retryAfterSec * 1000, 3000)
          : baseDelayMs * Math.pow(2, attempt) + jitter;
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      updateConnectionTelemetry({ state: "online", attempt: 0 });
      return res;
    } catch (err) {
      timed.cleanup();
      if (options?.signal?.aborted) throw err;
      lastErr = err;
      if (attempt < retries) {
        const delay = baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
    }
  }

  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  updateConnectionTelemetry({ state: offline ? "offline" : "online", attempt: 0 });
  throw new Error(
    offline
      ? "You are offline. Showing local plate guidance — reconnect for live AI tutoring."
      : lastErr?.name === "TimeoutError"
        ? "Tutor request timed out (server cold start or slow link). Tap Retry."
        : lastErr?.message === "Failed to fetch"
          ? "Could not reach the Oris API (network hiccup). Tap Retry."
          : lastErr?.message || "Network error reaching Oris API."
  );
}

function buildChatPayload({
  task = "tutor_chat",
  message,
  history = [],
  context = "",
  profile = {
    preset: "deep_academic",
    density: "balanced",
    stance: "guided",
    tone: "natural",
    voice_style: "",
    exam_format: "theory",
    analogy_domain: "none",
    custom_note: "",
  },
  groundingMode = "syllabus",
  groundingChunks = [],
  weakSpots = [],
}) {
  const normalizedProfile =
    typeof profile === "string"
      ? profile.slice(0, 2000)
      : {
          preset: profile?.preset || "deep_academic",
          density: profile?.density || "balanced",
          stance: profile?.stance || "guided",
          tone: profile?.tone || "natural",
          voice_style: String(profile?.voice_style || "").trim().slice(0, 400),
          exam_format: profile?.exam_format || "theory",
          analogy_domain: String(profile?.analogy_domain || "none").slice(0, 60),
          custom_note: String(profile?.custom_note || "").slice(0, 2000),
        };

  return {
    task,
    message: String(message || "").slice(0, 4000),
    history: (Array.isArray(history) ? history : []).slice(-10).map((m) => ({
      role: m.role === "user" ? "user" : m.role === "assistant" ? "assistant" : "ai",
      text: String(m.text || "").slice(0, 4000),
    })),
    context: String(context || "").slice(0, 6000),
    profile: normalizedProfile,
    grounding_mode: groundingMode,
    grounding_chunks: (Array.isArray(groundingChunks) ? groundingChunks : [])
      .slice(0, 6)
      .map((c) => ({
        id: String(c.id || "").slice(0, 32),
        locator: String(c.locator || "").slice(0, 64),
        text: String(c.text || "").slice(0, 2500),
      })),
    weak_spots: (Array.isArray(weakSpots) ? weakSpots : [])
      .slice(0, 8)
      .map((w) => String(w || "").trim().slice(0, 120))
      .filter(Boolean),
  };
}

// Offline deterministic synthesis when network is unavailable
export function buildOfflineFallbackReply({ topic, groundingChunks = [] }) {
  const lines = ["### Offline Local Grounding"];
  if (topic) {
    lines.push(`**${topic.title}**`);
    if (topic.concept) lines.push(topic.concept);
    if (Array.isArray(topic.formulas) && topic.formulas.length > 0) {
      lines.push("\n### Governing Relations");
      topic.formulas.slice(0, 4).forEach((f, i) => {
        lines.push(`- [PLATE·F${i + 1}] ${f}`);
      });
    }
    if (Array.isArray(topic.tips) && topic.tips.length > 0) {
      lines.push("\n### Key Invariants");
      topic.tips.slice(0, 3).forEach((t) => lines.push(`- ${t}`));
    }
  }
  if (Array.isArray(groundingChunks) && groundingChunks.length > 0) {
    lines.push("\n### Matching Pinned Note Excerpts");
    groundingChunks.slice(0, 2).forEach((c) => {
      lines.push(`- [${c.id}] ${String(c.text || "").slice(0, 240).trim()}...`);
    });
  }
  if (!topic && groundingChunks.length === 0) {
    lines.push("You are currently offline. Import or open a study plate to review locally at 0 KB.");
  }
  return lines.join("\n");
}

export async function checkApiHealth(signal) {
  const start = performance.now();
  const res = await fetchWithRetry(apiUrl("/api/health"), { signal }, { retries: 1, timeoutMs: 12000 });
  const payload = await parseJsonSafe(res);
  if (!res.ok) throw new Error(extractError(res, payload));
  updateConnectionTelemetry({
    state: "online",
    ttftMs: Math.round(performance.now() - start),
    model: payload?.model || null,
  });
  return payload;
}

export async function sendTutorRequest(params, signal) {
  const startedAt = performance.now();
  const body = buildChatPayload(params);

  const res = await fetchWithRetry(
    apiUrl("/api/chat"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    },
    { retries: 2, baseDelayMs: 450, timeoutMs: 26000 }
  );

  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractError(res, payload));
  }
  if (!payload || typeof payload.reply !== "string") {
    throw new Error("Unexpected empty response from Oris Tutor.");
  }
  updateConnectionTelemetry({
    state: "online",
    ttftMs: Math.round(performance.now() - startedAt),
    model: payload.model || null,
  });
  return payload;
}

// Primary Frontier SSE streaming client with automatic fallback to /api/chat JSON
export async function streamTutorRequest(
  params,
  { onToken, onMeta, onAction, onDiagnostic } = {},
  signal
) {
  const startedAt = performance.now();
  const body = buildChatPayload(params);
  let streamEmittedToken = false;

  try {
    const res = await fetchWithRetry(
      apiUrl("/api/chat/stream"),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify(body),
        signal,
      },
      { retries: 2, baseDelayMs: 350, timeoutMs: 28000 }
    );

    const contentType = res.headers.get("content-type") || "";
    if (!res.ok) {
      const errPayload = await parseJsonSafe(res);
      throw new Error(extractError(res, errPayload));
    }

    // If proxy/server returned JSON instead of SSE, handle seamlessly
    if (!contentType.includes("text/event-stream") || !res.body) {
      const json = await parseJsonSafe(res);
      if (json && typeof json.reply === "string") {
        onToken?.(json.reply, json.reply);
        if (json.action) onAction?.(json.action);
        if (json.diagnostic) onDiagnostic?.(json.diagnostic);
        return json;
      }
      throw new Error("Stream unavailable");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    const onStreamAbort = () => {
      reader.cancel().catch(() => {});
    };
    if (signal) {
      if (signal.aborted) {
        await reader.cancel().catch(() => {});
        throw new DOMException("Aborted", "AbortError");
      }
      signal.addEventListener("abort", onStreamAbort, { once: true });
    }
    let buffer = "";
    let fullReply = "";
    let action = null;
    let diagnostic = null;
    let activeModel = null;
    let preset = params?.profile?.preset || "deep_academic";
    let firstTokenRecorded = false;

    const processBlock = (rawBlock) => {
      const lines = rawBlock.split(/\r?\n/);
      let eventType = "message";
      const dataLines = [];
      for (const line of lines) {
        if (line.startsWith("event:")) {
          eventType = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (dataLines.length === 0) return;
      const rawData = dataLines.join("\n");
      let parsed;
      try {
        parsed = JSON.parse(rawData);
      } catch {
        parsed = { t: rawData };
      }

      if (eventType === "meta") {
        activeModel = parsed.model || activeModel;
        onMeta?.(parsed);
      } else if (eventType === "token" && typeof parsed.t === "string") {
        if (!firstTokenRecorded) {
          firstTokenRecorded = true;
          streamEmittedToken = true;
          updateConnectionTelemetry({
            state: "online",
            ttftMs: Math.round(performance.now() - startedAt),
            model: activeModel,
          });
        }
        fullReply += parsed.t;
        onToken?.(parsed.t, fullReply);
      } else if (eventType === "action" && parsed) {
        action = parsed;
        onAction?.(parsed);
      } else if (eventType === "diagnostic" && parsed) {
        diagnostic = parsed;
        onDiagnostic?.(parsed);
      } else if (eventType === "done" && parsed) {
        preset = parsed.preset || preset;
        activeModel = parsed.model || activeModel;
      } else if (eventType === "error") {
        throw new Error(parsed.detail || "Stream interrupted.");
      }
    };

    try {
      while (true) {
        if (signal?.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }
        const { value, done } = await reader.read();
        if (signal?.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        // Normalize CRLF SSE boundaries safely without splitting a trailing CR before LF
        buffer = buffer.replace(/\r\n/g, "\n");

        let sepIdx;
        while ((sepIdx = buffer.indexOf("\n\n")) !== -1) {
          const block = buffer.slice(0, sepIdx).trim();
          buffer = buffer.slice(sepIdx + 2);
          if (block) processBlock(block);
        }
      }
    } finally {
      if (signal) signal.removeEventListener("abort", onStreamAbort);
    }

    const tail = buffer.replace(/\r/g, "\n").trim();
    if (tail) {
      processBlock(tail);
    }

    if (!fullReply.trim()) {
      throw new Error("Empty stream response");
    }

    return { reply: fullReply, action, diagnostic, preset, model: activeModel };
  } catch (err) {
    if (err?.name === "AbortError" || signal?.aborted) throw err;
    // Never overwrite or duplicate a reply that has already streamed partial tokens
    if (streamEmittedToken) {
      throw err;
    }
    // Automatic graceful fallback to standard JSON /api/chat
    const fallback = await sendTutorRequest(params, signal);
    if (fallback.reply) onToken?.(fallback.reply, fallback.reply);
    if (fallback.action) onAction?.(fallback.action);
    if (fallback.diagnostic) onDiagnostic?.(fallback.diagnostic);
    return fallback;
  }
}

export async function uploadStudyFile(file, signal) {
  const form = new FormData();
  form.append("file", file);

  const res = await fetchWithRetry(
    apiUrl("/api/upload"),
    {
      method: "POST",
      body: form,
      signal,
    },
    { retries: 0, timeoutMs: 28000 }
  );

  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractError(res, payload));
  }
  return payload;
}

export async function compileNotesDeck({ title, subtitle, text, maxTopics = 5 }, signal) {
  const res = await fetchWithRetry(
    apiUrl("/api/notes/compile"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        subtitle,
        text,
        max_topics: maxTopics,
      }),
      signal,
    },
    { retries: 1, baseDelayMs: 600, timeoutMs: 30000 }
  );

  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractError(res, payload));
  }
  return payload;
}

export async function createCloudWorkspace(snapshot, signal) {
  const res = await fetchWithRetry(
    apiUrl("/api/workspace/create"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshot || {}),
      signal,
    },
    { retries: 1 }
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) throw new Error(extractError(res, payload));
  return payload;
}

export async function pullCloudWorkspace({ workspaceId, syncToken }, signal) {
  const res = await fetchWithRetry(
    apiUrl("/api/workspace"),
    {
      method: "GET",
      headers: {
        "X-Oris-Workspace-Id": workspaceId,
        "X-Oris-Sync-Token": syncToken,
      },
      signal,
    },
    { retries: 1 }
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) throw new Error(extractError(res, payload));
  return payload;
}

export async function pushCloudWorkspace({ workspaceId, syncToken }, snapshot, signal) {
  const res = await fetchWithRetry(
    apiUrl("/api/workspace"),
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Oris-Workspace-Id": workspaceId,
        "X-Oris-Sync-Token": syncToken,
      },
      body: JSON.stringify(snapshot || {}),
      signal,
    },
    { retries: 1 }
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) throw new Error(extractError(res, payload));
  return payload;
}

export async function deleteCloudWorkspace({ workspaceId, syncToken }, signal) {
  const res = await fetchWithRetry(
    apiUrl("/api/workspace"),
    {
      method: "DELETE",
      headers: {
        "X-Oris-Workspace-Id": workspaceId,
        "X-Oris-Sync-Token": syncToken,
      },
      signal,
    },
    { retries: 1 }
  );
  const payload = await parseJsonSafe(res);
  if (!res.ok) throw new Error(extractError(res, payload));
  return payload;
}
