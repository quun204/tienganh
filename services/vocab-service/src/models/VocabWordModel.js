const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

class VocabWordModel {
  static findAll({ deckId, search, dueOnly } = {}) {
    const conditions = [];
    const params = [];

    if (deckId) {
      conditions.push('w.deck_id = ?');
      params.push(deckId);
    }
    if (search && search.trim()) {
      conditions.push('(LOWER(w.word) LIKE ? OR LOWER(w.meaning_vi) LIKE ?)');
      const pattern = `%${search.trim().toLowerCase()}%`;
      params.push(pattern, pattern);
    }
    if (dueOnly) {
      conditions.push('w.next_review_at <= ?');
      params.push(new Date().toISOString());
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return toPlainList(
      db.prepare(`
        SELECT w.*, d.name AS deck_name, d.color AS deck_color
        FROM vocab_words w
        LEFT JOIN vocab_decks d ON d.id = w.deck_id
        ${where}
        ORDER BY w.created_at DESC
      `).all(...params)
    );
  }

  static findById(id) {
    return toPlain(
      db.prepare(`
        SELECT w.*, d.name AS deck_name, d.color AS deck_color
        FROM vocab_words w
        LEFT JOIN vocab_decks d ON d.id = w.deck_id
        WHERE w.id = ?
      `).get(id)
    );
  }

  static create(data) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO vocab_words (
        id, deck_id, word, phonetic, part_of_speech, meaning_vi,
        example_en, example_vi, source, next_review_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.deckId,
      data.word.trim(),
      (data.phonetic || '').trim(),
      (data.partOfSpeech || '').trim(),
      data.meaningVi.trim(),
      (data.exampleEn || '').trim(),
      (data.exampleVi || '').trim(),
      data.source || 'manual',
      now,
      now
    );
    return this.findById(id);
  }

  static updateSrs(id, { repetitions, intervalDays, easeFactor, nextReviewAt, isCorrect }) {
    db.prepare(`
      UPDATE vocab_words
      SET repetitions = ?,
          interval_days = ?,
          ease_factor = ?,
          next_review_at = ?,
          correct_count = correct_count + ?,
          wrong_count = wrong_count + ?
      WHERE id = ?
    `).run(
      repetitions,
      intervalDays,
      easeFactor,
      nextReviewAt,
      isCorrect ? 1 : 0,
      isCorrect ? 0 : 1,
      id
    );
    return this.findById(id);
  }

  static deleteById(id) {
    const existing = this.findById(id);
    if (!existing) return null;
    db.prepare('DELETE FROM vocab_words WHERE id = ?').run(id);
    return existing;
  }

  static getStats() {
    const now = new Date().toISOString();
    const deckCount = toPlain(db.prepare('SELECT COUNT(*) AS cnt FROM vocab_decks').get())?.cnt || 0;
    const row = toPlain(
      db.prepare(`
        SELECT
          COUNT(*) AS wordCount,
          SUM(CASE WHEN next_review_at <= ? THEN 1 ELSE 0 END) AS dueToday,
          SUM(CASE WHEN repetitions >= 3 THEN 1 ELSE 0 END) AS masteredWords
        FROM vocab_words
      `).get(now)
    );
    return {
      deckCount,
      wordCount: row?.wordCount || 0,
      dueToday: row?.dueToday || 0,
      masteredWords: row?.masteredWords || 0,
    };
  }
}

module.exports = VocabWordModel;
