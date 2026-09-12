import { pool } from '../db.mjs';
import { generateDailyPlan } from '../services/plan-generator.mjs';
import { approvePlan, executePlan } from '../services/plan-hooks.mjs';
import { recordInterventionFeedback } from '../services/intervention-service.mjs';
import { requireText, requireUuid } from './helpers.mjs';

function requireReferenceImages(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 3) throw Object.assign(new Error('reference_images must contain at most 3 images'), { statusCode: 400 });
  return value.map((image, index) => {
    if (typeof image !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) {
      throw Object.assign(new Error(`reference_images[${index}] must be a JPEG, PNG, or WEBP data URL`), { statusCode: 400 });
    }
    const encoded = image.slice(image.indexOf(',') + 1);
    if (Math.floor(encoded.length * 0.75) > 4 * 1024 * 1024) {
      throw Object.assign(new Error(`reference_images[${index}] exceeds 4 MB`), { statusCode: 413 });
    }
    return image;
  });
}

export async function planRoutes(app) {
  app.get('/', async (request) => {
    const classId = request.query?.class_id;
    const result = await pool.query(
      `SELECT dp.*, cn.concept_title, cn.subject, ds.school_date, ds.lesson_number
       FROM daily_plans dp
       JOIN curriculum_nodes cn ON cn.node_id = dp.node_id
       JOIN daily_schedules ds ON ds.slot_id = dp.schedule_slot_id
       WHERE ($1::uuid IS NULL OR dp.class_id = $1)
       ORDER BY dp.created_at DESC
       LIMIT 100`,
      [classId ? requireUuid(classId, 'class_id') : null]
    );
    return { items: result.rows };
  });

  app.post('/generate', async (request, reply) => {
    const body = request.body || {};
    const plan = await generateDailyPlan({
      teacherId: requireUuid(body.teacher_id, 'teacher_id'),
      classId: requireUuid(body.class_id, 'class_id'),
      nodeId: requireUuid(body.node_id, 'node_id'),
      scheduleSlotId: requireUuid(body.schedule_slot_id, 'schedule_slot_id'),
      referenceImages: requireReferenceImages(body.reference_images)
    });
    return reply.code(201).send(plan);
  });

  app.post('/:planId/approve', async (request) => {
    return approvePlan(requireUuid(request.params.planId, 'plan_id'), request.auth?.user_id || null);
  });

  app.post('/:planId/execute', async (request) => {
    return executePlan(requireUuid(request.params.planId, 'plan_id'), request.auth?.user_id || null);
  });

  app.get('/:planId/integrations', async (request) => {
    const planId = requireUuid(request.params.planId, 'plan_id');
    const [gradebook, behavior, schedule] = await Promise.all([
      pool.query('SELECT * FROM plan_gradebook_criteria WHERE plan_id = $1', [planId]),
      pool.query('SELECT * FROM plan_behavior_indicators WHERE plan_id = $1 ORDER BY created_at', [planId]),
      pool.query(
        `SELECT ds.* FROM daily_schedules ds JOIN daily_plans dp ON dp.schedule_slot_id = ds.slot_id WHERE dp.plan_id = $1`,
        [planId]
      )
    ]);
    return { gradebook: gradebook.rows, behavior: behavior.rows, schedule: schedule.rows[0] || null };
  });

  app.get('/:planId/interventions/pending', async (request) => {
    const planId = requireUuid(request.params.planId, 'plan_id');
    const result = await pool.query(
      `SELECT sm.student_id, sm.full_name, sm.learning_style_flags, sm.intervention_counter,
              (sif.feedback_id IS NOT NULL) AS answered
       FROM student_plan_targets spt
       JOIN students_master sm ON sm.student_id = spt.student_id
       LEFT JOIN student_intervention_feedback sif
         ON sif.plan_id = spt.plan_id AND sif.student_id = spt.student_id
       WHERE spt.plan_id = $1
       ORDER BY sm.full_name`,
      [planId]
    );
    return {
      items: result.rows.map((student) => ({
        ...student,
        question: `هل نجح التدخل العلاجي للتلميذ ${student.full_name}؟`
      }))
    };
  });

  app.post('/:planId/interventions/:studentId/feedback', async (request) => {
    if (typeof request.body?.succeeded !== 'boolean') {
      throw Object.assign(new Error('succeeded must be true or false'), { statusCode: 400 });
    }
    return recordInterventionFeedback({
      planId: requireUuid(request.params.planId, 'plan_id'),
      studentId: requireUuid(request.params.studentId, 'student_id'),
      succeeded: request.body.succeeded,
      notes: request.body.notes ? requireText(request.body.notes, 'notes', 2000) : null,
      actorUserId: request.auth?.user_id || null
    });
  });
}
