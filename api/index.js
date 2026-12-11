const DEFAULT_STATUS = {
  config: {
    whisper_model: 'gemini-3-flash-preview',
    whisper_device: 'gemini-cloud',
    translator_model: 'gemini-3-flash-preview',
    semantic_model: 'gemini-3-flash-preview',
    ollama_url: '',
    ollama_model: '',
    use_ollama: false,
  },
  whisper: {
    status: 'ready',
    configured_model: 'gemini-3-flash-preview',
    loaded_model: 'gemini-3-flash-preview',
    device: 'gemini-cloud',
    compute_type: 'api',
    error: null,
  },
  translator: {
    status: 'ready',
    model: 'gemini-3-flash-preview',
    device: 'gemini-cloud',
    error: null,
  },
  semantic: {
    status: 'ready',
    model: 'gemini-3-flash-preview',
    device: 'gemini-cloud',
    error: null,
  },
  ocr: { status: 'removed', engine: 'gemini', error: null },
  ollama: {
    connected: false,
    enabled: false,
    url: '',
    configured_model: '',
    model_available: false,
    available_models: [],
  },
};

const decks = [
  {
    id: 'deck-general',
    name: 'Từ vựng tổng hợp',
    description: 'Bộ từ vựng mặc định',
    category: 'General',
    color: '#2563eb',
    word_count: 0,
    due_count: 0,
    mastered_count: 0,
  },
];

const words = [];

function ok(res, data, statusCode = 200) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ success: true, service: 'tienganhbyquan-api', data }));
}

function error(res, message, statusCode = 400) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ success: false, service: 'tienganhbyquan-api', error: message }));
}

async function readJson(req) {
  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8'));
    } catch (_) {}
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch (_) {}
  }
  if (req.body && typeof req.body === 'object') {
    if (typeof req.body.text === 'function') {
      const raw = await req.body.text();
      if (!raw.trim()) return {};
      try {
        return JSON.parse(raw);
      } catch (_) {
        return {};
      }
    }
    if (!ArrayBuffer.isView(req.body)) return req.body;
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return req.body && typeof req.body === 'object' ? req.body : {};
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch (_) {
    return {};
  }
}

async function geminiGenerate(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY chưa được cấu hình.');
  const model = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    }),
  });
  const rawResponse = await response.text();
  let body;
  try {
    body = JSON.parse(rawResponse);
  } catch (_) {
    throw new Error(`Gemini API trả phản hồi không hợp lệ (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const message = body?.error?.message || `Gemini API HTTP ${response.status}`;
    throw new Error(message);
  }
  const text = (body.candidates?.[0]?.content?.parts || [])
    .map((part) => part.text || '')
    .join('');
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  try {
    return JSON.parse(match ? match[0] : cleaned);
  } catch (_) {
    return {
      source_text: '',
      translation_vi: cleaned || '',
      note_vi: '',
      word_count: cleaned ? cleaned.split(/\s+/).length : 0,
      engine: 'gemini',
    };
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname.replace(/^\/api/, '');

  try {
    if (path === '/health') return ok(res, { status: 'healthy', provider: 'gemini' });
    if (path === '/ai/status' && req.method === 'GET') return ok(res, DEFAULT_STATUS);
    if (path === '/dashboard/summary' && req.method === 'GET') {
      return ok(res, {
        listening: { lessonCount: 0, segmentCount: 0, masteredSegments: 0, avgScore: 0 },
        vocab: { deckCount: decks.length, wordCount: words.length, dueToday: 0, masteredWords: 0 },
        skills: { speakingAttempts: 0, avgSpeakingScore: 0, readingAttempts: 0, avgReadingScore: 0, writingSubmissions: 0, avgWritingScore: 0 },
        toeic: { totalSets: 0, totalAttempts: 0, estimatedListening: 0, estimatedReading: 0, estimatedTotal: 0 },
        ai: DEFAULT_STATUS,
        services: [
          { key: 'gemini', name: 'gemini-ai-service', label: 'Gemini AI API', url: '/api/ai', port: 443, status: 'online', latencyMs: 0 },
        ],
      });
    }
    if (path === '/ai/translate' && req.method === 'POST') {
      const body = await readJson(req);
      const text = String(body.text || '').trim();
      if (!text) {
        return error(res, `Thiếu nội dung cần dịch. Body: ${typeof body}, reqBody: ${typeof req.body}`, 400);
      }
      const data = await geminiGenerate(
        `Translate this English text to natural Vietnamese for English learners.\nText: "${text}"\nContext: "${body.context || ''}"\nReturn JSON only: {"source_text":"", "translation_vi":"", "note_vi":"", "word_count":0, "engine":"gemini"}`
      );
      return ok(res, data);
    }
    if (path === '/ai/translate' && req.method === 'GET') {
      const text = url.searchParams.get('text')?.trim() || '';
      if (!text) return error(res, 'Thiếu nội dung cần dịch.', 400);
      const context = url.searchParams.get('context')?.trim() || '';
      const data = await geminiGenerate(
        `Translate this English text to natural Vietnamese for English learners.\nText: "${text}"\nContext: "${context}"\nReturn JSON only: {"source_text":"", "translation_vi":"", "note_vi":"", "word_count":0, "engine":"gemini"}`
      );
      return ok(res, data);
    }
    if (path === '/vocab/decks' && req.method === 'GET') return ok(res, decks);
    if (path === '/vocab/words' && req.method === 'GET') return ok(res, words);
    if (path === '/vocab/import' && req.method === 'POST') {
      const body = await readJson(req);
      const deckName = String(body.deckName || 'Buổi học mới').trim();
      const deckId = `deck-${Date.now()}`;
      const lines = String(body.text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const created = [];
      for (const line of lines) {
        const separator = line.includes('|') ? '|' : line.includes(',') ? ',' : null;
        const [word, ...meaningParts] = separator ? line.split(separator) : [line];
        if (!word?.trim()) continue;
        created.push({
          id: `word-${Date.now()}-${created.length}`,
          deckId,
          deckName,
          deckColor: '#2563eb',
          word: word.trim(),
          phonetic: '',
          partOfSpeech: '',
          meaningVi: meaningParts.join(separator === ',' ? ', ' : ' ').trim() || '(Gemini chưa dịch)',
          exampleEn: '',
          exampleVi: '',
          source: 'session-import',
          repetitions: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          nextReviewAt: new Date().toISOString(),
          correctCount: 0,
          wrongCount: 0,
          isDue: true,
          createdAt: new Date().toISOString(),
        });
      }
      created.forEach((word) => words.push(word));
      decks.push({
        id: deckId,
        name: deckName,
        description: body.description || '',
        category: body.category || 'Session',
        color: body.color || '#2563eb',
        word_count: created.length,
        due_count: created.length,
        mastered_count: 0,
      });
      return ok(res, { deck: decks.find((deck) => deck.id === deckId), createdCount: created.length, skippedCount: lines.length - created.length, words: created }, 201);
    }
    if (path === '/toeic/overview' && req.method === 'GET') {
      return ok(res, { parts: [], totalSets: 0, totalAttempts: 0, estimatedListening: 0, estimatedReading: 0, estimatedTotal: 0 });
    }
    if (path === '/skills/speaking/prompts' && req.method === 'GET') return ok(res, []);
    if (path === '/skills/reading/passages' && req.method === 'GET') return ok(res, []);
    if (path === '/skills/writing/prompts' && req.method === 'GET') return ok(res, []);
    if (path === '/skills/writing/submissions' && req.method === 'GET') return ok(res, []);
    if (path === '/listening/lessons' && req.method === 'GET') return ok(res, []);
    if (path === '/ai/warmup' && req.method === 'POST') return ok(res, { whisper: 'ready', translator: 'ready', semantic: 'ready', status: DEFAULT_STATUS });

    return error(res, `Route chưa hỗ trợ trên Vercel: ${req.method} ${path}`, 404);
  } catch (err) {
    return error(res, err.message || 'Gemini API error.', 500);
  }
};
