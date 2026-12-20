// Cognitive & Reading Calibration presets for neurodivergent and neurotypical learners.
// Each preset coordinates UI ergonomics (CSS variables + layout behavior) and server-side
// AI Tutor pedagogy via the `preset` enum sent to /api/chat.

export const COGNITIVE_PRESETS = {
  deep_academic: {
    id: "deep_academic",
    label: "Deep Academic",
    badge: "Neurotypical / Standard",
    shortTag: "DEEP ACADEMIC",
    summary: "Unified drafting plate, formal derivations, and full prerequisite links.",
    tutorSummary: "University lecturer cadence with formal notation, intuition, and boundary checks.",
    defaults: {
      viewLayout: "sheet", // "sheet" | "deck"
      lineHeight: 1.65,
      measureCh: 60,
      fontSizeRem: 1,
      letterSpacingEm: 0,
      wordSpacingEm: 0,
      readingAid: "none", // "none" | "anchors" | "focus_mask" | "guide_rule"
      plateSurface: "#FFFFFF",
      density: "balanced", // "concise" | "balanced" | "thorough"
      reducedMotion: false,
      ledgerEquations: false,
    },
  },
  focus_flow: {
    id: "focus_flow",
    label: "Focus & Flow",
    badge: "ADHD / Executive Pacing",
    shortTag: "FOCUS & FLOW",
    summary: "One zone at a time, lead-clause anchors, and focus mask to stop wall-of-text freeze.",
    tutorSummary: "Bottom-line first, capped at ~110 words, max 3 numbered steps, ends with 1 micro-prompt.",
    defaults: {
      viewLayout: "deck",
      lineHeight: 1.72,
      measureCh: 52,
      fontSizeRem: 1,
      letterSpacingEm: 0,
      wordSpacingEm: 0,
      readingAid: "anchors",
      plateSurface: "#FFFFFF",
      density: "concise",
      reducedMotion: false,
      ledgerEquations: false,
    },
  },
  lexical_clarity: {
    id: "lexical_clarity",
    label: "Lexical Clarity",
    badge: "Dyslexia-Friendly Reading",
    shortTag: "LEXICAL CLARITY",
    summary: "Soft vellum plate, wider letter/word spacing, horizontal guide rule, zero glare.",
    tutorSummary: "Short active sentences (<=16 words), plain-word formula readouts, lookalike symbol alerts.",
    defaults: {
      viewLayout: "sheet",
      lineHeight: 1.9,
      measureCh: 48,
      fontSizeRem: 1.08,
      letterSpacingEm: 0.03,
      wordSpacingEm: 0.1,
      readingAid: "guide_rule",
      plateSurface: "#F4EFE6",
      density: "balanced",
      reducedMotion: false,
      ledgerEquations: false,
    },
  },
  direct_literal: {
    id: "direct_literal",
    label: "Direct & Literal",
    badge: "Autism / Zero Ambiguity",
    shortTag: "DIRECT & LITERAL",
    summary: "Explicit specification labels, calm low-motion surface, zero vague metaphors.",
    tutorSummary: "No figurative analogies or filler. States exact definitions, validity domains, and line-level errors.",
    defaults: {
      viewLayout: "sheet",
      lineHeight: 1.65,
      measureCh: 58,
      fontSizeRem: 1,
      letterSpacingEm: 0,
      wordSpacingEm: 0,
      readingAid: "none",
      plateSurface: "#FFFFFF",
      density: "balanced",
      reducedMotion: true,
      ledgerEquations: false,
    },
  },
  scaffolded_mastery: {
    id: "scaffolded_mastery",
    label: "Step Scaffolding",
    badge: "Dyscalculia / Working Memory",
    shortTag: "STEP SCAFFOLD",
    summary: "Numbered ledger rows for worked proofs with highlighted signs and exponents.",
    tutorSummary: "Socratic checkpoints: Given + SI units -> Target formula -> First substitution. Audits signs & units.",
    defaults: {
      viewLayout: "deck",
      lineHeight: 1.8,
      measureCh: 54,
      fontSizeRem: 1.03,
      letterSpacingEm: 0.01,
      wordSpacingEm: 0.03,
      readingAid: "focus_mask",
      plateSurface: "#FFFFFF",
      density: "concise",
      reducedMotion: false,
      ledgerEquations: true,
    },
  },
};

export const PRESET_LIST = Object.values(COGNITIVE_PRESETS);

export const DEFAULT_CALIBRATION = {
  preset: "deep_academic",
  ...COGNITIVE_PRESETS.deep_academic.defaults,
  stance: "guided", // "direct" | "guided" | "socratic"
  tone: "blunt", // "blunt" | "warm" | "examiner"
  examFormat: "theory", // "cbt" | "theory" | "viva"
  analogyDomain: "none",
  customNote: "",
};

export const ANALOGY_DOMAINS = [
  { id: "none", label: "Pure Technical" },
  { id: "engineering & systems", label: "Engineering" },
  { id: "everyday life", label: "Everyday Life" },
  { id: "gaming & strategy", label: "Gaming" },
  { id: "sports & motion", label: "Sports" },
];

export function applyPresetToCalibration(prev, presetId) {
  const preset = COGNITIVE_PRESETS[presetId] || COGNITIVE_PRESETS.deep_academic;
  return {
    ...prev,
    preset: preset.id,
    ...preset.defaults,
  };
}

export function getZoneLabels(presetId) {
  if (presetId === "direct_literal") {
    return {
      concept: "01 / FORMAL DEFINITION",
      formulas: "02 / EQUATIONS & VALIDITY CONDITIONS",
      tips: "03 / INVARIANTS & CONSTRAINTS",
      proof: "04 / WORKED DERIVATION",
    };
  }
  return {
    concept: "01 / PRINCIPLE",
    formulas: "02 / FORMULA SPECIFICATION",
    tips: "03 / FIELD INVARIANTS & EXAM TRAPS",
    proof: "04 / WORKED PROOF",
  };
}
