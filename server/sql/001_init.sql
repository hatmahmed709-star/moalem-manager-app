BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TYPE academic_level_enum AS ENUM ('WEAK', 'AVERAGE', 'ADVANCED');
CREATE TYPE learning_style_enum AS ENUM ('VISUAL', 'KINESTHETIC', 'AUDITORY', 'TACTILE');
CREATE TYPE subject_enum AS ENUM (
  'SCIENCE_GRADE_3',
  'SCIENCE_GRADE_4',
  'MATHEMATICS_GRADE_1',
  'ISLAMIC_GRADE_2'
);
CREATE TYPE plan_status_enum AS ENUM ('DRAFT', 'APPROVED', 'EXECUTED');
CREATE TYPE document_status_enum AS ENUM ('UPLOADED', 'PROCESSING', 'READY', 'FAILED');
CREATE TYPE intervention_result_enum AS ENUM ('SUCCESS', 'FAILED');
CREATE TYPE notification_type_enum AS ENUM ('LEVEL_PROMOTED', 'PLAN_APPROVED', 'PIPELINE_FAILED');

CREATE TABLE schools (
  school_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_name text NOT NULL,
  academic_year text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app_users (
  user_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid REFERENCES schools(school_id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'ADMIN' CHECK (role IN ('ADMIN', 'TEACHER_VIEWER')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE auth_sessions (
  session_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX auth_sessions_expiry_idx ON auth_sessions(expires_at);

CREATE TABLE teachers (
  teacher_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(school_id) ON DELETE CASCADE,
  full_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, full_name)
);

CREATE TABLE classes (
  class_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(school_id) ON DELETE CASCADE,
  grade_level smallint NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (school_id, grade_level)
);

CREATE TABLE daily_schedules (
  slot_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(school_id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES teachers(teacher_id) ON DELETE SET NULL,
  class_id uuid NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
  subject_name text NOT NULL,
  school_date date NOT NULL,
  lesson_number smallint NOT NULL CHECK (lesson_number BETWEEN 1 AND 6),
  starts_at time NOT NULL,
  ends_at time NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  UNIQUE (class_id, school_date, lesson_number)
);

CREATE TABLE students_master (
  student_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(class_id) ON DELETE CASCADE,
  full_name text NOT NULL,
  academic_level academic_level_enum NOT NULL DEFAULT 'AVERAGE',
  learning_style_flags learning_style_enum[] NOT NULL DEFAULT '{}',
  intervention_counter integer NOT NULL DEFAULT 0 CHECK (intervention_counter BETWEEN 0 AND 3),
  needs_deeper_multisensory boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, full_name)
);

CREATE TABLE curriculum_documents (
  document_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject subject_enum NOT NULL,
  grade_level smallint NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
  title text NOT NULL,
  original_filename text NOT NULL,
  storage_path text NOT NULL,
  sha256 char(64) NOT NULL UNIQUE,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  page_count integer CHECK (page_count > 0),
  document_role text NOT NULL DEFAULT 'TEXTBOOK' CHECK (document_role IN ('TEXTBOOK', 'ACTIVITY_BOOK', 'EXERCISE_BOOK')),
  ocr_used boolean NOT NULL DEFAULT false,
  status document_status_enum NOT NULL DEFAULT 'UPLOADED',
  processing_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  CHECK (
    (subject = 'MATHEMATICS_GRADE_1' AND grade_level = 1) OR
    (subject = 'ISLAMIC_GRADE_2' AND grade_level = 2) OR
    (subject = 'SCIENCE_GRADE_3' AND grade_level = 3) OR
    (subject = 'SCIENCE_GRADE_4' AND grade_level = 4)
  )
);

CREATE TABLE curriculum_nodes (
  node_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES curriculum_documents(document_id) ON DELETE CASCADE,
  subject subject_enum NOT NULL,
  grade_level smallint NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
  chapter_title text NOT NULL,
  concept_title text NOT NULL,
  raw_text_content text NOT NULL,
  abstract_level smallint NOT NULL DEFAULT 1 CHECK (abstract_level BETWEEN 1 AND 5),
  page_start integer,
  page_end integer,
  chunk_order integer NOT NULL DEFAULT 0,
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('simple', coalesce(chapter_title, '') || ' ' || coalesce(concept_title, '') || ' ' || coalesce(raw_text_content, ''))
  ) STORED,
  embedding vector(1536),
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (page_start IS NULL OR page_start > 0),
  CHECK (page_end IS NULL OR page_end >= page_start),
  CHECK (
    (subject = 'MATHEMATICS_GRADE_1' AND grade_level = 1) OR
    (subject = 'ISLAMIC_GRADE_2' AND grade_level = 2) OR
    (subject = 'SCIENCE_GRADE_3' AND grade_level = 3) OR
    (subject = 'SCIENCE_GRADE_4' AND grade_level = 4)
  )
);

CREATE INDEX curriculum_nodes_search_idx ON curriculum_nodes USING gin(search_vector);
CREATE INDEX curriculum_nodes_subject_idx ON curriculum_nodes(subject, grade_level);
CREATE INDEX curriculum_nodes_embedding_idx ON curriculum_nodes USING hnsw (embedding vector_cosine_ops);

CREATE TABLE external_search_runs (
  search_run_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id uuid NOT NULL REFERENCES curriculum_nodes(node_id) ON DELETE CASCADE,
  query_text text NOT NULL,
  results_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (jsonb_typeof(results_json) = 'array'),
  CHECK (jsonb_array_length(results_json) BETWEEN 1 AND 5)
);

CREATE TABLE daily_plans (
  plan_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(teacher_id) ON DELETE RESTRICT,
  class_id uuid NOT NULL REFERENCES classes(class_id) ON DELETE RESTRICT,
  node_id uuid NOT NULL REFERENCES curriculum_nodes(node_id) ON DELETE RESTRICT,
  schedule_slot_id uuid NOT NULL REFERENCES daily_schedules(slot_id) ON DELETE RESTRICT,
  search_run_id uuid REFERENCES external_search_runs(search_run_id) ON DELETE SET NULL,
  generated_methods_json jsonb NOT NULL,
  differentiated_tracks_json jsonb NOT NULL,
  status plan_status_enum NOT NULL DEFAULT 'DRAFT',
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  executed_at timestamptz,
  CHECK (jsonb_typeof(generated_methods_json) = 'object'),
  CHECK (jsonb_typeof(generated_methods_json -> 'pedagogical_methods') = 'array'),
  CHECK (jsonb_array_length(generated_methods_json -> 'pedagogical_methods') = 10),
  CHECK (differentiated_tracks_json ?& ARRAY['weak_intervention', 'core_average', 'advanced_enrichment'])
);

CREATE UNIQUE INDEX one_active_plan_per_slot_idx
ON daily_plans(schedule_slot_id)
WHERE status IN ('APPROVED', 'EXECUTED');

CREATE TABLE plan_gradebook_criteria (
  criterion_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES daily_plans(plan_id) ON DELETE CASCADE,
  track_name text NOT NULL DEFAULT 'weak_intervention',
  criterion_text text NOT NULL,
  max_score numeric(4,2) NOT NULL DEFAULT 10 CHECK (max_score > 0),
  excluded_from_general_average boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, track_name)
);

CREATE TABLE plan_behavior_indicators (
  indicator_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES daily_plans(plan_id) ON DELETE CASCADE,
  indicator_text text NOT NULL,
  activity_type text NOT NULL CHECK (activity_type IN ('VISUAL', 'KINESTHETIC', 'TACTILE', 'AUDITORY')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE student_evaluations (
  evaluation_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students_master(student_id) ON DELETE CASCADE,
  plan_id uuid REFERENCES daily_plans(plan_id) ON DELETE SET NULL,
  score numeric(4,2) NOT NULL CHECK (score BETWEEN 0 AND 10),
  excluded_from_general_average boolean NOT NULL DEFAULT false,
  notes text,
  evaluated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE student_plan_targets (
  plan_id uuid NOT NULL REFERENCES daily_plans(plan_id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students_master(student_id) ON DELETE CASCADE,
  PRIMARY KEY (plan_id, student_id)
);

CREATE TABLE student_intervention_feedback (
  feedback_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES daily_plans(plan_id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students_master(student_id) ON DELETE CASCADE,
  result intervention_result_enum NOT NULL,
  counter_before integer NOT NULL CHECK (counter_before BETWEEN 0 AND 3),
  counter_after integer NOT NULL CHECK (counter_after BETWEEN 0 AND 3),
  promoted_to_average boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plan_id, student_id)
);

CREATE TABLE notifications (
  notification_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES app_users(user_id) ON DELETE CASCADE,
  student_id uuid REFERENCES students_master(student_id) ON DELETE CASCADE,
  type notification_type_enum NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
  audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_user_id uuid REFERENCES app_users(user_id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER students_master_set_updated_at
BEFORE UPDATE ON students_master
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER app_users_set_updated_at
BEFORE UPDATE ON app_users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION recalculate_student_academic_level() RETURNS trigger AS $$
DECLARE
  recent_average numeric;
BEGIN
  SELECT avg(score) INTO recent_average
  FROM (
    SELECT score
    FROM student_evaluations
    WHERE student_id = NEW.student_id
      AND excluded_from_general_average = false
    ORDER BY evaluated_at DESC
    LIMIT 10
  ) recent_scores;

  IF recent_average IS NOT NULL THEN
    UPDATE students_master
    SET academic_level = CASE
      WHEN recent_average < 5 THEN 'WEAK'::academic_level_enum
      WHEN recent_average < 8 THEN 'AVERAGE'::academic_level_enum
      ELSE 'ADVANCED'::academic_level_enum
    END
    WHERE student_id = NEW.student_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER evaluations_recalculate_level
AFTER INSERT OR UPDATE OF score, excluded_from_general_average ON student_evaluations
FOR EACH ROW EXECUTE FUNCTION recalculate_student_academic_level();

COMMIT;
