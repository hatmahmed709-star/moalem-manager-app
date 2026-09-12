import fs from 'node:fs/promises';
import path from 'node:path';
import { assertRuntimeConfiguration, serverRoot } from '../src/config.mjs';
import { closeDatabase } from '../src/db.mjs';
import { processCurriculumDocument, registerCurriculumDocument } from '../src/services/pdf-processing.mjs';
import { sha256File } from '../src/services/pdf-extractor.mjs';

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

assertRuntimeConfiguration();
const sourceDirectory = path.resolve(argument('--books-dir', path.join(serverRoot, 'data/books')));
const registerOnly = process.argv.includes('--register-only');
const manifest = JSON.parse(await fs.readFile(path.join(serverRoot, 'books/manifest.json'), 'utf8'));

try {
  for (const book of manifest.books) {
    const sourcePath = path.join(sourceDirectory, book.filename);
    const actualHash = await sha256File(sourcePath);
    if (actualHash !== book.sha256) throw new Error(`Checksum mismatch for ${book.filename}`);
    const document = await registerCurriculumDocument({
      sourcePath,
      originalFilename: book.filename,
      title: book.title,
      subject: book.subject_enum,
      gradeLevel: book.grade_level
    });
    process.stdout.write(`Registered: ${book.title}\n`);
    if (!registerOnly) {
      const result = await processCurriculumDocument(document.document_id, {
        ocrMode: book.ocr_mode,
        documentRole: book.document_role || 'TEXTBOOK'
      });
      process.stdout.write(`Processed ${result.nodeCount} nodes: ${book.title}\n`);
    }
  }
} finally {
  await closeDatabase();
}
