const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { UPLOAD_DIR } = require('../config/database');
const AudioLessonModel = require('../models/AudioLessonModel');
const AudioSegmentModel = require('../models/AudioSegmentModel');
const SegmentAttemptModel = require('../models/SegmentAttemptModel');
const AiClientService = require('../services/AiClientService');
const ListeningView = require('../views/ListeningView');

const WORKSPACE_AUDIO_ROOT = process.env.WORKSPACE_AUDIO_ROOT || path.resolve(__dirname, '../../../../../GIAI ĐOẠN 1');
const ALLOWED_AUDIO_EXTS = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.flac', '.aac', '.mp4']);

function decodeFilename(raw) {
  try {
    return Buffer.from(raw, 'latin1').toString('utf8');
  } catch (_) {
    return raw;
  }
}

function guessMimeType(ext) {
  const map = {
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.m4a': 'audio/mp4',
    '.ogg': 'audio/ogg',
    '.webm': 'audio/webm',
    '.flac': 'audio/flac',
    '.aac': 'audio/aac',
    '.mp4': 'video/mp4',
  };
  return map[ext.toLowerCase()] || 'audio/mpeg';
}

function scanLocalAudioSamples(rootDir, maxItems = 30) {
  if (!fs.existsSync(rootDir)) return [];
  const found = [];
  const walk = (dir) => {
    if (found.length >= maxItems) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_) {
      return;
    }
    for (const entry of entries) {
      if (found.length >= maxItems) break;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (ALLOWED_AUDIO_EXTS.has(ext)) {
          const stat = fs.statSync(fullPath);
          const relPath = path.relative(rootDir, fullPath);
          found.push({
            name: entry.name,
            relativePath: relPath,
            sizeBytes: stat.size,
            ext,
          });
        }
      }
    }
  };
  walk(rootDir);
  // Sort smaller files first so users can test quickly
  return found.sort((a, b) => a.sizeBytes - b.sizeBytes);
}

class ListeningController {
  static health(req, res) {
    return ListeningView.ok(res, { status: 'healthy', port: Number(process.env.PORT || 4001) });
  }

  static stats(req, res) {
    return ListeningView.ok(res, AudioLessonModel.getStats());
  }

  static listLocalSamples(req, res) {
    const samples = scanLocalAudioSamples(WORKSPACE_AUDIO_ROOT, 30);
    return ListeningView.ok(res, { rootAvailable: fs.existsSync(WORKSPACE_AUDIO_ROOT), samples });
  }

  static listLessons(req, res) {
    const lessons = AudioLessonModel.findAll().map((l) => ListeningView.formatLesson(l));
    return ListeningView.ok(res, lessons);
  }

  static getLesson(req, res) {
    const lesson = AudioLessonModel.findById(req.params.id);
    if (!lesson) return ListeningView.error(res, 'Không tìm thấy bài nghe này.', 404);
    const segments = AudioSegmentModel.findByLessonId(lesson.id);
    return ListeningView.ok(res, ListeningView.formatLesson(lesson, segments));
  }

  static async uploadAndProcess(req, res) {
    if (!req.file) {
      return ListeningView.error(res, 'Vui lòng chọn file âm thanh/video để tải lên.', 400);
    }

    const originalName = decodeFilename(req.file.originalname || 'audio.mp3');
    const title = (req.body.title || path.parse(originalName).name).trim();
    const modelSize = req.body.model_size || 'base';
    const maxSegmentSeconds = Number(req.body.max_segment_seconds || 10);
    const language = req.body.language || 'en';
    const translateToVi = req.body.translate_to_vi !== 'false';

    try {
      const aiResult = await AiClientService.transcribeAndSegment(req.file.path, originalName, {
        mimeType: req.file.mimetype,
        modelSize,
        maxSegmentSeconds,
        language,
        translateToVi,
      });

      const lesson = AudioLessonModel.create({
        title,
        originalFilename: originalName,
        storedFilename: req.file.filename,
        mimeType: req.file.mimetype || guessMimeType(path.extname(originalName)),
        fileSize: req.file.size,
        duration: aiResult.duration || 0,
        language: aiResult.language || language,
        modelUsed: aiResult.model_used || modelSize,
        deviceUsed: aiResult.device_used || 'cpu',
        fullTranscript: aiResult.full_transcript || '',
        segmentCount: aiResult.segment_count || 0,
      });

      const segments = AudioSegmentModel.bulkCreate(lesson.id, aiResult.segments || []);
      return ListeningView.ok(
        res,
        ListeningView.formatLesson(lesson, segments),
        {
          processingSeconds: aiResult.processing_seconds,
          translationEngine: aiResult.translation_engine,
        },
        201
      );
    } catch (err) {
      // Remove orphaned uploaded file on failure
      try {
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      } catch (_) {}
      return ListeningView.error(res, `Lỗi tách đoạn bằng AI Local: ${err.message}`, 500);
    }
  }

  static async importLocalSample(req, res) {
    const { relativePath, title, model_size = 'base', max_segment_seconds = 10, language = 'en' } = req.body || {};
    if (!relativePath) {
      return ListeningView.error(res, 'Thiếu relativePath của file mẫu.', 400);
    }

    const resolved = path.resolve(WORKSPACE_AUDIO_ROOT, relativePath);
    const normalizedRoot = path.resolve(WORKSPACE_AUDIO_ROOT);
    if (!resolved.startsWith(normalizedRoot) || !fs.existsSync(resolved)) {
      return ListeningView.error(res, 'File mẫu không tồn tại hoặc không hợp lệ.', 404);
    }

    const ext = path.extname(resolved).toLowerCase();
    if (!ALLOWED_AUDIO_EXTS.has(ext)) {
      return ListeningView.error(res, 'Định dạng file không được hỗ trợ.', 400);
    }

    const storedFilename = `${crypto.randomUUID()}${ext}`;
    const destPath = path.join(UPLOAD_DIR, storedFilename);
    fs.copyFileSync(resolved, destPath);
    const stat = fs.statSync(destPath);
    const originalName = path.basename(resolved);
    const lessonTitle = (title || path.parse(originalName).name).trim();

    try {
      const aiResult = await AiClientService.transcribeAndSegment(destPath, originalName, {
        mimeType: guessMimeType(ext),
        modelSize: model_size,
        maxSegmentSeconds: Number(max_segment_seconds || 10),
        language,
        translateToVi: true,
      });

      const lesson = AudioLessonModel.create({
        title: lessonTitle,
        originalFilename: originalName,
        storedFilename,
        mimeType: guessMimeType(ext),
        fileSize: stat.size,
        duration: aiResult.duration || 0,
        language: aiResult.language || language,
        modelUsed: aiResult.model_used || model_size,
        deviceUsed: aiResult.device_used || 'cpu',
        fullTranscript: aiResult.full_transcript || '',
        segmentCount: aiResult.segment_count || 0,
      });

      const segments = AudioSegmentModel.bulkCreate(lesson.id, aiResult.segments || []);
      return ListeningView.ok(
        res,
        ListeningView.formatLesson(lesson, segments),
        {
          processingSeconds: aiResult.processing_seconds,
          translationEngine: aiResult.translation_engine,
        },
        201
      );
    } catch (err) {
      try {
        if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
      } catch (_) {}
      return ListeningView.error(res, `Lỗi tách đoạn bằng AI Local: ${err.message}`, 500);
    }
  }

  static streamAudio(req, res) {
    const lesson = AudioLessonModel.findById(req.params.id);
    if (!lesson) return ListeningView.error(res, 'Không tìm thấy bài nghe.', 404);

    const filePath = path.join(UPLOAD_DIR, lesson.stored_filename);
    if (!fs.existsSync(filePath)) {
      return ListeningView.error(res, 'File âm thanh không còn tồn tại trên đĩa.', 404);
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;
    const contentType = lesson.mime_type || guessMimeType(path.extname(filePath));

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      if (Number.isNaN(start) || start >= fileSize) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
        return res.end();
      }
      const clampedEnd = Math.min(end, fileSize - 1);
      const chunkSize = clampedEnd - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${clampedEnd}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
      });
      return fs.createReadStream(filePath, { start, end: clampedEnd }).pipe(res);
    }

    res.writeHead(200, {
      'Content-Length': fileSize,
      'Accept-Ranges': 'bytes',
      'Content-Type': contentType,
    });
    return fs.createReadStream(filePath).pipe(res);
  }

  static deleteLesson(req, res) {
    const deleted = AudioLessonModel.deleteById(req.params.id);
    if (!deleted) return ListeningView.error(res, 'Không tìm thấy bài nghe.', 404);
    const filePath = path.join(UPLOAD_DIR, deleted.stored_filename);
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (_) {}
    return ListeningView.ok(res, { deletedId: deleted.id });
  }

  static updateSegment(req, res) {
    const { transcript, translationVi } = req.body || {};
    const updated = AudioSegmentModel.updateContent(req.params.segmentId, { transcript, translationVi });
    if (!updated) return ListeningView.error(res, 'Không tìm thấy đoạn nghe.', 404);
    return ListeningView.ok(res, updated);
  }

  static async checkSegment(req, res) {
    const segment = AudioSegmentModel.findById(req.params.segmentId);
    if (!segment) return ListeningView.error(res, 'Không tìm thấy đoạn nghe.', 404);

    const {
      mode = 'blanks',
      userDictation = '',
      blanksExpected = null,
      blanksUser = null,
      userMeaning = '',
      skipLeadIn = false,
      useOllama = null,
    } = req.body || {};

    try {
      const graded = await AiClientService.gradeListeningSegment({
        reference_text: segment.transcript,
        reference_vietnamese: segment.translationVi || '',
        user_dictation: userDictation,
        blanks_expected: blanksExpected,
        blanks_user: blanksUser,
        user_meaning: userMeaning,
        skip_lead_in: Boolean(skipLeadIn),
        use_ollama: useOllama,
      });

      const dictScore = graded.dictation ? graded.dictation.score : 0;
      const meanScore = graded.meaning ? graded.meaning.score : 0;

      const updatedSegment = AudioSegmentModel.recordScore(segment.id, {
        dictationScore: dictScore,
        meaningScore: meanScore,
        overallScore: graded.overall_score,
        referenceVietnamese: graded.reference_vietnamese,
      });

      const attempt = SegmentAttemptModel.create({
        segmentId: segment.id,
        lessonId: segment.lessonId,
        mode,
        userDictation: blanksUser ? blanksUser.join(' | ') : userDictation,
        userMeaning,
        dictationScore: dictScore,
        meaningScore: meanScore,
        overallScore: graded.overall_score,
        verdict: graded.verdict,
        result: graded,
      });

      return ListeningView.ok(res, {
        grading: graded,
        segment: updatedSegment,
        attempt,
      });
    } catch (err) {
      return ListeningView.error(res, `Lỗi chấm điểm AI Local: ${err.message}`, 500);
    }
  }

  static getSegmentAttempts(req, res) {
    const attempts = SegmentAttemptModel.findBySegmentId(req.params.segmentId, 15);
    return ListeningView.ok(res, attempts);
  }
}

module.exports = ListeningController;
