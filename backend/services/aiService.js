/**
 * LLM integration. Works with any OpenAI-compatible Chat Completions API:
 *   AI_API_KEY   (required to enable AI)
 *   AI_BASE_URL  (default https://api.openai.com/v1)
 *   AI_MODEL     (default gpt-4o-mini — must support vision for the image fallback)
 * When AI is not configured, a rule-based generator keeps the app working.
 */
import { generateFallbackStudySet } from './fallbackGenerator.js';

const BASE_URL = () => (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
const MODEL = () => process.env.AI_MODEL || 'gpt-4o-mini';

export const isAIConfigured = () => Boolean(process.env.AI_API_KEY);

async function chatJSON(messages, { timeoutMs = 60000 } = {}) {
  const response = await fetch(`${BASE_URL()}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
    body: JSON.stringify({ model: MODEL(), messages, temperature: 0.4, response_format: { type: 'json_object' } }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`AI request failed (${response.status}): ${detail.slice(0, 200)}`);
  }
  const data = await response.json();
  return JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
}

const SYSTEM_PROMPT = `You are a friendly, precise teacher who turns study notes into revision material.
Only use facts found in the provided notes. Respond with JSON only.`;

function buildPrompt(topic) {
  return `Topic: "${topic.title}"
Notes:
"""
${topic.content}
"""

Return JSON with this exact shape:
{
  "keyPoints": string[],   // 3 to 6 short bullet points, max 15 words each
  "example": string,       // ONE easy, concrete example that illustrates the topic (max 40 words)
  "questions": [           // EXACTLY 10 multiple-choice questions
    { "question": string, "options": [string, string, string, string], "correctIndex": 0 | 1 | 2 | 3 }
  ]
}
Rules: each question has exactly 4 distinct options and one correct answer; vary the position of the correct answer; no "all of the above".`;
}

function sanitizeQuestions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q) => ({
      question: String(q?.question ?? '').trim(),
      options: Array.isArray(q?.options) ? q.options.map((o) => String(o).trim()).slice(0, 4) : [],
      correctIndex: Number(q?.correctIndex),
    }))
    .filter(
      (q) =>
        q.question &&
        q.options.length === 4 &&
        new Set(q.options.map((o) => o.toLowerCase())).size === 4 &&
        Number.isInteger(q.correctIndex) &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3,
    );
}

/**
 * Builds { keyPoints, example, questions[10] } for one topic.
 * `context.keywordPool` is used by the fallback generator for distractor options.
 */
export async function generateStudySet(topic, context = {}) {
  const fallback = () => generateFallbackStudySet(topic, context);
  if (!isAIConfigured()) return fallback();

  try {
    const json = await chatJSON([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildPrompt(topic) },
    ]);

    const keyPoints = (Array.isArray(json.keyPoints) ? json.keyPoints : [])
      .map((p) => String(p).trim())
      .filter(Boolean)
      .slice(0, 6);
    const example = String(json.example ?? '').trim();
    let questions = sanitizeQuestions(json.questions).slice(0, 10);

    const backup = fallback();
    // Top up with rule-based questions if the model returned fewer than 10 valid ones.
    if (questions.length < 10) questions = [...questions, ...backup.questions].slice(0, 10);

    return {
      keyPoints: keyPoints.length ? keyPoints : backup.keyPoints,
      example: example || backup.example,
      questions,
    };
  } catch (error) {
    console.warn(`[ai] Falling back to rule-based generation for "${topic.title}":`, error.message);
    return fallback();
  }
}

/** Vision fallback for images where OCR found nothing usable. Returns [{ title, content }]. */
export async function extractTopicsFromImage(buffer, mimetype) {
  if (!isAIConfigured()) return [];
  try {
    const json = await chatJSON(
      [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Read all text in this image. Lines written in a visibly bigger font are topic headings; the text beneath each heading is its content. Return JSON: { "topics": [{ "title": string, "content": string }] }.',
            },
            { type: 'image_url', image_url: { url: `data:${mimetype};base64,${buffer.toString('base64')}` } },
          ],
        },
      ],
      { timeoutMs: 90000 },
    );
    return (Array.isArray(json.topics) ? json.topics : [])
      .map((t) => ({ title: String(t.title ?? '').trim(), content: String(t.content ?? '').trim() }))
      .filter((t) => t.title && t.content.length > 20);
  } catch (error) {
    console.warn('[ai] Vision extraction failed:', error.message);
    return [];
  }
}
