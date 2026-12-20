import { isTopicDue, formatExamCountdown } from "./retention";

function buildFormulaPrompt(formula, topicTitle, index) {
  const raw = String(formula || "").trim();
  const colonIdx = raw.indexOf(":");
  if (colonIdx > 1 && colonIdx < 48) {
    const label = raw.slice(0, colonIdx).trim();
    return {
      prompt: `State the relation for **${label}** in **${topicTitle}**.`,
      answer: raw,
    };
  }

  const eqIdx = raw.indexOf("=");
  if (eqIdx > 0 && eqIdx < 36) {
    const lhs = raw.slice(0, eqIdx).trim();
    return {
      prompt: `Recall the full governing equation for \`${lhs}\` in **${topicTitle}**.`,
      answer: raw,
    };
  }

  return {
    prompt: `Write out key relation #${index + 1} for **${topicTitle}**.`,
    answer: raw,
  };
}

function buildTopicCards(course, topic) {
  const cards = [];
  const formulas = Array.isArray(topic.formulas) ? topic.formulas.filter(Boolean) : [];
  const tips = Array.isArray(topic.tips) ? topic.tips.filter(Boolean) : [];
  const firstSentence = String(topic.concept || "").split(/[.!?]/)[0]?.trim() || "";

  formulas.slice(0, 2).forEach((formula, idx) => {
    const { prompt, answer } = buildFormulaPrompt(formula, topic.title, idx);
    cards.push({
      id: `${topic.id}:sprint:formula:${idx}`,
      courseId: course.id,
      courseName: course.name,
      topicId: topic.id,
      topicTitle: topic.title,
      kind: "formula",
      prompt,
      answer,
      hint: tips[0] || firstSentence,
    });
  });

  if (tips.length > 0) {
    cards.push({
      id: `${topic.id}:sprint:trap:0`,
      courseId: course.id,
      courseName: course.name,
      topicId: topic.id,
      topicTitle: topic.title,
      kind: "trap",
      prompt: `Name the critical exam trap, boundary condition, or sign/unit check for **${topic.title}**.`,
      answer: tips
        .slice(0, 2)
        .map((t) => `- ${t}`)
        .join("\n"),
      hint: formulas[0] ? `Linked relation: ${formulas[0]}` : firstSentence,
    });
  }

  if (topic.eg?.q && topic.eg?.a) {
    const lines = String(topic.eg.a)
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const setupLine = lines[0] || "";
    const answerText =
      lines.length > 1
        ? `**Setup Line:** ${setupLine}\n\n${topic.eg.a}`
        : topic.eg.a;

    cards.push({
      id: `${topic.id}:sprint:proof:0`,
      courseId: course.id,
      courseName: course.name,
      topicId: topic.id,
      topicTitle: topic.title,
      kind: "proof",
      prompt: `State the opening setup and governing principle for this worked problem:\n\n${topic.eg.q}`,
      answer: answerText,
      hint: setupLine ? `Starts with: ${setupLine.slice(0, 80)}` : "",
    });
  }

  if (topic.concept) {
    cards.push({
      id: `${topic.id}:sprint:concept:0`,
      courseId: course.id,
      courseName: course.name,
      topicId: topic.id,
      topicTitle: topic.title,
      kind: "concept",
      prompt: `State the core principle behind **${topic.title}** and when it applies.`,
      answer: topic.concept,
      hint: formulas[0] ? `Key formula: ${formulas[0]}` : tips[0] || "",
    });
  }

  return cards;
}

function getPreferredKindOrder(filterTag) {
  switch (filterTag) {
    case "Wrong Formula":
      return ["formula", "proof", "trap", "concept"];
    case "Sign / Algebra Error":
      return ["proof", "formula", "trap", "concept"];
    case "Unit Conversion":
      return ["trap", "formula", "proof", "concept"];
    case "Concept Gap":
      return ["concept", "trap", "formula", "proof"];
    case "Skipped Condition":
      return ["trap", "concept", "proof", "formula"];
    default:
      return ["formula", "trap", "proof", "concept"];
  }
}

function scoreTopicUrgency({
  course,
  topic,
  activeCourseId,
  marks,
  schedule,
  mistakes,
  examSoon,
  filterTag,
  nowMs,
}) {
  let score = 0;
  const mark = marks?.[topic.id];
  const entry = schedule?.[topic.id];

  if (isTopicDue(topic.id, mark, schedule, nowMs)) {
    score += 50;
  }
  if (mark === "review") {
    score += 30;
  }
  if (!mark && !entry?.reviews) {
    score += 10;
  }
  if (examSoon) {
    score += 25;
  }

  if (Array.isArray(mistakes)) {
    for (const m of mistakes) {
      if (!m) continue;
      const matchesTopic =
        m.topicId === topic.id ||
        (m.courseId === course.id && m.topicTitle === topic.title);
      if (!matchesTopic) continue;
      score += filterTag && m.tag === filterTag ? 40 : 20;
    }
  }

  if (activeCourseId && course.id === activeCourseId) {
    score += 5;
  }

  return score;
}

/**
 * Deterministically compiles an offline active-recall sprint deck ordered by topic urgency.
 */
export function buildSprintDeck({
  courses = [],
  activeCourseId = null,
  marks = {},
  schedule = {},
  mistakes = [],
  examDates = {},
  filterTag = null,
  maxCards = 15,
} = {}) {
  if (!Array.isArray(courses) || courses.length === 0 || maxCards <= 0) {
    return [];
  }

  const nowMs = Date.now();
  const kindOrder = getPreferredKindOrder(filterTag);
  const kindRank = new Map(kindOrder.map((k, idx) => [k, idx]));

  const scoredTopics = [];
  courses.forEach((course, courseIdx) => {
    const topics = Array.isArray(course?.topics) ? course.topics : [];
    const countdown = formatExamCountdown(examDates?.[course?.id]);
    const examSoon = Boolean(countdown && countdown.days >= 0 && countdown.days <= 7);

    topics.forEach((topic, topicIdx) => {
      if (!topic || !topic.id) return;
      const cards = buildTopicCards(course, topic);
      if (cards.length === 0) return;

      cards.sort((a, b) => (kindRank.get(a.kind) ?? 99) - (kindRank.get(b.kind) ?? 99));

      const urgency = scoreTopicUrgency({
        course,
        topic,
        activeCourseId,
        marks,
        schedule,
        mistakes,
        examSoon,
        filterTag,
        nowMs,
      });

      scoredTopics.push({
        urgency,
        courseIdx,
        topicIdx,
        cards,
      });
    });
  });

  scoredTopics.sort(
    (a, b) =>
      b.urgency - a.urgency ||
      a.courseIdx - b.courseIdx ||
      a.topicIdx - b.topicIdx
  );

  // Round-robin pick across prioritized topics so every urgent topic is represented
  const deck = [];
  let layer = 0;
  while (deck.length < maxCards) {
    let addedInLayer = false;
    for (const item of scoredTopics) {
      if (layer < item.cards.length) {
        deck.push(item.cards[layer]);
        addedInLayer = true;
        if (deck.length >= maxCards) break;
      }
    }
    if (!addedInLayer) break;
    layer += 1;
  }

  return deck;
}
