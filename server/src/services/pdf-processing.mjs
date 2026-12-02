import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { config } from '../config.mjs';
import { pool, withTransaction } from '../db.mjs';
import { assertSubjectGrade } from '../domain/enums.mjs';
import { createEmbeddings } from './openai-client.mjs';
import { extractPdfPages, inspectPdf, segmentCurriculumPages } from './pdf-extractor.mjs';

function safeStoredFilename(subject, sha256) {
  return `${subject.toLowerCase()}-${sha256.slice(0, 20)}.pdf`;
}

export async function registerCurriculumDocument({ sourcePath, originalFilename, title, subject, gradeLevel }) {
  assertSubjectGrade(subject, gradeLevel);
  const inspection = await inspectPdf(sourcePath);
  await fs.mkdir(config.booksDirectory, { recursive: true });
  const storedPath = path.join(config.booksDirectory, safeStoredFilename(subject, inspection.sha256));
  try {
    await fs.copyFile(sourcePath, storedPath, fsConstants.COPYFILE_EXCL);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const result = await pool.query(
    `INSERT INTO curriculum_documents
      (subject, grade_level, title, original_filename, storage_path, sha256, size_bytes, page_count)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (sha256) DO UPDATE SET
       title = EXCLUDED.title,
       original_filename = EXCLUDED.original_filename
     RETURNING *`,
    [subject, gradeLevel, title, originalFilename, storedPath, inspection.sha256, inspection.sizeBytes, inspection.pageCount]
  );
  return result.rows[0];
}

function vectorLiteral(embedding) {
  return embedding ? `[${embedding.join(',')}]` : null;
}

async function insertNodes(client, document, nodes, embeddings) {
  await client.query('DELETE FROM curriculum_nodes WHERE document_id = $1', [document.document_id]);
  for (const [index, node] of nodes.entries()) {
    await client.query(
      `INSERT INTO curriculum_nodes
        (document_id, subject, grade_level, chapter_title, concept_title, raw_text_content,
         abstract_level, page_start, page_end, chunk_order, embedding, metadata_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::vector, $12::jsonb)`,
      [
        document.document_id,
        document.subject,
        document.grade_level,
        node.chapterTitle,
        node.conceptTitle,
        node.rawTextContent,
        node.abstractLevel,
        node.pageStart,
        node.pageEnd,
        node.chunkOrder,
        vectorLiteral(embeddings[index]),
        JSON.stringify(node.metadata)
      ]
    );
  }
}

async function embedNodes(nodes) {
  if (!config.openAiApiKey) return Array(nodes.length).fill(null);
  const embeddings = [];
  for (let index = 0; index < nodes.length; index += 32) {
    const batch = nodes.slice(index, index + 32).map((node) => `${node.chapterTitle}\n${node.conceptTitle}\n${node.rawTextContent}`);
    embeddings.push(...await createEmbeddings(batch));
  }
  if (embeddings.length !== nodes.length) throw new Error('Embedding response count does not match curriculum node count');
  return embeddings;
}

export async function processCurriculumDocument(documentId, { ocrMode, documentRole = 'TEXTBOOK' } = {}) {
  const found = await pool.query('SELECT * FROM curriculum_documents WHERE document_id = $1', [documentId]);
  const document = found.rows[0];
  if (!document) throw Object.assign(new Error('Curriculum document not found'), { statusCode: 404 });
  await pool.query(
    `UPDATE curriculum_documents
     SET status = 'PROCESSING', processing_error = NULL, document_role = $2
     WHERE document_id = $1`,
    [documentId, documentRole]
  );
  try {
    const extraction = await extractPdfPages(document.storage_path, ocrMode);
    const nodes = segmentCurriculumPages(extraction.pages, documentRole);
    if (!nodes.length) throw new Error('No curriculum concepts could be extracted from this PDF');
    const embeddings = await embedNodes(nodes);
    await withTransaction(async (client) => {
      await insertNodes(client, document, nodes, embeddings);
      await client.query(
        `UPDATE curriculum_documents
         SET status = 'READY', ocr_used = $2, processed_at = now(), processing_error = NULL
         WHERE document_id = $1`,
        [documentId, extraction.ocrUsed]
      );
    });
    return { documentId, nodeCount: nodes.length, ocrUsed: extraction.ocrUsed };
  } catch (error) {
    await pool.query(
      `UPDATE curriculum_documents SET status = 'FAILED', processing_error = $2 WHERE document_id = $1`,
      [documentId, error.message.slice(0, 2000)]
    );
    throw error;
  }
}

export async function deleteCurriculumDocument(documentId) {
  const linkedPlans = await pool.query(
    `SELECT count(*)::integer AS total
     FROM daily_plans AS plans
     INNER JOIN curriculum_nodes AS nodes ON nodes.node_id = plans.node_id
     WHERE nodes.document_id = $1`,
    [documentId]
  );
  if (Number(linkedPlans.rows[0]?.total || 0) > 0) {
    throw Object.assign(new Error('لا يمكن حذف الكتاب لأنه مرتبط بخطط دراسية محفوظة. احذف الخطط المرتبطة أو غيّر ارتباطها أولاً.'), { statusCode: 409 });
  }
  let found;
  try {
    found = await pool.query(
      'DELETE FROM curriculum_documents WHERE document_id = $1 RETURNING storage_path, title',
      [documentId]
    );
  } catch (error) {
    if (error.code === '23503') throw Object.assign(new Error('لا يمكن حذف الكتاب لوجود سجلات دراسية مرتبطة به.'), { statusCode: 409 });
    throw error;
  }
  if (!found.rowCount) throw Object.assign(new Error('Curriculum document not found'), { statusCode: 404 });
  const document = found.rows[0];
  try {
    const relative = path.relative(config.booksDirectory, document.storage_path);
    if (relative && !relative.startsWith('..') && !path.isAbsolute(relative)) await fs.rm(document.storage_path, { force: true });
  } catch {
    // The database record is authoritative; a missing file must not block deletion.
  }
  return { deleted: true, title: document.title };
}
