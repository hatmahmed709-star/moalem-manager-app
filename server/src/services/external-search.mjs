import { createStructuredResponse } from './openai-client.mjs';

const searchOutputSchema = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['results'],
  properties: {
    results: {
      type: 'array',
      minItems: 5,
      maxItems: 5,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['source_title', 'source_url', 'key_idea_extracted'],
        properties: {
          source_title: { type: 'string', minLength: 1 },
          source_url: { type: 'string', minLength: 8 },
          key_idea_extracted: { type: 'string', minLength: 1 }
        }
      }
    }
  }
});

export function buildEducationSearchQuery(conceptTitle, gradeLevel) {
  return `استراتيجيات تدريس ${conceptTitle} الصف ${gradeLevel} أنشطة علاجية للضعاف`;
}

function validateSearchResults(results) {
  if (!Array.isArray(results) || results.length !== 5) throw new Error('External search must return exactly five sources');
  for (const [index, result] of results.entries()) {
    for (const key of ['source_title', 'source_url', 'key_idea_extracted']) {
      if (typeof result?.[key] !== 'string' || !result[key].trim()) throw new Error(`Invalid search result ${index + 1}: ${key}`);
    }
    let url;
    try {
      url = new URL(result.source_url);
    } catch {
      throw new Error(`Invalid source URL at search result ${index + 1}`);
    }
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error(`Unsupported source URL at result ${index + 1}`);
  }
  return results;
}

export async function searchEducationalSources({ conceptTitle, gradeLevel }) {
  const query = buildEducationSearchQuery(conceptTitle, gradeLevel);
  const { data, rawResponse } = await createStructuredResponse({
    system: 'أنت باحث تربوي. استخدم البحث على الويب واختر خمسة مصادر تربوية موثوقة ومباشرة الصلة، ثم لخّص فكرة عملية واحدة من كل مصدر بلا نسخ مطول.',
    input: `نفذ البحث التالي: ${query}\nأعد أفضل خمسة مصادر فقط، مع عنوان المصدر ورابطه والفكرة التدريسية المستفادة.`,
    schema: searchOutputSchema,
    schemaName: 'education_search_sources',
    tools: [{ type: 'web_search', search_context_size: 'medium' }],
    include: ['web_search_call.action.sources']
  });
  return { query, results: validateSearchResults(data.results), rawResponse };
}
