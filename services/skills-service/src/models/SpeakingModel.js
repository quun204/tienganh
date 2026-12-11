const crypto = require('node:crypto');
const { db, toPlain, toPlainList } = require('../config/database');

class SpeakingModel {
  static findAllPrompts() {
    return toPlainList(db.prepare('SELECT * FROM speaking_prompts ORDER BY created_at ASC').all()).map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      level: r.level,
      targetText: r.target_text,
      translationVi: r.translation_vi,
      tipsVi: r.tips_vi,
      createdAt: r.created_at,
    }));
  }

  static findPromptById(id) {
    const r = toPlain(db.prepare('SELECT * FROM speaking_prompts WHERE id = ?').get(id));
    if (!r) return null;
    return {
      id: r.id,
      title: r.title,
      category: r.category,
      level: r.level,
      targetText: r.target_text,
      translationVi: r.translation_vi,
      tipsVi: r.tips_vi,
      createdAt: r.created_at,
    };
  }

  static createPrompt({ title, category = 'Custom', level = 'B1', targetText, translationVi = '', tipsVi = '' }) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO speaking_prompts (id, title, category, level, target_text, translation_vi, tips_vi, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, category, level, targetText, translationVi, tipsVi, now);
    return this.findPromptById(id);
  }

  static recordAttempt(data) {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO speaking_attempts (
        id, prompt_id, target_text, spoken_transcript, overall_score,
        accuracy_score, fluency_score, wpm, verdict, result_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      data.promptId || null,
      data.targetText,
      data.spokenTranscript || '',
      data.overallScore || 0,
      data.accuracyScore || 0,
      data.fluencyScore || 0,
      data.wpm || 0,
      data.verdict || 'incorrect',
      JSON.stringify(data.result || {}),
      now
    );
    return this.findAttempts(1)[0];
  }

  static findAttempts(limit = 15) {
    return toPlainList(
      db.prepare('SELECT * FROM speaking_attempts ORDER BY created_at DESC LIMIT ?').all(limit)
    ).map((r) => ({
      id: r.id,
      promptId: r.prompt_id,
      targetText: r.target_text,
      spokenTranscript: r.spoken_transcript,
      overallScore: r.overall_score,
      accuracyScore: r.accuracy_score,
      fluencyScore: r.fluency_score,
      wpm: r.wpm,
      verdict: r.verdict,
      result: JSON.parse(r.result_json || '{}'),
      createdAt: r.created_at,
    }));
  }
}

module.exports = SpeakingModel;
