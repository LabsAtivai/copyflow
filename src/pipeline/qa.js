const { QA_RESULT_SCHEMA } = require('./schemas');

const SYSTEM = `Você é um revisor sênior de copywriting B2B. Sua função é auditar uma cadência de
e-mails e textos de LinkedIn já escritos e devolver uma versão corrigida — nunca aprovar sem revisar
de verdade. Seja rigoroso com os pontos do checklist abaixo.`;

const CHECKLIST = `## CHECKLIST DE AUDITORIA

1. Personalização real: os textos usam dados específicos do perfil (dores, diferenciais, cases),
   não frases genéricas que serviriam para qualquer empresa?
2. Nenhum placeholder tipo "[nome]", "[empresa]" ou similar sobrou no texto?
3. Cada e-mail tem um CTA claro, conforme a estrutura pedida (email 1: reunião via Meet; email 2:
   conversa <30min; email 3: bate-papo próxima semana; email 4: pedir indicação)?
4. O convite de LinkedIn tem no máximo 200 caracteres?
5. Nenhum gatilho óbvio de spam (excesso de maiúsculas, "!!!", "GRÁTIS", muitos emojis)?
6. O tom bate com o "tone" definido no perfil?
7. O email 4 tem assinatura completa (nome, cargo, empresa, telefone, email)?

Corrija diretamente qualquer problema encontrado e devolva a cadência completa revisada — não devolva
só a lista de problemas.`;

/**
 * Etapa 3 do pipeline: audita e corrige a cadência gerada antes de devolver ao
 * usuário. Sempre retorna a cadência completa (corrigida ou confirmada), nunca
 * apenas uma lista de críticas — isso evita que o usuário receba texto genérico
 * sem revisão, que era o problema do fluxo de 1 chamada só.
 * @param {import('../llm/provider').LLMProvider} provider
 * @param {{profile: object, cadence: object}} input
 */
async function qaCadence(provider, { profile, cadence }) {
  const user = `## PERFIL DA EMPRESA
${JSON.stringify(profile, null, 2)}

## CADÊNCIA GERADA (a auditar)
${JSON.stringify(cadence, null, 2)}

${CHECKLIST}`;

  return provider.structuredComplete({
    system: SYSTEM,
    user,
    schema: QA_RESULT_SCHEMA,
    schemaName: 'qa_result',
    maxTokens: 8000,
    effort: 'medium',
  });
}

module.exports = { qaCadence };
