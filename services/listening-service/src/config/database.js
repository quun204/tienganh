const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.resolve(__dirname, '../../data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'listening.db');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS audio_lessons (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    stored_filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size INTEGER DEFAULT 0,
    duration REAL DEFAULT 0,
    language TEXT DEFAULT 'en',
    model_used TEXT DEFAULT 'base',
    device_used TEXT DEFAULT 'cpu',
    full_transcript TEXT DEFAULT '',
    segment_count INTEGER DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audio_segments (
    id TEXT PRIMARY KEY,
    lesson_id TEXT NOT NULL,
    segment_index INTEGER NOT NULL,
    start_time REAL NOT NULL,
    end_time REAL NOT NULL,
    duration REAL NOT NULL,
    transcript TEXT NOT NULL,
    translation_vi TEXT DEFAULT '',
    words_json TEXT DEFAULT '[]',
    blanks_easy_json TEXT DEFAULT '[]',
    blanks_medium_json TEXT DEFAULT '[]',
    blanks_hard_json TEXT DEFAULT '[]',
    best_dictation_score INTEGER DEFAULT 0,
    best_meaning_score INTEGER DEFAULT 0,
    best_overall_score INTEGER DEFAULT 0,
    attempts_count INTEGER DEFAULT 0,
    mastered INTEGER DEFAULT 0,
    FOREIGN KEY (lesson_id) REFERENCES audio_lessons(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS segment_attempts (
    id TEXT PRIMARY KEY,
    segment_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    mode TEXT DEFAULT 'blanks',
    user_dictation TEXT DEFAULT '',
    user_meaning TEXT DEFAULT '',
    dictation_score INTEGER DEFAULT 0,
    meaning_score INTEGER DEFAULT 0,
    overall_score INTEGER DEFAULT 0,
    verdict TEXT DEFAULT 'incorrect',
    result_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL,
    FOREIGN KEY (segment_id) REFERENCES audio_segments(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_segments_lesson ON audio_segments(lesson_id, segment_index);
  CREATE INDEX IF NOT EXISTS idx_attempts_segment ON segment_attempts(segment_id, created_at DESC);
`);

function toPlain(row) {
  return row ? { ...row } : null;
}

function toPlainList(rows) {
  return (rows || []).map((r) => ({ ...r }));
}

module.exports = {
  db,
  DATA_DIR,
  UPLOAD_DIR,
  DB_PATH,
  toPlain,
  toPlainList,
};
