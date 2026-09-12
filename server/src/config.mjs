import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
export const serverRoot = path.resolve(currentDirectory, '..');

function loadEnvFile(filePath = path.join(serverRoot, '.env')) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separator = trimmed.indexOf('=');
    if (separator < 1) continue;
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvFile();

function integer(name, fallback) {
  const value = Number.parseInt(process.env[name] || String(fallback), 10);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`Invalid positive integer in ${name}`);
  return value;
}

function oneOf(name, fallback, allowed) {
  const value = process.env[name] || fallback;
  if (!allowed.includes(value)) throw new Error(`${name} must be one of: ${allowed.join(', ')}`);
  return value;
}

export const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  host: process.env.HOST || '0.0.0.0',
  port: integer('PORT', 8787),
  databaseUrl: process.env.DATABASE_URL || '',
  serverApiKey: process.env.SERVER_API_KEY || '',
  openAiApiKey: process.env.OPENAI_API_KEY || '',
  openAiModel: process.env.OPENAI_MODEL || 'gpt-5-mini',
  openAiEmbeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
  openAiBaseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
  booksDirectory: path.resolve(serverRoot, process.env.BOOKS_DIR || './data/books'),
  pdfToTextBin: process.env.PDFTOTEXT_BIN || 'pdftotext',
  pdfInfoBin: process.env.PDFINFO_BIN || 'pdfinfo',
  pdfToPpmBin: process.env.PDFTOPPM_BIN || 'pdftoppm',
  tesseractBin: process.env.TESSERACT_BIN || 'tesseract',
  ocrLanguage: process.env.OCR_LANG || 'ara+eng',
  ocrMode: oneOf('OCR_MODE', 'auto', ['auto', 'always', 'never']),
  maxPdfBytes: integer('MAX_PDF_BYTES', 50 * 1024 * 1024),
  maxPdfPages: integer('MAX_PDF_PAGES', 500),
  requestTimeoutMs: integer('REQUEST_TIMEOUT_MS', 120000),
  corsOrigins: (process.env.CORS_ORIGINS || 'null,http://localhost:4173,http://127.0.0.1:4173')
    .split(',').map((value) => value.trim()).filter(Boolean)
});

export function assertRuntimeConfiguration({ requireAi = false } = {}) {
  const missing = [];
  if (!config.databaseUrl) missing.push('DATABASE_URL');
  if (!config.serverApiKey) missing.push('SERVER_API_KEY');
  if (requireAi && !config.openAiApiKey) missing.push('OPENAI_API_KEY');
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}
