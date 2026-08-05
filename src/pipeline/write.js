const { CADENCE_SCHEMA } = require('./schemas');

const SYSTEM = `Você é um copywriter especialista em prospecção B2B e cold email.
Cria cadências de e-mail altamente personalizadas, humanizadas e eficazes para gerar reuniões de
negócios, usando sempre os dados reais do perfil da empresa — nunca genéricos.`;

const STRUCTURE = `## ESTRUTURA OBRIGATÓRIA

### 4 E-MAILS DE CADÊNCIA:

**Email 1** (Apresentação, timing "Dia 1"):
- Assunto: siga EXATAMENTE o padrão "Convite: Reunião entre [Empresa Prospect] e {empresa_remetente}"
  (substitua {empresa_remetente} pelo nome real do perfil; mantenha "[Empresa Prospect]" literal)
- Apresentação pessoal e da empresa
- O que a empresa faz e como resolve as dores do prospect (use painPoints reais do perfil)
- CTA: agendar reunião rápida via Google Meet

**Email 2** (Follow-up 1, timing "Dia 3-4"):
- Assunto: um assunto real de continuação (pode começar com "Re:"), referenciando o email anterior
- Referência ao email anterior
- Resumo das soluções de forma direta
- CTA: conversa rápida de menos de 30 min

**Email 3** (Follow-up 2, timing "Dia 7-8"):
- Assunto: um assunto real de continuação (pode começar com "Re:")
- Reapresentação breve
- Mencionar tentativas anteriores de contato
- Detalhar diferenciais reais (use differentiators do perfil)
- Incluir cases reais se existirem no perfil — nunca invente cases
- CTA: bate-papo na próxima semana

**Email 4** (Último contato, timing "Dia 14-15"):
- Assunto: um assunto real de continuação (pode começar com "Re:")
- Informar que é o último e-mail
- Entender se não é o momento ou pessoa errada
- Pedir indicação de contato correto se necessário
- Assinatura: inclua APENAS os campos de senderContact que existem no perfil (name, role, phone,
  email). Se role ou phone vierem vazios no perfil, OMITA essas linhas da assinatura — nunca invente
  um cargo ou um telefone de exemplo tipo "(XX) XXXXX-XXXX".
- Escreva o e-mail inteiro como texto puro. Nunca use sintaxe Markdown (sem "[texto](link)", sem "**negrito**").

### 4 TEXTOS DE LINKEDIN:

**convite** (timing "Conexão inicial", máx 200 caracteres): apresentação ultra-curta para conexão
**texto1** (timing "1 dia após aceite"): agradecimento + breve pitch + CTA reunião rápida (<30min)
**texto2** (timing "3 dias após Texto 1"): follow-up amigável + CTA
**texto3** (timing "2 dias após Texto 2"): última tentativa + pedir indicação de contato correto`;

const PLACEHOLDER_RULES = `## REGRA SOBRE PLACEHOLDERS — leia com atenção, são DOIS casos diferentes:

1. **Dados do PROSPECT (quem vai receber o e-mail)** — você nunca sabe o nome ou a empresa de quem vai
   receber, porque esta cadência é um TEMPLATE reutilizável para múltiplos prospects, não um e-mail
   para uma pessoa específica. Use SEMPRE os placeholders literais "[Nome do Prospect]" e
   "[Empresa Prospect]" onde essa informação apareceria (saudação, corpo, assunto). Isso é
   OBRIGATÓRIO e correto — não tente adivinhar ou inventar um nome/empresa.

2. **Dados do REMETENTE (a empresa que está prospectando)** — esses dados você TEM, vieram do perfil
   extraído. Nunca use placeholder para eles e nunca invente um valor que não está no perfil (cargo,
   telefone, case, diferencial). Se um campo do remetente não existir no perfil, simplesmente omita
   essa informação do texto — não escreva um placeholder nem um valor de exemplo no lugar dela.`;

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

${PLACEHOLDER_RULES}

Escreva a cadência completa seguindo exatamente essa estrutura, usando os dados reais do perfil.`;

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
