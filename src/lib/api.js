// Clean API client for Oris backend (/api/health, /api/chat, /api/upload, /api/notes/compile, /api/workspace)
// Always defaults to same-origin /api/* so stale external Render env vars (like legacy VITE_API_BASE_URL)
// can never hijack production requests into CORS/503 failures.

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

async function fetchWithRetry(url, options, { retries = 1, retryDelayMs = 700 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, options);
      // Retry once on transient 502/503/504 gateway cold-starts
      if ([502, 503, 504].includes(res.status) && attempt < retries) {
        await new Promise((r) => setTimeout(r, retryDelayMs));
        continue;
      }
      return res;
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, retryDelayMs));
        continue;
      }
    }
  }
  const offline = typeof navigator !== "undefined" && !navigator.onLine;
  throw new Error(
    offline
      ? "You appear to be offline. Reconnect to reach Oris Tutor (your local plates still work)."
      : lastErr?.message === "Failed to fetch"
        ? "Could not reach the Oris API (network hiccup or cold start). Tap Retry."
        : lastErr?.message || "Network error reaching Oris API."
  );
}

export async function checkApiHealth(signal) {
  const res = await fetchWithRetry(apiUrl("/api/health"), { signal }, { retries: 1 });
  const payload = await parseJsonSafe(res);
  if (!res.ok) throw new Error(extractError(res, payload));
  return payload;
}

export async function sendTutorRequest(
  {
    task = "tutor_chat",
    message,
    history = [],
    context = "",
    profile = {
      preset: "deep_academic",
      density: "balanced",
      stance: "guided",
      tone: "blunt",
      exam_format: "theory",
      analogy_domain: "none",
      custom_note: "",
    },
    groundingMode = "syllabus",
    groundingChunks = [],
    weakSpots = [],
  },
  signal
) {
  const normalizedProfile =
    typeof profile === "string"
      ? profile.slice(0, 2000)
      : {
          preset: profile?.preset || "deep_academic",
          density: profile?.density || "balanced",
          stance: profile?.stance || "guided",
          tone: profile?.tone || "blunt",
          exam_format: profile?.exam_format || "theory",
          analogy_domain: String(profile?.analogy_domain || "none").slice(0, 60),
          custom_note: String(profile?.custom_note || "").slice(0, 2000),
        };

  const res = await fetchWithRetry(
    apiUrl("/api/chat"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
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
      }),
      signal,
    },
    { retries: 1, retryDelayMs: 900 }
  );

  const payload = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractError(res, payload));
  }
  if (!payload || typeof payload.reply !== "string") {
    throw new Error("Unexpected empty response from Oris Tutor.");
  }
  return payload;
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
    { retries: 0 }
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
    { retries: 1, retryDelayMs: 900 }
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
