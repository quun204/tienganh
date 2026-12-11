const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

class AudioLessonModel {
  static create(lesson) {
    const id = lesson.id || crypto.randomUUID();
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO audio_lessons (
        id, title, original_filename, stored_filename, mime_type, file_size,
        duration, language, model_used, device_used, full_transcript, segment_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      lesson.title,
      lesson.originalFilename,
      lesson.storedFilename,
      lesson.mimeType || 'audio/mpeg',
      lesson.fileSize || 0,
      lesson.duration || 0,
      lesson.language || 'en',
      lesson.modelUsed || 'base',
      lesson.deviceUsed || 'cpu',
      lesson.fullTranscript || '',
      lesson.segmentCount || 0,
      createdAt
    );
    return this.findById(id);
  }

  static findAll() {
    const rows = toPlainList(
      db.prepare(`
        SELECT l.*,
          (SELECT COUNT(*) FROM audio_segments s WHERE s.lesson_id = l.id AND s.mastered = 1) AS mastered_count,
          (SELECT COALESCE(ROUND(AVG(s.best_overall_score)), 0) FROM audio_segments s WHERE s.lesson_id = l.id AND s.attempts_count > 0) AS avg_score
        FROM audio_lessons l
        ORDER BY l.created_at DESC
      `).all()
    );
    return rows;
  }

  static findById(id) {
    return toPlain(
      db.prepare(`
        SELECT l.*,
          (SELECT COUNT(*) FROM audio_segments s WHERE s.lesson_id = l.id AND s.mastered = 1) AS mastered_count,
          (SELECT COALESCE(ROUND(AVG(s.best_overall_score)), 0) FROM audio_segments s WHERE s.lesson_id = l.id AND s.attempts_count > 0) AS avg_score
        FROM audio_lessons l
        WHERE l.id = ?
      `).get(id)
    );
  }

  static deleteById(id) {
    const existing = this.findById(id);
    if (!existing) return null;
    db.prepare('DELETE FROM audio_lessons WHERE id = ?').run(id);
    return existing;
  }

  static getStats() {
    const lessonRow = toPlain(db.prepare('SELECT COUNT(*) AS count FROM audio_lessons').get());
    const segRow = toPlain(
      db.prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN mastered = 1 THEN 1 ELSE 0 END) AS mastered,
          COALESCE(ROUND(AVG(CASE WHEN attempts_count > 0 THEN best_overall_score END)), 0) AS avgScore
        FROM audio_segments
      `).get()
    );
    return {
      lessonCount: lessonRow?.count || 0,
      segmentCount: segRow?.total || 0,
      masteredSegments: segRow?.mastered || 0,
      avgScore: segRow?.avgScore || 0,
    };
  }
}

module.exports = AudioLessonModel;
