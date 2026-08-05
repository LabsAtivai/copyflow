/**
 * Interface comum para provedores de LLM. Toda a logica do pipeline (extracao,
 * escrita, QA, chat) fala apenas com esta interface, nunca com o SDK
 * especifico de um provedor.
 */
class LLMProvider {
  /**
   * Gera uma resposta estruturada validada contra um JSON Schema.
   * @param {{system: string, user: string, schema: object, schemaName?: string, maxTokens?: number}} args
   * @returns {Promise<object>} objeto já parseado conforme o schema
   */
  async structuredComplete(_args) {
    throw new Error('structuredComplete não implementado');
  }

  /**
   * Gera uma resposta que pode incluir chamadas de tool (function calling).
   * @param {{system: string, messages: Array<{role: 'user'|'assistant', content: string}>, tools: Array<{name: string, description: string, parameters: object}>, maxTokens?: number}} args
   * @returns {Promise<{text: string, toolCalls: Array<{id: string, name: string, input: object}>, raw: any}>}
   */
  async toolComplete(_args) {
    throw new Error('toolComplete não implementado');
  }
}

module.exports = { LLMProvider };
