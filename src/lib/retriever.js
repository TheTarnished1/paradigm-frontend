// Fast client-side lexical retriever (<2ms) with multi-source slot namespacing ([N1·p.2], [N2·p.5]).
// Eliminates S1/S2 collisions when multiple lecture notes or textbooks are pinned simultaneously.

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

export function namespaceSourceChunks(pinnedSources) {
  if (!Array.isArray(pinnedSources)) return [];
  const out = [];
  pinnedSources.forEach((src, sIdx) => {
    const slot = `N${sIdx + 1}`;
    const chunks = Array.isArray(src.chunks) ? src.chunks : [];
    chunks.forEach((chunk, cIdx) => {
      const locator = chunk.locator || `sec.${cIdx + 1}`;
      out.push({
        id: `${slot}·${locator}`.slice(0, 32),
        slot,
        legacyId: chunk.id || `S${cIdx + 1}`,
        sourceId: src.id,
        filename: src.filename || `Source ${sIdx + 1}`,
        locator,
        text: chunk.text || "",
      });
    });
  });
  return out;
}

export function findChunkByCitation(label, pinnedSources) {
  const clean = String(label || "").trim().toUpperCase();
  if (!clean) return null;
  const all = namespaceSourceChunks(pinnedSources);

  // Exact match on N1·p.2 or slot+locator
  const exact = all.find((c) => c.id.toUpperCase() === clean);
  if (exact) return exact;

  // Match slot prefix + page/section number (e.g. N2·p.4 or N2)
  const slotMatch = clean.match(/^(N\d+)(?:[·\-\s]+(.+))?$/);
  if (slotMatch) {
    const [, slot, loc] = slotMatch;
    if (loc) {
      const byLoc = all.find(
        (c) => c.slot.toUpperCase() === slot && c.locator.toUpperCase().includes(loc.trim())
      );
      if (byLoc) return byLoc;
    }
    const firstInSlot = all.find((c) => c.slot.toUpperCase() === slot);
    if (firstInSlot) return firstInSlot;
  }

  // Legacy fallback for S1, S2·p.4
  const legacyMatch = clean.match(/(S\d+)/);
  if (legacyMatch) {
    return all.find((c) => c.legacyId.toUpperCase() === legacyMatch[1]) || null;
  }
  return null;
}

function scoreChunks(query, chunks) {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) {
    return chunks.map((chunk, idx) => ({ chunk, idx, score: 0 }));
  }
  const querySet = new Set(queryTokens);

  return chunks.map((chunk, idx) => {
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
        const weight = /[0-9_=+^α-ωμλθπ]/.test(q) || q.length >= 6 ? 2.2 : 1.0;
        score += (1 + Math.log(tf)) * weight;
      }
    }
    const normalizedScore = score / Math.sqrt(bodyTokens.length + 25);
    return { chunk, idx, score: normalizedScore };
  });
}

export function retrieveTopChunks(query, chunks, k = 4) {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];
  if (chunks.length <= k) return chunks;

  const scored = scoreChunks(query, chunks);
  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);
  const picked = scored.slice(0, k);
  picked.sort((a, b) => a.idx - b.idx);
  return picked.map((entry) => entry.chunk);
}

// Balanced retrieval across multiple pinned sources for "Compare N1 vs N2"
export function retrieveBalancedMultiSourceChunks(query, pinnedSources, perSource = 3) {
  if (!Array.isArray(pinnedSources) || pinnedSources.length === 0) return [];
  const all = namespaceSourceChunks(pinnedSources);
  const slots = [...new Set(all.map((c) => c.slot))].slice(0, 3);
  const chosen = [];

  for (const slot of slots) {
    const slotChunks = all.filter((c) => c.slot === slot);
    chosen.push(...retrieveTopChunks(query, slotChunks, perSource));
  }
  return chosen.slice(0, 6);
}
