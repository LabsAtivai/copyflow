const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'copyflow.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_name TEXT NOT NULL,
  profile_json TEXT NOT NULL,
  provider TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS campaign_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  cadence_json TEXT NOT NULL,
  source TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_campaign_versions_campaign
  ON campaign_versions(campaign_id, version_number);

CREATE TABLE IF NOT EXISTS campaign_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_campaign_messages_campaign
  ON campaign_messages(campaign_id, id);

CREATE TABLE IF NOT EXISTS source_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('questionnaire', 'materials')),
  filename TEXT NOT NULL,
  parsed_text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

// ──────────────────────────────────────────────
// Campaigns
// ──────────────────────────────────────────────

function createCampaign({ companyName, profile, provider }) {
  const stmt = db.prepare(
    `INSERT INTO campaigns (company_name, profile_json, provider) VALUES (?, ?, ?)`
  );
  const info = stmt.run(companyName, JSON.stringify(profile), provider);
  return getCampaign(info.lastInsertRowid);
}

function touchCampaign(campaignId) {
  db.prepare(`UPDATE campaigns SET updated_at = datetime('now') WHERE id = ?`).run(campaignId);
}

function getCampaign(campaignId) {
  const row = db.prepare(`SELECT * FROM campaigns WHERE id = ?`).get(campaignId);
  if (!row) return null;
  return { ...row, profile: JSON.parse(row.profile_json) };
}

function listCampaigns() {
  return db
    .prepare(
      `SELECT c.id, c.company_name, c.provider, c.created_at, c.updated_at,
              (SELECT COUNT(*) FROM campaign_versions v WHERE v.campaign_id = c.id) AS version_count
       FROM campaigns c
       ORDER BY c.updated_at DESC
       LIMIT 50`
    )
    .all();
}

// ──────────────────────────────────────────────
// Versions (histórico / undo)
// ──────────────────────────────────────────────

function addVersion(campaignId, cadence, source, note) {
  const nextNumber =
    (db
      .prepare(
        `SELECT COALESCE(MAX(version_number), 0) AS maxNum FROM campaign_versions WHERE campaign_id = ?`
      )
      .get(campaignId).maxNum || 0) + 1;

  const stmt = db.prepare(
    `INSERT INTO campaign_versions (campaign_id, version_number, cadence_json, source, note)
     VALUES (?, ?, ?, ?, ?)`
  );
  stmt.run(campaignId, nextNumber, JSON.stringify(cadence), source, note || null);
  touchCampaign(campaignId);
  return getLatestVersion(campaignId);
}

function getLatestVersion(campaignId) {
  const row = db
    .prepare(
      `SELECT * FROM campaign_versions WHERE campaign_id = ? ORDER BY version_number DESC LIMIT 1`
    )
    .get(campaignId);
  if (!row) return null;
  return { ...row, cadence: JSON.parse(row.cadence_json) };
}

function listVersions(campaignId) {
  return db
    .prepare(
      `SELECT id, version_number, source, note, created_at
       FROM campaign_versions WHERE campaign_id = ? ORDER BY version_number DESC`
    )
    .all(campaignId);
}

function getVersion(campaignId, versionId) {
  const row = db
    .prepare(`SELECT * FROM campaign_versions WHERE campaign_id = ? AND id = ?`)
    .get(campaignId, versionId);
  if (!row) return null;
  return { ...row, cadence: JSON.parse(row.cadence_json) };
}

/** Restaura uma versão antiga criando uma NOVA versão com o mesmo conteúdo (histórico é sempre append-only). */
function restoreVersion(campaignId, versionId) {
  const target = getVersion(campaignId, versionId);
  if (!target) return null;
  return addVersion(campaignId, target.cadence, 'restore', `Restaurado da versão ${target.version_number}`);
}

// ──────────────────────────────────────────────
// Chat messages
// ──────────────────────────────────────────────

function addMessage(campaignId, role, content) {
  db.prepare(`INSERT INTO campaign_messages (campaign_id, role, content) VALUES (?, ?, ?)`).run(
    campaignId,
    role,
    content
  );
}

function listMessages(campaignId, limit = 20) {
  const rows = db
    .prepare(
      `SELECT role, content, created_at FROM campaign_messages
       WHERE campaign_id = ? ORDER BY id DESC LIMIT ?`
    )
    .all(campaignId, limit);
  return rows.reverse();
}

// ──────────────────────────────────────────────
// Source documents (rastreabilidade dos uploads)
// ──────────────────────────────────────────────

function addSourceDocuments(campaignId, docs) {
  const stmt = db.prepare(
    `INSERT INTO source_documents (campaign_id, kind, filename, parsed_text) VALUES (?, ?, ?, ?)`
  );
  const insertMany = db.transaction((items) => {
    for (const doc of items) stmt.run(campaignId, doc.kind, doc.filename, doc.parsedText);
  });
  insertMany(docs);
}

module.exports = {
  createCampaign,
  getCampaign,
  listCampaigns,
  addVersion,
  getLatestVersion,
  listVersions,
  getVersion,
  restoreVersion,
  addMessage,
  listMessages,
  addSourceDocuments,
};
