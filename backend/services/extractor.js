/**
 * Text extraction that preserves font sizes.
 * Every extractor returns an array of lines: [{ text: string, size: number }].
 * `size` is a relative font size (points for PDF/DOCX, pixel line height for images),
 * which is all the topic parser needs to tell headings from body text.
 */
import JSZip from 'jszip';
import mammoth from 'mammoth';

/* ------------------------------------------------------------------ */
/* PDF — pdfjs-dist exposes each text run with its transform matrix.   */
/* ------------------------------------------------------------------ */
async function extractPdf(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    disableFontFace: true,
    isEvalSupported: false,
    useSystemFonts: false,
    verbosity: 0,
  }).promise;

  const lines = [];
  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const content = await page.getTextContent();

    let current = null;
    const flush = () => {
      if (current && current.text.trim()) lines.push({ text: current.text.trim(), size: current.size });
      current = null;
    };

    for (const item of content.items) {
      if (typeof item.str !== 'string') continue;
      const [, b, c, d, , y] = item.transform;
      // Font size = vertical scale of the text matrix.
      const size = Math.round(Math.hypot(c, d) * 10) / 10 || Math.abs(b) || 0;
      const hasText = item.str.trim().length > 0;

      // A new line starts when the baseline moves noticeably.
      if (current && hasText && Math.abs(current.y - y) > Math.max(current.size, size) * 0.5) flush();

      if (!current) current = { text: '', size: 0, y };
      current.text += item.str;
      if (hasText) current.size = Math.max(current.size, size);
      if (item.hasEOL) {
        flush();
      }
    }
    flush();
    page.cleanup();
  }
  await doc.destroy();
  return lines;
}

/* ------------------------------------------------------------------ */
/* DOCX — read run sizes (w:sz, in half-points) straight from the XML. */
/* mammoth is used as a plain-text fallback for unusual documents.     */
/* ------------------------------------------------------------------ */
const decodeXml = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

function parseStyles(stylesXml) {
  const defaultMatch = stylesXml.match(/<w:docDefaults>[\s\S]*?<w:sz w:val="(\d+)"/);
  const defaultSize = defaultMatch ? Number(defaultMatch[1]) / 2 : 11;
  const styles = new Map();

  for (const match of stylesXml.matchAll(/<w:style\b[^>]*w:styleId="([^"]+)"[^>]*>([\s\S]*?)<\/w:style>/g)) {
    const [, id, body] = match;
    const size = body.match(/<w:sz w:val="(\d+)"/);
    const basedOn = body.match(/<w:basedOn w:val="([^"]+)"/);
    styles.set(id, { size: size ? Number(size[1]) / 2 : null, basedOn: basedOn?.[1] ?? null });
  }

  const resolve = (id, depth = 0) => {
    if (!id || depth > 10) return null;
    const style = styles.get(id);
    if (!style) return null;
    return style.size ?? resolve(style.basedOn, depth + 1);
  };

  return { defaultSize, resolve };
}

async function extractDocx(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  const documentXml = await zip.file('word/document.xml')?.async('string');
  if (!documentXml) return [];
  const stylesXml = (await zip.file('word/styles.xml')?.async('string')) ?? '';
  const { defaultSize, resolve } = parseStyles(stylesXml);

  const lines = [];
  for (const [paragraph] of documentXml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)) {
    const styleId = paragraph.match(/<w:pStyle w:val="([^"]+)"/)?.[1];
    let styleSize = resolve(styleId);
    // Heading styles with no explicit size still render larger in Word.
    if (!styleSize && /^(heading|title)/i.test(styleId ?? '')) {
      const level = Number(styleId.match(/\d+/)?.[0] ?? 1);
      styleSize = defaultSize * Math.max(1.2, 2 - level * 0.2);
    }

    let text = '';
    let size = 0;
    for (const [run] of paragraph.matchAll(/<w:r[ >][\s\S]*?<\/w:r>/g)) {
      const runText = [...run.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>/g)]
        .map((m) => (m[1] !== undefined ? decodeXml(m[1]) : ' '))
        .join('');
      if (!runText) continue;
      const runSize = run.match(/<w:sz w:val="(\d+)"/);
      const effective = runSize ? Number(runSize[1]) / 2 : styleSize ?? defaultSize;
      text += runText;
      if (runText.trim()) size = Math.max(size, effective);
    }

    if (text.trim()) lines.push({ text: text.trim(), size: size || defaultSize });
  }

  if (lines.length) return lines;

  // Fallback: plain text without size information.
  const { value } = await mammoth.extractRawText({ buffer });
  return value
    .split(/\n+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ({ text: t, size: 11 }));
}

/* ------------------------------------------------------------------ */
/* Images — OCR with tesseract.js; line height approximates font size. */
/* ------------------------------------------------------------------ */
async function extractImage(buffer) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng');
  try {
    const { data } = await worker.recognize(buffer, {}, { blocks: true, text: false });
    const lines = [];
    for (const block of data.blocks ?? []) {
      for (const paragraph of block.paragraphs ?? []) {
        for (const line of paragraph.lines ?? []) {
          const text = line.text?.replace(/\s+/g, ' ').trim();
          if (!text || line.confidence < 35) continue;
          const height = line.rowAttributes?.row_height || line.bbox.y1 - line.bbox.y0;
          lines.push({ text, size: Math.round(height) });
        }
      }
    }
    return lines;
  } finally {
    await worker.terminate();
  }
}

export async function extractLines(buffer, fileType) {
  switch (fileType) {
    case 'pdf':
      return extractPdf(buffer);
    case 'docx':
      return extractDocx(buffer);
    case 'image':
      return extractImage(buffer);
    default:
      return [];
  }
}
