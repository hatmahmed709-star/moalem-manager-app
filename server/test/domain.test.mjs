import test from 'node:test';
import assert from 'node:assert/strict';
import { METHOD_TYPES } from '../src/domain/enums.mjs';
import { planOutputSchemaForSubject, validateGeneratedPlan } from '../src/domain/plan-schema.mjs';
import { buildEducationSearchQuery } from '../src/services/external-search.mjs';
import { segmentCurriculumPages } from '../src/services/pdf-extractor.mjs';
import { calculateInterventionTransition } from '../src/services/intervention-service.mjs';
import { hashPassword, verifyPassword } from '../src/services/auth-service.mjs';

function validPlan() {
  return {
    concept_title: 'العددان 1 و2',
    external_sources_used: [{ source_title: 'دليل تربوي', key_idea_extracted: 'استخدام المكعبات للعد المحسوس.' }],
    pedagogical_methods: METHOD_TYPES.map((type, index) => ({
      id: index + 1,
      method_name: `طريقة ${index + 1}`,
      type,
      execution_steps: ['خطوة عملية واحدة']
    })),
    differentiated_tracks: {
      weak_intervention: {
        isolation_concept: 'مطابقة العدد مع الكمية',
        multisensory_activity: 'عد مكعبات ولمسها وتحريكها',
        peer_tutoring_pairing_logic: 'قرين متوسط داعم مع تلميذ ضعيف',
        time_allocated_minutes: 5,
        cognitive_load_reduction_step: 'عرض عدد واحد في كل مرة'
      },
      core_average: {
        visual_representation: 'بطاقات مصورة',
        gamified_check: 'اختيار البطاقة الصحيحة'
      },
      advanced_enrichment: {
        critical_inquiry_question: 'كيف نمثل العدد بطريقتين؟',
        peer_leadership_task: 'قيادة لعبة العد'
      }
    }
  };
}

function validFiveEPlan() {
  const plan = validPlan();
  plan.five_e_science_plan = {
    basic_information: {
      page: '12', unit: 'المادة', chapter: 'خصائص المادة', lesson: 'المواد من حولنا', day: 'الثلاثاء', date: '2026-09-15',
      unit_general_idea: 'للمادة خصائص', chapter_general_idea: 'يمكن وصف المواد', lesson_main_idea: 'نميز المواد بخصائصها',
      kwl: { what_i_know: ['أرى مواداً مختلفة'], what_i_want_to_know: ['كيف أميزها؟'], what_i_learned: ['أميزها باللون والملمس'] }
    },
    engage: {
      learning_outcomes: ['يصف التلميذ مادة'], warmup_questions: ['ماذا تلاحظ؟'],
      prior_vocabulary_connection: ['ربط كلمة صلب بخبرة سابقة'], interest_observe_question: ['لاحظ الجسم ثم اسأل']
    },
    explore: {
      activity_goal: 'مقارنة مادتين', materials_tools: ['خشب', 'معدن'], prior_preparation: ['تجهيز الأدوات'],
      work_steps: ['المس الجسمين', 'سجل الفرق'], inquiry_type: 'GUIDED', activity_book_reference: 'كتاب النشاط صفحة 6'
    },
    explain: {
      main_idea: 'للمواد خصائص', textbook_page_reference: 'صفحة 12', textbook_guiding_questions: ['أي الجسمين أصلب؟'],
      board_vocabulary: ['مادة', 'خاصية'], visual_questions: ['ماذا يظهر في الصورة؟'],
      think_and_answer: { cause_and_effect: ['لماذا يختلف الملمس؟'], critical_thinking: ['كيف نختار مادة مناسبة؟'] }
    },
    evaluate: {
      vocabulary_development: ['عرّف الخاصية'], scientific_background: 'المادة لها كتلة وتشغل حيزاً',
      kwl_learned: ['تعلمت أن للمواد خصائص'], assessment_items: [{ question: 'اذكر خاصيتين', expected_answer: 'اللون والملمس', score: 10 }]
    },
    elaborate: {
      lesson_questions: ['حل سؤال الدرس'], chapter_questions: ['حل سؤال الفصل'], enrichment_tasks: ['صنف أدوات الصف']
    }
  };
  return plan;
}

test('strict plan accepts exactly ten unique teaching methods', () => {
  assert.equal(validateGeneratedPlan(validPlan()).pedagogical_methods.length, 10);
});

test('strict plan rejects a duplicate method type', () => {
  const plan = validPlan();
  plan.pedagogical_methods[1].type = plan.pedagogical_methods[0].type;
  assert.throws(() => validateGeneratedPlan(plan), /Duplicate pedagogical method type/);
});

test('strict plan rejects extra fields', () => {
  const plan = validPlan();
  plan.unrequested = true;
  assert.throws(() => validateGeneratedPlan(plan), /unsupported fields/);
});

test('science plan requires and validates the complete 5E structure', () => {
  const plan = validFiveEPlan();
  assert.equal(validateGeneratedPlan(plan, { requireFiveE: true }).five_e_science_plan.explore.inquiry_type, 'GUIDED');
  assert.ok(planOutputSchemaForSubject('SCIENCE_GRADE_3').required.includes('five_e_science_plan'));
});

test('science plan rejects a missing 5E section', () => {
  const plan = validFiveEPlan();
  delete plan.five_e_science_plan.evaluate;
  assert.throws(() => validateGeneratedPlan(plan, { requireFiveE: true }), /assessment_items|unsupported fields|must/);
});

test('science evaluation scores must total ten', () => {
  const plan = validFiveEPlan();
  plan.five_e_science_plan.evaluate.assessment_items[0].score = 9;
  assert.throws(() => validateGeneratedPlan(plan, { requireFiveE: true }), /total exactly 10/);
});

test('three consecutive successful interventions promote and reset counter', () => {
  assert.deepEqual(
    calculateInterventionTransition({ counter: 2, academicLevel: 'WEAK', succeeded: true }),
    { counterAfter: 0, academicLevel: 'AVERAGE', promoted: true, needsDeeperMultisensory: false }
  );
});

test('failed intervention resets counter and requests deeper multisensory support', () => {
  assert.deepEqual(
    calculateInterventionTransition({ counter: 2, academicLevel: 'WEAK', succeeded: false }),
    { counterAfter: 0, academicLevel: 'WEAK', promoted: false, needsDeeperMultisensory: true }
  );
});

test('curriculum segmentation detects chapter and lesson boundaries', () => {
  const nodes = segmentCurriculumPages([
    'الفصل الأول\nمقدمة تمهيدية طويلة تتجاوز الحد الأدنى للنص المطلوب كي يتم حفظها ضمن عقدة المنهج الرسمية.',
    'الدرس الأول\nالعددان 1 و2\nنشاط محسوس طويل بما يكفي لتكوين عقدة واضحة قابلة للاسترجاع والفهرسة.',
    'الدرس الثاني\nالعددان 3 و4\nنشاط بصري طويل بما يكفي لتكوين عقدة ثانية مستقلة قابلة للاسترجاع.'
  ]);
  assert.ok(nodes.length >= 2);
  assert.match(nodes.at(-1).conceptTitle, /الدرس الثاني/);
});

test('external search query follows the required Arabic template', () => {
  assert.equal(
    buildEducationSearchQuery('الطهارة', 2),
    'استراتيجيات تدريس الطهارة الصف 2 أنشطة علاجية للضعاف'
  );
});

test('curriculum contract supports the four configured primary subjects', async () => {
  const { SUBJECTS } = await import('../src/domain/enums.mjs');
  assert.deepEqual(SUBJECTS, {
    SCIENCE_GRADE_3: 3,
    SCIENCE_GRADE_4: 4,
    MATHEMATICS_GRADE_1: 1,
    ISLAMIC_GRADE_2: 2
  });
});

test('administrator password is salted and verified without storing plaintext', async () => {
  const encoded = await hashPassword('Example@1');
  assert.notEqual(encoded, 'Example@1');
  assert.equal(await verifyPassword('Example@1', encoded), true);
  assert.equal(await verifyPassword('Wrong@12', encoded), false);
});
