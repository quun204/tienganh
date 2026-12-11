const fs = require('node:fs');
const path = require('node:path');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001';

class AiClientService {
  static async gradeSpeaking(filePath, filename, targetText, useOllama = null) {
    const buf = fs.readFileSync(filePath);
    const form = new FormData();
    form.append('file', new Blob([buf]), path.basename(filename || filePath));
    form.append('target_text', targetText);
    if (useOllama !== null && useOllama !== undefined) {
      form.append('use_ollama', String(useOllama));
    }

    const res = await fetch(`${AI_SERVICE_URL}/ai/grade-speaking`, {
      method: 'POST',
      body: form,
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      throw new Error(payload?.error || `AI speaking error (${res.status})`);
    }
    return payload.data;
  }

  static async gradeReadingAnswer({ passage, question, referenceAnswer, userAnswer }) {
    const res = await fetch(`${AI_SERVICE_URL}/ai/grade-reading-answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        passage,
        question,
        reference_answer: referenceAnswer,
        user_answer: userAnswer,
      }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      throw new Error(payload?.error || `AI reading grader error (${res.status})`);
    }
    return payload.data;
  }

  static async gradeWriting({ promptTitle, promptInstruction, essayText, minWords, targetLevel, useOllama }) {
    const res = await fetch(`${AI_SERVICE_URL}/ai/grade-writing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt_title: promptTitle,
        prompt_instruction: promptInstruction,
        essay_text: essayText,
        min_words: minWords,
        target_level: targetLevel,
        use_ollama: useOllama,
      }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      throw new Error(payload?.error || `AI writing grader error (${res.status})`);
    }
    return payload.data;
  }

  static async translateText(text) {
    const res = await fetch(`${AI_SERVICE_URL}/ai/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok || !payload?.success) {
      throw new Error(payload?.error || `AI translate error (${res.status})`);
    }
    return payload.data;
  }
}

module.exports = AiClientService;
