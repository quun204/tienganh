const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_PATH = path.join(DATA_DIR, 'vocab.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS vocab_decks (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'General',
    color TEXT DEFAULT '#2563eb',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vocab_words (
    id TEXT PRIMARY KEY,
    deck_id TEXT NOT NULL,
    word TEXT NOT NULL,
    phonetic TEXT DEFAULT '',
    part_of_speech TEXT DEFAULT '',
    meaning_vi TEXT NOT NULL,
    example_en TEXT DEFAULT '',
    example_vi TEXT DEFAULT '',
    source TEXT DEFAULT 'manual',
    repetitions INTEGER DEFAULT 0,
    interval_days INTEGER DEFAULT 0,
    ease_factor REAL DEFAULT 2.5,
    next_review_at TEXT NOT NULL,
    correct_count INTEGER DEFAULT 0,
    wrong_count INTEGER DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (deck_id) REFERENCES vocab_decks(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_vocab_deck ON vocab_words(deck_id);
  CREATE INDEX IF NOT EXISTS idx_vocab_review ON vocab_words(next_review_at);
`);

const toPlain = (row) => (row ? { ...row } : null);
const toPlainList = (rows) => (rows || []).map((r) => ({ ...r }));

module.exports = { db, DB_PATH, toPlain, toPlainList };
