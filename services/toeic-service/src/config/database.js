const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'toeic.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS toeic_sets (
    id TEXT PRIMARY KEY,
    part INTEGER NOT NULL CHECK(part BETWEEN 1 AND 7),
    title TEXT NOT NULL,
    topic TEXT DEFAULT '',
    difficulty TEXT DEFAULT '650+',
    scene_svg TEXT DEFAULT '',
    visual_table_json TEXT DEFAULT 'null',
    audio_script_json TEXT DEFAULT '[]',
    passages_json TEXT DEFAULT '[]',
    questions_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS toeic_attempts (
    id TEXT PRIMARY KEY,
    set_id TEXT NOT NULL,
    part INTEGER NOT NULL,
    correct_count INTEGER DEFAULT 0,
    total_count INTEGER DEFAULT 0,
    score_pct INTEGER DEFAULT 0,
    answers_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL,
    FOREIGN KEY (set_id) REFERENCES toeic_sets(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_toeic_part ON toeic_sets(part);
  CREATE INDEX IF NOT EXISTS idx_toeic_attempts_part ON toeic_attempts(part, created_at DESC);
`);

const toPlain = (row) => (row ? { ...row } : null);
const toPlainList = (rows) => (rows || []).map((r) => ({ ...r }));

module.exports = { db, DB_PATH, toPlain, toPlainList };
