class VocabView {
  static ok(res, data, statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      service: 'vocab-service',
      data,
    });
  }

  static error(res, message, statusCode = 400) {
    return res.status(statusCode).json({
      success: false,
      service: 'vocab-service',
      error: message,
    });
  }

  static formatWord(w) {
    if (!w) return null;
    return {
      id: w.id,
      deckId: w.deck_id,
      deckName: w.deck_name || '',
      deckColor: w.deck_color || '#2563eb',
      word: w.word,
      phonetic: w.phonetic,
      partOfSpeech: w.part_of_speech,
      meaningVi: w.meaning_vi,
      exampleEn: w.example_en,
      exampleVi: w.example_vi,
      source: w.source,
      repetitions: w.repetitions,
      intervalDays: w.interval_days,
      easeFactor: w.ease_factor,
      nextReviewAt: w.next_review_at,
      correctCount: w.correct_count,
      wrongCount: w.wrong_count,
      isDue: new Date(w.next_review_at).getTime() <= Date.now(),
      createdAt: w.created_at,
    };
  }
}

module.exports = VocabView;
