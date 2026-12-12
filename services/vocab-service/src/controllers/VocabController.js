const DeckModel = require('../models/DeckModel');
const VocabWordModel = require('../models/VocabWordModel');
const SrsService = require('../services/SrsService');
const VocabView = require('../views/VocabView');

class VocabController {
  static health(req, res) {
    return VocabView.ok(res, { status: 'healthy', port: Number(process.env.PORT || 4002) });
  }

  static stats(req, res) {
    return VocabView.ok(res, VocabWordModel.getStats());
  }

  static listDecks(req, res) {
    return VocabView.ok(res, DeckModel.findAll());
  }

  static createDeck(req, res) {
    const { name, description, category, color } = req.body || {};
    if (!name || !name.trim()) {
      return VocabView.error(res, 'Tên bộ từ vựng không được để trống.', 400);
    }
    const deck = DeckModel.create({ name, description, category, color });
    return VocabView.ok(res, deck, 201);
  }

  static deleteDeck(req, res) {
    const deleted = DeckModel.deleteById(req.params.id);
    if (!deleted) return VocabView.error(res, 'Không tìm thấy bộ từ vựng.', 404);
    return VocabView.ok(res, { deletedId: deleted.id });
  }

  static async importWords(req, res) {
    const { deckName, description = '', category = 'Session', color = '#2563eb', text = '' } = req.body || {};
    if (!deckName || !deckName.trim()) {
      return VocabView.error(res, 'Vui lòng nhập tên buổi học.', 400);
    }
    if (!text || !text.trim()) {
      return VocabView.error(res, 'Vui lòng nhập danh sách từ vựng.', 400);
    }

    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const parsed = [];
    const skipped = [];

    for (const line of lines) {
      let separator = null;
      if (line.includes('|')) separator = '|';
      else if (line.includes('\t')) separator = '\t';
      else if (line.includes(',')) separator = ',';

      let word = '';
      let meaningVi = '';
      if (separator) {
        const parts = line.split(separator);
        word = (parts.shift() || '').trim();
        meaningVi = parts.join(separator === ',' ? ', ' : ' ').trim();
      } else {
        word = line.trim();
      }

      if (!word) {
        skipped.push(line);
        continue;
      }
      parsed.push({ word, meaningVi });
    }

    if (!parsed.length) {
      return VocabView.error(res, 'Không tìm thấy dòng từ hợp lệ.', 400);
    }

    const deck = DeckModel.create({
      name: deckName.trim(),
      description: description.trim(),
      category,
      color,
    });

    const created = [];
    for (const item of parsed) {
      const meaningVi = item.meaningVi || (await SrsService.translateWordWithAi(item.word)) || '(Chưa có nghĩa)';
      const cleanedForType = item.word
        .trim()
        .replace(/^\s*\d+\s*[.)\-:]\s*/, '')
        .replace(/\/[^/]+\//g, ' ')
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/\([^)]*\)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      const isPhrase = cleanedForType.split(/\s+/).filter(Boolean).length >= 2;
      const posMatch = item.word.match(/\((n|v|adj|adv|prep|conj|pron|phr|n\/v|v\/n)\.?/i);
      const word = VocabWordModel.create({
        deckId: deck.id,
        word: item.word,
        partOfSpeech: isPhrase ? 'phrase' : (posMatch ? posMatch[1] : ''),
        meaningVi,
        source: 'session-import',
      });
      created.push(VocabView.formatWord(word));
    }

    return VocabView.ok(res, {
      deck: DeckModel.findById(deck.id),
      createdCount: created.length,
      skippedCount: skipped.length,
      words: created,
    }, 201);
  }

  static listWords(req, res) {
    const { deckId, search, dueOnly } = req.query;
    const words = VocabWordModel.findAll({
      deckId: deckId || undefined,
      search: search || undefined,
      dueOnly: dueOnly === 'true',
    }).map(VocabView.formatWord);
    return VocabView.ok(res, words);
  }

  static async createWord(req, res) {
    const { deckId, word, phonetic, partOfSpeech, meaningVi, exampleEn, exampleVi, source } = req.body || {};
    if (!word || !word.trim()) {
      return VocabView.error(res, 'Vui lòng nhập từ tiếng Anh.', 400);
    }

    let resolvedDeckId = deckId;
    if (!resolvedDeckId) {
      const decks = DeckModel.findAll();
      const savedDeck = decks.find((d) => d.id === 'deck-saved-listening') || decks[0];
      resolvedDeckId = savedDeck ? savedDeck.id : DeckModel.create({ name: 'Từ vựng của tôi' }).id;
    }

    let resolvedMeaning = (meaningVi || '').trim();
    if (!resolvedMeaning) {
      resolvedMeaning = (await SrsService.translateWordWithAi(word.trim())) || '(Chưa có nghĩa — bấm sửa để cập nhật)';
    }

    const created = VocabWordModel.create({
      deckId: resolvedDeckId,
      word: word.trim(),
      phonetic,
      partOfSpeech,
      meaningVi: resolvedMeaning,
      exampleEn,
      exampleVi,
      source: source || 'manual',
    });
    return VocabView.ok(res, VocabView.formatWord(created), 201);
  }

  static deleteWord(req, res) {
    const deleted = VocabWordModel.deleteById(req.params.id);
    if (!deleted) return VocabView.error(res, 'Không tìm thấy từ vựng.', 404);
    return VocabView.ok(res, { deletedId: deleted.id });
  }

  static reviewWord(req, res) {
    const word = VocabWordModel.findById(req.params.id);
    if (!word) return VocabView.error(res, 'Không tìm thấy từ vựng.', 404);
    const quality = Number(req.body?.quality ?? 4);
    const srs = SrsService.computeNextReview(word, quality);
    const updated = VocabWordModel.updateSrs(word.id, srs);
    return VocabView.ok(res, VocabView.formatWord(updated));
  }

  static async checkMeaning(req, res) {
    const word = VocabWordModel.findById(req.params.id);
    if (!word) return VocabView.error(res, 'Không tìm thấy từ vựng.', 404);
    const { userMeaning = '' } = req.body || {};
    try {
      const graded = await SrsService.gradeMeaningWithAi(word.word, word.meaning_vi, userMeaning);
      const quality = graded.verdict === 'correct' ? 5 : graded.verdict === 'partial' ? 3 : 1;
      const srs = SrsService.computeNextReview(word, quality);
      const updated = VocabWordModel.updateSrs(word.id, srs);
      return VocabView.ok(res, {
        grading: graded,
        word: VocabView.formatWord(updated),
      });
    } catch (err) {
      return VocabView.error(res, err.message, 500);
    }
  }
}

module.exports = VocabController;
