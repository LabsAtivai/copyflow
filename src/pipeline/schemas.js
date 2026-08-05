const PROFILE_SCHEMA = {
  type: 'object',
  properties: {
    senderCompany: { type: 'string', description: 'Nome da empresa que está prospectando' },
    senderContact: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        role: { type: 'string' },
        phone: { type: 'string' },
        email: { type: 'string' },
      },
      required: ['name', 'role', 'phone', 'email'],
      additionalProperties: false,
    },
    icp: {
      type: 'string',
      description: 'Perfil de cliente ideal / público-alvo que os e-mails devem mirar',
    },
    painPoints: {
      type: 'array',
      items: { type: 'string' },
      description: 'Dores do prospect que a empresa remetente resolve',
    },
    differentiators: {
      type: 'array',
      items: { type: 'string' },
      description: 'Diferenciais competitivos reais mencionados no questionário/materiais',
    },
    cases: {
      type: 'array',
      items: { type: 'string' },
      description: 'Cases, clientes ou exemplos concretos de sucesso, se houver',
    },
    tone: {
      type: 'string',
      description: 'Tom de voz a ser usado nos textos (ex: formal, direto, consultivo)',
    },
    preferredCTA: {
      type: 'string',
      description: 'Chamada para ação preferida (ex: reunião de 15min, demo, ligação)',
    },
    gaps: {
      type: 'array',
      items: { type: 'string' },
      description: 'Informações importantes que faltaram no material fornecido pelo usuário',
    },
  },
  required: [
    'senderCompany',
    'senderContact',
    'icp',
    'painPoints',
    'differentiators',
    'cases',
    'tone',
    'preferredCTA',
    'gaps',
  ],
  additionalProperties: false,
};

const EMAIL_SCHEMA = {
  type: 'object',
  properties: {
    number: { type: 'integer' },
    timing: { type: 'string' },
    subject: { type: 'string' },
    body: { type: 'string' },
  },
  required: ['number', 'timing', 'subject', 'body'],
  additionalProperties: false,
};

const LINKEDIN_SCHEMA = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: ['convite', 'texto1', 'texto2', 'texto3'] },
    timing: { type: 'string' },
    text: { type: 'string' },
  },
  required: ['type', 'timing', 'text'],
  additionalProperties: false,
};

const CADENCE_SCHEMA = {
  type: 'object',
  properties: {
    company: { type: 'string' },
    emails: { type: 'array', items: EMAIL_SCHEMA, minItems: 4, maxItems: 4 },
    linkedin: { type: 'array', items: LINKEDIN_SCHEMA, minItems: 4, maxItems: 4 },
  },
  required: ['company', 'emails', 'linkedin'],
  additionalProperties: false,
};

const QA_RESULT_SCHEMA = {
  type: 'object',
  properties: {
    notes: {
      type: 'array',
      items: { type: 'string' },
      description: 'O que foi ajustado ou por que o texto já estava bom',
    },
    cadence: CADENCE_SCHEMA,
  },
  required: ['notes', 'cadence'],
  additionalProperties: false,
};

module.exports = { PROFILE_SCHEMA, CADENCE_SCHEMA, QA_RESULT_SCHEMA };
