const { get: blobGet, put: blobPut } = require('@vercel/blob');

const VOCAB_BLOB_PATH = 'vocab-store.json';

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

const DEFAULT_DECK = {
  id: 'deck-general',
  name: 'Từ vựng tổng hợp',
  description: 'Bộ từ vựng mặc định',
  category: 'General',
  color: '#2563eb',
  word_count: 0,
  due_count: 0,
  mastered_count: 0,
};

let memVocabState = {
  decks: [{ ...DEFAULT_DECK }],
  words: [],
};

function hasBlobStorage() {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

function normalizeStateCounts(state) {
  const safeDecks = Array.isArray(state?.decks) && state.decks.length ? state.decks.map((d) => ({ ...d })) : [{ ...DEFAULT_DECK }];
  const safeWords = Array.isArray(state?.words) ? state.words.map((w) => ({ ...w })) : [];
  const counts = new Map();
  for (const w of safeWords) {
    const c = counts.get(w.deckId) || { total: 0, mastered: 0 };
    c.total += 1;
    if ((w.repetitions || 0) >= 3) c.mastered += 1;
    counts.set(w.deckId, c);
  }
  for (const d of safeDecks) {
    const c = counts.get(d.id) || { total: 0, mastered: 0 };
    d.word_count = c.total;
    d.due_count = c.total;
    d.mastered_count = c.mastered;
  }
  return { decks: safeDecks, words: safeWords };
}

async function loadVocabState() {
  if (!hasBlobStorage()) {
    return normalizeStateCounts(memVocabState);
  }
  try {
    const result = await blobGet(VOCAB_BLOB_PATH, { access: 'private', useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return normalizeStateCounts(memVocabState);
    }
    const raw = await new Response(result.stream).text();
    if (!raw.trim()) return normalizeStateCounts(memVocabState);
    const parsed = JSON.parse(raw);
    const normalized = normalizeStateCounts(parsed);
    memVocabState = normalized;
    return normalized;
  } catch (err) {
    // First-time cold read when vocab-store.json hasn't been created yet
    if (err?.name === 'BlobNotFoundError' || /not found/i.test(String(err?.message || ''))) {
      return normalizeStateCounts(memVocabState);
    }
    console.error('[vocab-blob-load]', err?.message || err);
    return normalizeStateCounts(memVocabState);
  }
}

async function saveVocabState(state) {
  const normalized = normalizeStateCounts(state);
  memVocabState = normalized;
  if (!hasBlobStorage()) {
    return { state: normalized, persisted: false };
  }
  await blobPut(
    VOCAB_BLOB_PATH,
    JSON.stringify({
      decks: normalized.decks,
      words: normalized.words,
      updatedAt: new Date().toISOString(),
    }),
    {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 0,
    }
  );
  return { state: normalized, persisted: true };
}

const TOEIC_PART_META = [
  { part: 1, section: 'Listening', name: 'Part 1 · Mô tả tranh', shortName: 'Photographs', desc: 'Quan sát tranh, nghe 4 câu mô tả và chọn câu đúng nhất.', setCount: 1, questionCount: 1, attemptsCount: 0, avgScorePct: 0, bestScorePct: null },
  { part: 2, section: 'Listening', name: 'Part 2 · Hỏi & Đáp', shortName: 'Question–Response', desc: 'Nghe câu hỏi và chọn câu hồi đáp phù hợp nhất.', setCount: 1, questionCount: 3, attemptsCount: 0, avgScorePct: 0, bestScorePct: null },
  { part: 3, section: 'Listening', name: 'Part 3 · Hội thoại ngắn', shortName: 'Conversations', desc: 'Nghe hội thoại công sở và trả lời các câu hỏi.', setCount: 1, questionCount: 3, attemptsCount: 0, avgScorePct: 0, bestScorePct: null },
  { part: 4, section: 'Listening', name: 'Part 4 · Bài nói ngắn', shortName: 'Short Talks', desc: 'Nghe thông báo hoặc bài nói ngắn và trả lời câu hỏi.', setCount: 1, questionCount: 3, attemptsCount: 0, avgScorePct: 0, bestScorePct: null },
  { part: 5, section: 'Reading', name: 'Part 5 · Hoàn thành câu', shortName: 'Incomplete Sentences', desc: 'Luyện ngữ pháp, từ loại, giới từ và từ vựng.', setCount: 1, questionCount: 3, attemptsCount: 0, avgScorePct: 0, bestScorePct: null },
  { part: 6, section: 'Reading', name: 'Part 6 · Hoàn thành đoạn văn', shortName: 'Text Completion', desc: 'Điền từ hoặc cụm từ phù hợp vào đoạn văn công việc.', setCount: 1, questionCount: 3, attemptsCount: 0, avgScorePct: 0, bestScorePct: null },
  { part: 7, section: 'Reading', name: 'Part 7 · Đọc hiểu', shortName: 'Reading Comprehension', desc: 'Đọc email, thông báo hoặc đoạn kép và trả lời câu hỏi.', setCount: 1, questionCount: 3, attemptsCount: 0, avgScorePct: 0, bestScorePct: null },
];

const toeicAttempts = [];

function makeToeicSet(part) {
  const common = {
    id: `toeic-p${part}-demo`,
    part,
    title: `Đề mẫu TOEIC Part ${part}`,
    topic: TOEIC_PART_META[part - 1].shortName,
    difficulty: '650+',
    sceneSvg: '',
    visualTable: null,
    audioScript: [],
    passages: [],
    questions: [],
    questionCount: 0,
    bestScorePct: null,
    attemptsCount: 0,
    createdAt: new Date().toISOString(),
  };

  if (part === 1) {
    common.audioScript = [
      { speaker: 'Narrator', text: 'Look at the picture and choose the statement that best describes it.' },
      { speaker: 'A', text: 'A woman is presenting a chart in a meeting room.' },
      { speaker: 'B', text: 'A woman is sitting beside an empty desk.' },
      { speaker: 'C', text: 'An employee is carrying boxes outside.' },
      { speaker: 'D', text: 'Two people are cleaning the office.' },
    ];
    common.questions = [{ id: 'p1-q1', number: 1, prompt: 'Which statement describes the picture?', options: ['A', 'B', 'C', 'D'], correctIndex: 0, explanationVi: 'Câu A mô tả đúng người phụ nữ đang trình bày biểu đồ trong phòng họp.' }];
  } else if (part === 2) {
    common.audioScript = [
      { speaker: 'Question', text: 'When will the meeting start?' },
      { speaker: 'A', text: 'In the conference room.', translationVi: 'Trong phòng họp.' },
      { speaker: 'B', text: 'At nine o’clock tomorrow morning.', translationVi: 'Lúc 9 giờ sáng mai.' },
      { speaker: 'C', text: 'Yes, it was moved.', translationVi: 'Vâng, nó đã được dời.' },
    ];
    common.questions = [
      { id: 'p2-q1', number: 7, prompt: 'When will the meeting start?', options: ['In the conference room.', 'At nine o’clock tomorrow morning.', 'Yes, it was moved.'], correctIndex: 1, explanationVi: 'Câu hỏi When cần đáp án thời gian.' },
      { id: 'p2-q2', number: 8, prompt: 'Where should I leave the package?', options: ['The front desk.', 'Three pounds.', 'At lunch.'], correctIndex: 0, explanationVi: 'Câu hỏi Where cần đáp án địa điểm.' },
      { id: 'p2-q3', number: 9, prompt: 'Could you send me the report?', options: ['It is a long report.', 'I will email it this afternoon.', 'The printer is broken.'], correctIndex: 1, explanationVi: 'Đáp án B mô tả hành động người nói sẽ thực hiện.' },
    ];
  } else if (part === 3) {
    common.audioScript = [
      { speaker: 'Man', text: 'We need to finish the client report before Friday.' },
      { speaker: 'Woman', text: 'I can review the final draft tomorrow morning.' },
      { speaker: 'Man', text: 'Great. Please send it to me once you are finished.' },
    ];
    common.questions = [
      { id: 'p3-q1', number: 32, prompt: 'What do they need to finish?', options: ['A client report', 'An invoice', 'A presentation'], correctIndex: 0, explanationVi: 'Cặp từ “client report” xuất hiện trong hội thoại.' },
      { id: 'p3-q2', number: 33, prompt: 'What will the woman do?', options: ['Review the draft', 'Print a document', 'Meet a client'], correctIndex: 0, explanationVi: 'Người phụ nữ nói sẽ xem lại bản thảo.' },
      { id: 'p3-q3', number: 34, prompt: 'When will it be sent?', options: ['Today', 'Tomorrow', 'Next month'], correctIndex: 1, explanationVi: 'Người phụ nữ nói sẽ xem bản thảo vào sáng mai.' },
    ];
  } else if (part === 4) {
    common.audioScript = [
      { speaker: 'Announcement', text: 'Attention passengers. The 10:30 train to Riverside is delayed by twenty minutes.' },
    ];
    common.questions = [
      { id: 'p4-q1', number: 71, prompt: 'What is being announced?', options: ['A train delay', 'A flight cancellation', 'A hotel check-in'], correctIndex: 0, explanationVi: 'Thông báo nói chuyến tàu bị trễ.' },
      { id: 'p4-q2', number: 72, prompt: 'What destination is mentioned?', options: ['Riverside', 'Central', 'Airport'], correctIndex: 0, explanationVi: 'Điểm đến được nêu là Riverside.' },
      { id: 'p4-q3', number: 73, prompt: 'How long is the delay?', options: ['10 minutes', '20 minutes', '30 minutes'], correctIndex: 1, explanationVi: 'Thông báo nêu rõ trễ 20 phút.' },
    ];
  } else if (part === 5) {
    common.passages = [];
    common.questions = [
      { id: 'p5-q1', number: 101, prompt: 'The manager approved the request _____ Friday.', options: ['on', 'at', 'by', 'with'], correctIndex: 0, explanationVi: 'Dùng giới từ on trước thứ trong tuần.' },
      { id: 'p5-q2', number: 102, prompt: 'All employees must _____ the new policy.', options: ['follow', 'following', 'followed', 'follows'], correctIndex: 0, explanationVi: 'Sau trợ động từ must dùng động từ nguyên thể.' },
      { id: 'p5-q3', number: 103, prompt: 'The report will be _____ by the end of the day.', options: ['finish', 'finishes', 'finished', 'finishing'], correctIndex: 2, explanationVi: 'Cấu trúc will be + quá khứ phân từ.' },
    ];
  } else if (part === 6) {
    common.passages = [{ header: 'MEMO', title: 'Team Meeting', body: 'The weekly meeting has been moved to [131]. Please bring [132] and review [133] before the meeting.' }];
    common.questions = [
      { id: 'p6-q1', number: 131, prompt: 'Điền đáp án tại [131].', options: ['Monday morning', 'last year', 'by taxi', 'a manager'], correctIndex: 0, explanationVi: 'Câu cần trạng ngữ thời gian.' },
      { id: 'p6-q2', number: 132, prompt: 'Điền đáp án tại [132].', options: ['your notes', 'the building', 'yesterday', 'delicious'], correctIndex: 0, explanationVi: 'Bring your notes là cụm từ tự nhiên.' },
      { id: 'p6-q3', number: 133, prompt: 'Điền đáp án tại [133].', options: ['the agenda', 'quickly', 'because', 'office'], correctIndex: 0, explanationVi: 'The agenda là nội dung cần xem trước cuộc họp.' },
    ];
  } else {
    common.passages = [
      { header: 'Email', title: 'Project Update', body: 'Dear Team, the new website will launch on Monday. Please complete the final review by Friday and send your comments to the project manager.' },
    ];
    common.questions = [
      { id: 'p7-q1', number: 147, prompt: 'When will the website launch?', options: ['Monday', 'Friday', 'Next month'], correctIndex: 0, explanationVi: 'Email nêu rõ sẽ ra mắt vào Monday.' },
      { id: 'p7-q2', number: 148, prompt: 'What should employees complete?', options: ['A final review', 'A travel report', 'A marketing survey'], correctIndex: 0, explanationVi: 'Nhân viên được yêu cầu hoàn thành final review.' },
      { id: 'p7-q3', number: 149, prompt: 'To whom should comments be sent?', options: ['The project manager', 'The receptionist', 'A customer'], correctIndex: 0, explanationVi: 'Email yêu cầu gửi ý kiến cho project manager.' },
    ];
  }
  common.questionCount = common.questions.length;
  return common;
}

const toeicSets = TOEIC_PART_META.map((meta) => makeToeicSet(meta.part));

function repairTextEncoding(text) {
  const value = String(text || '');
  if (!/[ï¿½ÃÂ]/.test(value)) return value;
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(Buffer.from(value, 'latin1'));
  } catch (_) {
    return value;
  }
}

function ok(res, data, statusCode = 200) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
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
      const vocabState = await loadVocabState();
      const listeningAttempts = toeicAttempts.filter((a) => a.part <= 4);
      const readingAttempts = toeicAttempts.filter((a) => a.part >= 5);
      const listeningPct = listeningAttempts.length ? listeningAttempts.reduce((sum, a) => sum + a.scorePct, 0) / listeningAttempts.length : 0;
      const readingPct = readingAttempts.length ? readingAttempts.reduce((sum, a) => sum + a.scorePct, 0) / readingAttempts.length : 0;
      const listeningScore = listeningAttempts.length ? Math.round(listeningPct / 100 * 495 / 5) * 5 : 0;
      const readingScore = readingAttempts.length ? Math.round(readingPct / 100 * 495 / 5) * 5 : 0;
      return ok(res, {
        listening: { lessonCount: 0, segmentCount: 0, masteredSegments: 0, avgScore: 0 },
        vocab: {
          deckCount: vocabState.decks.length,
          wordCount: vocabState.words.length,
          dueToday: vocabState.words.length,
          masteredWords: vocabState.words.filter((w) => (w.repetitions || 0) >= 3).length,
        },
        skills: { speakingAttempts: 0, avgSpeakingScore: 0, readingAttempts: 0, avgReadingScore: 0, writingSubmissions: 0, avgWritingScore: 0 },
        toeic: { totalSets: toeicSets.length, totalAttempts: toeicAttempts.length, estimatedListening: listeningScore, estimatedReading: readingScore, estimatedTotal: listeningScore + readingScore },
        ai: DEFAULT_STATUS,
        services: [
          { key: 'gemini', name: 'gemini-ai-service', label: 'Gemini AI API', url: '/api/ai', port: 443, status: 'online', latencyMs: 0 },
          {
            key: 'storage',
            name: 'vercel-blob-storage',
            label: hasBlobStorage() ? 'Cloud Sync (Vercel Blob)' : 'Memory Fallback',
            url: '/api/vocab',
            port: 443,
            status: hasBlobStorage() ? 'online' : 'degraded',
            latencyMs: 0,
          },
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
    if (path === '/vocab/storage-status' && req.method === 'GET') {
      const state = await loadVocabState();
      return ok(res, {
        persistent: hasBlobStorage(),
        provider: hasBlobStorage() ? 'vercel-blob' : 'memory',
        deckCount: state.decks.length,
        wordCount: state.words.length,
      });
    }
    if (path === '/vocab/decks' && req.method === 'GET') {
      const state = await loadVocabState();
      return ok(res, state.decks);
    }
    if (path === '/vocab/decks' && req.method === 'POST') {
      const body = await readJson(req);
      const name = repairTextEncoding(String(body.name || '').trim());
      if (!name) return error(res, 'Tên bộ từ vựng không được để trống.', 400);
      const state = await loadVocabState();
      const created = {
        id: `deck-${Date.now()}`,
        name,
        description: repairTextEncoding(String(body.description || '')),
        category: body.category || 'Session',
        color: body.color || '#2563eb',
        word_count: 0,
        due_count: 0,
        mastered_count: 0,
      };
      state.decks.push(created);
      await saveVocabState(state);
      return ok(res, created, 201);
    }
    const deckDeleteMatch = path.match(/^\/vocab\/decks\/([^/]+)$/);
    if (deckDeleteMatch && req.method === 'DELETE') {
      const deckId = decodeURIComponent(deckDeleteMatch[1]);
      const state = await loadVocabState();
      const before = state.decks.length;
      state.decks = state.decks.filter((d) => d.id !== deckId);
      state.words = state.words.filter((w) => w.deckId !== deckId);
      if (state.decks.length === 0) state.decks.push({ ...DEFAULT_DECK });
      await saveVocabState(state);
      return ok(res, { deletedId: deckId, removed: state.decks.length < before });
    }
    if (path === '/vocab/sync' && req.method === 'POST') {
      const body = await readJson(req);
      const incomingDecks = Array.isArray(body.decks) ? body.decks : [];
      const incomingWords = Array.isArray(body.words) ? body.words : [];
      const state = await loadVocabState();

      // Map incoming deck IDs to cloud deck IDs (dedupe by id or case-insensitive name)
      const deckIdMap = new Map();
      let addedDecks = 0;

      for (const rawDeck of incomingDecks) {
        if (!rawDeck || !rawDeck.name) continue;
        const cleanName = repairTextEncoding(String(rawDeck.name).trim());
        const existingById = state.decks.find((d) => d.id === rawDeck.id);
        const existingByName = state.decks.find((d) => d.name.trim().toLowerCase() === cleanName.toLowerCase());
        const existing = existingById || existingByName;
        if (existing) {
          deckIdMap.set(rawDeck.id, existing.id);
        } else {
          const newId = rawDeck.id || `deck-${Date.now()}-${addedDecks}`;
          state.decks.push({
            id: newId,
            name: cleanName,
            description: repairTextEncoding(String(rawDeck.description || '')),
            category: rawDeck.category || 'Session',
            color: rawDeck.color || '#2563eb',
            word_count: 0,
            due_count: 0,
            mastered_count: 0,
          });
          deckIdMap.set(rawDeck.id, newId);
          addedDecks += 1;
        }
      }

      const existingIds = new Set(state.words.map((w) => w.id));
      const existingKeys = new Set(
        state.words.map((w) => `${w.deckId}::${String(w.word || '').trim().toLowerCase()}`)
      );
      let addedWords = 0;

      for (const rawWord of incomingWords) {
        if (!rawWord || !rawWord.word) continue;
        const cleanWord = repairTextEncoding(String(rawWord.word).trim());
        if (!cleanWord) continue;
        const mappedDeckId = deckIdMap.get(rawWord.deckId) || state.decks.find((d) => d.id === rawWord.deckId)?.id || state.decks[0].id;
        const targetDeck = state.decks.find((d) => d.id === mappedDeckId) || state.decks[0];
        const key = `${targetDeck.id}::${cleanWord.toLowerCase()}`;
        if ((rawWord.id && existingIds.has(rawWord.id)) || existingKeys.has(key)) {
          continue;
        }

        const cleanedForType = cleanWord
          .replace(/^\s*\d+\s*[.)\-:]\s*/, '')
          .replace(/\/[^/]+\//g, ' ')
          .replace(/\[[^\]]*\]/g, ' ')
          .replace(/\([^)]*\)/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const isPhrase = cleanedForType.split(/\s+/).filter(Boolean).length >= 2;
        const posMatch = cleanWord.match(/\((n|v|adj|adv|prep|conj|pron|phr|n\/v|v\/n)\.?/i);

        const newItem = {
          id: rawWord.id || `word-${Date.now()}-${addedWords}`,
          deckId: targetDeck.id,
          deckName: targetDeck.name,
          deckColor: targetDeck.color || '#2563eb',
          word: cleanWord,
          phonetic: rawWord.phonetic || '',
          partOfSpeech: isPhrase ? 'phrase' : (posMatch ? posMatch[1] : (rawWord.partOfSpeech === 'phrase' ? '' : (rawWord.partOfSpeech || ''))),
          meaningVi: repairTextEncoding(String(rawWord.meaningVi || '(Chưa có nghĩa)').trim()),
          exampleEn: rawWord.exampleEn || '',
          exampleVi: rawWord.exampleVi || '',
          source: rawWord.source || 'sync',
          repetitions: Number(rawWord.repetitions || 0),
          intervalDays: Number(rawWord.intervalDays || 0),
          easeFactor: Number(rawWord.easeFactor || 2.5),
          nextReviewAt: rawWord.nextReviewAt || new Date().toISOString(),
          correctCount: Number(rawWord.correctCount || 0),
          wrongCount: Number(rawWord.wrongCount || 0),
          isDue: true,
          createdAt: rawWord.createdAt || new Date().toISOString(),
        };
        state.words.push(newItem);
        existingIds.add(newItem.id);
        existingKeys.add(key);
        addedWords += 1;
      }

      const saved = await saveVocabState(state);
      return ok(res, {
        decks: saved.state.decks,
        words: saved.state.words,
        addedDecks,
        addedWords,
        persisted: saved.persisted,
        provider: hasBlobStorage() ? 'vercel-blob' : 'memory',
      });
    }
    if (path === '/vocab/words' && req.method === 'GET') {
      const state = await loadVocabState();
      const deckId = url.searchParams.get('deckId') || '';
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();
      let list = state.words;
      if (deckId) list = list.filter((w) => w.deckId === deckId);
      if (search) list = list.filter((w) => `${w.word} ${w.meaningVi}`.toLowerCase().includes(search));
      return ok(res, list);
    }
    if (path === '/vocab/words' && req.method === 'POST') {
      const body = await readJson(req);
      const word = String(body.word || '').trim();
      if (!word) return error(res, 'Vui lòng nhập từ tiếng Anh.', 400);
      const state = await loadVocabState();
      let meaningVi = repairTextEncoding(String(body.meaningVi || '').trim());
      if (!meaningVi) {
        const translated = await geminiGenerate(
          `Translate "${word}" to natural Vietnamese for English learners. Return JSON only: {"translation_vi":"meaning in Vietnamese"}`
        );
        meaningVi = translated.translation_vi || '(Chưa có nghĩa)';
      }
      const deck = state.decks.find((item) => item.id === body.deckId) || state.decks[0];
      const created = {
        id: `word-${Date.now()}`,
        deckId: deck.id,
        deckName: deck.name,
        deckColor: deck.color,
        word,
        phonetic: body.phonetic || '',
        partOfSpeech: body.partOfSpeech || '',
        meaningVi,
        exampleEn: body.exampleEn || '',
        exampleVi: body.exampleVi || '',
        source: body.source || 'manual',
        repetitions: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        nextReviewAt: new Date().toISOString(),
        correctCount: 0,
        wrongCount: 0,
        isDue: true,
        createdAt: new Date().toISOString(),
      };
      state.words.push(created);
      await saveVocabState(state);
      return ok(res, created, 201);
    }
    const vocabCheckMatch = path.match(/^\/vocab\/words\/([^/]+)\/check-meaning$/);
    if (vocabCheckMatch && req.method === 'POST') {
      const body = await readJson(req);
      const state = await loadVocabState();
      const word = state.words.find((item) => item.id === vocabCheckMatch[1]);
      const reference = repairTextEncoding(String(body.referenceMeaning || word?.meaningVi || '').trim());
      const userMeaning = repairTextEncoding(String(body.userMeaning || '').trim());
      const sourceWord = repairTextEncoding(String(body.sourceWord || word?.word || '').trim());
      if (!userMeaning) return error(res, 'Vui lòng nhập nghĩa tiếng Việt.', 400);
      let grading;
      try {
        grading = await geminiGenerate(
          `Grade a Vietnamese meaning for English word "${sourceWord || 'the word'}".\nReference meaning: "${reference}"\nUser meaning: "${userMeaning}"\nReturn JSON only: {"score":0-100,"verdict":"correct|partial|incorrect","semantic_vi_vi":0-100,"semantic_vi_en":0-100,"lexical_overlap":0-100,"engine":"gemini","feedback_vi":"Vietnamese feedback","reference_vietnamese":"${reference.replace(/"/g, "'")}"}`
        );
      } catch (err) {
        grading = {
          score: 0,
          verdict: 'incorrect',
          semantic_vi_vi: 0,
          semantic_vi_en: 0,
          lexical_overlap: 0,
          engine: 'gemini',
          feedback_vi: err.message,
          reference_vietnamese: reference,
        };
      }
      if (word) {
        word.repetitions = grading.verdict === 'correct' ? (word.repetitions || 0) + 1 : 0;
        await saveVocabState(state);
      }
      return ok(res, { grading, word: word || null });
    }
    const vocabDeleteMatch = path.match(/^\/vocab\/words\/([^/]+)$/);
    if (vocabDeleteMatch && req.method === 'DELETE') {
      const state = await loadVocabState();
      const index = state.words.findIndex((item) => item.id === vocabDeleteMatch[1]);
      if (index < 0) return error(res, 'Không tìm thấy từ vựng.', 404);
      const deleted = state.words.splice(index, 1)[0];
      await saveVocabState(state);
      return ok(res, { deletedId: deleted.id });
    }
    const vocabReviewMatch = path.match(/^\/vocab\/words\/([^/]+)\/review$/);
    if (vocabReviewMatch && req.method === 'POST') {
      const state = await loadVocabState();
      const word = state.words.find((item) => item.id === vocabReviewMatch[1]);
      if (!word) return error(res, 'Không tìm thấy từ vựng.', 404);
      const body = await readJson(req);
      const quality = Number(body.quality || 4);
      word.repetitions = quality >= 3 ? (word.repetitions || 0) + 1 : 0;
      if (quality >= 3) word.correctCount = (word.correctCount || 0) + 1;
      else word.wrongCount = (word.wrongCount || 0) + 1;
      word.nextReviewAt = new Date(Date.now() + 86400000).toISOString();
      await saveVocabState(state);
      return ok(res, word);
    }
    if (path === '/vocab/import' && req.method === 'POST') {
      const body = await readJson(req);
      const state = await loadVocabState();
      const deckName = repairTextEncoding(String(body.deckName || 'Buổi học mới').trim());
      const deckId = `deck-${Date.now()}`;
      const lines = String(body.text || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const created = [];
      for (const line of lines) {
        const separator = line.includes('|') ? '|' : line.includes('\t') ? '\t' : line.includes(',') ? ',' : null;
        const [word, ...meaningParts] = separator ? line.split(separator) : [line];
        if (!word?.trim()) continue;
        let meaningVi = repairTextEncoding(meaningParts.join(separator === ',' ? ', ' : ' ').trim());
        if (!meaningVi) {
          try {
            const translated = await geminiGenerate(
              `Translate "${word.trim()}" to natural Vietnamese for English learners. Return JSON only: {"translation_vi":"meaning"}`
            );
            meaningVi = translated.translation_vi || '(Chưa có nghĩa)';
          } catch (_) {
            meaningVi = '(Chưa có nghĩa)';
          }
        }
        const cleanedForType = word
          .trim()
          .replace(/^\s*\d+\s*[.)\-:]\s*/, '')
          .replace(/\/[^/]+\//g, ' ')
          .replace(/\[[^\]]*\]/g, ' ')
          .replace(/\([^)]*\)/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const isPhrase = cleanedForType.split(/\s+/).filter(Boolean).length >= 2;
        const posMatch = word.match(/\((n|v|adj|adv|prep|conj|pron|phr|n\/v|v\/n)\.?/i);
        created.push({
          id: `word-${Date.now()}-${created.length}`,
          deckId,
          deckName,
          deckColor: '#2563eb',
          word: word.trim(),
          phonetic: '',
          partOfSpeech: isPhrase ? 'phrase' : (posMatch ? posMatch[1] : ''),
          meaningVi,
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
      created.forEach((word) => state.words.push(word));
      state.decks.push({
        id: deckId,
        name: deckName,
        description: body.description || '',
        category: body.category || 'Session',
        color: body.color || '#2563eb',
        word_count: created.length,
        due_count: created.length,
        mastered_count: 0,
      });
      const saved = await saveVocabState(state);
      return ok(
        res,
        {
          deck: saved.state.decks.find((deck) => deck.id === deckId),
          createdCount: created.length,
          skippedCount: lines.length - created.length,
          words: created,
          persisted: saved.persisted,
        },
        201
      );
    }
    if (path === '/toeic/overview' && req.method === 'GET') {
      const listeningAttempts = toeicAttempts.filter((a) => a.part <= 4);
      const readingAttempts = toeicAttempts.filter((a) => a.part >= 5);
      const listeningPct = listeningAttempts.length ? listeningAttempts.reduce((sum, a) => sum + a.scorePct, 0) / listeningAttempts.length : 0;
      const readingPct = readingAttempts.length ? readingAttempts.reduce((sum, a) => sum + a.scorePct, 0) / readingAttempts.length : 0;
      const estimatedListening = listeningAttempts.length ? Math.max(5, Math.min(495, Math.round(listeningPct / 100 * 495 / 5) * 5)) : 0;
      const estimatedReading = readingAttempts.length ? Math.max(5, Math.min(495, Math.round(readingPct / 100 * 495 / 5) * 5)) : 0;
      const parts = TOEIC_PART_META.map((meta) => {
        const sets = toeicSets.filter((set) => set.part === meta.part);
        const attempts = toeicAttempts.filter((attempt) => attempt.part === meta.part);
        const avg = attempts.length ? Math.round(attempts.reduce((sum, a) => sum + a.scorePct, 0) / attempts.length) : 0;
        const best = attempts.length ? Math.max(...attempts.map((a) => a.scorePct)) : null;
        return {
          ...meta,
          setCount: sets.length,
          questionCount: sets.reduce((sum, set) => sum + set.questions.length, 0),
          attemptsCount: attempts.length,
          avgScorePct: avg,
          bestScorePct: best,
        };
      });
      return ok(res, { parts, totalSets: toeicSets.length, totalAttempts: toeicAttempts.length, estimatedListening, estimatedReading, estimatedTotal: estimatedListening + estimatedReading });
    }
    const toeicPartMatch = path.match(/^\/toeic\/parts\/([1-7])\/sets$/);
    if (toeicPartMatch && req.method === 'GET') {
      const part = Number(toeicPartMatch[1]);
      const sets = toeicSets
        .filter((set) => set.part === part)
        .map((set) => {
          const attempts = toeicAttempts.filter((attempt) => attempt.setId === set.id);
          return { ...set, attemptsCount: attempts.length, bestScorePct: attempts.length ? Math.max(...attempts.map((a) => a.scorePct)) : null };
        });
      return ok(res, sets);
    }
    const toeicSetMatch = path.match(/^\/toeic\/sets\/([^/]+)$/);
    if (toeicSetMatch && req.method === 'GET') {
      const set = toeicSets.find((item) => item.id === toeicSetMatch[1]);
      return set ? ok(res, set) : error(res, 'Không tìm thấy đề TOEIC này.', 404);
    }
    const toeicSubmitMatch = path.match(/^\/toeic\/sets\/([^/]+)\/submit$/);
    if (toeicSubmitMatch && req.method === 'POST') {
      const set = toeicSets.find((item) => item.id === toeicSubmitMatch[1]);
      if (!set) return error(res, 'Không tìm thấy đề TOEIC.', 404);
      const body = await readJson(req);
      const answers = body.answers || {};
      let correctCount = 0;
      const details = set.questions.map((question) => {
        const userIndex = answers[question.id] === undefined ? -1 : Number(answers[question.id]);
        const isCorrect = userIndex === Number(question.correctIndex);
        if (isCorrect) correctCount += 1;
        return { questionId: question.id, number: question.number, userIndex, correctIndex: question.correctIndex, isCorrect, grammarTag: question.grammarTag || '', explanationVi: question.explanationVi || '' };
      });
      const scorePct = Math.round(correctCount / Math.max(set.questions.length, 1) * 100);
      const attempt = { id: `attempt-${Date.now()}`, setId: set.id, part: set.part, correctCount, totalCount: set.questions.length, scorePct, createdAt: new Date().toISOString() };
      toeicAttempts.push(attempt);
      set.attemptsCount += 1;
      set.bestScorePct = set.bestScorePct === null ? scorePct : Math.max(set.bestScorePct, scorePct);
      return ok(res, { setId: set.id, part: set.part, correctCount, totalCount: set.questions.length, scorePct, details });
    }
    if (path === '/toeic/sets' && req.method === 'POST') {
      const body = await readJson(req);
      if (!body.part || body.part < 1 || body.part > 7 || !body.title || !Array.isArray(body.questions) || body.questions.length === 0) {
        return error(res, 'Thiếu thông tin Part (1-7), tiêu đề hoặc danh sách câu hỏi.', 400);
      }
      const created = {
        id: `toeic-p${body.part}-${Date.now()}`,
        part: Number(body.part),
        title: String(body.title).trim(),
        topic: body.topic || 'Tự tạo',
        difficulty: body.difficulty || '650+',
        sceneSvg: body.sceneSvg || '',
        visualTable: body.visualTable || null,
        audioScript: body.audioScript || [],
        passages: body.passages || [],
        questions: body.questions,
        questionCount: body.questions.length,
        bestScorePct: null,
        attemptsCount: 0,
        createdAt: new Date().toISOString(),
      };
      toeicSets.push(created);
      return ok(res, created, 201);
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
