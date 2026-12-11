const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

class WritingModel {
  static findAllPrompts() {
    return toPlainList(db.prepare('SELECT * FROM writing_prompts ORDER BY created_at ASC').all()).map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      level: r.level,
      instruction: r.instruction,
      minWords: r.min_words,
      sampleOutlineVi: r.sample_outline_vi,
      createdAt: r.created_at,
    }));
  }

  static findPromptById(id) {
    const r = toPlain(db.prepare('SELECT * FROM writing_prompts WHERE id = ?').get(id));
    if (!r) return null;
    return {
      id: r.id,
      title: r.title,
      category: r.category,
      level: r.level,
      instruction: r.instruction,
      minWords: r.min_words,
      sampleOutlineVi: r.sample_outline_vi,
      createdAt: r.created_at,
    };
  }

  static createPrompt({ title, category = 'Custom Essay', level = 'B1-B2', instruction, minWords = 80, sampleOutlineVi = '' }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO writing_prompts (id, title, category, level, instruction, min_words, sample_outline_vi, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, category, level, instruction, minWords, sampleOutlineVi, now);
    return this.findPromptById(id);
  }

  static createSubmission({ promptId, promptTitle, essayText, wordCount, overallScore, estimatedLevel, result }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO writing_submissions (
        id, prompt_id, prompt_title, essay_text, word_count,
        overall_score, estimated_level, result_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, promptId || null, promptTitle, essayText, wordCount, overallScore, estimatedLevel, JSON.stringify(result || {}), now);
    return this.findSubmissions(1)[0];
  }

  static findSubmissions(limit = 20) {
    return toPlainList(
      db.prepare('SELECT * FROM writing_submissions ORDER BY created_at DESC LIMIT ?').all(limit)
    ).map((r) => ({
      id: r.id,
      promptId: r.prompt_id,
      promptTitle: r.prompt_title,
      essayText: r.essay_text,
      wordCount: r.word_count,
      overallScore: r.overall_score,
      estimatedLevel: r.estimated_level,
      result: JSON.parse(r.result_json || '{}'),
      createdAt: r.created_at,
    }));
  }

  static getSkillsStats() {
    const spk = toPlain(db.prepare('SELECT COUNT(*) AS cnt, COALESCE(ROUND(AVG(overall_score)), 0) AS avg FROM speaking_attempts').get());
    const rd = toPlain(db.prepare('SELECT COUNT(*) AS cnt, COALESCE(ROUND(AVG(score)), 0) AS avg FROM reading_attempts').get());
    const wr = toPlain(db.prepare('SELECT COUNT(*) AS cnt, COALESCE(ROUND(AVG(overall_score)), 0) AS avg FROM writing_submissions').get());
    return {
      speakingAttempts: spk?.cnt || 0,
      avgSpeakingScore: spk?.avg || 0,
      readingAttempts: rd?.cnt || 0,
      avgReadingScore: rd?.avg || 0,
      writingSubmissions: wr?.cnt || 0,
      avgWritingScore: wr?.avg || 0,
    };
  }
}

module.exports = WritingModel;
