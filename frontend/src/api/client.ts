import type {
  AiStatusPayload,
  AudioLesson,
  AudioSegment,
  DashboardSummary,
  ListeningSegmentGrading,
  LocalAudioSample,
  MeaningGrading,
  ReadingPassage,
  SpeakingAttempt,
  SpeakingGrading,
  SpeakingPrompt,
  ToeicOverview,
  ToeicSet,
  ToeicSubmitResult,
  VocabDeck,
  VocabWord,
  WritingGrading,
  WritingPrompt,
  WritingSubmission,
} from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    throw new Error(payload?.error || `HTTP ${res.status} (${url})`);
  }
  return payload.data as T;
}

export const api = {
  // Gateway & AI Status
  getDashboardSummary: () => request<DashboardSummary>('/api/dashboard/summary'),
  getAiStatus: () => request<AiStatusPayload>('/api/ai/status'),
  updateAiConfig: (body: {
    whisper_model?: string;
    ollama_url?: string;
    ollama_model?: string;
    use_ollama?: boolean;
  }) =>
    request<AiStatusPayload>('/api/ai/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  warmupAiModels: () =>
    request<{ whisper: string; translator: string; semantic: string; status: AiStatusPayload }>('/api/ai/warmup', {
      method: 'POST',
    }),
  translateText: (text: string, context?: string) =>
    request<{ source_text: string; translation_vi: string; note_vi?: string; word_count?: number; engine: string }>(
      `/api/ai/translate?text=${encodeURIComponent(text)}${context ? `&context=${encodeURIComponent(context)}` : ''}`
    ),
  // TOEIC Service (Parts 1–7)
  getToeicOverview: () => request<ToeicOverview>('/api/toeic/overview'),
  getToeicPartSets: (part: number) => request<ToeicSet[]>(`/api/toeic/parts/${part}/sets`),
  submitToeicSet: (setId: string, answers: Record<string, number>) =>
    request<ToeicSubmitResult>(`/api/toeic/sets/${setId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    }),
  createToeicSet: (body: {
    part: number;
    title: string;
    topic?: string;
    difficulty?: string;
    passages?: ToeicSet['passages'];
    audioScript?: ToeicSet['audioScript'];
    questions: ToeicSet['questions'];
  }) =>
    request<ToeicSet>('/api/toeic/sets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),

  // Listening Service
  getLessons: () => request<AudioLesson[]>('/api/listening/lessons'),
  getLesson: (id: string) => request<AudioLesson>(`/api/listening/lessons/${id}`),
  getLocalAudioSamples: () =>
    request<{ rootAvailable: boolean; samples: LocalAudioSample[] }>('/api/listening/local-samples'),
  uploadLessonAudio: (formData: FormData) =>
    request<AudioLesson>('/api/listening/lessons/upload', {
      method: 'POST',
      body: formData,
    }),
  importLocalAudioSample: (body: {
    relativePath: string;
    title?: string;
    model_size?: string;
    max_segment_seconds?: number;
  }) =>
    request<AudioLesson>('/api/listening/lessons/import-local', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  deleteLesson: (id: string) =>
    request<{ deletedId: string }>(`/api/listening/lessons/${id}`, { method: 'DELETE' }),
  updateSegment: (segmentId: string, body: { transcript?: string; translationVi?: string }) =>
    request<AudioSegment>(`/api/listening/segments/${segmentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  checkListeningSegment: (
    segmentId: string,
    body: {
      mode: 'blanks' | 'full';
      userDictation?: string;
      blanksExpected?: string[] | null;
      blanksUser?: string[] | null;
      userMeaning?: string;
      skipLeadIn?: boolean;
    }
  ) =>
    request<{ grading: ListeningSegmentGrading; segment: AudioSegment }>(
      `/api/listening/segments/${segmentId}/check`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    ),

  // Vocabulary Service
  getDecks: () => request<VocabDeck[]>('/api/vocab/decks'),
  createDeck: (body: { name: string; description?: string; category?: string; color?: string }) =>
    request<VocabDeck>('/api/vocab/decks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  deleteDeck: (id: string) =>
    request<{ deletedId: string }>(`/api/vocab/decks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  syncVocab: (body: { decks: VocabDeck[]; words: VocabWord[] }) =>
    request<{
      decks: VocabDeck[];
      words: VocabWord[];
      addedDecks: number;
      addedWords: number;
      persisted: boolean;
      provider: string;
    }>('/api/vocab/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  getVocabStorageStatus: () =>
    request<{ persistent: boolean; provider: string; deckCount: number; wordCount: number }>(
      '/api/vocab/storage-status'
    ),
  importVocabSession: (body: { deckName: string; description?: string; category?: string; color?: string; text: string }) =>
    request<{
      deck: VocabDeck;
      createdCount: number;
      skippedCount: number;
      words: VocabWord[];
    }>('/api/vocab/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  getWords: (params?: { deckId?: string; search?: string; dueOnly?: boolean }) => {
    const sp = new URLSearchParams();
    if (params?.deckId) sp.set('deckId', params.deckId);
    if (params?.search) sp.set('search', params.search);
    if (params?.dueOnly) sp.set('dueOnly', 'true');
    const q = sp.toString();
    return request<VocabWord[]>(`/api/vocab/words${q ? `?${q}` : ''}`);
  },
  createWord: (body: {
    deckId?: string;
    word: string;
    phonetic?: string;
    partOfSpeech?: string;
    meaningVi?: string;
    exampleEn?: string;
    exampleVi?: string;
    source?: string;
  }) =>
    request<VocabWord>('/api/vocab/words', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  deleteWord: (id: string) => request<{ deletedId: string }>(`/api/vocab/words/${id}`, { method: 'DELETE' }),
  reviewWord: (id: string, quality: number) =>
    request<VocabWord>(`/api/vocab/words/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quality }),
    }),
  checkVocabMeaning: (id: string, userMeaning: string, referenceMeaning?: string, sourceWord?: string) =>
    request<{ grading: MeaningGrading; word: VocabWord }>(`/api/vocab/words/${id}/check-meaning`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userMeaning, referenceMeaning, sourceWord }),
    }),

  // Skills Service — Speaking
  getSpeakingPrompts: () => request<SpeakingPrompt[]>('/api/skills/speaking/prompts'),
  createSpeakingPrompt: (body: {
    title: string;
    category?: string;
    level?: string;
    targetText: string;
    translationVi?: string;
    tipsVi?: string;
  }) =>
    request<SpeakingPrompt>('/api/skills/speaking/prompts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  getSpeakingAttempts: () => request<SpeakingAttempt[]>('/api/skills/speaking/attempts'),
  evaluateSpeaking: (formData: FormData) =>
    request<{ grading: SpeakingGrading; attempt: SpeakingAttempt }>('/api/skills/speaking/evaluate', {
      method: 'POST',
      body: formData,
    }),

  // Skills Service — Reading
  getReadingPassages: () => request<ReadingPassage[]>('/api/skills/reading/passages'),
  createReadingPassage: (body: {
    title: string;
    category?: string;
    level?: string;
    content: string;
    questions?: ReadingPassage['questions'];
  }) =>
    request<ReadingPassage>('/api/skills/reading/passages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  submitReadingAnswers: (passageId: string, answers: Record<string, string | number>) =>
    request<{
      score: number;
      correctCount: number;
      totalQuestions: number;
      details: Array<{
        questionId: string;
        type: 'mcq' | 'short';
        score: number;
        verdict: 'correct' | 'partial' | 'incorrect';
        correctOption?: number;
        referenceAnswer?: string;
        feedbackVi: string;
      }>;
    }>(`/api/skills/reading/passages/${passageId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    }),

  // Skills Service — Writing
  getWritingPrompts: () => request<WritingPrompt[]>('/api/skills/writing/prompts'),
  getWritingSubmissions: () => request<WritingSubmission[]>('/api/skills/writing/submissions'),
  submitWritingEssay: (body: {
    promptId?: string;
    promptTitle?: string;
    promptInstruction?: string;
    essayText: string;
    minWords?: number;
    targetLevel?: string;
  }) =>
    request<{ grading: WritingGrading; submission: WritingSubmission }>('/api/skills/writing/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
};

export function speakEnglish(text: string, rate = 0.95, onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = rate;
  utter.onend = () => onEnd?.();
  window.speechSynthesis.speak(utter);
}
