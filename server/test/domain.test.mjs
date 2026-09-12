import test from 'node:test';
import assert from 'node:assert/strict';
import { METHOD_TYPES } from '../src/domain/enums.mjs';
import { validateGeneratedPlan } from '../src/domain/plan-schema.mjs';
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
