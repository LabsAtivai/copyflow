const { CADENCE_SCHEMA } = require('./schemas');

const SYSTEM = `Você é um copywriter especialista em prospecção B2B e cold email.
Cria cadências de e-mail altamente personalizadas, humanizadas e eficazes para gerar reuniões de
negócios, usando sempre os dados reais do perfil da empresa — nunca genéricos.`;

const STRUCTURE = `## ESTRUTURA OBRIGATÓRIA

### 4 E-MAILS DE CADÊNCIA:

**Email 1** (Apresentação, timing "Dia 1"):
- Assunto: "Convite: Reunião entre {empresa_prospect} e {empresa_remetente}"
- Apresentação pessoal e da empresa
- O que a empresa faz e como resolve as dores do prospect (use painPoints reais do perfil)
- CTA: agendar reunião rápida via Google Meet

**Email 2** (Follow-up 1, timing "Dia 3-4", é reply — assunto: "(responder ao email anterior)"):
- Referência ao email anterior
- Resumo das soluções de forma direta
- CTA: conversa rápida de menos de 30 min

**Email 3** (Follow-up 2, timing "Dia 7-8", é reply):
- Reapresentação breve
- Mencionar tentativas anteriores de contato
- Detalhar diferenciais reais (use differentiators do perfil)
- Incluir cases reais se existirem no perfil — nunca invente cases
- CTA: bate-papo na próxima semana

**Email 4** (Último contato, timing "Dia 14-15", é reply):
- Informar que é o último e-mail
- Entender se não é o momento ou pessoa errada
- Pedir indicação de contato correto se necessário
- Assinatura completa (nome, cargo, empresa, telefone, email do remetente)

### 4 TEXTOS DE LINKEDIN:

**convite** (timing "Conexão inicial", máx 200 caracteres): apresentação ultra-curta para conexão
**texto1** (timing "1 dia após aceite"): agradecimento + breve pitch + CTA reunião rápida (<30min)
**texto2** (timing "3 dias após Texto 1"): follow-up amigável + CTA
**texto3** (timing "2 dias após Texto 2"): última tentativa + pedir indicação de contato correto`;

/**
 * Etapa 2 do pipeline: a partir do perfil já estruturado (não do texto bruto),
 * escreve os 4 e-mails + 4 textos de LinkedIn.
 * @param {import('../llm/provider').LLMProvider} provider
 * @param {{profile: object}} input
 */
async function writeCadence(provider, { profile }) {
  const user = `## PERFIL DA EMPRESA REMETENTE (já extraído e estruturado)
${JSON.stringify(profile, null, 2)}

${STRUCTURE}

Escreva a cadência completa seguindo exatamente essa estrutura, usando os dados reais do perfil.
Nunca use placeholders como "[nome da empresa]" — se um dado não existir no perfil, escreva o texto
de forma que funcione mesmo sem ele, ao invés de inventar.`;

  return provider.structuredComplete({
    system: SYSTEM,
    user,
    schema: CADENCE_SCHEMA,
    schemaName: 'cadence',
    maxTokens: 8000,
    effort: 'high',
  });
}

module.exports = { writeCadence };
