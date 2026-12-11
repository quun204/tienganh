const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

class DeckModel {
  static findAll() {
    const now = new Date().toISOString();
    return toPlainList(
      db.prepare(`
        SELECT d.*,
          (SELECT COUNT(*) FROM vocab_words w WHERE w.deck_id = d.id) AS word_count,
          (SELECT COUNT(*) FROM vocab_words w WHERE w.deck_id = d.id AND w.next_review_at <= ?) AS due_count,
          (SELECT COUNT(*) FROM vocab_words w WHERE w.deck_id = d.id AND w.repetitions >= 3) AS mastered_count
        FROM vocab_decks d
        ORDER BY d.created_at ASC
      `).all(now)
    );
  }

  static findById(id) {
    return toPlain(db.prepare('SELECT * FROM vocab_decks WHERE id = ?').get(id));
  }

  static create({ name, description = '', category = 'General', color = '#2563eb' }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO vocab_decks (id, name, description, category, color, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, name.trim(), description.trim(), category, color, now);
    return this.findById(id);
  }

  static deleteById(id) {
    const existing = this.findById(id);
    if (!existing) return null;
    db.prepare('DELETE FROM vocab_decks WHERE id = ?').run(id);
    return existing;
  }
}

module.exports = DeckModel;
