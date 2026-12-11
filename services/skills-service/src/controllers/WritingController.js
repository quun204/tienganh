const WritingModel = require('../models/WritingModel');
const AiClientService = require('../services/AiClientService');
const SkillsView = require('../views/SkillsView');

class WritingController {
  static listPrompts(req, res) {
    return SkillsView.ok(res, WritingModel.findAllPrompts());
  }

  static createPrompt(req, res) {
    const { title, category, level, instruction, minWords, sampleOutlineVi } = req.body || {};
    if (!title || !instruction) {
      return SkillsView.error(res, 'Vui lòng nhập tiêu đề và yêu cầu đề bài.', 400);
    }
    const created = WritingModel.createPrompt({ title, category, level, instruction, minWords, sampleOutlineVi });
    return SkillsView.ok(res, created, 201);
  }

  static listSubmissions(req, res) {
    return SkillsView.ok(res, WritingModel.findSubmissions(20));
  }

  static async submitEssay(req, res) {
    const { promptId, promptTitle, promptInstruction, essayText, minWords = 80, targetLevel = 'B1-B2', useOllama = null } =
      req.body || {};

    if (!essayText || !essayText.trim()) {
      return SkillsView.error(res, 'Vui lòng nhập bài viết tiếng Anh trước khi chấm.', 400);
    }

    let resolvedTitle = promptTitle || 'Free Writing';
    let resolvedInstruction = promptInstruction || '';
    let resolvedMinWords = Number(minWords || 80);
    let resolvedLevel = targetLevel || 'B1-B2';

    if (promptId) {
      const prompt = WritingModel.findPromptById(promptId);
      if (prompt) {
        resolvedTitle = prompt.title;
        resolvedInstruction = prompt.instruction;
        resolvedMinWords = prompt.minWords;
        resolvedLevel = prompt.level;
      }
    }

    try {
      const graded = await AiClientService.gradeWriting({
        promptTitle: resolvedTitle,
        promptInstruction: resolvedInstruction,
        essayText,
        minWords: resolvedMinWords,
        targetLevel: resolvedLevel,
        useOllama,
      });

      const submission = WritingModel.createSubmission({
        promptId: promptId || null,
        promptTitle: resolvedTitle,
        essayText,
        wordCount: graded.metrics?.word_count || essayText.trim().split(/\s+/).length,
        overallScore: graded.overall_score || 0,
        estimatedLevel: graded.estimated_level || 'B1',
        result: graded,
      });

      return SkillsView.ok(res, { grading: graded, submission }, 201);
    } catch (err) {
      return SkillsView.error(res, `Lỗi chấm viết AI Local: ${err.message}`, 500);
    }
  }
}

module.exports = WritingController;
