import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { config } from '../config.mjs';

const execFileAsync = promisify(execFile);

async function run(binary, args, options = {}) {
  try {
    return await execFileAsync(binary, args, {
      encoding: 'utf8',
      maxBuffer: 128 * 1024 * 1024,
      timeout: 15 * 60 * 1000,
      ...options
    });
  } catch (error) {
    const detail = error.stderr?.trim() || error.message;
    throw new Error(`${binary} failed: ${detail}`);
  }
}

export async function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  const handle = await fs.open(filePath, 'r');
  try {
    for await (const chunk of handle.createReadStream()) hash.update(chunk);
  } finally {
    await handle.close();
  }
  return hash.digest('hex');
}

export async function inspectPdf(filePath) {
  const stat = await fs.stat(filePath);
  if (!stat.isFile()) throw new Error('PDF path is not a file');
  if (stat.size > config.maxPdfBytes) throw new Error(`PDF exceeds MAX_PDF_BYTES (${config.maxPdfBytes})`);
  const headerHandle = await fs.open(filePath, 'r');
  const header = Buffer.alloc(5);
  try {
    await headerHandle.read(header, 0, 5, 0);
  } finally {
    await headerHandle.close();
  }
  if (header.toString('ascii') !== '%PDF-') throw new Error('Uploaded file is not a valid PDF');
  const [{ stdout }, sha256] = await Promise.all([
    run(config.pdfInfoBin, [filePath]),
    sha256File(filePath)
  ]);
  const pages = Number.parseInt(stdout.match(/^Pages:\s+(\d+)/m)?.[1] || '0', 10);
  if (!pages || pages > config.maxPdfPages) throw new Error(`Invalid or excessive PDF page count: ${pages}`);
  return { sha256, sizeBytes: stat.size, pageCount: pages };
}

function cleanText(text) {
  return text
    .normalize('NFKC')
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\uFFFD/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

function extractedTextIsWeak(pages) {
  const text = pages.join('\n');
  const visible = text.replace(/\s/g, '').length;
  const arabic = (text.match(/[\u0600-\u06ff]/g) || []).length;
  const perPage = visible / Math.max(1, pages.length);
  return perPage < 180 || (visible > 0 && arabic / visible < 0.18);
}

async function extractWithPdfToText(filePath) {
  const { stdout } = await run(config.pdfToTextBin, ['-layout', filePath, '-']);
  const pages = stdout.split('\f').map(cleanText);
  if (pages.at(-1) === '') pages.pop();
  return pages;
}

async function ensureOcrLanguageAvailable() {
  const { stdout } = await run(config.tesseractBin, ['--list-langs']);
  const languages = new Set(stdout.split(/\r?\n/).map((line) => line.trim()));
  const requested = config.ocrLanguage.split('+');
  const missing = requested.filter((language) => !languages.has(language));
  if (missing.length) throw new Error(`Missing Tesseract OCR language data: ${missing.join(', ')}`);
}

async function extractWithOcr(filePath) {
  await ensureOcrLanguageAvailable();
  const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'moalem-pdf-'));
  try {
    const prefix = path.join(tempDirectory, 'page');
    await run(config.pdfToPpmBin, ['-jpeg', '-r', '220', filePath, prefix], { encoding: 'buffer' });
    const imageNames = (await fs.readdir(tempDirectory))
      .filter((name) => name.endsWith('.jpg'))
      .sort((left, right) => left.localeCompare(right, 'en', { numeric: true }));
    const pages = [];
    for (const imageName of imageNames) {
      const { stdout } = await run(config.tesseractBin, [
        path.join(tempDirectory, imageName),
        'stdout',
        '-l',
        config.ocrLanguage,
        '--psm',
        '6'
      ]);
      pages.push(cleanText(stdout));
    }
    return pages;
  } finally {
    await fs.rm(tempDirectory, { recursive: true, force: true });
  }
}

export async function extractPdfPages(filePath, requestedOcrMode = config.ocrMode) {
  const initialPages = await extractWithPdfToText(filePath);
  const shouldUseOcr = requestedOcrMode === 'always' || (requestedOcrMode === 'auto' && extractedTextIsWeak(initialPages));
  if (!shouldUseOcr) return { pages: initialPages, ocrUsed: false };
  if (requestedOcrMode === 'never') throw new Error('PDF text is not extractable and OCR_MODE is disabled');
  const ocrPages = await extractWithOcr(filePath);
  if (extractedTextIsWeak(ocrPages)) throw new Error('OCR completed but extracted text quality is insufficient');
  return { pages: ocrPages, ocrUsed: true };
}

function detectAbstractLevel(text) {
  if (/عدد|عددان|أعد|ألوان|شكل|صورة|لمس|قياس/.test(text)) return 1;
  if (/تجربة|ملاحظة|تصنيف|مقارنة|نموذج/.test(text)) return 2;
  if (/سبب|نتيجة|عقيدة|عبادة|قيمة|تفسير/.test(text)) return 3;
  if (/استنتاج|فرضية|تحليل|دليل/.test(text)) return 4;
  return 2;
}

function normalizeHeadingPart(value) {
  return value
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/[^\u0600-\u06ff0-9٠-٩،() -]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferLessonPageTitle(lines, pageText) {
  const compact = pageText.replace(/\s+/g, ' ');
  const hasLessonIdea = /فكر/.test(compact) && /(?:درس|د.{0,8}رس)/.test(compact);
  if (!hasLessonIdea) return null;
  const parts = lines.slice(0, 4)
    .map(normalizeHeadingPart)
    .filter((line) => line && /[\u0600-\u06ff]/.test(line) && !/فكر|درس|مفردات|اختبار/.test(line));
  if (!parts.length) return null;
  if (parts.length > 1 && !parts[0].startsWith('ال') && parts[1].startsWith('ال')) {
    return `${parts[1]}${parts[0]}`.slice(0, 100);
  }
  return parts.slice(0, 2).join('').slice(0, 100);
}

function chunks(text, maximum = 6000, overlap = 500) {
  const result = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(text.length, start + maximum);
    if (end < text.length) {
      const boundary = Math.max(text.lastIndexOf('\n', end), text.lastIndexOf('.', end));
      if (boundary > start + maximum * 0.6) end = boundary + 1;
    }
    result.push(text.slice(start, end).trim());
    if (end >= text.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return result.filter(Boolean);
}

export function segmentCurriculumPages(pages, documentRole = 'TEXTBOOK') {
  const nodes = [];
  let chapterTitle = 'مقدمة الكتاب';
  let conceptTitle = 'المحتوى التمهيدي';
  let pageStart = 1;
  let buffer = [];

  function flush(pageEnd) {
    const text = buffer.join('\n\n').trim();
    if (text.length < 80) {
      buffer = [];
      return;
    }
    for (const [index, chunk] of chunks(text).entries()) {
      nodes.push({
        chapterTitle,
        conceptTitle: index ? `${conceptTitle} - جزء ${index + 1}` : conceptTitle,
        rawTextContent: chunk,
        abstractLevel: detectAbstractLevel(chunk),
        pageStart,
        pageEnd,
        chunkOrder: index,
        metadata: { document_role: documentRole }
      });
    }
    buffer = [];
  }

  pages.forEach((pageText, index) => {
    const pageNumber = index + 1;
    const lines = pageText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const chapter = lines.find((line) => /(?:الفصل|الوحدة)\s*(?:الأول|الثاني|الثالث|الرابع|الخامس|السادس|\(?\d+\)?)/.test(line));
    const explicitConcept = lines.find((line) => /(?:الدرس|الموضوع)\s*(?:الأول|الثاني|الثالث|الرابع|الخامس|السادس|\(?\d+\)?)/.test(line));
    const inferredTitle = inferLessonPageTitle(lines, pageText);
    const concept = explicitConcept || inferredTitle;
    if (concept && buffer.length) flush(pageNumber - 1);
    if (chapter) chapterTitle = chapter.slice(0, 240);
    if (concept) {
      conceptTitle = concept.slice(0, 240);
      pageStart = pageNumber;
    } else if (!buffer.length) {
      pageStart = pageNumber;
    }
    buffer.push(pageText);
  });
  flush(pages.length);
  return nodes;
}
