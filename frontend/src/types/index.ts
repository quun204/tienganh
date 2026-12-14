export type PageKey = 'dashboard' | 'listening' | 'toeic' | 'vocab' | 'speaking' | 'reading' | 'writing' | 'games' | 'letters';

export interface ServiceStatusItem {
  key: string;
  name: string;
  label: string;
  url: string;
  port: number;
  status: 'online' | 'degraded' | 'offline';
  latencyMs: number;
  error?: string;
}

export interface AiStatusPayload {
  config: {
    whisper_model: string;
    whisper_device: string;
    translator_model: string;
    semantic_model: string;
    ollama_url: string;
    ollama_model: string;
    use_ollama: boolean;
  };
  whisper: {
    status: string;
    configured_model: string;
    loaded_model: string | null;
    device: string;
    compute_type: string;
    error: string | null;
  };
  translator: {
    status: string;
    model: string;
    device: string;
    error: string | null;
  };
  semantic: {
    status: string;
    model: string;
    device: string;
    error: string | null;
  };
  ocr?: {
    status: string;
    engine: string;
    error: string | null;
  };
  ollama: {
    connected: boolean;
    enabled: boolean;
    url: string;
    configured_model: string;
    model_available: boolean;
    available_models: string[];
  };
}

export interface DashboardSummary {
  listening: {
    lessonCount: number;
    segmentCount: number;
    masteredSegments: number;
    avgScore: number;
  };
  vocab: {
    deckCount: number;
    wordCount: number;
    dueToday: number;
    masteredWords: number;
  };
  skills: {
    speakingAttempts: number;
    avgSpeakingScore?: number;
    readingAttempts: number;
    avgReadingScore?: number;
    writingSubmissions: number;
    avgWritingScore: number;
  };
  toeic?: {
    totalSets: number;
    totalAttempts: number;
    estimatedListening?: number;
    estimatedReading?: number;
    estimatedTotal: number;
  };
  ai: AiStatusPayload | null;
  services: ServiceStatusItem[];
}

export interface BlankSlot {
  index: number;
  answer: string;
  hint: string;
  prefix: string;
  suffix: string;
}

export interface AudioSegment {
  id: string;
  lessonId: string;
  segmentIndex: number;
  startTime: number;
  endTime: number;
  duration: number;
  transcript: string;
  translationVi: string;
  words: Array<{ word: string; start: number; end: number; probability: number }>;
  blanks: {
    easy: BlankSlot[];
    medium: BlankSlot[];
    hard: BlankSlot[];
  };
  bestDictationScore: number;
  bestMeaningScore: number;
  bestOverallScore: number;
  attemptsCount: number;
  mastered: boolean;
}

export interface AudioLesson {
  id: string;
  title: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  duration: number;
  language: string;
  modelUsed: string;
  deviceUsed: string;
  fullTranscript: string;
  segmentCount: number;
  masteredCount: number;
  avgScore: number;
  audioUrl: string;
  createdAt: string;
  segments?: AudioSegment[];
}

export interface LocalAudioSample {
  name: string;
  relativePath: string;
  sizeBytes: number;
  ext: string;
}

export interface WordDiffItem {
  index?: number;
  expected: string;
  actual: string;
  status: 'correct' | 'typo' | 'wrong' | 'missing' | 'extra' | 'skipped';
  similarity: number;
}

export interface DictationGrading {
  mode: 'blanks' | 'full';
  score: number;
  verdict: 'correct' | 'partial' | 'incorrect';
  total_words: number;
  correct_words: number;
  typo_words: number;
  blank_results?: WordDiffItem[];
  word_diffs: WordDiffItem[];
  feedback_vi: string;
}

export interface MeaningGrading {
  score: number;
  verdict: 'correct' | 'partial' | 'incorrect';
  semantic_vi_vi: number;
  semantic_vi_en: number;
  lexical_overlap: number;
  engine: string;
  feedback_vi: string;
  reference_vietnamese: string;
}

export interface ListeningSegmentGrading {
  overall_score: number;
  verdict: 'correct' | 'partial' | 'incorrect';
  dictation: DictationGrading | null;
  meaning: MeaningGrading | null;
  reference_transcript: string;
  reference_vietnamese: string;
}

export interface VocabDeck {
  id: string;
  name: string;
  description: string;
  category: string;
  color: string;
  word_count: number;
  due_count: number;
  mastered_count: number;
}

export interface VocabWord {
  id: string;
  deckId: string;
  deckName: string;
  deckColor: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  source: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: string;
  correctCount: number;
  wrongCount: number;
  isDue: boolean;
}

export interface SpeakingPrompt {
  id: string;
  title: string;
  category: string;
  level: string;
  targetText: string;
  translationVi: string;
  tipsVi: string;
}

export interface SpeakingGrading {
  overall_score: number;
  accuracy_score: number;
  fluency_score: number;
  wpm: number;
  duration_seconds: number;
  verdict: 'correct' | 'partial' | 'incorrect';
  spoken_transcript: string;
  word_diffs: WordDiffItem[];
  missed_words: string[];
  feedback_vi: string;
  engine: string;
}

export interface SpeakingAttempt {
  id: string;
  promptId: string | null;
  targetText: string;
  spokenTranscript: string;
  overallScore: number;
  accuracyScore: number;
  fluencyScore: number;
  wpm: number;
  verdict: string;
  createdAt: string;
}

export interface ReadingQuestion {
  id: string;
  type: 'mcq' | 'short';
  question: string;
  options?: string[];
  correctOption?: number;
  referenceAnswer?: string;
  explanationVi?: string;
}

export interface ReadingPassage {
  id: string;
  title: string;
  category: string;
  level: string;
  content: string;
  questions: ReadingQuestion[];
}

export interface WritingPrompt {
  id: string;
  title: string;
  category: string;
  level: string;
  instruction: string;
  minWords: number;
  sampleOutlineVi: string;
}

export interface WritingGrading {
  overall_score: number;
  estimated_level: string;
  grammar_score: number;
  vocabulary_score: number;
  coherence_score: number;
  task_score: number;
  metrics: {
    word_count: number;
    sentence_count: number;
    avg_sentence_length: number;
    lexical_diversity: number;
    linking_words_used?: string[];
    prompt_relevance?: number;
  };
  corrections: Array<{ original: string; suggestion: string; explanation_vi: string }>;
  summary_vi: string;
  improved_version: string;
  engine: string;
}

export interface WritingSubmission {
  id: string;
  promptTitle: string;
  essayText: string;
  wordCount: number;
  overallScore: number;
  estimatedLevel: string;
  result: WritingGrading;
  createdAt: string;
}

export interface ToeicPartOverview {
  part: number;
  section: 'Listening' | 'Reading';
  name: string;
  shortName: string;
  desc: string;
  setCount: number;
  questionCount: number;
  attemptsCount: number;
  avgScorePct: number;
  bestScorePct: number;
}

export interface ToeicOverview {
  parts: ToeicPartOverview[];
  totalSets: number;
  totalAttempts: number;
  estimatedListening: number;
  estimatedReading: number;
  estimatedTotal: number;
}

export interface ToeicScriptTurn {
  speaker: string;
  text: string;
  translationVi?: string;
}

export interface ToeicPassage {
  header?: string;
  title?: string;
  body: string;
}

export interface ToeicQuestion {
  id: string;
  number: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  grammarTag?: string;
  explanationVi: string;
}

export interface ToeicVisualTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface ToeicSet {
  id: string;
  part: number;
  title: string;
  topic: string;
  difficulty: string;
  sceneSvg?: string;
  visualTable?: ToeicVisualTable | null;
  audioScript: ToeicScriptTurn[];
  passages: ToeicPassage[];
  questions: ToeicQuestion[];
  questionCount: number;
  bestScorePct: number | null;
  attemptsCount: number;
  createdAt: string;
}

export interface ToeicSubmitResult {
  setId: string;
  part: number;
  correctCount: number;
  totalCount: number;
  scorePct: number;
  details: Array<{
    questionId: string;
    number: number;
    userIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    grammarTag: string;
    explanationVi: string;
  }>;
}

