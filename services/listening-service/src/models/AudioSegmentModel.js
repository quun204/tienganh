const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

class AudioSegmentModel {
  static bulkCreate(lessonId, segments) {
    const insert = db.prepare(`
      INSERT INTO audio_segments (
        id, lesson_id, segment_index, start_time, end_time, duration,
        transcript, translation_vi, words_json,
        blanks_easy_json, blanks_medium_json, blanks_hard_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const created = [];
    for (const seg of segments) {
      const id = crypto.randomUUID();
      insert.run(
        id,
        lessonId,
        seg.index,
        seg.start_time,
        seg.end_time,
        seg.duration,
        seg.transcript,
        seg.translation_vi || '',
        JSON.stringify(seg.words || []),
        JSON.stringify(seg.blanks_easy || []),
        JSON.stringify(seg.blanks_medium || []),
        JSON.stringify(seg.blanks_hard || [])
      );
      created.push(id);
    }
    return this.findByLessonId(lessonId);
  }

  static deserialize(row) {
    if (!row) return null;
    const safeParse = (s, fallback) => {
      try {
        return JSON.parse(s || '');
      } catch (_) {
        return fallback;
      }
    };
    return {
      id: row.id,
      lessonId: row.lesson_id,
      segmentIndex: row.segment_index,
      startTime: row.start_time,
      endTime: row.end_time,
      duration: row.duration,
      transcript: row.transcript,
      translationVi: row.translation_vi,
      words: safeParse(row.words_json, []),
      blanks: {
        easy: safeParse(row.blanks_easy_json, []),
        medium: safeParse(row.blanks_medium_json, []),
        hard: safeParse(row.blanks_hard_json, []),
      },
      bestDictationScore: row.best_dictation_score || 0,
      bestMeaningScore: row.best_meaning_score || 0,
      bestOverallScore: row.best_overall_score || 0,
      attemptsCount: row.attempts_count || 0,
      mastered: Boolean(row.mastered),
    };
  }

  static findByLessonId(lessonId) {
    const rows = toPlainList(
      db.prepare('SELECT * FROM audio_segments WHERE lesson_id = ? ORDER BY segment_index ASC').all(lessonId)
    );
    return rows.map((r) => this.deserialize(r));
  }

  static findById(id) {
    const row = toPlain(db.prepare('SELECT * FROM audio_segments WHERE id = ?').get(id));
    return this.deserialize(row);
  }

  static updateContent(id, { transcript, translationVi }) {
    const current = this.findById(id);
    if (!current) return null;
    db.prepare(`
      UPDATE audio_segments
      SET transcript = ?, translation_vi = ?
      WHERE id = ?
    `).run(
      transcript !== undefined ? transcript : current.transcript,
      translationVi !== undefined ? translationVi : current.translationVi,
      id
    );
    return this.findById(id);
  }

  static recordScore(id, { dictationScore, meaningScore, overallScore, referenceVietnamese }) {
    const current = this.findById(id);
    if (!current) return null;

    const bestDict = Math.max(current.bestDictationScore, dictationScore || 0);
    const bestMean = Math.max(current.bestMeaningScore, meaningScore || 0);
    const bestOverall = Math.max(current.bestOverallScore, overallScore || 0);
    const mastered = bestOverall >= 80 ? 1 : current.mastered ? 1 : 0;
    const updatedTranslation =
      !current.translationVi && referenceVietnamese ? referenceVietnamese : current.translationVi;

    db.prepare(`
      UPDATE audio_segments
      SET best_dictation_score = ?,
          best_meaning_score = ?,
          best_overall_score = ?,
          attempts_count = attempts_count + 1,
          mastered = ?,
          translation_vi = ?
      WHERE id = ?
    `).run(bestDict, bestMean, bestOverall, mastered, updatedTranslation, id);

    return this.findById(id);
  }
}

module.exports = AudioSegmentModel;
