const TOOLS = [
  {
    name: 'update_email',
    description:
      'Atualiza o assunto ou o corpo de um dos 4 e-mails da cadência, com o texto final já reescrito.',
    parameters: {
      type: 'object',
      properties: {
        number: { type: 'integer', enum: [1, 2, 3, 4], description: 'Número do e-mail (1 a 4)' },
        field: { type: 'string', enum: ['subject', 'body'] },
        newValue: { type: 'string', description: 'Texto final já reescrito, pronto para uso' },
      },
      required: ['number', 'field', 'newValue'],
      additionalProperties: false,
    },
  },
  {
    name: 'update_linkedin',
    description:
      'Atualiza o texto de um dos 4 touchpoints de LinkedIn, com o texto final já reescrito.',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['convite', 'texto1', 'texto2', 'texto3'] },
        newText: { type: 'string', description: 'Texto final já reescrito, pronto para uso' },
      },
      required: ['type', 'newText'],
      additionalProperties: false,
    },
  },
];

const SYSTEM = `Você é um copywriter especialista em cold email e prospecção B2B, ajudando a
ajustar uma cadência já gerada. Quando o usuário pedir uma mudança específica em um e-mail ou texto
de LinkedIn, chame a tool apropriada (update_email / update_linkedin) com o texto final já reescrito
— nunca descreva a mudança em texto sem aplicá-la via tool. Se a mensagem for só uma pergunta ou
comentário, responda em texto normalmente, sem chamar nenhuma tool. Responda sempre em português
brasileiro, de forma direta.`;

/**
 * Aplica um pedido de ajuste do usuário sobre a cadência atual, usando tool
 * calling para editar apenas a peça pedida — substitui o fluxo antigo de
 * pedir o JSON inteiro de volta e tentar extrair com regex.
 * @param {import('../llm/provider').LLMProvider} provider
 * @param {{profile: object, cadence: object, history: Array<{role: string, content: string}>, message: string}} input
 */
async function chatRefine(provider, { profile, cadence, history, message }) {
  const contextBlock = `## Perfil da empresa\n${JSON.stringify(profile)}\n\n## Cadência atual\n${JSON.stringify(cadence)}`;

  const { text, toolCalls } = await provider.toolComplete({
    system: `${SYSTEM}\n\n${contextBlock}`,
    messages: [...history, { role: 'user', content: message }],
    tools: TOOLS,
    maxTokens: 3000,
  });

  let updated = cadence;
  for (const call of toolCalls) {
    if (call.name === 'update_email') {
      updated = {
        ...updated,
        emails: updated.emails.map((email) =>
          email.number === call.input.number
            ? { ...email, [call.input.field]: call.input.newValue }
            : email
        ),
      };
    } else if (call.name === 'update_linkedin') {
      updated = {
        ...updated,
        linkedin: updated.linkedin.map((item) =>
          item.type === call.input.type ? { ...item, text: call.input.newText } : item
        ),
      };
    }
  }

  const applied = toolCalls.length > 0;
  return {
    reply: text || (applied ? 'Feito — atualizei conforme pedido.' : ''),
    cadence: updated,
    applied,
  };
}

module.exports = { chatRefine };
