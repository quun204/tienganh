const fs = require('node:fs');
const path = require('node:path');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001';

class AiClientService {
  static async transcribeAndSegment(filePath, originalFilename, options = {}) {
    const buffer = fs.readFileSync(filePath);
    const form = new FormData();
    const blob = new Blob([buffer], { type: options.mimeType || 'application/octet-stream' });
    form.append('file', blob, path.basename(originalFilename || filePath));
    if (options.modelSize) form.append('model_size', String(options.modelSize));
    form.append('language', String(options.language || 'en'));
    form.append('max_segment_seconds', String(options.maxSegmentSeconds || 10));
    form.append('translate_to_vi', String(options.translateToVi !== false));

    const res = await fetch(`${AI_SERVICE_URL}/ai/transcribe-segment`, {
      method: 'POST',
      body: form,
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      throw new Error(payload?.error || `AI service error (HTTP ${res.status})`);
    }
    return payload.data;
  }

  static async gradeListeningSegment(body) {
    const res = await fetch(`${AI_SERVICE_URL}/ai/grade-listening-segment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      throw new Error(payload?.error || `AI grading error (HTTP ${res.status})`);
    }
    return payload.data;
  }
}

module.exports = AiClientService;
