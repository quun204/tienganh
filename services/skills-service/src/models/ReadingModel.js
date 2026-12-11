const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

class ReadingModel {
  static deserialize(r) {
    if (!r) return null;
    return {
      id: r.id,
      title: r.title,
      category: r.category,
      level: r.level,
      content: r.content,
      questions: JSON.parse(r.questions_json || '[]'),
      createdAt: r.created_at,
    };
  }

  static findAllPassages() {
    return toPlainList(db.prepare('SELECT * FROM reading_passages ORDER BY created_at ASC').all()).map((r) =>
      this.deserialize(r)
    );
  }

  static findPassageById(id) {
    return this.deserialize(toPlain(db.prepare('SELECT * FROM reading_passages WHERE id = ?').get(id)));
  }

  static createPassage({ title, category = 'Custom Reading', level = 'B1', content, questions = [] }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO reading_passages (id, title, category, level, content, questions_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, category, level, content, JSON.stringify(questions), now);
    return this.findPassageById(id);
  }

  static recordAttempt({ passageId, score, totalQuestions, correctCount, result }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO reading_attempts (id, passage_id, score, total_questions, correct_count, result_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, passageId, score, totalQuestions, correctCount, JSON.stringify(result || {}), now);
    return { id, passageId, score, totalQuestions, correctCount, result, createdAt: now };
  }

  static findAttempts(passageId = null, limit = 15) {
    const rows = passageId
      ? toPlainList(
          db.prepare('SELECT * FROM reading_attempts WHERE passage_id = ? ORDER BY created_at DESC LIMIT ?').all(passageId, limit)
        )
      : toPlainList(db.prepare('SELECT * FROM reading_attempts ORDER BY created_at DESC LIMIT ?').all(limit));
    return rows.map((r) => ({
      id: r.id,
      passageId: r.passage_id,
      score: r.score,
      totalQuestions: r.total_questions,
      correctCount: r.correct_count,
      result: JSON.parse(r.result_json || '{}'),
      createdAt: r.created_at,
    }));
  }
}

module.exports = ReadingModel;
