const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

class SegmentAttemptModel {
  static create(attempt) {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO segment_attempts (
        id, segment_id, lesson_id, mode, user_dictation, user_meaning,
        dictation_score, meaning_score, overall_score, verdict, result_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      attempt.segmentId,
      attempt.lessonId,
      attempt.mode || 'blanks',
      attempt.userDictation || '',
      attempt.userMeaning || '',
      attempt.dictationScore || 0,
      attempt.meaningScore || 0,
      attempt.overallScore || 0,
      attempt.verdict || 'incorrect',
      JSON.stringify(attempt.result || {}),
      createdAt
    );
    return this.findById(id);
  }

  static deserialize(row) {
    if (!row) return null;
    let parsed = {};
    try {
      parsed = JSON.parse(row.result_json || '{}');
    } catch (_) {}
    return {
      id: row.id,
      segmentId: row.segment_id,
      lessonId: row.lesson_id,
      mode: row.mode,
      userDictation: row.user_dictation,
      userMeaning: row.user_meaning,
      dictationScore: row.dictation_score,
      meaningScore: row.meaning_score,
      overallScore: row.overall_score,
      verdict: row.verdict,
      result: parsed,
      createdAt: row.created_at,
    };
  }

  static findById(id) {
    return this.deserialize(toPlain(db.prepare('SELECT * FROM segment_attempts WHERE id = ?').get(id)));
  }

  static findBySegmentId(segmentId, limit = 10) {
    const rows = toPlainList(
      db.prepare('SELECT * FROM segment_attempts WHERE segment_id = ? ORDER BY created_at DESC LIMIT ?').all(segmentId, limit)
    );
    return rows.map((r) => this.deserialize(r));
  }
}

module.exports = SegmentAttemptModel;
