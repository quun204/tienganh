const express = require('express');
const VocabController = require('../controllers/VocabController');

const router = express.Router();

router.get('/health', VocabController.health);
router.get('/stats', VocabController.stats);

router.get('/decks', VocabController.listDecks);
router.post('/decks', VocabController.createDeck);
router.delete('/decks/:id', VocabController.deleteDeck);

router.get('/words', VocabController.listWords);
router.post('/words', VocabController.createWord);
router.post('/words/quick-save', VocabController.createWord);
router.post('/import', VocabController.importWords);
router.delete('/words/:id', VocabController.deleteWord);
router.post('/words/:id/review', VocabController.reviewWord);
router.post('/words/:id/check-meaning', VocabController.checkMeaning);

module.exports = router;
