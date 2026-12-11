const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001';

class SrsService {
  /**
   * Standard SM-2 Spaced Repetition calculation
   * quality: 1 (Again) | 3 (Hard) | 4 (Good) | 5 (Easy)
   */
  static computeNextReview(word, quality) {
    const q = Math.max(0, Math.min(5, Number(quality)));
    let repetitions = word.repetitions || 0;
    let intervalDays = word.interval_days || 0;
    let easeFactor = word.ease_factor || 2.5;

    if (q < 3) {
      repetitions = 0;
      intervalDays = 1;
    } else {
      if (repetitions === 0) {
        intervalDays = 1;
      } else if (repetitions === 1) {
        intervalDays = 6;
      } else {
        intervalDays = Math.round(intervalDays * easeFactor);
      }
      repetitions += 1;
    }

    easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    easeFactor = Math.max(1.3, Number(easeFactor.toFixed(2)));

    const nextDate = new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000);
    return {
      repetitions,
      intervalDays,
      easeFactor,
      nextReviewAt: nextDate.toISOString(),
      isCorrect: q >= 3,
    };
  }

  static async gradeMeaningWithAi(word, referenceMeaningVi, userMeaningVi) {
    const res = await fetch(`${AI_SERVICE_URL}/ai/grade-meaning`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source_english: word,
        reference_vietnamese: referenceMeaningVi,
        user_vietnamese: userMeaningVi,
      }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      throw new Error(payload?.error || `AI meaning check error (${res.status})`);
    }
    return payload.data;
  }

  static async translateWordWithAi(text) {
    try {
      const res = await fetch(`${AI_SERVICE_URL}/ai/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const payload = await res.json().catch(() => null);
      if (res.ok && payload?.success && payload?.data?.translation_vi) {
        return payload.data.translation_vi;
      }
    } catch (_) {}
    return '';
  }
}

module.exports = SrsService;
