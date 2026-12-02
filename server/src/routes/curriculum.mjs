import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from '../config.mjs';
import { SUBJECTS } from '../domain/enums.mjs';
import { pool } from '../db.mjs';
import { searchCurriculum } from '../services/curriculum-retrieval.mjs';
import { deleteCurriculumDocument, processCurriculumDocument, registerCurriculumDocument } from '../services/pdf-processing.mjs';
import { requireInteger, requireText, requireUuid } from './helpers.mjs';

export async function curriculumRoutes(app) {
  app.get('/documents', async () => {
    const result = await pool.query(
      `SELECT document_id, subject, grade_level, title, original_filename, sha256, size_bytes,
              page_count, document_role, ocr_used, status, processing_error, created_at, processed_at
       FROM curriculum_documents ORDER BY created_at DESC`
    );
    return { items: result.rows };
  });

  app.post('/documents', async (request, reply) => {
    const subject = request.query?.subject;
    const gradeLevel = requireInteger(request.query?.grade_level, 'grade_level', 1, 6);
    const title = requireText(request.query?.title, 'title', 240);
    if (typeof subject !== 'string' || !Object.hasOwn(SUBJECTS, subject)) throw Object.assign(new Error('Invalid subject'), { statusCode: 400 });
    const part = await request.file({ limits: { fileSize: config.maxPdfBytes, files: 1 } });
    if (!part) throw Object.assign(new Error('A PDF file is required'), { statusCode: 400 });
    if (part.mimetype !== 'application/pdf') throw Object.assign(new Error('Only application/pdf is accepted'), { statusCode: 415 });
    const tempPath = path.join(os.tmpdir(), `moalem-upload-${randomUUID()}.pdf`);
    try {
      await fs.writeFile(tempPath, await part.toBuffer(), { flag: 'wx' });
      const document = await registerCurriculumDocument({
        sourcePath: tempPath,
        originalFilename: part.filename || 'curriculum.pdf',
        title,
        subject,
        gradeLevel
      });
      return reply.code(201).send(document);
    } finally {
      await fs.rm(tempPath, { force: true });
    }
  });

  app.post('/documents/:documentId/process', async (request, reply) => {
    const documentId = requireUuid(request.params.documentId, 'document_id');
    const ocrMode = request.body?.ocr_mode;
    if (ocrMode && !['auto', 'always', 'never'].includes(ocrMode)) throw Object.assign(new Error('Invalid ocr_mode'), { statusCode: 400 });
    const result = await processCurriculumDocument(documentId, {
      ocrMode,
      documentRole: request.body?.document_role || 'TEXTBOOK'
    });
    return reply.code(200).send(result);
  });

  app.delete('/documents/:documentId', async (request) => {
    return deleteCurriculumDocument(requireUuid(request.params.documentId, 'document_id'));
  });

  app.get('/nodes', async (request) => {
    const { q, subject, grade_level: gradeLevelValue, limit, offset } = request.query || {};
    if (q) return { items: await searchCurriculum({ query: requireText(q, 'q', 500), subject, limit }) };
    const safeLimit = Math.min(1000, Math.max(1, Number(limit) || 50));
    const safeOffset = Math.max(0, Number(offset) || 0);
    const gradeLevel = gradeLevelValue ? requireInteger(gradeLevelValue, 'grade_level', 1, 6) : null;
    const [result, count] = await Promise.all([
      pool.query(
      `SELECT node_id, document_id, subject, grade_level, chapter_title, concept_title,
              abstract_level, page_start, page_end, metadata_json
       FROM curriculum_nodes
       WHERE ($1::subject_enum IS NULL OR subject = $1)
         AND ($2::smallint IS NULL OR grade_level = $2)
       ORDER BY subject, page_start, chunk_order
       LIMIT $3 OFFSET $4`,
      [subject || null, gradeLevel, safeLimit, safeOffset]
      ),
      pool.query(
        `SELECT count(*)::integer AS total FROM curriculum_nodes
         WHERE ($1::subject_enum IS NULL OR subject = $1)
           AND ($2::smallint IS NULL OR grade_level = $2)`,
        [subject || null, gradeLevel]
      )
    ]);
    const total = count.rows[0]?.total || 0;
    return { items: result.rows, total, offset: safeOffset, has_more: safeOffset + result.rows.length < total };
  });
}
