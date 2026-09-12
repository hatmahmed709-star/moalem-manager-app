import { METHOD_TYPES } from './enums.mjs';

const stringField = { type: 'string', minLength: 1 };

export const planOutputSchema = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['concept_title', 'external_sources_used', 'pedagogical_methods', 'differentiated_tracks'],
  properties: {
    concept_title: stringField,
    external_sources_used: {
      type: 'array',
      minItems: 1,
      maxItems: 5,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['source_title', 'key_idea_extracted'],
        properties: {
          source_title: stringField,
          key_idea_extracted: stringField
        }
      }
    },
    pedagogical_methods: {
      type: 'array',
      minItems: 10,
      maxItems: 10,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'method_name', 'type', 'execution_steps'],
        properties: {
          id: { type: 'integer', minimum: 1, maximum: 10 },
          method_name: stringField,
          type: { type: 'string', enum: METHOD_TYPES },
          execution_steps: { type: 'array', minItems: 1, items: stringField }
        }
      }
    },
    differentiated_tracks: {
      type: 'object',
      additionalProperties: false,
      required: ['weak_intervention', 'core_average', 'advanced_enrichment'],
      properties: {
        weak_intervention: {
          type: 'object',
          additionalProperties: false,
          required: [
            'isolation_concept',
            'multisensory_activity',
            'peer_tutoring_pairing_logic',
            'time_allocated_minutes',
            'cognitive_load_reduction_step'
          ],
          properties: {
            isolation_concept: stringField,
            multisensory_activity: stringField,
            peer_tutoring_pairing_logic: stringField,
            time_allocated_minutes: { type: 'integer', const: 5 },
            cognitive_load_reduction_step: stringField
          }
        },
        core_average: {
          type: 'object',
          additionalProperties: false,
          required: ['visual_representation', 'gamified_check'],
          properties: {
            visual_representation: stringField,
            gamified_check: stringField
          }
        },
        advanced_enrichment: {
          type: 'object',
          additionalProperties: false,
          required: ['critical_inquiry_question', 'peer_leadership_task'],
          properties: {
            critical_inquiry_question: stringField,
            peer_leadership_task: stringField
          }
        }
      }
    }
  }
});

const stringArray = { type: 'array', minItems: 1, items: stringField };

export const fiveESciencePlanSchema = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['basic_information', 'engage', 'explore', 'explain', 'evaluate', 'elaborate'],
  properties: {
    basic_information: {
      type: 'object',
      additionalProperties: false,
      required: ['page', 'unit', 'chapter', 'lesson', 'day', 'date', 'unit_general_idea', 'chapter_general_idea', 'lesson_main_idea', 'kwl'],
      properties: {
        page: stringField,
        unit: stringField,
        chapter: stringField,
        lesson: stringField,
        day: stringField,
        date: stringField,
        unit_general_idea: stringField,
        chapter_general_idea: stringField,
        lesson_main_idea: stringField,
        kwl: {
          type: 'object',
          additionalProperties: false,
          required: ['what_i_know', 'what_i_want_to_know', 'what_i_learned'],
          properties: {
            what_i_know: stringArray,
            what_i_want_to_know: stringArray,
            what_i_learned: stringArray
          }
        }
      }
    },
    engage: {
      type: 'object',
      additionalProperties: false,
      required: ['learning_outcomes', 'warmup_questions', 'prior_vocabulary_connection', 'interest_observe_question'],
      properties: {
        learning_outcomes: stringArray,
        warmup_questions: stringArray,
        prior_vocabulary_connection: stringArray,
        interest_observe_question: stringArray
      }
    },
    explore: {
      type: 'object',
      additionalProperties: false,
      required: ['activity_goal', 'materials_tools', 'prior_preparation', 'work_steps', 'inquiry_type', 'activity_book_reference'],
      properties: {
        activity_goal: stringField,
        materials_tools: stringArray,
        prior_preparation: stringArray,
        work_steps: stringArray,
        inquiry_type: { type: 'string', enum: ['GUIDED', 'OPEN'] },
        activity_book_reference: stringField
      }
    },
    explain: {
      type: 'object',
      additionalProperties: false,
      required: ['main_idea', 'textbook_page_reference', 'textbook_guiding_questions', 'board_vocabulary', 'visual_questions', 'think_and_answer'],
      properties: {
        main_idea: stringField,
        textbook_page_reference: stringField,
        textbook_guiding_questions: stringArray,
        board_vocabulary: stringArray,
        visual_questions: stringArray,
        think_and_answer: {
          type: 'object',
          additionalProperties: false,
          required: ['cause_and_effect', 'critical_thinking'],
          properties: {
            cause_and_effect: stringArray,
            critical_thinking: stringArray
          }
        }
      }
    },
    evaluate: {
      type: 'object',
      additionalProperties: false,
      required: ['vocabulary_development', 'scientific_background', 'kwl_learned', 'assessment_items'],
      properties: {
        vocabulary_development: stringArray,
        scientific_background: stringField,
        kwl_learned: stringArray,
        assessment_items: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['question', 'expected_answer', 'score'],
            properties: {
              question: stringField,
              expected_answer: stringField,
              score: { type: 'integer', minimum: 1, maximum: 10 }
            }
          }
        }
      }
    },
    elaborate: {
      type: 'object',
      additionalProperties: false,
      required: ['lesson_questions', 'chapter_questions', 'enrichment_tasks'],
      properties: {
        lesson_questions: stringArray,
        chapter_questions: stringArray,
        enrichment_tasks: stringArray
      }
    }
  }
});

export const sciencePlanOutputSchema = Object.freeze({
  ...planOutputSchema,
  required: [...planOutputSchema.required, 'five_e_science_plan'],
  properties: {...planOutputSchema.properties, five_e_science_plan: fiveESciencePlanSchema}
});

export function planOutputSchemaForSubject(subject) {
  return ['SCIENCE_GRADE_3', 'SCIENCE_GRADE_4'].includes(subject) ? sciencePlanOutputSchema : planOutputSchema;
}

function requireString(value, path) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${path} must be a non-empty string`);
}

function requireOnlyKeys(value, keys, path) {
  const extras = Object.keys(value || {}).filter((key) => !keys.includes(key));
  if (extras.length) throw new Error(`${path} contains unsupported fields: ${extras.join(', ')}`);
}

function requireStringArray(value, path) {
  if (!Array.isArray(value) || value.length < 1) throw new Error(`${path} must contain at least one item`);
  value.forEach((item, index) => requireString(item, `${path}[${index}]`));
}

function validateFiveESciencePlan(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('five_e_science_plan is required for science');
  requireOnlyKeys(value, ['basic_information', 'engage', 'explore', 'explain', 'evaluate', 'elaborate'], 'five_e_science_plan');

  const basic = value.basic_information;
  const basicKeys = ['page', 'unit', 'chapter', 'lesson', 'day', 'date', 'unit_general_idea', 'chapter_general_idea', 'lesson_main_idea', 'kwl'];
  requireOnlyKeys(basic, basicKeys, 'five_e_science_plan.basic_information');
  basicKeys.filter((key) => key !== 'kwl').forEach((key) => requireString(basic?.[key], `basic_information.${key}`));
  requireOnlyKeys(basic?.kwl, ['what_i_know', 'what_i_want_to_know', 'what_i_learned'], 'basic_information.kwl');
  requireStringArray(basic?.kwl?.what_i_know, 'kwl.what_i_know');
  requireStringArray(basic?.kwl?.what_i_want_to_know, 'kwl.what_i_want_to_know');
  requireStringArray(basic?.kwl?.what_i_learned, 'kwl.what_i_learned');

  const engage = value.engage;
  const engageKeys = ['learning_outcomes', 'warmup_questions', 'prior_vocabulary_connection', 'interest_observe_question'];
  requireOnlyKeys(engage, engageKeys, 'five_e_science_plan.engage');
  engageKeys.forEach((key) => requireStringArray(engage?.[key], `engage.${key}`));

  const explore = value.explore;
  requireOnlyKeys(explore, ['activity_goal', 'materials_tools', 'prior_preparation', 'work_steps', 'inquiry_type', 'activity_book_reference'], 'five_e_science_plan.explore');
  requireString(explore?.activity_goal, 'explore.activity_goal');
  requireStringArray(explore?.materials_tools, 'explore.materials_tools');
  requireStringArray(explore?.prior_preparation, 'explore.prior_preparation');
  requireStringArray(explore?.work_steps, 'explore.work_steps');
  if (!['GUIDED', 'OPEN'].includes(explore?.inquiry_type)) throw new Error('explore.inquiry_type must be GUIDED or OPEN');
  requireString(explore?.activity_book_reference, 'explore.activity_book_reference');

  const explain = value.explain;
  requireOnlyKeys(explain, ['main_idea', 'textbook_page_reference', 'textbook_guiding_questions', 'board_vocabulary', 'visual_questions', 'think_and_answer'], 'five_e_science_plan.explain');
  requireString(explain?.main_idea, 'explain.main_idea');
  requireString(explain?.textbook_page_reference, 'explain.textbook_page_reference');
  requireStringArray(explain?.textbook_guiding_questions, 'explain.textbook_guiding_questions');
  requireStringArray(explain?.board_vocabulary, 'explain.board_vocabulary');
  requireStringArray(explain?.visual_questions, 'explain.visual_questions');
  requireOnlyKeys(explain?.think_and_answer, ['cause_and_effect', 'critical_thinking'], 'explain.think_and_answer');
  requireStringArray(explain?.think_and_answer?.cause_and_effect, 'think_and_answer.cause_and_effect');
  requireStringArray(explain?.think_and_answer?.critical_thinking, 'think_and_answer.critical_thinking');

  const evaluate = value.evaluate;
  requireOnlyKeys(evaluate, ['vocabulary_development', 'scientific_background', 'kwl_learned', 'assessment_items'], 'five_e_science_plan.evaluate');
  requireStringArray(evaluate?.vocabulary_development, 'evaluate.vocabulary_development');
  requireString(evaluate?.scientific_background, 'evaluate.scientific_background');
  requireStringArray(evaluate?.kwl_learned, 'evaluate.kwl_learned');
  if (!Array.isArray(evaluate?.assessment_items) || !evaluate.assessment_items.length) throw new Error('evaluate.assessment_items is required');
  for (const [index, item] of evaluate.assessment_items.entries()) {
    requireOnlyKeys(item, ['question', 'expected_answer', 'score'], `evaluate.assessment_items[${index}]`);
    requireString(item?.question, `assessment_items[${index}].question`);
    requireString(item?.expected_answer, `assessment_items[${index}].expected_answer`);
    if (!Number.isInteger(item?.score) || item.score < 1 || item.score > 10) throw new Error(`Invalid score at assessment_items[${index}]`);
  }
  const totalScore = evaluate.assessment_items.reduce((sum, item) => sum + item.score, 0);
  if (totalScore !== 10) throw new Error('evaluate.assessment_items scores must total exactly 10');

  const elaborate = value.elaborate;
  requireOnlyKeys(elaborate, ['lesson_questions', 'chapter_questions', 'enrichment_tasks'], 'five_e_science_plan.elaborate');
  requireStringArray(elaborate?.lesson_questions, 'elaborate.lesson_questions');
  requireStringArray(elaborate?.chapter_questions, 'elaborate.chapter_questions');
  requireStringArray(elaborate?.enrichment_tasks, 'elaborate.enrichment_tasks');
  return value;
}

export function validateGeneratedPlan(plan, { requireFiveE = false } = {}) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) throw new Error('AI output must be a JSON object');
  const allowedKeys = ['concept_title', 'external_sources_used', 'pedagogical_methods', 'differentiated_tracks'];
  if (requireFiveE) allowedKeys.push('five_e_science_plan');
  requireOnlyKeys(plan, allowedKeys, 'plan');
  requireString(plan.concept_title, 'concept_title');
  if (!Array.isArray(plan.external_sources_used) || plan.external_sources_used.length < 1 || plan.external_sources_used.length > 5) {
    throw new Error('external_sources_used must contain 1 to 5 sources');
  }
  for (const [index, source] of plan.external_sources_used.entries()) {
    requireOnlyKeys(source, ['source_title', 'key_idea_extracted'], `external_sources_used[${index}]`);
    requireString(source?.source_title, `external_sources_used[${index}].source_title`);
    requireString(source?.key_idea_extracted, `external_sources_used[${index}].key_idea_extracted`);
  }

  if (!Array.isArray(plan.pedagogical_methods) || plan.pedagogical_methods.length !== 10) {
    throw new Error('pedagogical_methods must contain exactly 10 methods');
  }
  const ids = new Set();
  const types = new Set();
  for (const [index, method] of plan.pedagogical_methods.entries()) {
    requireOnlyKeys(method, ['id', 'method_name', 'type', 'execution_steps'], `pedagogical_methods[${index}]`);
    if (!Number.isInteger(method?.id) || method.id < 1 || method.id > 10) throw new Error(`Invalid method id at index ${index}`);
    if (ids.has(method.id)) throw new Error(`Duplicate pedagogical method id: ${method.id}`);
    if (!METHOD_TYPES.includes(method.type)) throw new Error(`Invalid method type: ${method.type}`);
    if (types.has(method.type)) throw new Error(`Duplicate pedagogical method type: ${method.type}`);
    requireString(method.method_name, `pedagogical_methods[${index}].method_name`);
    if (!Array.isArray(method.execution_steps) || method.execution_steps.length < 1) throw new Error(`Method ${method.id} needs execution steps`);
    method.execution_steps.forEach((step, stepIndex) => requireString(step, `method ${method.id} step ${stepIndex}`));
    ids.add(method.id);
    types.add(method.type);
  }
  if (ids.size !== 10 || types.size !== 10) throw new Error('All 10 ids and teaching types must be unique');

  const tracks = plan.differentiated_tracks;
  if (!tracks || typeof tracks !== 'object') throw new Error('differentiated_tracks is required');
  requireOnlyKeys(tracks, ['weak_intervention', 'core_average', 'advanced_enrichment'], 'differentiated_tracks');
  const weak = tracks.weak_intervention;
  requireOnlyKeys(weak, ['isolation_concept', 'multisensory_activity', 'peer_tutoring_pairing_logic', 'time_allocated_minutes', 'cognitive_load_reduction_step'], 'weak_intervention');
  requireString(weak?.isolation_concept, 'weak_intervention.isolation_concept');
  requireString(weak?.multisensory_activity, 'weak_intervention.multisensory_activity');
  requireString(weak?.peer_tutoring_pairing_logic, 'weak_intervention.peer_tutoring_pairing_logic');
  requireString(weak?.cognitive_load_reduction_step, 'weak_intervention.cognitive_load_reduction_step');
  if (weak?.time_allocated_minutes !== 5) throw new Error('weak_intervention.time_allocated_minutes must equal 5');
  requireOnlyKeys(tracks.core_average, ['visual_representation', 'gamified_check'], 'core_average');
  requireString(tracks.core_average?.visual_representation, 'core_average.visual_representation');
  requireString(tracks.core_average?.gamified_check, 'core_average.gamified_check');
  requireOnlyKeys(tracks.advanced_enrichment, ['critical_inquiry_question', 'peer_leadership_task'], 'advanced_enrichment');
  requireString(tracks.advanced_enrichment?.critical_inquiry_question, 'advanced_enrichment.critical_inquiry_question');
  requireString(tracks.advanced_enrichment?.peer_leadership_task, 'advanced_enrichment.peer_leadership_task');
  if (requireFiveE) validateFiveESciencePlan(plan.five_e_science_plan);
  return plan;
}
