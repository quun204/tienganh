const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.resolve(__dirname, '../../data');
const SPEAKING_UPLOAD_DIR = path.join(DATA_DIR, 'speaking-uploads');
const DB_PATH = path.join(DATA_DIR, 'skills.db');

fs.mkdirSync(SPEAKING_UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS speaking_prompts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'TOEIC Speaking',
    level TEXT DEFAULT 'B1',
    target_text TEXT NOT NULL,
    translation_vi TEXT DEFAULT '',
    tips_vi TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS speaking_attempts (
    id TEXT PRIMARY KEY,
    prompt_id TEXT,
    target_text TEXT NOT NULL,
    spoken_transcript TEXT DEFAULT '',
    overall_score INTEGER DEFAULT 0,
    accuracy_score INTEGER DEFAULT 0,
    fluency_score INTEGER DEFAULT 0,
    wpm INTEGER DEFAULT 0,
    verdict TEXT DEFAULT 'incorrect',
    result_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reading_passages (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'TOEIC Reading',
    level TEXT DEFAULT 'B1',
    content TEXT NOT NULL,
    questions_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reading_attempts (
    id TEXT PRIMARY KEY,
    passage_id TEXT NOT NULL,
    score INTEGER DEFAULT 0,
    total_questions INTEGER DEFAULT 0,
    correct_count INTEGER DEFAULT 0,
    result_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL,
    FOREIGN KEY (passage_id) REFERENCES reading_passages(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS writing_prompts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT DEFAULT 'Business Email',
    level TEXT DEFAULT 'B1-B2',
    instruction TEXT NOT NULL,
    min_words INTEGER DEFAULT 80,
    sample_outline_vi TEXT DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS writing_submissions (
    id TEXT PRIMARY KEY,
    prompt_id TEXT,
    prompt_title TEXT NOT NULL,
    essay_text TEXT NOT NULL,
    word_count INTEGER DEFAULT 0,
    overall_score INTEGER DEFAULT 0,
    estimated_level TEXT DEFAULT 'B1',
    result_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL
  );
`);

const toPlain = (row) => (row ? { ...row } : null);
const toPlainList = (rows) => (rows || []).map((r) => ({ ...r }));

module.exports = {
  db,
  SPEAKING_UPLOAD_DIR,
  DB_PATH,
  toPlain,
  toPlainList,
};
