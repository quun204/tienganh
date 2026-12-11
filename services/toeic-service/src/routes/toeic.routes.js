const express = require('express');
const ToeicController = require('../controllers/ToeicController');

const router = express.Router();

router.get('/health', ToeicController.health);
router.get('/overview', ToeicController.overview);
router.get('/parts/:part/sets', ToeicController.listPartSets);
router.get('/sets/:id', ToeicController.getSet);
router.post('/sets', ToeicController.createSet);
router.post('/sets/:id/submit', ToeicController.submitSet);
router.get('/attempts', ToeicController.listAttempts);

module.exports = router;
