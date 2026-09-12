BEGIN;

ALTER TABLE curriculum_documents
  ADD COLUMN IF NOT EXISTS document_role text NOT NULL DEFAULT 'TEXTBOOK';

ALTER TABLE curriculum_documents
  DROP CONSTRAINT IF EXISTS curriculum_documents_document_role_check;

ALTER TABLE curriculum_documents
  ADD CONSTRAINT curriculum_documents_document_role_check
  CHECK (document_role IN ('TEXTBOOK', 'ACTIVITY_BOOK', 'EXERCISE_BOOK'));

ALTER TABLE curriculum_documents
  DROP CONSTRAINT IF EXISTS curriculum_documents_grade_level_check;

ALTER TABLE curriculum_documents
  ADD CONSTRAINT curriculum_documents_grade_level_check
  CHECK (grade_level BETWEEN 1 AND 6);

ALTER TABLE curriculum_nodes
  DROP CONSTRAINT IF EXISTS curriculum_nodes_grade_level_check;

ALTER TABLE curriculum_nodes
  ADD CONSTRAINT curriculum_nodes_grade_level_check
  CHECK (grade_level BETWEEN 1 AND 6);

CREATE INDEX IF NOT EXISTS daily_plans_status_created_idx
  ON daily_plans(status, created_at DESC);

CREATE INDEX IF NOT EXISTS student_plan_targets_student_idx
  ON student_plan_targets(student_id, plan_id);

CREATE OR REPLACE VIEW curriculum_nodes_contract AS
SELECT
  node_id,
  subject AS subject_enum,
  grade_level,
  chapter_title,
  concept_title,
  raw_text_content,
  abstract_level,
  document_id,
  page_start,
  page_end,
  metadata_json,
  created_at
FROM curriculum_nodes;

COMMIT;
