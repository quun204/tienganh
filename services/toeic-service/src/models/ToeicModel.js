const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

const PART_META = [
  { part: 1, section: 'Listening', name: 'Part 1 · Mô tả tranh', shortName: 'Photographs', desc: 'Quan sát tranh, nghe 4 câu mô tả (A–D) và chọn câu đúng nhất.' },
  { part: 2, section: 'Listening', name: 'Part 2 · Hỏi & Đáp', shortName: 'Question–Response', desc: 'Nghe 1 câu hỏi và 3 câu hồi đáp (A–C), né bẫy đồng âm & trả lời gián tiếp.' },
  { part: 3, section: 'Listening', name: 'Part 3 · Hội thoại ngắn', shortName: 'Conversations', desc: 'Nghe hội thoại 2–3 người công sở (kèm bảng biểu) và trả lời 3 câu hỏi.' },
  { part: 4, section: 'Listening', name: 'Part 4 · Bài nói ngắn', shortName: 'Short Talks', desc: 'Nghe tin nhắn thoại, thông báo, thuyết trình ngắn kèm câu hỏi đọc hiểu.' },
  { part: 5, section: 'Reading', name: 'Part 5 · Hoàn thành câu', shortName: 'Incomplete Sentences', desc: 'Luyện ngữ pháp (Từ loại, Thì, Bị động, Giới từ) và từ vựng kinh doanh.' },
  { part: 6, section: 'Reading', name: 'Part 6 · Hoàn thành đoạn văn', shortName: 'Text Completion', desc: 'Điền từ & chèn câu hoàn chỉnh vào Email, Memo, Thông báo nội bộ.' },
  { part: 7, section: 'Reading', name: 'Part 7 · Đọc hiểu', shortName: 'Reading Comprehension', desc: 'Đọc đoạn đơn, chuỗi tin nhắn & đoạn kép (Double Passages) chuẩn ETS.' },
];

class ToeicModel {
  static deserializeSet(row, statsRow = null) {
    if (!row) return null;
    const parse = (str, fb) => {
      try {
        return JSON.parse(str || '');
      } catch (_) {
        return fb;
      }
    };
    const questions = parse(row.questions_json, []);
    return {
      id: row.id,
      part: row.part,
      title: row.title,
      topic: row.topic,
      difficulty: row.difficulty,
      sceneSvg: row.scene_svg || '',
      visualTable: parse(row.visual_table_json, null),
      audioScript: parse(row.audio_script_json, []),
      passages: parse(row.passages_json, []),
      questions,
      questionCount: questions.length,
      bestScorePct: statsRow?.best_score ?? null,
      attemptsCount: statsRow?.attempts_count ?? 0,
      createdAt: row.created_at,
    };
  }

  static getOverview() {
    const setsByPart = toPlainList(
      db.prepare('SELECT part, id, questions_json FROM toeic_sets ORDER BY part ASC, created_at ASC').all()
    );
    const attemptsByPart = toPlainList(
      db.prepare(`
        SELECT part,
          COUNT(*) AS attempts_count,
          COALESCE(ROUND(AVG(score_pct)), 0) AS avg_score,
          COALESCE(MAX(score_pct), 0) AS best_score
        FROM toeic_attempts
        GROUP BY part
      `).all()
    );
    const attMap = new Map(attemptsByPart.map((r) => [r.part, r]));

    const parts = PART_META.map((meta) => {
      const partSets = setsByPart.filter((s) => s.part === meta.part);
      let totalQuestions = 0;
      for (const s of partSets) {
        try {
          totalQuestions += JSON.parse(s.questions_json || '[]').length;
        } catch (_) {}
      }
      const att = attMap.get(meta.part);
      return {
        ...meta,
        setCount: partSets.length,
        questionCount: totalQuestions,
        attemptsCount: att?.attempts_count || 0,
        avgScorePct: att?.avg_score || 0,
        bestScorePct: att?.best_score || 0,
      };
    });

    // Estimate TOEIC Listening (5-495) & Reading (5-495) based on practiced parts
    const listeningParts = parts.filter((p) => p.part <= 4 && p.attemptsCount > 0);
    const readingParts = parts.filter((p) => p.part >= 5 && p.attemptsCount > 0);
    const listeningPct = listeningParts.length
      ? listeningParts.reduce((sum, p) => sum + p.bestScorePct, 0) / listeningParts.length
      : 0;
    const readingPct = readingParts.length
      ? readingParts.reduce((sum, p) => sum + p.bestScorePct, 0) / readingParts.length
      : 0;

    const estListening = listeningParts.length ? Math.max(5, Math.min(495, Math.round((listeningPct / 100) * 495 / 5) * 5)) : 0;
    const estReading = readingParts.length ? Math.max(5, Math.min(495, Math.round((readingPct / 100) * 495 / 5) * 5)) : 0;

    const totalAttempts = attemptsByPart.reduce((sum, r) => sum + (r.attempts_count || 0), 0);

    return {
      parts,
      totalSets: setsByPart.length,
      totalAttempts,
      estimatedListening: estListening,
      estimatedReading: estReading,
      estimatedTotal: estListening + estReading,
    };
  }

  static findSetsByPart(part) {
    const rows = toPlainList(
      db.prepare('SELECT * FROM toeic_sets WHERE part = ? ORDER BY created_at ASC').all(Number(part))
    );
    const statsRows = toPlainList(
      db.prepare(`
        SELECT set_id, COUNT(*) AS attempts_count, MAX(score_pct) AS best_score
        FROM toeic_attempts
        WHERE part = ?
        GROUP BY set_id
      `).all(Number(part))
    );
    const statsMap = new Map(statsRows.map((s) => [s.set_id, s]));
    return rows.map((r) => this.deserializeSet(r, statsMap.get(r.id)));
  }

  static findSetById(id) {
    const row = toPlain(db.prepare('SELECT * FROM toeic_sets WHERE id = ?').get(id));
    if (!row) return null;
    const stat = toPlain(
      db.prepare('SELECT COUNT(*) AS attempts_count, MAX(score_pct) AS best_score FROM toeic_attempts WHERE set_id = ?').get(id)
    );
    return this.deserializeSet(row, stat);
  }

  static createSet(payload) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO toeic_sets (
        id, part, title, topic, difficulty, scene_svg, visual_table_json,
        audio_script_json, passages_json, questions_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      Number(payload.part),
      payload.title.trim(),
      (payload.topic || 'Custom').trim(),
      payload.difficulty || '650+',
      payload.sceneSvg || '',
      JSON.stringify(payload.visualTable || null),
      JSON.stringify(payload.audioScript || []),
      JSON.stringify(payload.passages || []),
      JSON.stringify(payload.questions || []),
      now
    );
    return this.findSetById(id);
  }

  static recordAttempt({ setId, part, correctCount, totalCount, scorePct, answers }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO toeic_attempts (id, set_id, part, correct_count, total_count, score_pct, answers_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, setId, part, correctCount, totalCount, scorePct, JSON.stringify(answers || {}), now);
    return { id, setId, part, correctCount, totalCount, scorePct, createdAt: now };
  }

  static findRecentAttempts(part = null, limit = 15) {
    const rows = part
      ? toPlainList(
          db.prepare(`
            SELECT a.*, s.title AS set_title
            FROM toeic_attempts a
            LEFT JOIN toeic_sets s ON s.id = a.set_id
            WHERE a.part = ?
            ORDER BY a.created_at DESC
            LIMIT ?
          `).all(Number(part), limit)
        )
      : toPlainList(
          db.prepare(`
            SELECT a.*, s.title AS set_title
            FROM toeic_attempts a
            LEFT JOIN toeic_sets s ON s.id = a.set_id
            ORDER BY a.created_at DESC
            LIMIT ?
          `).all(limit)
        );
    return rows.map((r) => ({
      id: r.id,
      setId: r.set_id,
      setTitle: r.set_title || '',
      part: r.part,
      correctCount: r.correct_count,
      totalCount: r.total_count,
      scorePct: r.score_pct,
      createdAt: r.created_at,
    }));
  }
}

module.exports = ToeicModel;
