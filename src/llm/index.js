const { ClaudeProvider } = require('./claude');
const { OpenAIProvider } = require('./openai');

/**
 * Fabrica de provedores de LLM. O nome do provedor pode vir explicitamente
 * (ex: escolhido no frontend) ou cai para LLM_PROVIDER no .env.
 * @param {string} [name]
 * @returns {import('./provider').LLMProvider}
 */
function getProvider(name) {
  const provider = (name || process.env.LLM_PROVIDER || 'claude').toLowerCase();

  if (provider === 'openai') {
    return new OpenAIProvider({
      apiKey: process.env.OPENAI_API_KEY,
      model: process.env.OPENAI_MODEL,
    });
  }

  if (provider === 'claude') {
    return new ClaudeProvider({
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.CLAUDE_MODEL,
    });
  }

  throw new Error(`Provedor de LLM desconhecido: "${provider}". Use "claude" ou "openai".`);
}

module.exports = { getProvider };
