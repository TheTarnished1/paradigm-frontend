// Fast client-side lexical retriever (<2ms) for grounding Tutor & Quiz calls
// against uploaded notes without shipping a vector database to mobile browsers.

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "what", "how", "why",
  "are", "was", "were", "have", "has", "had", "not", "but", "can", "into",
  "about", "explain", "tell", "give", "show", "please", "help", "does",
]);

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9_α-ωμλθπΔ∇=+-]+/g, " ")
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

export function retrieveTopChunks(query, chunks, k = 4) {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];
  if (chunks.length <= k) return chunks;

  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return chunks.slice(0, k);

  const querySet = new Set(queryTokens);

  const scored = chunks.map((chunk, idx) => {
    const bodyTokens = tokenize(`${chunk.locator || ""} ${chunk.text || ""}`);
    if (bodyTokens.length === 0) return { chunk, idx, score: 0 };

    const freq = new Map();
    for (const t of bodyTokens) {
      freq.set(t, (freq.get(t) || 0) + 1);
    }

    let score = 0;
    for (const q of querySet) {
      const tf = freq.get(q) || 0;
      if (tf > 0) {
        // Boost exact math symbols, numbers, and rare longer terms
        const weight = /[0-9_=+^α-ωμλθπ]/.test(q) || q.length >= 6 ? 2.2 : 1.0;
        score += (1 + Math.log(tf)) * weight;
      }
    }

    // Mild length normalization so huge blocks do not dominate unfairly
    const normalizedScore = score / Math.sqrt(bodyTokens.length + 25);
    return { chunk, idx, score: normalizedScore };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const picked = scored.slice(0, k);
  // Return in original document order for coherent reading by the LLM
  picked.sort((a, b) => a.idx - b.idx);
  return picked.map((entry) => entry.chunk);
}
