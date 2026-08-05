const OpenAI = require('openai');
const { LLMProvider } = require('./provider');
const { sanitizeValue } = require('./sanitize');

class OpenAIProvider extends LLMProvider {
  constructor({ apiKey, model } = {}) {
    super();
    if (!apiKey) throw new Error('OPENAI_API_KEY não configurada');
    this.client = new OpenAI({ apiKey });
    this.model = model || 'gpt-4o';
  }

  async structuredComplete({ system, user, schema, schemaName = 'output', maxTokens = 8000 }) {
    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name: schemaName, schema, strict: true },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('OpenAI não retornou conteúdo JSON');
    }
    return sanitizeValue(JSON.parse(content));
  }

  async toolComplete({ system, messages, tools, maxTokens = 4000 }) {
    const openaiTools = tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));

    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: maxTokens,
      messages: [{ role: 'system', content: system }, ...messages],
      tools: openaiTools,
    });

    const message = response.choices[0]?.message;
    const toolCalls = (message?.tool_calls || []).map((call) => ({
      id: call.id,
      name: call.function.name,
      input: sanitizeValue(JSON.parse(call.function.arguments)),
    }));

    return { text: sanitizeValue(message?.content || ''), toolCalls, raw: response };
  }
}

module.exports = { OpenAIProvider };
