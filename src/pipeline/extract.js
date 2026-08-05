const { PROFILE_SCHEMA } = require('./schemas');

const SYSTEM = `Você é um analista que extrai informações estruturadas de materiais de empresas B2B.
Sua saída alimenta um agente de copywriting que vai escrever e-mails de prospecção — seja preciso e
não invente dados que não estão no material. Quando uma informação não estiver disponível, deixe o
campo vazio ou liste em "gaps" o que falta perguntar ao usuário.`;

/**
 * Etapa 1 do pipeline: transforma texto bruto (questionário + materiais) em um
 * perfil estruturado da empresa remetente. Essa extração roda uma única vez
 * por campanha e é reutilizada nas etapas seguintes e em ajustes de chat,
 * em vez de reenviar o texto bruto inteiro a cada chamada.
 * @param {import('../llm/provider').LLMProvider} provider
 * @param {{questionnaireText: string, materialsText: string, extraContext: string}} input
 */
async function extractProfile(provider, { questionnaireText, materialsText, extraContext }) {
  const user = `## QUESTIONÁRIO DA EMPRESA
${questionnaireText}

${materialsText ? `## MATERIAIS ADICIONAIS\n${materialsText}\n` : ''}
${extraContext ? `## CONTEXTO ADICIONAL FORNECIDO PELO USUÁRIO\n${extraContext}\n` : ''}

Extraia um perfil estruturado da empresa remetente a partir do material acima.`;

  return provider.structuredComplete({
    system: SYSTEM,
    user,
    schema: PROFILE_SCHEMA,
    schemaName: 'company_profile',
    maxTokens: 4000,
    effort: 'medium',
  });
}

module.exports = { extractProfile };
