const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const multer = require('multer');
const { SPEAKING_UPLOAD_DIR } = require('../config/database');
const SpeakingController = require('../controllers/SpeakingController');
const ReadingController = require('../controllers/ReadingController');
const WritingController = require('../controllers/WritingController');
const WritingModel = require('../models/WritingModel');
const SkillsView = require('../views/SkillsView');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, SPEAKING_UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.webm').toLowerCase() || '.webm';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 30 * 1024 * 1024 } });

const router = express.Router();

router.get('/health', (req, res) => SkillsView.ok(res, { status: 'healthy', port: Number(process.env.PORT || 4003) }));
router.get('/stats', (req, res) => SkillsView.ok(res, WritingModel.getSkillsStats()));

// Speaking routes
router.get('/speaking/prompts', SpeakingController.listPrompts);
router.post('/speaking/prompts', SpeakingController.createPrompt);
router.get('/speaking/attempts', SpeakingController.listAttempts);
router.post('/speaking/evaluate', upload.single('audio'), SpeakingController.evaluate);

// Reading routes
router.get('/reading/passages', ReadingController.listPassages);
router.post('/reading/passages', ReadingController.createPassage);
router.get('/reading/passages/:id', ReadingController.getPassage);
router.post('/reading/passages/:id/submit', ReadingController.submitAnswers);
router.post('/reading/translate', ReadingController.translateSelection);

// Writing routes
router.get('/writing/prompts', WritingController.listPrompts);
router.post('/writing/prompts', WritingController.createPrompt);
router.get('/writing/submissions', WritingController.listSubmissions);
router.post('/writing/submit', WritingController.submitEssay);

module.exports = router;
