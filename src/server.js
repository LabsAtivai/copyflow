require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const campaignsRouter = require('./routes/campaigns');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api/campaigns', campaignsRouter);

app.get('/api/health', (req, res) => {
  res.json({ ok: true, provider: process.env.LLM_PROVIDER || 'claude' });
});

app.listen(PORT, () => {
  console.log(`CopyFlow rodando em http://localhost:${PORT}`);
});
