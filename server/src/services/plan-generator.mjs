import { pool, withTransaction } from '../db.mjs';
import { planOutputSchemaForSubject, validateGeneratedPlan } from '../domain/plan-schema.mjs';
import { buildPlanInput, STRICT_SYSTEM_DIRECTIVE } from '../domain/strict-prompt.mjs';
import { createStructuredResponse } from './openai-client.mjs';
import { searchEducationalSources } from './external-search.mjs';
import { getCurriculumContext } from './curriculum-retrieval.mjs';

async function loadWeakStudents(client, classId) {
  const result = await client.query(
    `SELECT student_id, full_name, learning_style_flags, intervention_counter, needs_deeper_multisensory
     FROM students_master
     WHERE class_id = $1 AND academic_level = 'WEAK'
     ORDER BY full_name`,
    [classId]
  );
  return result.rows.map((student) => ({
    student_id: student.student_id,
    full_name: student.full_name,
    learning_style_flags: student.learning_style_flags,
    needs_deeper_multisensory: student.needs_deeper_multisensory,
    successful_interventions_in_a_row: student.intervention_counter
  }));
}

async function assertScheduleBinding(client, { teacherId, classId, scheduleSlotId, gradeLevel }) {
  const result = await client.query(
    `SELECT ds.slot_id, ds.school_date, ds.lesson_number, ds.starts_at, ds.ends_at, ds.subject_name
     FROM daily_schedules ds
     JOIN classes c ON c.class_id = ds.class_id
     WHERE ds.slot_id = $1
       AND ds.class_id = $2
       AND (ds.teacher_id = $3 OR ds.teacher_id IS NULL)
       AND c.grade_level = $4`,
    [scheduleSlotId, classId, teacherId, gradeLevel]
  );
  if (!result.rowCount) throw Object.assign(new Error('Schedule slot, class grade, and curriculum subject do not match'), { statusCode: 409 });
  return result.rows[0];
}

export async function generateDailyPlan({ teacherId, classId, nodeId, scheduleSlotId, referenceImages = [] }) {
  const [{ node, contexts }, weakStudents] = await Promise.all([
    getCurriculumContext(nodeId),
    loadWeakStudents(pool, classId)
  ]);
  const scheduleContext = await assertScheduleBinding(pool, { teacherId, classId, scheduleSlotId, gradeLevel: node.grade_level });
  const search = await searchEducationalSources({ conceptTitle: node.concept_title, gradeLevel: node.grade_level });
  const anonymizedWeakStudents = weakStudents.map((student, index) => ({
    reference: `TARGET_${index + 1}`,
    learning_style_flags: student.learning_style_flags,
    needs_deeper_multisensory: student.needs_deeper_multisensory,
    successful_interventions_in_a_row: student.intervention_counter
  }));
  const input = buildPlanInput({
    subject: node.subject,
    gradeLevel: node.grade_level,
    conceptTitle: node.concept_title,
    pdfContext: contexts,
    webSearchResults: search.results,
    weakStudentsAttributes: anonymizedWeakStudents,
    scheduleContext,
    referenceImageCount: referenceImages.length
  });
  const requiresFiveE = ['SCIENCE_GRADE_3', 'SCIENCE_GRADE_4'].includes(node.subject);
  const { data } = await createStructuredResponse({
    system: STRICT_SYSTEM_DIRECTIVE,
    input,
    images: referenceImages,
    schema: planOutputSchemaForSubject(node.subject),
    schemaName: requiresFiveE ? 'science_five_e_differentiated_plan' : 'differentiated_daily_plan'
  });
  const plan = validateGeneratedPlan(data, { requireFiveE: requiresFiveE });
  plan.external_sources_used = search.results.map((source) => ({
    source_title: source.source_title,
    key_idea_extracted: source.key_idea_extracted
  }));

  return withTransaction(async (client) => {
    const searchRun = await client.query(
      `INSERT INTO external_search_runs (node_id, query_text, results_json)
       VALUES ($1, $2, $3::jsonb)
       RETURNING search_run_id`,
      [nodeId, search.query, JSON.stringify(search.results)]
    );
    const generated = {
      concept_title: plan.concept_title,
      external_sources_used: plan.external_sources_used,
      pedagogical_methods: plan.pedagogical_methods,
      ...(plan.five_e_science_plan ? { five_e_science_plan: plan.five_e_science_plan } : {})
    };
    const inserted = await client.query(
      `INSERT INTO daily_plans
        (teacher_id, class_id, node_id, schedule_slot_id, search_run_id,
         generated_methods_json, differentiated_tracks_json, status)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, 'DRAFT')
       RETURNING *`,
      [
        teacherId,
        classId,
        nodeId,
        scheduleSlotId,
        searchRun.rows[0].search_run_id,
        JSON.stringify(generated),
        JSON.stringify(plan.differentiated_tracks)
      ]
    );
    for (const student of weakStudents) {
      await client.query(
        `INSERT INTO student_plan_targets (plan_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [inserted.rows[0].plan_id, student.student_id]
      );
    }
    return inserted.rows[0];
  });
}
