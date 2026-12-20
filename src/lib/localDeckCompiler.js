import { slugify } from "../data/courses";

const FORMULA_PATTERN =
  /[=≈≠≤≥→∝∫∑√Δ∂∇]|(\b[A-Za-z]_[A-Za-z0-9]+\b)|(\b(sin|cos|tan|ln|log|lim|int|for|while|if|elif|const|#define)\b)/;

const TIP_CUE_PATTERN =
  /^(note|nb|remember|always|never|warning|key|important|trap|tip|hint|caution|rule|check)\b/i;

const HEADING_PATTERN =
  /^(#{1,3}\s+.+|(?:lecture|topic|unit|module|chapter|section)\s+\d+[:.\-\s]+.+|\d+(?:\.\d+)?[.)]\s+[A-Z].{3,80}|[A-Z][A-Z0-9\s,&:/-]{5,65})$/;

export function chunkRawText(rawText, sourceLabel = "Notes") {
  const normalized = String(rawText || "").replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const chunks = [];
  let buffer = "";
  let currentLocator = sourceLabel;
  let idx = 1;

  const flush = () => {
    const text = buffer.trim();
    if (!text) return;
    chunks.push({
      id: `S${idx}`,
      locator: currentLocator.slice(0, 48),
      text: text.slice(0, 2200),
    });
    idx += 1;
    buffer = "";
  };

  for (const block of blocks) {
    const firstLine = block.split("\n")[0].trim();
    const isHeading = HEADING_PATTERN.test(firstLine) && firstLine.length < 90;

    if (isHeading && buffer.length > 240) {
      flush();
    }
    if (isHeading) {
      currentLocator = firstLine.replace(/^#+\s*/, "").trim();
    }

    if (buffer.length + block.length > 1300 && buffer.length > 0) {
      flush();
    }
    buffer = buffer ? `${buffer}\n\n${block}` : block;
  }
  flush();

  return chunks;
}

export function compileNotesLocally({ title, subtitle, rawText, chunks = [] }) {
  const normalized = String(rawText || "").replace(/\r\n/g, "\n").trim();
  const safeTitle = (title || "Imported Notes").trim().slice(0, 60);
  const safeSub = (subtitle || "Custom Study Deck").trim().slice(0, 90);
  const courseId = `custom-${slugify(safeTitle)}-${Date.now().toString(36).slice(-4)}`;

  const sections = splitIntoSections(normalized, safeTitle);
  const topics = sections.slice(0, 10).map((sec, i) => {
    const lines = sec.body
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const formulas = [];
    const tips = [];
    const proseLines = [];

    let egQ = "";
    let egA = "";
    let inSolution = false;
    let inQuestion = false;

    for (const line of lines) {
      if (/^(example|ex\.|problem|question|q)\s*\d*\s*[:.-]/i.test(line) && !egQ) {
        inQuestion = true;
        inSolution = false;
        egQ = line.replace(/^(example|ex\.|problem|question|q)\s*\d*\s*[:.-]\s*/i, "").trim();
        continue;
      }
      if (/^(solution|soln|answer|proof|a)\s*[:.-]/i.test(line) && !egA) {
        inSolution = true;
        inQuestion = false;
        egA = line.replace(/^(solution|soln|answer|proof|a)\s*[:.-]\s*/i, "").trim();
        continue;
      }
      if (inSolution && egA.length < 600) {
        egA += `\n${line}`;
        continue;
      }
      if (inQuestion && egQ.length < 320 && !FORMULA_PATTERN.test(line)) {
        egQ += ` ${line}`;
        continue;
      }

      const stripped = line.replace(/^[-*•]\s*/, "").trim();
      if (
        TIP_CUE_PATTERN.test(stripped) &&
        stripped.length > 12 &&
        stripped.length <= 240 &&
        tips.length < 5
      ) {
        tips.push(stripped);
      } else if (stripped.length <= 120 && FORMULA_PATTERN.test(stripped) && formulas.length < 7) {
        formulas.push(stripped);
      } else if (
        /^[-*•]\s+/.test(line) &&
        stripped.length > 14 &&
        stripped.length <= 220 &&
        tips.length < 5
      ) {
        tips.push(stripped);
      } else if (
        stripped.includes(":") &&
        stripped.indexOf(":") < 42 &&
        stripped.length <= 150 &&
        formulas.length < 7
      ) {
        formulas.push(stripped);
      } else if (stripped.length > 20) {
        proseLines.push(stripped);
      }
    }

    const concept =
      proseLines.slice(0, 3).join(" ").slice(0, 460) ||
      sec.body.slice(0, 360).replace(/\s+/g, " ").trim();

    if (formulas.length === 0 && proseLines.length > 1) {
      proseLines.slice(1, 4).forEach((p) => {
        if (p.length <= 140) formulas.push(p);
      });
    }

    if (tips.length === 0) {
      tips.push(
        `Verify the conditions and units for ${sec.heading} before applying shortcuts.`,
        "Write down the governing relation first before substituting numbers."
      );
    }

    if (!egQ) {
      egQ = `Without looking above, state the governing principle, key relations, and main exam trap for ${sec.heading}.`;
    }
    if (!egA) {
      const answerLines = [
        ...formulas.slice(0, 4),
        ...(tips.slice(0, 2).map((t) => `Note: ${t}`)),
      ];
      egA = answerLines.join("\n") || concept;
    }

    const matchedChunk = chunks[Math.min(i, Math.max(0, chunks.length - 1))];
    return {
      id: `${courseId}:${String(i + 1).padStart(2, "0")}-${slugify(sec.heading)}`,
      title: sec.heading.slice(0, 88),
      concept,
      formulas: formulas.length ? formulas : [sec.heading],
      tips,
      eg: { q: egQ.trim(), a: egA.trim() },
      sourceRefs: matchedChunk ? [`${matchedChunk.id} · ${matchedChunk.locator}`] : [],
    };
  });

  return {
    id: courseId,
    name: safeTitle,
    sub: safeSub,
    builtin: false,
    source: "imported-local",
    createdAt: new Date().toISOString(),
    topics,
  };
}

function splitIntoSections(text, fallbackTitle) {
  const lines = text.split("\n");
  const sections = [];
  let currentHeading = "";
  let currentLines = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const looksLikeHeading =
      trimmed.length >= 3 &&
      trimmed.length <= 85 &&
      HEADING_PATTERN.test(trimmed) &&
      !trimmed.endsWith(".");

    if (looksLikeHeading) {
      if (currentLines.join(" ").trim().length > 40) {
        sections.push({
          heading: currentHeading || `${fallbackTitle} — Part ${sections.length + 1}`,
          body: currentLines.join("\n").trim(),
        });
        currentLines = [];
      }
      currentHeading = trimmed.replace(/^#+\s*/, "").trim();
    } else {
      currentLines.push(rawLine);
    }
  }

  if (currentLines.join(" ").trim().length > 0) {
    sections.push({
      heading: currentHeading || fallbackTitle,
      body: currentLines.join("\n").trim(),
    });
  }

  if (sections.length === 1 && sections[0].body.length > 2200) {
    const paragraphs = sections[0].body.split(/\n{2,}/).filter((p) => p.trim());
    const grouped = [];
    let acc = [];
    let len = 0;
    for (const p of paragraphs) {
      if (len + p.length > 1400 && acc.length > 0) {
        const firstSentence = acc[0].split(/[.!?]/)[0].trim().slice(0, 64);
        grouped.push({
          heading: firstSentence || `${fallbackTitle} — Section ${grouped.length + 1}`,
          body: acc.join("\n\n"),
        });
        acc = [];
        len = 0;
      }
      acc.push(p);
      len += p.length;
    }
    if (acc.length > 0) {
      const firstSentence = acc[0].split(/[.!?]/)[0].trim().slice(0, 64);
      grouped.push({
        heading: firstSentence || `${fallbackTitle} — Section ${grouped.length + 1}`,
        body: acc.join("\n\n"),
      });
    }
    return grouped;
  }

  return sections.length ? sections : [{ heading: fallbackTitle, body: text }];
}
