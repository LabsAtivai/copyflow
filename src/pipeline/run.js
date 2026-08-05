const { extractProfile } = require('./extract');
const { writeCadence } = require('./write');
const { qaCadence } = require('./qa');

/**
 * Roda o pipeline completo: extração -> escrita -> QA.
 * Cada etapa é uma chamada de LLM separada e mais confiável do que um único
 * prompt gigante — a etapa de escrita recebe um perfil já estruturado (não o
 * texto bruto), e a etapa de QA garante que a saída final foi auditada.
 * @param {import('../llm/provider').LLMProvider} provider
 * @param {{questionnaireText: string, materialsText: string, extraContext: string}} input
 */
async function runPipeline(provider, { questionnaireText, materialsText, extraContext }) {
  const profile = await extractProfile(provider, { questionnaireText, materialsText, extraContext });
  const draft = await writeCadence(provider, { profile });
  const { cadence, notes } = await qaCadence(provider, { profile, cadence: draft });

  return { profile, cadence, qaNotes: notes };
}

module.exports = { runPipeline };
