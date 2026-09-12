import { config } from '../config.mjs';

function extractOutputText(response) {
  if (typeof response.output_text === 'string' && response.output_text.trim()) return response.output_text;
  const parts = [];
  for (const item of response.output || []) {
    if (item.type !== 'message') continue;
    for (const content of item.content || []) {
      if (content.type === 'output_text' && typeof content.text === 'string') parts.push(content.text);
    }
  }
  if (!parts.length) throw new Error('OpenAI response did not contain output text');
  return parts.join('\n');
}

async function request(pathname, body) {
  if (!config.openAiApiKey) throw new Error('OPENAI_API_KEY is required for this operation');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.requestTimeoutMs);
  try {
    const response = await fetch(`${config.openAiBaseUrl}${pathname}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${config.openAiApiKey}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = payload?.error?.message || `OpenAI request failed with HTTP ${response.status}`;
      throw new Error(message);
    }
    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

export async function createStructuredResponse({ system, input, images = [], schema, schemaName, tools, include }) {
  const userContent = images.length
    ? [
        { type: 'input_text', text: input },
        ...images.map((imageUrl) => ({ type: 'input_image', image_url: imageUrl, detail: 'high' }))
      ]
    : input;
  const payload = await request('/responses', {
    model: config.openAiModel,
    input: [
      { role: 'system', content: system },
      { role: 'user', content: userContent }
    ],
    ...(tools ? { tools } : {}),
    ...(include ? { include } : {}),
    text: {
      format: {
        type: 'json_schema',
        name: schemaName,
        strict: true,
        schema
      }
    }
  });
  const text = extractOutputText(payload);
  try {
    return { data: JSON.parse(text), rawResponse: payload };
  } catch {
    throw new Error('OpenAI returned invalid JSON despite structured output mode');
  }
}

export async function createEmbeddings(inputs) {
  if (!Array.isArray(inputs) || inputs.length === 0) return [];
  const payload = await request('/embeddings', {
    model: config.openAiEmbeddingModel,
    input: inputs,
    dimensions: 1536
  });
  return (payload.data || []).sort((a, b) => a.index - b.index).map((item) => item.embedding);
}
