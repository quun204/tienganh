const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const multer = require('multer');
const { UPLOAD_DIR } = require('../config/database');
const ListeningController = require('../controllers/ListeningController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.mp3').toLowerCase() || '.mp3';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 120 * 1024 * 1024 }, // 120 MB
});

const router = express.Router();

router.get('/health', ListeningController.health);
router.get('/stats', ListeningController.stats);
router.get('/local-samples', ListeningController.listLocalSamples);

router.get('/lessons', ListeningController.listLessons);
router.post('/lessons/upload', upload.single('audio'), ListeningController.uploadAndProcess);
router.post('/lessons/import-local', ListeningController.importLocalSample);
router.get('/lessons/:id', ListeningController.getLesson);
router.get('/lessons/:id/audio', ListeningController.streamAudio);
router.delete('/lessons/:id', ListeningController.deleteLesson);

router.patch('/segments/:segmentId', ListeningController.updateSegment);
router.post('/segments/:segmentId/check', ListeningController.checkSegment);
router.get('/segments/:segmentId/attempts', ListeningController.getSegmentAttempts);

module.exports = router;
