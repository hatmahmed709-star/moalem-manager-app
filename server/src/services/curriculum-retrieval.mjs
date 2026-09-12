import { config } from '../config.mjs';
import { pool } from '../db.mjs';
import { createEmbeddings } from './openai-client.mjs';

export async function getCurriculumContext(nodeId) {
  const selected = await pool.query(
    `SELECT cn.*, cd.title AS document_title
     FROM curriculum_nodes cn
     LEFT JOIN curriculum_documents cd ON cd.document_id = cn.document_id
     WHERE cn.node_id = $1`,
    [nodeId]
  );
  const node = selected.rows[0];
  if (!node) throw Object.assign(new Error('Curriculum node not found'), { statusCode: 404 });

  const [related, roleFallbacks] = await Promise.all([
    pool.query(
    `SELECT cn.node_id, cn.concept_title, cn.raw_text_content, cn.metadata_json, cd.title AS document_title,
            ts_rank(cn.search_vector, websearch_to_tsquery('simple', $2)) AS rank
     FROM curriculum_nodes cn
     LEFT JOIN curriculum_documents cd ON cd.document_id = cn.document_id
     WHERE cn.subject = $1
       AND cn.node_id <> $3
       AND cn.search_vector @@ websearch_to_tsquery('simple', $2)
     ORDER BY rank DESC
     LIMIT 6`,
    [node.subject, node.concept_title, node.node_id]
    ),
    pool.query(
      `SELECT DISTINCT ON (COALESCE(cn.metadata_json->>'document_role', 'TEXTBOOK'))
              cn.node_id, cn.concept_title, cn.raw_text_content, cn.metadata_json, cd.title AS document_title
       FROM curriculum_nodes cn
       LEFT JOIN curriculum_documents cd ON cd.document_id = cn.document_id
       WHERE cn.subject = $1
         AND cn.grade_level = $2
         AND cn.node_id <> $3
       ORDER BY COALESCE(cn.metadata_json->>'document_role', 'TEXTBOOK'), abs(cn.page_start - $4), cn.chunk_order
       LIMIT 3`,
      [node.subject, node.grade_level, node.node_id, node.page_start]
    )
  ]);

  const relatedById = new Map();
  for (const item of [...related.rows, ...roleFallbacks.rows]) relatedById.set(item.node_id, item);

  const contexts = [
    { source: node.document_title, role: node.metadata_json?.document_role || 'TEXTBOOK', text: node.raw_text_content },
    ...[...relatedById.values()].slice(0, 8).map((item) => ({
      source: item.document_title,
      role: item.metadata_json?.document_role || 'TEXTBOOK',
      text: item.raw_text_content
    }))
  ];
  return { node, contexts };
}

export async function searchCurriculum({ query, subject, limit = 10 }) {
  const safeLimit = Math.min(30, Math.max(1, Number(limit) || 10));
  if (config.openAiApiKey) {
    const [embedding] = await createEmbeddings([query]);
    const result = await pool.query(
      `SELECT node_id, subject, grade_level, chapter_title, concept_title, page_start, page_end,
              1 - (embedding <=> $1::vector) AS score
       FROM curriculum_nodes
       WHERE ($2::subject_enum IS NULL OR subject = $2)
         AND embedding IS NOT NULL
       ORDER BY embedding <=> $1::vector
       LIMIT $3`,
      [`[${embedding.join(',')}]`, subject || null, safeLimit]
    );
    return result.rows;
  }
  const result = await pool.query(
    `SELECT node_id, subject, grade_level, chapter_title, concept_title, page_start, page_end,
            ts_rank(search_vector, websearch_to_tsquery('simple', $1)) AS score
     FROM curriculum_nodes
     WHERE ($2::subject_enum IS NULL OR subject = $2)
       AND search_vector @@ websearch_to_tsquery('simple', $1)
     ORDER BY score DESC
     LIMIT $3`,
    [query, subject || null, safeLimit]
  );
  return result.rows;
}
