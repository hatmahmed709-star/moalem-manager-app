import { withTransaction } from '../db.mjs';

export async function approvePlan(planId, actorUserId = null) {
  return withTransaction(async (client) => {
    const selected = await client.query('SELECT * FROM daily_plans WHERE plan_id = $1 FOR UPDATE', [planId]);
    const plan = selected.rows[0];
    if (!plan) throw Object.assign(new Error('Daily plan not found'), { statusCode: 404 });
    if (plan.status !== 'DRAFT') throw Object.assign(new Error('Only draft plans can be approved'), { statusCode: 409 });

    const weak = plan.differentiated_tracks_json.weak_intervention;
    const fiveE = plan.generated_methods_json?.five_e_science_plan;
    await client.query(
      `INSERT INTO plan_gradebook_criteria
        (plan_id, track_name, criterion_text, max_score, excluded_from_general_average)
       VALUES ($1, 'weak_intervention', $2, 10, true)
       ON CONFLICT (plan_id, track_name) DO UPDATE SET criterion_text = EXCLUDED.criterion_text`,
      [planId, `يقيس إتقان المفهوم المعزول: ${weak.isolation_concept}`]
    );
    if (fiveE) {
      const assessmentSummary = (fiveE.evaluate?.assessment_items || []).map((item) => item.question).join(' | ');
      await client.query(
        `INSERT INTO plan_gradebook_criteria
          (plan_id, track_name, criterion_text, max_score, excluded_from_general_average)
         VALUES ($1, 'science_5e_evaluation', $2, 10, false)
         ON CONFLICT (plan_id, track_name) DO UPDATE
         SET criterion_text = EXCLUDED.criterion_text, max_score = 10, excluded_from_general_average = false`,
        [planId, `تقويم دورة التعلم الخماسية من 10: ${assessmentSummary}`]
      );
    }
    await client.query('DELETE FROM plan_behavior_indicators WHERE plan_id = $1', [planId]);
    await client.query(
      `INSERT INTO plan_behavior_indicators (plan_id, indicator_text, activity_type)
       VALUES
         ($1, $2, 'KINESTHETIC'),
         ($1, $3, 'TACTILE')`,
      [
        planId,
        `يتفاعل إيجابياً مع النشاط الحركي: ${weak.multisensory_activity}`,
        `يستخدم الأدوات اللمسية ويلتزم بالتعليمات: ${weak.multisensory_activity}`
      ]
    );
    if (fiveE) {
      await client.query(
        `INSERT INTO plan_behavior_indicators (plan_id, indicator_text, activity_type)
         VALUES
           ($1, $2, 'AUDITORY'),
           ($1, $3, 'KINESTHETIC')`,
        [
          planId,
          `يشارك بالملاحظة والتساؤل في التهيئة: ${(fiveE.engage?.interest_observe_question || []).join('، ')}`,
          `يتعاون ويلتزم بخطوات الاستكشاف: ${(fiveE.explore?.work_steps || []).join('، ')}`
        ]
      );
    }
    const updated = await client.query(
      `UPDATE daily_plans SET status = 'APPROVED', approved_at = now() WHERE plan_id = $1 RETURNING *`,
      [planId]
    );
    await client.query(
      `INSERT INTO audit_log (actor_user_id, action, entity_type, entity_id, details_json)
       VALUES ($1, 'PLAN_APPROVED', 'daily_plan', $2, $3::jsonb)`,
      [actorUserId, planId, JSON.stringify({ schedule_slot_id: plan.schedule_slot_id })]
    );
    return updated.rows[0];
  });
}

export async function executePlan(planId, actorUserId = null) {
  return withTransaction(async (client) => {
    const updated = await client.query(
      `UPDATE daily_plans
       SET status = 'EXECUTED', executed_at = now()
       WHERE plan_id = $1 AND status = 'APPROVED'
       RETURNING *`,
      [planId]
    );
    if (!updated.rowCount) throw Object.assign(new Error('Only an approved plan can be executed'), { statusCode: 409 });
    await client.query(
      `INSERT INTO audit_log (actor_user_id, action, entity_type, entity_id)
       VALUES ($1, 'PLAN_EXECUTED', 'daily_plan', $2)`,
      [actorUserId, planId]
    );
    return updated.rows[0];
  });
}
