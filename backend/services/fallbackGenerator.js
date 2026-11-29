/**
 * Rule-based study-set generator used when no AI key is configured (or the AI call fails).
 * Produces short key points, an example, and exactly 10 fill-in-the-blank questions.
 */
const STOPWORDS = new Set(
  `about above after again against because before being below between could does doing during each
  from further having here into itself just more most other ought over same should some such than that
  their theirs them themselves then there these they this those through under until very were what when
  where which while whom with would your yours also have will been many much only used using uses like
  make makes made can cannot it's its the and for are but not you all any our out one two may often`.split(/\s+/),
);

const splitSentences = (text) =>
  text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+|\n+|•|\u2022/)
    .map((s) => s.replace(/^[-*\d.)\s]+/, '').trim())
    .filter((s) => s.length >= 15);

export function extractKeywords(text) {
  const counts = new Map();
  for (const word of text.match(/[A-Za-z][A-Za-z-]{3,}/g) ?? []) {
    const key = word.toLowerCase();
    if (STOPWORDS.has(key)) continue;
    counts.set(key, { word, count: (counts.get(key)?.count ?? 0) + 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || b.word.length - a.word.length).map((v) => v.word);
}

const truncate = (s, max) => (s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, '')}…` : s);

function shuffle(array, seed) {
  const result = [...array];
  let s = seed;
  for (let i = result.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function buildOptions(answer, pool, seed) {
  const generic = ['None of the above', 'Not mentioned in the notes', 'Cannot be determined'];
  const distractors = [];
  for (const candidate of shuffle(pool, seed)) {
    if (distractors.length === 3) break;
    if (candidate.toLowerCase() !== answer.toLowerCase() && !distractors.some((d) => d.toLowerCase() === candidate.toLowerCase())) {
      distractors.push(candidate);
    }
  }
  for (const g of generic) if (distractors.length < 3) distractors.push(g);

  const options = shuffle([answer, ...distractors], seed + 7);
  return { options, correctIndex: options.indexOf(answer) };
}

export function generateFallbackStudySet(topic, { keywordPool = [] } = {}) {
  const sentences = splitSentences(topic.content);
  const keywords = extractKeywords(topic.content);
  const pool = [...new Set([...keywords, ...keywordPool])];

  const keyPoints = sentences
    .filter((s) => s.length <= 220)
    .slice(0, 5)
    .map((s) => truncate(s.replace(/[.!?]+$/, ''), 110));
  if (!keyPoints.length) keyPoints.push(truncate(topic.content.replace(/\s+/g, ' '), 110));

  const exampleSentence =
    sentences.find((s) => /\b(e\.g\.|for example|for instance|such as|example)\b/i.test(s)) ?? sentences[1] ?? sentences[0];
  const example = exampleSentence
    ? truncate(exampleSentence, 200)
    : `Think of "${topic.title}" as one idea you could explain to a friend in a single sentence.`;

  const questions = [];
  const usedPairs = new Set();
  let seed = topic.title.length * 31 + topic.content.length;

  // Fill-in-the-blank questions built from the notes.
  for (let pass = 0; pass < 3 && questions.length < 10; pass += 1) {
    for (const sentence of sentences) {
      if (questions.length >= 10) break;
      const candidates = (sentence.match(/[A-Za-z][A-Za-z-]{3,}/g) ?? []).filter((w) => !STOPWORDS.has(w.toLowerCase()));
      const answer = candidates.sort((a, b) => b.length - a.length)[pass];
      if (!answer || usedPairs.has(`${sentence}|${answer}`)) continue;
      usedPairs.add(`${sentence}|${answer}`);
      seed += 13;
      const blanked = truncate(sentence.replace(new RegExp(`\\b${answer}\\b`), '_____'), 220);
      questions.push({ question: `Fill in the blank: ${blanked}`, ...buildOptions(answer, pool, seed) });
    }
  }

  // Top up with keyword-recognition questions if the notes are very short.
  let k = 0;
  while (questions.length < 10) {
    const answer = keywords[k % Math.max(keywords.length, 1)] ?? topic.title;
    seed += 17;
    questions.push({
      question: `Which of these terms appears in your notes on "${topic.title}"? (${questions.length + 1})`,
      ...buildOptions(answer, ['Photosynthesis', 'Algorithm', 'Renaissance', 'Equilibrium', 'Metaphor', ...pool.filter((w) => !keywords.includes(w))], seed),
    });
    k += 1;
  }

  return { keyPoints, example, questions };
}
