import { withTransaction } from '../db.mjs';

export function calculateInterventionTransition({ counter, academicLevel, succeeded }) {
  if (!Number.isInteger(counter) || counter < 0 || counter > 3) throw new Error('Invalid intervention counter');
  const provisionalCounter = succeeded ? counter + 1 : 0;
  const promoted = succeeded && provisionalCounter >= 3;
  return {
    counterAfter: promoted ? 0 : provisionalCounter,
    academicLevel: promoted ? 'AVERAGE' : academicLevel,
    promoted,
    needsDeeperMultisensory: !succeeded
  };
}

export async function recordInterventionFeedback({ planId, studentId, succeeded, notes, actorUserId = null }) {
  return withTransaction(async (client) => {
    const previous = await client.query(
      `SELECT sif.*, sm.academic_level, sm.intervention_counter, sm.needs_deeper_multisensory
       FROM student_intervention_feedback sif
       JOIN students_master sm ON sm.student_id = sif.student_id
       WHERE sif.plan_id = $1 AND sif.student_id = $2`,
      [planId, studentId]
    );
    if (previous.rowCount) {
      const item = previous.rows[0];
      return {
        feedback: item,
        student: {
          student_id: studentId,
          academic_level: item.academic_level,
          intervention_counter: item.intervention_counter,
          needs_deeper_multisensory: item.needs_deeper_multisensory
        },
        notification: item.promoted_to_average ? 'تم ترقية التلميذ إلى المستوى المتوسط.' : null,
        idempotentReplay: true
      };
    }
    const target = await client.query(
      `SELECT sm.student_id, sm.full_name, sm.academic_level, sm.intervention_counter
       FROM students_master sm
       JOIN student_plan_targets spt ON spt.student_id = sm.student_id
       JOIN daily_plans dp ON dp.plan_id = spt.plan_id
       WHERE spt.plan_id = $1 AND sm.student_id = $2 AND dp.status = 'EXECUTED'
       FOR UPDATE OF sm`,
      [planId, studentId]
    );
    const student = target.rows[0];
    if (!student) throw Object.assign(new Error('Student is not a target of an executed plan'), { statusCode: 409 });

    const counterBefore = student.intervention_counter;
    const transition = calculateInterventionTransition({
      counter: counterBefore,
      academicLevel: student.academic_level,
      succeeded
    });
    const { counterAfter, promoted, academicLevel, needsDeeperMultisensory } = transition;
    await client.query(
      `UPDATE students_master
       SET intervention_counter = $2,
           academic_level = $3,
           needs_deeper_multisensory = $4
       WHERE student_id = $1`,
      [studentId, counterAfter, academicLevel, needsDeeperMultisensory]
    );
    const feedback = await client.query(
      `INSERT INTO student_intervention_feedback
        (plan_id, student_id, result, counter_before, counter_after, promoted_to_average, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [planId, studentId, succeeded ? 'SUCCESS' : 'FAILED', counterBefore, counterAfter, promoted, notes || null]
    );
    if (promoted) {
      await client.query(
        `INSERT INTO notifications (user_id, student_id, type, title, body)
         VALUES ($1, $2, 'LEVEL_PROMOTED', 'ترقية مستوى التلميذ', $3)`,
        [actorUserId, studentId, `تم ترقية التلميذ ${student.full_name} إلى المستوى المتوسط بعد نجاح ثلاثة تدخلات علاجية متتالية.`]
      );
    }
    await client.query(
      `INSERT INTO audit_log (actor_user_id, action, entity_type, entity_id, details_json)
       VALUES ($1, 'INTERVENTION_FEEDBACK', 'student', $2, $3::jsonb)`,
      [actorUserId, studentId, JSON.stringify({ plan_id: planId, succeeded, counter_before: counterBefore, counter_after: counterAfter, promoted })]
    );
    return {
      feedback: feedback.rows[0],
      student: {
        student_id: studentId,
        academic_level: academicLevel,
        intervention_counter: counterAfter,
          needs_deeper_multisensory: needsDeeperMultisensory
      },
      notification: promoted ? 'تم ترقية التلميذ إلى المستوى المتوسط.' : null
    };
  });
}
