const Anthropic = require('@anthropic-ai/sdk');
const { LLMProvider } = require('./provider');
const { sanitizeValue } = require('./sanitize');

class ClaudeProvider extends LLMProvider {
  constructor({ apiKey, model } = {}) {
    super();
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY não configurada');
    this.client = new Anthropic({ apiKey });
    this.model = model || 'claude-opus-5';
  }

  async structuredComplete({ system, user, schema, maxTokens = 8000, effort = 'medium' }) {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: maxTokens,
      system,
      output_config: {
        effort,
        format: { type: 'json_schema', schema },
      },
      messages: [{ role: 'user', content: user }],
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock) {
      throw new Error('Claude não retornou um bloco de texto com o JSON esperado');
    }
    return sanitizeValue(JSON.parse(textBlock.text));
  }

  async toolComplete({ system, messages, tools, maxTokens = 4000, effort = 'medium' }) {
    const claudeTools = tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.parameters,
    }));

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: maxTokens,
      system,
      output_config: { effort },
      tools: claudeTools,
      messages,
    });

    const toolCalls = response.content
      .filter((block) => block.type === 'tool_use')
      .map((block) => ({ id: block.id, name: block.name, input: sanitizeValue(block.input) }));
    const text = sanitizeValue(
      response.content
        .filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('\n')
    );

    return { text, toolCalls, raw: response };
  }
}

module.exports = { ClaudeProvider };
