const fs = require('node:fs');
const SpeakingModel = require('../models/SpeakingModel');
const AiClientService = require('../services/AiClientService');
const SkillsView = require('../views/SkillsView');

class SpeakingController {
  static listPrompts(req, res) {
    return SkillsView.ok(res, SpeakingModel.findAllPrompts());
  }

  static createPrompt(req, res) {
    const { title, category, level, targetText, translationVi, tipsVi } = req.body || {};
    if (!title || !targetText) {
      return SkillsView.error(res, 'Vui lòng nhập tiêu đề và câu mẫu tiếng Anh.', 400);
    }
    const created = SpeakingModel.createPrompt({ title, category, level, targetText, translationVi, tipsVi });
    return SkillsView.ok(res, created, 201);
  }

  static listAttempts(req, res) {
    return SkillsView.ok(res, SpeakingModel.findAttempts(20));
  }

  static async evaluate(req, res) {
    if (!req.file) {
      return SkillsView.error(res, 'Chưa nhận được file ghi âm giọng nói.', 400);
    }
    const { promptId, targetText: rawTarget, useOllama } = req.body || {};
    let targetText = (rawTarget || '').trim();
    if (!targetText && promptId) {
      const prompt = SpeakingModel.findPromptById(promptId);
      if (prompt) targetText = prompt.targetText;
    }
    if (!targetText) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
      return SkillsView.error(res, 'Thiếu câu mẫu tiếng Anh để chấm phát âm.', 400);
    }

    try {
      const graded = await AiClientService.gradeSpeaking(
        req.file.path,
        req.file.originalname || 'recording.webm',
        targetText,
        useOllama === 'true' ? true : useOllama === 'false' ? false : null
      );

      const attempt = SpeakingModel.recordAttempt({
        promptId: promptId || null,
        targetText,
        spokenTranscript: graded.spoken_transcript || '',
        overallScore: graded.overall_score || 0,
        accuracyScore: graded.accuracy_score || 0,
        fluencyScore: graded.fluency_score || 0,
        wpm: graded.wpm || 0,
        verdict: graded.verdict || 'incorrect',
        result: graded,
      });

      return SkillsView.ok(res, { grading: graded, attempt });
    } catch (err) {
      return SkillsView.error(res, `Lỗi chấm nói AI Local: ${err.message}`, 500);
    } finally {
      try {
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      } catch (_) {}
    }
  }
}

module.exports = SpeakingController;
