const ToeicModel = require('../models/ToeicModel');
const ToeicView = require('../views/ToeicView');

class ToeicController {
  static health(req, res) {
    return ToeicView.ok(res, { status: 'healthy', port: Number(process.env.PORT || 4004) });
  }

  static overview(req, res) {
    return ToeicView.ok(res, ToeicModel.getOverview());
  }

  static listPartSets(req, res) {
    const part = Number(req.params.part);
    if (!Number.isInteger(part) || part < 1 || part > 7) {
      return ToeicView.error(res, 'Part TOEIC phải từ 1 đến 7.', 400);
    }
    return ToeicView.ok(res, ToeicModel.findSetsByPart(part));
  }

  static getSet(req, res) {
    const set = ToeicModel.findSetById(req.params.id);
    if (!set) return ToeicView.error(res, 'Không tìm thấy đề TOEIC này.', 404);
    return ToeicView.ok(res, set);
  }

  static createSet(req, res) {
    const { part, title, questions } = req.body || {};
    if (!part || part < 1 || part > 7 || !title || !Array.isArray(questions) || questions.length === 0) {
      return ToeicView.error(res, 'Thiếu thông tin Part (1-7), tiêu đề hoặc danh sách câu hỏi.', 400);
    }
    const created = ToeicModel.createSet(req.body);
    return ToeicView.ok(res, created, 201);
  }

  static submitSet(req, res) {
    const set = ToeicModel.findSetById(req.params.id);
    if (!set) return ToeicView.error(res, 'Không tìm thấy đề TOEIC.', 404);

    const answers = req.body?.answers || {};
    let correctCount = 0;
    const details = set.questions.map((q) => {
      const userIndex = answers[q.id] !== undefined && answers[q.id] !== null ? Number(answers[q.id]) : -1;
      const isCorrect = userIndex === Number(q.correctIndex);
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        number: q.number,
        userIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        grammarTag: q.grammarTag || '',
        explanationVi: q.explanationVi || '',
      };
    });

    const totalCount = set.questions.length || 1;
    const scorePct = Math.round((correctCount / totalCount) * 100);
    const attempt = ToeicModel.recordAttempt({
      setId: set.id,
      part: set.part,
      correctCount,
      totalCount: set.questions.length,
      scorePct,
      answers,
    });

    return ToeicView.ok(res, {
      setId: set.id,
      part: set.part,
      correctCount,
      totalCount: set.questions.length,
      scorePct,
      details,
      attempt,
    });
  }

  static listAttempts(req, res) {
    const part = req.query.part ? Number(req.query.part) : null;
    return ToeicView.ok(res, ToeicModel.findRecentAttempts(part, 20));
  }
}

module.exports = ToeicController;
