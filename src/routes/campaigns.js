const express = require('express');
const multer = require('multer');
const { getProvider } = require('../llm');
const { parseFile, parseFilesToText } = require('../parsing/parseFile');
const { runPipeline } = require('../pipeline/run');
const { chatRefine } = require('../pipeline/chat');
const db = require('../db');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });
const router = express.Router();

router.post(
  '/generate',
  upload.fields([
    { name: 'questionnaire', maxCount: 10 },
    { name: 'materials', maxCount: 10 },
  ]),
  async (req, res) => {
    try {
      const questionnaireFiles = req.files?.questionnaire || [];
      const materialFiles = req.files?.materials || [];

      if (questionnaireFiles.length === 0) {
        return res.status(400).json({ error: 'Envie ao menos um arquivo de questionário.' });
      }

      const [questionnaireText, materialsText] = await Promise.all([
        parseFilesToText(questionnaireFiles, 'Arquivo'),
        parseFilesToText(materialFiles, 'Material'),
      ]);

      const providerName = req.body.provider;
      const provider = getProvider(providerName);
      const { profile, cadence, qaNotes } = await runPipeline(provider, {
        questionnaireText,
        materialsText,
        extraContext: req.body.extraContext || '',
      });

      const campaign = db.createCampaign({
        companyName: cadence.company || profile.senderCompany || 'Sem nome',
        profile,
        provider: providerName || process.env.LLM_PROVIDER || 'claude',
      });
      const version = db.addVersion(campaign.id, cadence, 'generate', qaNotes.join('; ') || null);

      const docs = [
        ...questionnaireFiles.map(async (f) => ({
          kind: 'questionnaire',
          filename: f.originalname,
          parsedText: await parseFile(f),
        })),
        ...materialFiles.map(async (f) => ({
          kind: 'materials',
          filename: f.originalname,
          parsedText: await parseFile(f),
        })),
      ];
      db.addSourceDocuments(campaign.id, await Promise.all(docs));

      res.json({
        campaignId: campaign.id,
        profile,
        cadence,
        qaNotes,
        versionNumber: version.version_number,
      });
    } catch (err) {
      console.error('[campaigns/generate]', err);
      res.status(500).json({ error: err.message || 'Falha ao gerar cadência.' });
    }
  }
);

router.use(express.json({ limit: '2mb' }));

router.get('/', (req, res) => {
  res.json({ campaigns: db.listCampaigns() });
});

router.get('/:id', (req, res) => {
  const campaign = db.getCampaign(req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campanha não encontrada.' });
  const latest = db.getLatestVersion(campaign.id);
  const versions = db.listVersions(campaign.id);
  res.json({
    campaignId: campaign.id,
    companyName: campaign.company_name,
    provider: campaign.provider,
    profile: campaign.profile,
    cadence: latest?.cadence || null,
    versions,
  });
});

router.get('/:id/messages', (req, res) => {
  const campaign = db.getCampaign(req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campanha não encontrada.' });
  res.json({ messages: db.listMessages(campaign.id, 50) });
});

router.post('/:id/versions/:versionId/restore', (req, res) => {
  const campaign = db.getCampaign(req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campanha não encontrada.' });
  const version = db.restoreVersion(campaign.id, req.params.versionId);
  if (!version) return res.status(404).json({ error: 'Versão não encontrada.' });
  res.json({ cadence: version.cadence, versionNumber: version.version_number });
});

router.post('/:id/chat', async (req, res) => {
  try {
    const campaign = db.getCampaign(req.params.id);
    if (!campaign) return res.status(404).json({ error: 'Campanha não encontrada.' });

    const { message, provider: providerName } = req.body;
    if (!message) return res.status(400).json({ error: 'message é obrigatório.' });

    const latest = db.getLatestVersion(campaign.id);
    if (!latest) return res.status(409).json({ error: 'Campanha sem cadência gerada ainda.' });

    const history = db
      .listMessages(campaign.id, 20)
      .map((m) => ({ role: m.role, content: m.content }));

    const provider = getProvider(providerName || campaign.provider);
    const result = await chatRefine(provider, {
      profile: campaign.profile,
      cadence: latest.cadence,
      history,
      message,
    });

    db.addMessage(campaign.id, 'user', message);
    if (result.reply) db.addMessage(campaign.id, 'assistant', result.reply);

    let versionNumber = latest.version_number;
    if (result.applied) {
      const version = db.addVersion(campaign.id, result.cadence, 'chat', message.slice(0, 200));
      versionNumber = version.version_number;
    }

    res.json({ ...result, versionNumber });
  } catch (err) {
    console.error('[campaigns/chat]', err);
    res.status(500).json({ error: err.message || 'Falha ao processar ajuste.' });
  }
});

module.exports = router;
