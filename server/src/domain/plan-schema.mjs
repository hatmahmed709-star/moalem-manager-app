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

function requireString(value, path) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${path} must be a non-empty string`);
}

function requireOnlyKeys(value, keys, path) {
  const extras = Object.keys(value || {}).filter((key) => !keys.includes(key));
  if (extras.length) throw new Error(`${path} contains unsupported fields: ${extras.join(', ')}`);
}

export function validateGeneratedPlan(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) throw new Error('AI output must be a JSON object');
  requireOnlyKeys(plan, ['concept_title', 'external_sources_used', 'pedagogical_methods', 'differentiated_tracks'], 'plan');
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
  return plan;
}
