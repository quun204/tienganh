const ReadingModel = require('../models/ReadingModel');
const AiClientService = require('../services/AiClientService');
const SkillsView = require('../views/SkillsView');

class ReadingController {
  static listPassages(req, res) {
    return SkillsView.ok(res, ReadingModel.findAllPassages());
  }

  static getPassage(req, res) {
    const passage = ReadingModel.findPassageById(req.params.id);
    if (!passage) return SkillsView.error(res, 'Không tìm thấy bài đọc.', 404);
    return SkillsView.ok(res, passage);
  }

  static createPassage(req, res) {
    const { title, category, level, content, questions } = req.body || {};
    if (!title || !content) {
      return SkillsView.error(res, 'Vui lòng nhập tiêu đề và nội dung bài đọc.', 400);
    }
    const created = ReadingModel.createPassage({
      title,
      category,
      level,
      content,
      questions: Array.isArray(questions) ? questions : [],
    });
    return SkillsView.ok(res, created, 201);
  }

  static async translateSelection(req, res) {
    const { text } = req.body || {};
    if (!text || !text.trim()) {
      return SkillsView.error(res, 'Vui lòng chọn từ hoặc câu cần dịch.', 400);
    }
    try {
      const translated = await AiClientService.translateText(text.trim());
      return SkillsView.ok(res, translated);
    } catch (err) {
      return SkillsView.error(res, err.message, 500);
    }
  }

  static async submitAnswers(req, res) {
    const passage = ReadingModel.findPassageById(req.params.id);
    if (!passage) return SkillsView.error(res, 'Không tìm thấy bài đọc.', 404);

    const answers = req.body?.answers || {};
    const details = [];
    let totalPoints = 0;
    let correctCount = 0;

    for (const q of passage.questions) {
      const userAns = answers[q.id];
      if (q.type === 'mcq') {
        const isCorrect = Number(userAns) === Number(q.correctOption);
        if (isCorrect) {
          totalPoints += 100;
          correctCount += 1;
        }
        details.push({
          questionId: q.id,
          type: 'mcq',
          score: isCorrect ? 100 : 0,
          verdict: isCorrect ? 'correct' : 'incorrect',
          correctOption: q.correctOption,
          userOption: userAns,
          feedbackVi: isCorrect
            ? `Chính xác! ${q.explanationVi || ''}`
            : `Chưa đúng. ${q.explanationVi || ''}`,
        });
      } else {
        const textAns = String(userAns || '').trim();
        if (!textAns) {
          details.push({
            questionId: q.id,
            type: 'short',
            score: 0,
            verdict: 'incorrect',
            referenceAnswer: q.referenceAnswer,
            feedbackVi: 'Bạn chưa nhập câu trả lời.',
          });
        } else {
          try {
            const graded = await AiClientService.gradeReadingAnswer({
              passage: passage.content,
              question: q.question,
              referenceAnswer: q.referenceAnswer || '',
              userAnswer: textAns,
            });
            totalPoints += graded.score || 0;
            if (graded.verdict === 'correct') correctCount += 1;
            details.push({
              questionId: q.id,
              type: 'short',
              score: graded.score,
              verdict: graded.verdict,
              referenceAnswer: q.referenceAnswer,
              feedbackVi: `${graded.feedback_vi} ${q.explanationVi ? `(${q.explanationVi})` : ''}`,
              engine: graded.engine,
            });
          } catch (err) {
            details.push({
              questionId: q.id,
              type: 'short',
              score: 0,
              verdict: 'incorrect',
              referenceAnswer: q.referenceAnswer,
              feedbackVi: `Không thể chấm AI: ${err.message}`,
            });
          }
        }
      }
    }

    const totalQuestions = passage.questions.length || 1;
    const score = Math.round(totalPoints / totalQuestions);
    const attempt = ReadingModel.recordAttempt({
      passageId: passage.id,
      score,
      totalQuestions: passage.questions.length,
      correctCount,
      result: { details },
    });

    return SkillsView.ok(res, { score, correctCount, totalQuestions: passage.questions.length, details, attempt });
  }
}

module.exports = ReadingController;
