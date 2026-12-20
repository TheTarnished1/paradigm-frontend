// Clean course & card utilities for Oris (zero hardcoded notes bundled).
// Every user starts with a blank studio and imports their own lecture notes
// (PDF, TXT, MD, or pasted text) or creates courses from scratch.

export function slugify(text) {
  return (
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "item"
  );
}

export const BUILTIN_COURSES = [];

export function buildCards(topic) {
  if (!topic) return [];
  const formulas = Array.isArray(topic.formulas) ? topic.formulas : [];
  const tips = Array.isArray(topic.tips) ? topic.tips : [];
  const cards = [];

  if (topic.concept) {
    cards.push({ id: `${topic.id}:concept`, type: "concept", content: topic.concept });
  }
  formulas.forEach((f, i) => {
    cards.push({
      id: `${topic.id}:formula-${i}`,
      type: "formula",
      content: f,
      n: i + 1,
      of: formulas.length,
    });
  });
  tips.forEach((t, i) => {
    cards.push({
      id: `${topic.id}:tip-${i}`,
      type: "tip",
      content: t,
      n: i + 1,
      of: tips.length,
    });
  });
  if (topic.eg?.q) {
    cards.push({ id: `${topic.id}:example-q`, type: "example-q", content: topic.eg.q });
  }
  if (topic.eg?.a) {
    cards.push({
      id: `${topic.id}:example-a`,
      type: "example-a",
      content: topic.eg.a,
      prompt: topic.eg?.q || "",
    });
  }
  return cards;
}
