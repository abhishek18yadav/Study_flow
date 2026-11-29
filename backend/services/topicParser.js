/**
 * Splits extracted lines into topics.
 * Rule: text written in a noticeably bigger font than the body text is a topic heading;
 * everything below it (until the next heading) is that topic's content.
 */
const HEADING_RATIO = 1.15; // heading must be at least 15% larger than body text
const MAX_HEADING_LENGTH = 120;
const MIN_CONTENT_LENGTH = 25;
const MAX_TOPICS = 15;
const MAX_CONTENT_CHARS = 6000;

/** Body size = the font size that covers the most characters. */
function detectBodySize(lines) {
  const weights = new Map();
  for (const { text, size } of lines) {
    const key = Math.round(size * 2) / 2;
    weights.set(key, (weights.get(key) ?? 0) + text.length);
  }
  let bodySize = 0;
  let best = -1;
  for (const [size, weight] of weights) {
    if (weight > best) {
      best = weight;
      bodySize = size;
    }
  }
  return bodySize;
}

export function segmentTopics(rawLines, fallbackTitle) {
  const lines = rawLines
    .map((l) => ({ text: l.text.replace(/\s+/g, ' ').trim(), size: Number(l.size) || 0 }))
    .filter((l) => l.text.length > 0);
  if (!lines.length) return [];

  const bodySize = detectBodySize(lines);
  const threshold = bodySize * HEADING_RATIO;

  const topics = [];
  let current = null;
  let previousWasHeading = false;

  for (const line of lines) {
    const isHeading = line.size >= threshold && line.text.length <= MAX_HEADING_LENGTH;

    if (isHeading) {
      // Consecutive heading lines with the same size are one wrapped heading.
      if (current && previousWasHeading && current.content.length === 0 && Math.abs(current.size - line.size) < 1) {
        current.title = `${current.title} ${line.text}`;
      } else {
        current = { title: line.text, size: line.size, content: [] };
        topics.push(current);
      }
      previousWasHeading = true;
      continue;
    }

    if (!current) {
      current = { title: fallbackTitle, size: bodySize, content: [] };
      topics.push(current);
    }
    current.content.push(line.text);
    previousWasHeading = false;
  }

  const result = topics
    .map((t) => ({
      title: t.title.replace(/[:.\-–—\s]+$/, '').slice(0, 140) || fallbackTitle,
      content: t.content.join('\n').slice(0, MAX_CONTENT_CHARS),
    }))
    // Headings without content (e.g. a document title above the first topic) are dropped.
    .filter((t) => t.content.replace(/\s/g, '').length >= MIN_CONTENT_LENGTH);

  if (result.length) return result.slice(0, MAX_TOPICS);

  // No usable headings: treat the whole document as one topic.
  const allText = lines.map((l) => l.text).join('\n');
  return allText.replace(/\s/g, '').length >= MIN_CONTENT_LENGTH
    ? [{ title: fallbackTitle, content: allText.slice(0, MAX_CONTENT_CHARS) }]
    : [];
}
