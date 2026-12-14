import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  CloudUpload,
  Layers,
  Loader2,
  MessageSquareText,
  Plus,
  RotateCw,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
} from 'lucide-react';
import { api, speakEnglish } from '../api/client';
import type { MeaningGrading, VocabDeck, VocabWord } from '../types';

interface Props {
  onToast: (msg: string) => void;
}

type ScopeMode = 'all' | 'sessions';
type StudyMode = 'flashcard' | 'single' | 'phrase' | 'quiz';
type ContentSubFilter = 'all' | 'single' | 'phrase';
type QuizFormat = 'mcq' | 'typing';
type McqDirection = 'en-vi' | 'vi-en';

interface McqOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

const FALLBACK_VI_MEANINGS = [
  'sự cải tiến, đổi mới',
  'lịch trình công tác',
  'bản hợp đồng lao động',
  'thông báo nội bộ',
  'chi phí vận chuyển',
  'khách hàng tiềm năng',
];

const FALLBACK_EN_WORDS = [
  'schedule',
  'contract',
  'invoice',
  'shipment',
  'candidate',
  'deadline',
];

function buildMcqOptions(
  target: VocabWord,
  primaryPool: VocabWord[],
  fallbackPool: VocabWord[],
  direction: McqDirection
): McqOption[] {
  const getLabel = (w: VocabWord) =>
    direction === 'en-vi' ? (w.meaningVi || '').trim() : cleanWordForClassification(w.word) || w.word.trim();

  const correctLabel = getLabel(target) || (direction === 'en-vi' ? '(Chưa có nghĩa)' : target.word);
  const usedNorms = new Set<string>([normalizeMeaning(correctLabel)]);
  const targetIsPhrase = isPhraseWord(target);

  const distractors: McqOption[] = [];

  const tryAddFrom = (candidates: VocabWord[]) => {
    for (const cand of shuffleArray(candidates)) {
      if (distractors.length >= 3) break;
      if (cand.id === target.id) continue;
      const lbl = getLabel(cand);
      const norm = normalizeMeaning(lbl);
      if (!lbl || !norm || usedNorms.has(norm)) continue;
      usedNorms.add(norm);
      distractors.push({ id: cand.id, label: lbl, isCorrect: false });
    }
  };

  // 1. Same type (single/phrase) inside current session/scope
  tryAddFrom(primaryPool.filter((w) => isPhraseWord(w) === targetIsPhrase));
  // 2. Any word inside current session/scope
  if (distractors.length < 3) tryAddFrom(primaryPool);
  // 3. Same type across all words
  if (distractors.length < 3) tryAddFrom(fallbackPool.filter((w) => isPhraseWord(w) === targetIsPhrase));
  // 4. Any word across all words
  if (distractors.length < 3) tryAddFrom(fallbackPool);
  // 5. Generic fallbacks if user has < 4 words total
  const genericList = direction === 'en-vi' ? FALLBACK_VI_MEANINGS : FALLBACK_EN_WORDS;
  for (let i = 0; i < genericList.length && distractors.length < 3; i++) {
    const lbl = genericList[i];
    const norm = normalizeMeaning(lbl);
    if (!usedNorms.has(norm)) {
      usedNorms.add(norm);
      distractors.push({ id: `fallback-${i}`, label: lbl, isCorrect: false });
    }
  }

  return shuffleArray([
    { id: target.id, label: correctLabel, isCorrect: true },
    ...distractors.slice(0, 3),
  ]);
}

const VOCAB_STORAGE_KEY = 'vyhui-vocab-sessions';

function readStoredVocab(): { decks: VocabDeck[]; words: VocabWord[] } {
  if (typeof window === 'undefined') return { decks: [], words: [] };
  try {
    const parsed = JSON.parse(window.localStorage.getItem(VOCAB_STORAGE_KEY) || '{}');
    return {
      decks: Array.isArray(parsed.decks) ? parsed.decks : [],
      words: Array.isArray(parsed.words) ? parsed.words : [],
    };
  } catch (_) {
    return { decks: [], words: [] };
  }
}

function saveStoredVocab(decks: VocabDeck[], words: VocabWord[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify({ decks, words }));
}

function cleanWordForClassification(raw: string): string {
  return (raw || '')
    .replace(/^\s*\d+\s*[.)\-:]\s*/, '')
    .replace(/\/[^/]+\//g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractInlinePos(raw: string): string {
  const match = (raw || '').match(/\(([^)]+)\)/);
  if (!match) return '';
  const inner = match[1].trim();
  if (/^(n|v|adj|adv|prep|conj|pron|det|interj|phr|vp|np|v\.p|n\.p)(\s*[./,&]\s*(n|v|adj|adv|prep|conj|phr)\.?)*\.?$/i.test(inner)) {
    return inner;
  }
  return '';
}

function isPhraseWord(word: VocabWord): boolean {
  const cleaned = cleanWordForClassification(word.word);
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2) return true;
  if (tokens.length === 1) return false;
  return word.partOfSpeech === 'phrase';
}

function getWordBadgeLabel(word: VocabWord): string {
  if (isPhraseWord(word)) return 'Cụm từ';
  const inlinePos = extractInlinePos(word.word);
  if (inlinePos) return inlinePos;
  if (word.partOfSpeech && word.partOfSpeech !== 'phrase') return word.partOfSpeech;
  return 'Từ đơn';
}

type ExactComparison = {
  score: number;
  verdict: 'correct' | 'partial' | 'incorrect';
  matched: string[];
  missing: string[];
};

function normalizeMeaning(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitMeaningAlternatives(text: string) {
  return text
    .split(/[,;\\/|]|\bhoac\b|\bor\b/gi)
    .map((item) => normalizeMeaning(item))
    .filter(Boolean);
}

function levenshtein(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length];
}

function compareExactMeaning(userText: string, referenceText: string): ExactComparison {
  const user = normalizeMeaning(userText);
  const references = splitMeaningAlternatives(referenceText);
  if (!user || references.length === 0) {
    return { score: 0, verdict: 'incorrect', matched: [], missing: references };
  }

  const matched: string[] = [];
  const missing: string[] = [];
  let bestScore = 0;

  for (const reference of references) {
    if (user === reference) {
      matched.push(reference);
      bestScore = 100;
      continue;
    }
    if (reference.includes(user) || user.includes(reference)) {
      matched.push(reference);
      bestScore = Math.max(bestScore, 82);
      continue;
    }
    const distance = levenshtein(user, reference);
    const similarity = reference.length
      ? Math.round((1 - distance / Math.max(user.length, reference.length)) * 100)
      : 0;
    if (similarity >= 70) {
      matched.push(reference);
      bestScore = Math.max(bestScore, similarity);
    } else {
      missing.push(reference);
    }
  }

  if (matched.length === 0) bestScore = 0;
  return {
    score: bestScore,
    verdict: bestScore >= 100 ? 'correct' : bestScore >= 70 ? 'partial' : 'incorrect',
    matched,
    missing: missing.length ? missing : [],
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const VocabularyPage: React.FC<Props> = ({ onToast }) => {
  const [decks, setDecks] = useState<VocabDeck[]>([]);
  const [allWords, setAllWords] = useState<VocabWord[]>([]);

  // Step 1: Scope selection (Tất cả từ vựng vs Từ vựng theo buổi)
  const [scopeMode, setScopeMode] = useState<ScopeMode>('all');
  // Step 2: Selected session when scopeMode === 'sessions'
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  // Step 3: 4 clear study modes (Flashcard | Từ đơn | Cụm từ | Kiểm tra)
  const [studyMode, setStudyMode] = useState<StudyMode>('flashcard');
  const [contentSubFilter, setContentSubFilter] = useState<ContentSubFilter>('all');
  const [search, setSearch] = useState('');

  // Session import form
  const [showImportForm, setShowImportForm] = useState(false);
  const [sessionName, setSessionName] = useState('');
  const [sessionText, setSessionText] = useState('');
  const [importingSession, setImportingSession] = useState(false);
  const [sessionPlaying, setSessionPlaying] = useState(false);
  const sessionRunId = useRef(0);

  // Add single word form
  const [showAddForm, setShowAddForm] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<{ persistent: boolean; provider: string } | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newPhonetic, setNewPhonetic] = useState('');
  const [newPos, setNewPos] = useState('n.');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExample, setNewExample] = useState('');
  const [translating, setTranslating] = useState(false);

  // Flashcard & Quiz state
  const [studyQueue, setStudyQueue] = useState<VocabWord[]>([]);
  const [studyIdx, setStudyIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [autoReadEnabled, setAutoReadEnabled] = useState(true);
  const [quizFormat, setQuizFormat] = useState<QuizFormat>('mcq');
  const [mcqDirection, setMcqDirection] = useState<McqDirection>('en-vi');
  const [mcqSelectedIdx, setMcqSelectedIdx] = useState<number | null>(null);
  const [mcqStats, setMcqStats] = useState({ correct: 0, total: 0, streak: 0 });
  const [autoNextOnCorrect, setAutoNextOnCorrect] = useState(true);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizChecking, setQuizChecking] = useState(false);
  const [quizResult, setQuizResult] = useState<MeaningGrading | null>(null);
  const [exactResult, setExactResult] = useState<ExactComparison | null>(null);
  const [ctrlReplayFlash, setCtrlReplayFlash] = useState(false);

  const studyWorkspaceRef = useRef<HTMLDivElement | null>(null);
  const autoSpeakRunId = useRef(0);
  const autoSpeakTimerRef = useRef<number | null>(null);
  const mcqAutoNextTimerRef = useRef<number | null>(null);
  const ctrlPressedAloneRef = useRef(false);
  const ctrlFlashTimerRef = useRef<number | null>(null);

  const loadData = async (autoPushLocal = true) => {
    try {
      const [cloudDecks, cloudWords, storageInfo] = await Promise.all([
        api.getDecks(),
        api.getWords(),
        api.getVocabStorageStatus().catch(() => null),
      ]);
      if (storageInfo) {
        setCloudStatus({ persistent: storageInfo.persistent, provider: storageInfo.provider });
      }

      const stored = readStoredVocab();
      const cloudWordIds = new Set(cloudWords.map((w) => w.id));
      const cloudDeckNames = new Set(cloudDecks.map((d) => d.name.trim().toLowerCase()));
      const hasLocalOnlyDecks = stored.decks.some(
        (d) => !cloudDecks.some((cd) => cd.id === d.id) && !cloudDeckNames.has(d.name.trim().toLowerCase())
      );
      const hasLocalOnlyWords = stored.words.some((w) => !cloudWordIds.has(w.id));

      // Automatically upload any sessions/words sitting only in this browser's localStorage to Cloud Storage
      if (autoPushLocal && (hasLocalOnlyDecks || hasLocalOnlyWords) && (stored.decks.length > 0 || stored.words.length > 0)) {
        setSyncingCloud(true);
        try {
          const synced = await api.syncVocab({ decks: stored.decks, words: stored.words });
          saveStoredVocab(synced.decks, synced.words);
          setDecks(synced.decks);
          setAllWords(synced.words);
          setCloudStatus({ persistent: synced.persisted, provider: synced.provider });
          if (synced.addedDecks > 0 || synced.addedWords > 0) {
            onToast(
              `Đã tự động đồng bộ ${synced.addedDecks} buổi (${synced.addedWords} từ) lên Cloud! Mọi người vào web đều sẽ thấy.`
            );
          }
          return;
        } catch (syncErr: any) {
          console.warn('Auto cloud sync skipped:', syncErr?.message || syncErr);
        } finally {
          setSyncingCloud(false);
        }
      }

      // Authoritative cloud state (fallback merge only if backend is non-persistent memory)
      if (storageInfo?.persistent) {
        saveStoredVocab(cloudDecks, cloudWords);
        setDecks(cloudDecks);
        setAllWords(cloudWords);
      } else {
        const mergedDecks: VocabDeck[] = [...cloudDecks];
        for (const deck of stored.decks) {
          if (!mergedDecks.some((item) => item.id === deck.id)) mergedDecks.push(deck);
        }
        const mergedWords: VocabWord[] = [...cloudWords];
        for (const word of stored.words) {
          if (!mergedWords.some((item) => item.id === word.id)) mergedWords.push(word);
        }
        setDecks(mergedDecks);
        setAllWords(mergedWords);
      }
    } catch (err: any) {
      const stored = readStoredVocab();
      setDecks(stored.decks);
      setAllWords(stored.words);
      onToast(`Lỗi tải từ vựng: ${err.message}`);
    }
  };

  const handleManualSync = async () => {
    setSyncingCloud(true);
    try {
      const stored = readStoredVocab();
      const mergedDecks = [...decks];
      for (const d of stored.decks) {
        if (!mergedDecks.some((item) => item.id === d.id)) mergedDecks.push(d);
      }
      const mergedWords = [...allWords];
      for (const w of stored.words) {
        if (!mergedWords.some((item) => item.id === w.id)) mergedWords.push(w);
      }
      const synced = await api.syncVocab({ decks: mergedDecks, words: mergedWords });
      saveStoredVocab(synced.decks, synced.words);
      setDecks(synced.decks);
      setAllWords(synced.words);
      setCloudStatus({ persistent: synced.persisted, provider: synced.provider });
      onToast(
        synced.addedWords > 0 || synced.addedDecks > 0
          ? `Đã đồng bộ thêm ${synced.addedDecks} buổi và ${synced.addedWords} từ lên Cloud!`
          : `Cloud đã đồng bộ đầy đủ (${synced.words.length} từ · ${synced.decks.length} bộ)!`
      );
    } catch (err: any) {
      onToast(`Lỗi đồng bộ Cloud: ${err.message}`);
    } finally {
      setSyncingCloud(false);
    }
  };

  const stopAutoSpeak = () => {
    autoSpeakRunId.current += 1;
    if (autoSpeakTimerRef.current !== null) {
      window.clearTimeout(autoSpeakTimerRef.current);
      autoSpeakTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const clearMcqTimer = () => {
    if (mcqAutoNextTimerRef.current !== null) {
      window.clearTimeout(mcqAutoNextTimerRef.current);
      mcqAutoNextTimerRef.current = null;
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      sessionRunId.current += 1;
      stopAutoSpeak();
      clearMcqTimer();
      if (ctrlFlashTimerRef.current !== null) {
        window.clearTimeout(ctrlFlashTimerRef.current);
        ctrlFlashTimerRef.current = null;
      }
    };
  }, []);

  // Compute live counts per deck/session directly from allWords
  const sessionDecks = useMemo(() => {
    const countsByDeck = new Map<string, { total: number; single: number; phrase: number }>();
    for (const w of allWords) {
      const cur = countsByDeck.get(w.deckId) || { total: 0, single: 0, phrase: 0 };
      cur.total += 1;
      if (isPhraseWord(w)) cur.phrase += 1;
      else cur.single += 1;
      countsByDeck.set(w.deckId, cur);
    }

    const enriched = decks.map((deck) => {
      const stats = countsByDeck.get(deck.id) || { total: 0, single: 0, phrase: 0 };
      const isUserSession = deck.category === 'Session' || deck.id !== 'deck-general';
      return { ...deck, liveTotal: stats.total, liveSingle: stats.single, livePhrase: stats.phrase, isUserSession };
    });

    // Prioritize imported sessions (category === 'Session') and decks that actually have words
    const visible = enriched.filter((d) => d.category === 'Session' || d.liveTotal > 0);
    return visible.sort((a, b) => {
      if (a.category === 'Session' && b.category !== 'Session') return -1;
      if (a.category !== 'Session' && b.category === 'Session') return 1;
      return 0;
    });
  }, [decks, allWords]);

  const allWordStats = useMemo(() => {
    let single = 0;
    let phrase = 0;
    for (const w of allWords) {
      if (isPhraseWord(w)) phrase += 1;
      else single += 1;
    }
    return { total: allWords.length, single, phrase };
  }, [allWords]);

  const activeSession = useMemo(
    () => sessionDecks.find((d) => d.id === selectedSessionId) || null,
    [sessionDecks, selectedSessionId]
  );

  // Words inside the currently chosen scope (either ALL words or selected session)
  const scopedWords = useMemo(() => {
    const base =
      scopeMode === 'all'
        ? allWords
        : selectedSessionId
          ? allWords.filter((w) => w.deckId === selectedSessionId)
          : [];

    if (!search.trim()) return base;
    const q = search.trim().toLowerCase();
    return base.filter((w) => `${w.word} ${w.meaningVi} ${w.deckName}`.toLowerCase().includes(q));
  }, [allWords, scopeMode, selectedSessionId, search]);

  const scopedSingleWords = useMemo(() => scopedWords.filter((w) => !isPhraseWord(w)), [scopedWords]);
  const scopedPhraseWords = useMemo(() => scopedWords.filter((w) => isPhraseWord(w)), [scopedWords]);

  // Words used for Flashcard / Quiz respecting optional sub-filter (all / single / phrase)
  const activeInteractiveWords = useMemo(() => {
    if (contentSubFilter === 'single') return scopedSingleWords;
    if (contentSubFilter === 'phrase') return scopedPhraseWords;
    return scopedWords;
  }, [scopedWords, scopedSingleWords, scopedPhraseWords, contentSubFilter]);

  const interactiveWordIdsKey = useMemo(
    () => activeInteractiveWords.map((w) => w.id).join(','),
    [activeInteractiveWords]
  );

  // Keep flashcard / quiz queue synchronized whenever scope, session, or sub-filter changes
  useEffect(() => {
    clearMcqTimer();
    setStudyQueue(shuffleArray(activeInteractiveWords));
    setStudyIdx(0);
    setFlipped(false);
    setMcqSelectedIdx(null);
    setQuizAnswer('');
    setQuizResult(null);
    setExactResult(null);
  }, [scopeMode, selectedSessionId, contentSubFilter, interactiveWordIdsKey]);

  useEffect(() => {
    if (studyMode !== 'quiz') {
      clearMcqTimer();
    }
  }, [studyMode]);

  const currentCard = studyQueue[studyIdx] || studyQueue[0] || null;
  const showStudyArea = scopeMode === 'all' || Boolean(selectedSessionId);

  const handleStopAudio = () => {
    sessionRunId.current += 1;
    stopAutoSpeak();
    setSessionPlaying(false);
  };

  const handlePlayWords = (list: VocabWord[]) => {
    if (!list.length) {
      onToast('Chưa có từ nào trong mục này để nghe.');
      return;
    }
    stopAutoSpeak();
    setSessionPlaying(true);
    const runId = ++sessionRunId.current;
    const shuffled = shuffleArray(list);
    let idx = 0;

    const playNext = () => {
      if (runId !== sessionRunId.current) return;
      if (idx >= shuffled.length) {
        setSessionPlaying(false);
        onToast('Đã nghe xong toàn bộ danh sách!');
        return;
      }
      const item = shuffled[idx++];
      speakEnglish(cleanWordForClassification(item.word) || item.word, 0.88, playNext);
    };
    playNext();
  };

  const getNextCard = () => {
    if (studyQueue.length <= 1) {
      setStudyIdx(0);
      return;
    }
    setStudyIdx((prev) => (prev + 1) % studyQueue.length);
  };

  const advanceFlashcard = () => {
    setFlipped(false);
    getNextCard();
  };

  const advanceQuiz = () => {
    clearMcqTimer();
    getNextCard();
    setMcqSelectedIdx(null);
    setQuizAnswer('');
    setQuizResult(null);
    setExactResult(null);
  };

  const mcqOptions = useMemo<McqOption[]>(() => {
    if (!currentCard || studyMode !== 'quiz' || quizFormat !== 'mcq') return [];
    return buildMcqOptions(currentCard, scopedWords, allWords, mcqDirection);
  }, [currentCard?.id, studyIdx, studyMode, quizFormat, mcqDirection, scopedWords, allWords]);

  const handleSelectMcqOption = (optIdx: number) => {
    if (!currentCard || mcqSelectedIdx !== null) return;
    const chosen = mcqOptions[optIdx];
    if (!chosen) return;
    setMcqSelectedIdx(optIdx);

    const isRight = chosen.isCorrect;
    setMcqStats((prev) => ({
      correct: prev.correct + (isRight ? 1 : 0),
      total: prev.total + 1,
      streak: isRight ? prev.streak + 1 : 0,
    }));

    // Update SRS silently in background
    api.reviewWord(currentCard.id, isRight ? 5 : 1).catch(() => null);

    // If vi-en direction, pronounce the English word right after picking so learner reinforces sound
    if (mcqDirection === 'vi-en') {
      speakEnglish(cleanWordForClassification(currentCard.word) || currentCard.word, 0.9);
    }

    if (isRight && autoNextOnCorrect) {
      clearMcqTimer();
      mcqAutoNextTimerRef.current = window.setTimeout(() => {
        advanceQuiz();
      }, 900);
    }
  };

  // Auto-read every newly displayed word 2 times with a 2-second pause between reads
  useEffect(() => {
    if (!autoReadEnabled || !showStudyArea || sessionPlaying) return;
    if (studyMode !== 'flashcard' && studyMode !== 'quiz') return;
    if (studyMode === 'quiz' && quizFormat === 'mcq' && mcqDirection === 'vi-en') return;
    if (!currentCard) return;

    stopAutoSpeak();
    const runId = autoSpeakRunId.current;
    const spokenText = cleanWordForClassification(currentCard.word) || currentCard.word;

    const startTimer = window.setTimeout(() => {
      if (runId !== autoSpeakRunId.current) return;
      speakEnglish(spokenText, 0.9, () => {
        if (runId !== autoSpeakRunId.current) return;
        autoSpeakTimerRef.current = window.setTimeout(() => {
          if (runId !== autoSpeakRunId.current) return;
          speakEnglish(spokenText, 0.9);
        }, 2000);
      });
    }, 120);

    return () => {
      window.clearTimeout(startTimer);
      if (autoSpeakTimerRef.current !== null) {
        window.clearTimeout(autoSpeakTimerRef.current);
        autoSpeakTimerRef.current = null;
      }
      autoSpeakRunId.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentCard?.id, studyIdx, studyMode, quizFormat, mcqDirection, showStudyArea, autoReadEnabled, sessionPlaying]);

  const replayCurrentCard = () => {
    if (!currentCard) return;
    if (studyMode === 'quiz' && quizFormat === 'mcq' && mcqDirection === 'vi-en' && mcqSelectedIdx === null) {
      return;
    }
    stopAutoSpeak();
    const spokenText = cleanWordForClassification(currentCard.word) || currentCard.word;
    speakEnglish(spokenText, 0.9);
    setCtrlReplayFlash(true);
    if (ctrlFlashTimerRef.current !== null) {
      window.clearTimeout(ctrlFlashTimerRef.current);
    }
    ctrlFlashTimerRef.current = window.setTimeout(() => {
      setCtrlReplayFlash(false);
      ctrlFlashTimerRef.current = null;
    }, 380);
  };

  // Keyboard shortcuts: Ctrl replay pronunciation; Right Arrow (→) next word; 1-4 / A-D select MCQ answer; Enter advance after MCQ answer
  useEffect(() => {
    if (!showStudyArea || (studyMode !== 'flashcard' && studyMode !== 'quiz')) return;
    if (showImportForm || showAddForm || studyQueue.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Tap-Ctrl-alone to replay pronunciation (ignores Ctrl+C / Ctrl+V / Ctrl+A / Ctrl+F combos)
      if (e.key === 'Control') {
        if (!e.repeat && !e.altKey && !e.metaKey && !e.shiftKey) {
          ctrlPressedAloneRef.current = true;
        }
        return;
      }
      ctrlPressedAloneRef.current = false;

      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLInputElement | HTMLTextAreaElement | null;
      const isTextField = Boolean(
        target &&
          (target.tagName === 'TEXTAREA' ||
            (target.tagName === 'INPUT' &&
              !['checkbox', 'radio', 'button', 'submit'].includes((target as HTMLInputElement).type)))
      );

      if (isTextField && target?.placeholder?.toLowerCase().includes('tìm')) {
        return;
      }

      // MCQ quick answer keys: 1-4 or A-D
      if (studyMode === 'quiz' && quizFormat === 'mcq' && !isTextField) {
        const keyLower = e.key.toLowerCase();
        const keyMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        if (keyLower in keyMap && mcqSelectedIdx === null) {
          e.preventDefault();
          handleSelectMcqOption(keyMap[keyLower]);
          return;
        }
        if (e.key === 'Enter' && mcqSelectedIdx !== null) {
          e.preventDefault();
          advanceQuiz();
          return;
        }
      }

      if (e.key !== 'ArrowRight') return;

      if (isTextField && target) {
        const isAtEnd =
          target.selectionStart === null ||
          (target.selectionStart === target.value.length && target.selectionEnd === target.value.length);
        if (studyMode === 'quiz' && quizFormat === 'typing' && !quizResult && target.value.length > 0 && !isAtEnd) {
          return;
        }
      }

      e.preventDefault();
      if (studyMode === 'flashcard') {
        advanceFlashcard();
      } else {
        advanceQuiz();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control' && ctrlPressedAloneRef.current) {
        ctrlPressedAloneRef.current = false;
        const target = e.target as HTMLInputElement | HTMLTextAreaElement | null;
        if (target?.placeholder?.toLowerCase().includes('tìm')) {
          return;
        }
        replayCurrentCard();
      }
    };

    const cancelCtrl = () => {
      ctrlPressedAloneRef.current = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', cancelCtrl);
    window.addEventListener('blur', cancelCtrl);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', cancelCtrl);
      window.removeEventListener('blur', cancelCtrl);
    };
  }, [
    showStudyArea,
    studyMode,
    quizFormat,
    mcqDirection,
    mcqSelectedIdx,
    mcqOptions,
    currentCard?.id,
    showImportForm,
    showAddForm,
    studyQueue.length,
    quizResult,
  ]);

  const handleAutoTranslate = async () => {
    if (!newWord.trim()) return;
    setTranslating(true);
    try {
      const res = await api.translateText(newWord.trim());
      if (res.translation_vi) setNewMeaning(res.translation_vi);
    } catch (err: any) {
      onToast(`Không dịch tự động được: ${err.message}`);
    } finally {
      setTranslating(false);
    }
  };

  const handleCreateWord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim()) return;
    const targetDeckId = (scopeMode === 'sessions' && selectedSessionId) || decks[0]?.id;
    try {
      const created = await api.createWord({
        deckId: targetDeckId,
        word: newWord.trim(),
        phonetic: newPhonetic.trim(),
        partOfSpeech: newPos,
        meaningVi: newMeaning.trim(),
        exampleEn: newExample.trim(),
      });
      const stored = readStoredVocab();
      if (!stored.words.some((word) => word.id === created.id)) {
        saveStoredVocab(stored.decks, [...stored.words, created]);
      }
      setNewWord('');
      setNewPhonetic('');
      setNewMeaning('');
      setNewExample('');
      setShowAddForm(false);
      await loadData();
      onToast('Đã thêm từ vựng mới!');
    } catch (err: any) {
      onToast(`Lỗi thêm từ: ${err.message}`);
    }
  };

  const handleDeleteWord = async (id: string) => {
    try {
      await api.deleteWord(id).catch(() => null);
      const stored = readStoredVocab();
      saveStoredVocab(
        stored.decks,
        stored.words.filter((w) => w.id !== id)
      );
      setAllWords((prev) => prev.filter((w) => w.id !== id));
      onToast('Đã xóa từ vựng.');
    } catch (err: any) {
      onToast(`Lỗi xóa từ: ${err.message}`);
    }
  };

  const handleDeleteSession = async (deckId: string, deckName: string) => {
    if (!window.confirm(`Xóa buổi học "${deckName}" trên Cloud cho tất cả mọi người?`)) return;
    try {
      await api.deleteDeck(deckId).catch(() => null);
      const stored = readStoredVocab();
      saveStoredVocab(
        stored.decks.filter((d) => d.id !== deckId),
        stored.words.filter((w) => w.deckId !== deckId)
      );
      setDecks((prev) => prev.filter((d) => d.id !== deckId));
      setAllWords((prev) => prev.filter((w) => w.deckId !== deckId));
      if (selectedSessionId === deckId) setSelectedSessionId('');
      onToast(`Đã xóa buổi "${deckName}" khỏi Cloud.`);
    } catch (err: any) {
      onToast(`Lỗi xóa buổi học: ${err.message}`);
    }
  };

  const handleImportSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionText.trim()) return;
    setImportingSession(true);
    try {
      const res = await api.importVocabSession({
        deckName: sessionName.trim() || `Buổi ${sessionDecks.length + 1}`,
        description: 'Bộ từ vựng nhập theo buổi học',
        category: 'Session',
        text: sessionText,
      });
      const stored = readStoredVocab();
      const nextDecks = stored.decks.some((deck) => deck.id === res.deck.id)
        ? stored.decks
        : [...stored.decks, res.deck];
      const nextWords = [
        ...stored.words,
        ...res.words.filter((word) => !stored.words.some((storedWord) => storedWord.id === word.id)),
      ];
      saveStoredVocab(nextDecks, nextWords);

      setSessionName('');
      setSessionText('');
      setShowImportForm(false);
      setScopeMode('sessions');
      setSelectedSessionId(res.deck.id);
      await loadData();
      onToast(
        `Đã nhập ${res.createdCount} từ vào "${res.deck.name}"${res.skippedCount ? ` · bỏ qua ${res.skippedCount} dòng` : ''}!`
      );
    } catch (err: any) {
      onToast(`Lỗi nhập buổi học: ${err.message}`);
    } finally {
      setImportingSession(false);
    }
  };

  const handleRateCard = async (quality: number) => {
    if (!currentCard) return;
    try {
      await api.reviewWord(currentCard.id, quality).catch(() => null);
      advanceFlashcard();
    } catch (err: any) {
      onToast(`Lỗi cập nhật SRS: ${err.message}`);
    }
  };

  const handleCheckQuiz = async () => {
    if (!currentCard || !quizAnswer.trim()) return;
    setQuizChecking(true);
    try {
      const exact = compareExactMeaning(quizAnswer.trim(), currentCard.meaningVi);
      setExactResult(exact);
      const res = await api.checkVocabMeaning(
        currentCard.id,
        quizAnswer.trim(),
        currentCard.meaningVi,
        currentCard.word
      );
      setQuizResult(res.grading);
    } catch (err: any) {
      onToast(`Lỗi chấm nghĩa AI: ${err.message}`);
    } finally {
      setQuizChecking(false);
    }
  };

  const renderWordCardsGrid = (list: VocabWord[], emptyMsg: string) => {
    if (list.length === 0) {
      return (
        <div className="card" style={{ textAlign: 'center', padding: 36, background: '#f8fafc' }}>
          <BookOpen size={36} color="#94a3b8" />
          <p style={{ color: 'var(--text-muted)', marginTop: 10 }}>{emptyMsg}</p>
        </div>
      );
    }

    return (
      <div className="grid-3">
        {list.map((w) => {
          const phrase = isPhraseWord(w);
          return (
            <div key={w.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 20 }}>{w.word}</strong>
                    <span className={`badge ${phrase ? 'badge-warning' : 'badge-info'}`} style={{ fontSize: 12 }}>
                      {getWordBadgeLabel(w)}
                    </span>
                  </div>
                  {w.phonetic && (
                    <div className="mono" style={{ fontSize: 14, color: 'var(--text-light)', marginTop: 3 }}>
                      {w.phonetic}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => speakEnglish(cleanWordForClassification(w.word) || w.word)}
                    title="Nghe phát âm"
                  >
                    <Volume2 size={17} color="#2563eb" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteWord(w.id)}
                    title="Xóa từ"
                  >
                    <Trash2 size={16} color="#dc2626" />
                  </button>
                </div>
              </div>

              <div style={{ fontWeight: 700, color: '#0f766e', fontSize: 17 }}>{w.meaningVi}</div>

              {w.exampleEn && (
                <div style={{ fontSize: 14.5, color: 'var(--text-muted)', background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                  <div>"{w.exampleEn}"</div>
                  {w.exampleVi && <div style={{ marginTop: 4, color: 'var(--text-light)' }}>{w.exampleVi}</div>}
                </div>
              )}

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 8,
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  color: 'var(--text-light)',
                }}
              >
                <span>{w.deckName}</span>
                <span>SRS cấp {w.repetitions}</span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2>Kho Từ vựng</h2>
          <p>
            Chọn học <strong>Tất cả từ vựng</strong> hoặc <strong>Từ vựng theo buổi</strong>, rồi chọn chế độ học rõ ràng: Flashcard, Từ đơn, Cụm từ hoặc Kiểm tra.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleManualSync}
            disabled={syncingCloud}
            title="Đồng bộ tất cả buổi học & từ vựng lên Cloud dùng chung cho mọi người"
          >
            {syncingCloud ? (
              <Loader2 size={16} className="spin" />
            ) : cloudStatus?.persistent ? (
              <Cloud size={16} color="#15803d" />
            ) : (
              <CloudUpload size={16} color="#2563eb" />
            )}
            {syncingCloud
              ? ' Đang đồng bộ...'
              : cloudStatus?.persistent
                ? ' Cloud đã đồng bộ'
                : ' Đồng bộ Cloud'}
          </button>
          <button
            type="button"
            className={`btn ${showImportForm ? 'btn-secondary' : 'btn-teal'}`}
            onClick={() => {
              setShowImportForm((v) => !v);
              setShowAddForm(false);
            }}
          >
            <Upload size={16} /> {showImportForm ? 'Đóng nhập buổi học' : 'Nhập buổi học mới'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setShowAddForm((v) => !v);
              setShowImportForm(false);
            }}
          >
            <Plus size={16} /> Thêm 1 từ mới
          </button>
        </div>
      </div>

      {/* Collapsible Bulk Session Import Form */}
      {showImportForm && (
        <form className="card" onSubmit={handleImportSession} style={{ background: '#fcfdff', borderColor: '#93c5fd' }}>
          <div className="card-header">
            <h3 className="card-title">
              <Upload size={19} color="#2563eb" /> Nhập buổi học mới (hàng loạt)
            </h3>
            <span className="badge badge-info">Tự tách Từ đơn & Cụm từ</span>
          </div>
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div>
              <label className="label">Tên buổi học</label>
              <input
                className="input"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder={`VD: Buổi ${sessionDecks.length + 1} - TOEIC HR`}
              />
              <div style={{ marginTop: 10, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                • Mỗi dòng 1 từ hoặc cụm từ:<br />
                <code>negotiate, đàm phán</code> hoặc <code>take care of | chăm sóc</code><br />
                • Nếu để trống phần nghĩa, AI sẽ tự dịch sang tiếng Việt.
              </div>
            </div>
            <div>
              <label className="label">Danh sách từ / cụm từ của buổi này *</label>
              <textarea
                className="textarea"
                rows={6}
                value={sessionText}
                onChange={(e) => setSessionText(e.target.value)}
                placeholder={'candidate, ứng viên\nfill out a form | điền vào biểu mẫu\nreimburse, hoàn trả chi phí'}
                required
              />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button type="submit" className="btn btn-primary" disabled={importingSession || !sessionText.trim()}>
              {importingSession ? <Loader2 size={16} className="spin" /> : <Upload size={16} />}
              {importingSession ? ' Đang lưu buổi học...' : ' Tạo buổi học'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowImportForm(false)}>
              Hủy
            </button>
          </div>
        </form>
      )}

      {/* Collapsible Add Single Word Form */}
      {showAddForm && (
        <form className="card" onSubmit={handleCreateWord} style={{ background: '#fcfdff', borderColor: '#93c5fd' }}>
          <div className="card-header">
            <h3 className="card-title">
              Thêm từ mới {scopeMode === 'sessions' && activeSession ? `vào "${activeSession.name}"` : ''}
            </h3>
          </div>
          <div className="grid-3">
            <div>
              <label className="label">Từ / Cụm từ tiếng Anh *</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder="VD: negotiate hoặc carry out"
                  required
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleAutoTranslate}
                  disabled={translating || !newWord.trim()}
                  title="Dịch tự động bằng AI"
                >
                  {translating ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
                </button>
              </div>
            </div>
            <div>
              <label className="label">Nghĩa tiếng Việt (để trống để AI tự dịch)</label>
              <input
                className="input"
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder="VD: đàm phán, thương lượng"
              />
            </div>
            <div>
              <label className="label">Loại từ & Phiên âm</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select className="select" style={{ width: 105 }} value={newPos} onChange={(e) => setNewPos(e.target.value)}>
                  <option value="n.">n.</option>
                  <option value="v.">v.</option>
                  <option value="adj.">adj.</option>
                  <option value="adv.">adv.</option>
                  <option value="phrase">phrase</option>
                </select>
                <input
                  className="input"
                  value={newPhonetic}
                  onChange={(e) => setNewPhonetic(e.target.value)}
                  placeholder="/nɪˈɡəʊ.ʃi.eɪt/"
                />
              </div>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <label className="label">Câu ví dụ (tùy chọn)</label>
            <input
              className="input"
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder="We need to negotiate better terms with the supplier."
            />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button type="submit" className="btn btn-primary">Lưu từ vựng</button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowAddForm(false)}>Hủy</button>
          </div>
        </form>
      )}

      {/* STEP 1: TWO MAIN SCOPE CARDS — TẤT CẢ TỪ VỰNG vs TỪ VỰNG THEO BUỔI */}
      <div className="vocab-scope-grid">
        <button
          type="button"
          className={`vocab-scope-card ${scopeMode === 'all' ? 'active' : ''}`}
          onClick={() => {
            handleStopAudio();
            setScopeMode('all');
            setSelectedSessionId('');
          }}
        >
          <div className="vocab-scope-icon all">
            <Layers size={28} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ fontSize: 21 }}>Tất cả từ vựng</strong>
              {scopeMode === 'all' && <span className="badge badge-info">Đang chọn</span>}
            </div>
            <p style={{ margin: '6px 0 10px', fontSize: 15, color: 'var(--text-muted)' }}>
              Gộp toàn bộ từ đơn và cụm từ đã có để ôn tập tổng hợp không giới hạn buổi.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-neutral">{allWordStats.total} từ tổng</span>
              <span className="badge badge-info">{allWordStats.single} từ đơn</span>
              <span className="badge badge-warning">{allWordStats.phrase} cụm từ</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          className={`vocab-scope-card ${scopeMode === 'sessions' ? 'active' : ''}`}
          onClick={() => {
            handleStopAudio();
            setScopeMode('sessions');
          }}
        >
          <div className="vocab-scope-icon sessions">
            <CalendarDays size={28} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ fontSize: 21 }}>Từ vựng theo buổi</strong>
              {scopeMode === 'sessions' && <span className="badge badge-info">Đang chọn</span>}
            </div>
            <p style={{ margin: '6px 0 10px', fontSize: 15, color: 'var(--text-muted)' }}>
              Hiển thị danh sách các buổi học bạn đã nhập để chọn đúng buổi cần ôn.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-success">{sessionDecks.length} buổi đã nhập</span>
              {activeSession && scopeMode === 'sessions' && (
                <span className="badge badge-info">Đang mở: {activeSession.name}</span>
              )}
            </div>
          </div>
        </button>
      </div>

      {/* STEP 2 (ONLY WHEN "TỪ VỰNG THEO BUỔI" IS SELECTED): LIST OF USER SESSIONS */}
      {scopeMode === 'sessions' && (
        <div className="card" style={{ background: '#fcfdff' }}>
          <div className="card-header">
            <h3 className="card-title">
              <CalendarDays size={20} color="#0d9488" /> Các buổi học bạn đã nhập ({sessionDecks.length})
            </h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowImportForm(true)}>
              <Plus size={15} /> Nhập thêm buổi mới
            </button>
          </div>

          {sessionDecks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px 16px' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: 16, marginBottom: 14 }}>
                Bạn chưa nhập buổi học nào. Bấm nút bên dưới để dán danh sách từ vựng của buổi đầu tiên!
              </p>
              <button type="button" className="btn btn-primary" onClick={() => setShowImportForm(true)}>
                <Upload size={16} /> Nhập buổi học đầu tiên
              </button>
            </div>
          ) : (
            <div className="vocab-sessions-grid">
              {sessionDecks.map((session) => {
                const isSelected = selectedSessionId === session.id;
                return (
                  <div
                    key={session.id}
                    className={`vocab-session-card ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      handleStopAudio();
                      setSelectedSessionId(session.id);
                      window.setTimeout(() => {
                        studyWorkspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }, 60);
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {isSelected && <CheckCircle2 size={18} color="#2563eb" />}
                        <strong style={{ fontSize: 17 }}>{session.name}</strong>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: 5 }}
                        title="Xóa buổi này"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(session.id, session.name);
                        }}
                      >
                        <Trash2 size={15} color="#dc2626" />
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                      <span className="badge badge-neutral">{session.liveTotal} từ</span>
                      <span className="badge badge-info">{session.liveSingle} từ đơn</span>
                      <span className="badge badge-warning">{session.livePhrase} cụm từ</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* STEP 3: UNIFIED 4-MODE STUDY WORKSPACE (SHOWN FOR BOTH "TẤT CẢ TỪ VỰNG" AND SELECTED SESSION) */}
      {showStudyArea ? (
        <div ref={studyWorkspaceRef} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Active Scope Toolbar */}
          <div className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                  {scopeMode === 'all' ? 'Phạm vi: Tất cả từ vựng' : 'Phạm vi: Buổi học đang chọn'}
                </div>
                <h3 style={{ margin: '4px 0 0', fontSize: 22 }}>
                  {scopeMode === 'all' ? 'Tất cả từ vựng' : activeSession?.name}{' '}
                  <span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-muted)' }}>
                    ({scopedWords.length} từ)
                  </span>
                </h3>
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', minWidth: 230 }}>
                  <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#94a3b8' }} />
                  <input
                    className="input"
                    style={{ paddingLeft: 36, paddingTop: 8, paddingBottom: 8 }}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm nhanh trong bộ này..."
                  />
                </div>

                {sessionPlaying ? (
                  <button type="button" className="btn btn-danger btn-sm" onClick={handleStopAudio}>
                    Dừng nghe
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      handlePlayWords(
                        studyMode === 'single'
                          ? scopedSingleWords
                          : studyMode === 'phrase'
                            ? scopedPhraseWords
                            : activeInteractiveWords
                      )
                    }
                  >
                    <Volume2 size={16} /> Nghe ngẫu nhiên
                  </button>
                )}
              </div>
            </div>

            {/* 4 CLEAR STUDY MODE TILES: FLASHCARD | TỪ ĐƠN | CỤM TỪ | KIỂM TRA */}
            <div className="vocab-mode-grid">
              <button
                type="button"
                className={`vocab-mode-tile ${studyMode === 'flashcard' ? 'active' : ''}`}
                onClick={() => {
                  setStudyMode('flashcard');
                  setStudyQueue(shuffleArray(activeInteractiveWords));
                  setStudyIdx(0);
                  setFlipped(false);
                }}
              >
                <RotateCw size={22} />
                <div>
                  <div className="vocab-mode-title">Học Flashcard</div>
                  <div className="vocab-mode-sub">Lật thẻ SRS · {scopedWords.length} thẻ</div>
                </div>
              </button>

              <button
                type="button"
                className={`vocab-mode-tile ${studyMode === 'single' ? 'active' : ''}`}
                onClick={() => setStudyMode('single')}
              >
                <Type size={22} />
                <div>
                  <div className="vocab-mode-title">Theo Từ đơn</div>
                  <div className="vocab-mode-sub">{scopedSingleWords.length} từ đơn</div>
                </div>
              </button>

              <button
                type="button"
                className={`vocab-mode-tile ${studyMode === 'phrase' ? 'active' : ''}`}
                onClick={() => setStudyMode('phrase')}
              >
                <MessageSquareText size={22} />
                <div>
                  <div className="vocab-mode-title">Theo Cụm từ</div>
                  <div className="vocab-mode-sub">{scopedPhraseWords.length} cụm từ</div>
                </div>
              </button>

              <button
                type="button"
                className={`vocab-mode-tile ${studyMode === 'quiz' ? 'active' : ''}`}
                onClick={() => {
                  clearMcqTimer();
                  setStudyMode('quiz');
                  setStudyQueue(shuffleArray(activeInteractiveWords));
                  setStudyIdx(0);
                  setMcqSelectedIdx(null);
                  setQuizAnswer('');
                  setQuizResult(null);
                  setExactResult(null);
                }}
              >
                <ClipboardCheck size={22} />
                <div>
                  <div className="vocab-mode-title">Kiểm tra</div>
                  <div className="vocab-mode-sub">Trắc nghiệm 4 đáp án & gõ nghĩa</div>
                </div>
              </button>
            </div>
          </div>

          {/* MODE 1: FLASHCARD */}
          {studyMode === 'flashcard' && (
            <div style={{ maxWidth: 720, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Sub-filter inside Flashcard */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div className="tabs">
                  {([
                    ['all', `Tất cả (${scopedWords.length})`],
                    ['single', `Chỉ Từ đơn (${scopedSingleWords.length})`],
                    ['phrase', `Chỉ Cụm từ (${scopedPhraseWords.length})`],
                  ] as Array<[ContentSubFilter, string]>).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`tab-btn ${contentSubFilter === val ? 'active' : ''}`}
                      onClick={() => setContentSubFilter(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${autoReadEnabled ? 'btn-teal' : 'btn-secondary'}`}
                    onClick={() => {
                      setAutoReadEnabled((v) => {
                        if (v) stopAutoSpeak();
                        return !v;
                      });
                    }}
                    title="Tự động đọc 2 lần (cách nhau 2 giây) mỗi khi hiện từ mới"
                  >
                    <Volume2 size={15} /> Tự đọc 2× (2s): {autoReadEnabled ? 'BẬT' : 'TẮT'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setStudyQueue(shuffleArray(activeInteractiveWords));
                      setStudyIdx(0);
                      setFlipped(false);
                    }}
                  >
                    <Shuffle size={15} /> Trộn thẻ
                  </button>
                </div>
              </div>

              {currentCard ? (
                <>
                  <div style={{ textAlign: 'center', fontSize: 14.5, color: 'var(--text-muted)' }}>
                    Thẻ {studyIdx + 1} / {studyQueue.length} · Bấm vào thẻ để lật · Nhấn <strong>Ctrl</strong> nghe lại · Nhấn <strong>→</strong> sang từ tiếp theo
                  </div>

                  <div className="flashcard" onClick={() => setFlipped((f) => !f)}>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                      <span className="badge badge-info">{currentCard.deckName}</span>
                      <span className={`badge ${isPhraseWord(currentCard) ? 'badge-warning' : 'badge-neutral'}`}>
                        {isPhraseWord(currentCard) ? 'Cụm từ' : 'Từ đơn'}
                      </span>
                    </div>
                    <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.02em' }}>{currentCard.word}</div>
                    <div className="mono" style={{ fontSize: 17, color: 'var(--text-light)', marginTop: 6 }}>
                      {!isPhraseWord(currentCard) && currentCard.partOfSpeech === 'phrase' ? '' : currentCard.partOfSpeech}{' '}
                      {currentCard.phonetic}
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${ctrlReplayFlash ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ marginTop: 16 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        replayCurrentCard();
                      }}
                    >
                      <Volume2 size={16} /> Nghe phát âm (Ctrl)
                    </button>

                    {flipped ? (
                      <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)', width: '100%' }}>
                        <div style={{ fontSize: 24, fontWeight: 800, color: '#0d9488' }}>{currentCard.meaningVi}</div>
                        {currentCard.exampleEn && (
                          <p style={{ margin: '10px 0 0', fontSize: 15, color: 'var(--text-muted)' }}>
                            {currentCard.exampleEn}
                            {currentCard.exampleVi && <span style={{ display: 'block', marginTop: 4 }}>{currentCard.exampleVi}</span>}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div style={{ marginTop: 24, fontSize: 14.5, color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <RotateCw size={15} /> Bấm vào thẻ để xem nghĩa tiếng Việt
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                    <button type="button" className="btn btn-danger" onClick={() => handleRateCard(1)}>
                      Quên (1 ngày)
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => handleRateCard(3)}>
                      Khó
                    </button>
                    <button type="button" className="btn btn-primary" onClick={() => handleRateCard(4)}>
                      Nhớ tốt
                    </button>
                    <button type="button" className="btn btn-teal" onClick={() => handleRateCard(5)}>
                      Rất dễ
                    </button>
                  </div>

                  <button type="button" className="btn btn-secondary" onClick={advanceFlashcard}>
                    Từ tiếp theo (→)
                  </button>
                </>
              ) : (
                <div className="card" style={{ textAlign: 'center', padding: 36 }}>
                  <p style={{ color: 'var(--text-muted)' }}>Chưa có từ nào phù hợp để lật Flashcard.</p>
                </div>
              )}
            </div>
          )}

          {/* MODE 2: TỪ ĐƠN */}
          {studyMode === 'single' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card" style={{ padding: '14px 18px', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <strong style={{ fontSize: 16 }}>Danh sách Từ đơn ({scopedSingleWords.length} từ)</strong>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={scopedSingleWords.length === 0}
                    onClick={() => {
                      setContentSubFilter('single');
                      setStudyMode('flashcard');
                    }}
                  >
                    <RotateCw size={15} /> Flashcard Từ đơn
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={scopedSingleWords.length === 0}
                    onClick={() => {
                      setContentSubFilter('single');
                      setStudyMode('quiz');
                    }}
                  >
                    <ClipboardCheck size={15} /> Kiểm tra Từ đơn
                  </button>
                </div>
              </div>
              {renderWordCardsGrid(scopedSingleWords, 'Chưa có Từ đơn nào trong bộ đang chọn.')}
            </div>
          )}

          {/* MODE 3: CỤM TỪ */}
          {studyMode === 'phrase' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card" style={{ padding: '14px 18px', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <strong style={{ fontSize: 16 }}>Danh sách Cụm từ ({scopedPhraseWords.length} cụm)</strong>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={scopedPhraseWords.length === 0}
                    onClick={() => {
                      setContentSubFilter('phrase');
                      setStudyMode('flashcard');
                    }}
                  >
                    <RotateCw size={15} /> Flashcard Cụm từ
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={scopedPhraseWords.length === 0}
                    onClick={() => {
                      setContentSubFilter('phrase');
                      setStudyMode('quiz');
                    }}
                  >
                    <ClipboardCheck size={15} /> Kiểm tra Cụm từ
                  </button>
                </div>
              </div>
              {renderWordCardsGrid(
                scopedPhraseWords,
                'Chưa có Cụm từ nào trong bộ đang chọn (các từ có từ 2 chữ trở lên sẽ tự xếp vào mục Cụm từ).'
              )}
            </div>
          )}

          {/* MODE 4: KIỂM TRA (4-OPTION MULTIPLE CHOICE + TYPING AI QUIZ) */}
          {studyMode === 'quiz' && (
            <div style={{ maxWidth: 780, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Quiz Format Switcher: Trắc nghiệm 4 đáp án | Tự luận gõ nghĩa */}
              <div className="card" style={{ padding: '14px 18px', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div className="tabs">
                  <button
                    type="button"
                    className={`tab-btn ${quizFormat === 'mcq' ? 'active' : ''}`}
                    onClick={() => {
                      clearMcqTimer();
                      setQuizFormat('mcq');
                      setMcqSelectedIdx(null);
                    }}
                  >
                    Trắc nghiệm 4 đáp án
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${quizFormat === 'typing' ? 'active' : ''}`}
                    onClick={() => {
                      clearMcqTimer();
                      setQuizFormat('typing');
                      setQuizResult(null);
                      setExactResult(null);
                    }}
                  >
                    Gõ nghĩa (AI chấm)
                  </button>
                </div>

                {quizFormat === 'mcq' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div className="tabs">
                      <button
                        type="button"
                        className={`tab-btn ${mcqDirection === 'en-vi' ? 'active' : ''}`}
                        onClick={() => {
                          clearMcqTimer();
                          setMcqDirection('en-vi');
                          setMcqSelectedIdx(null);
                        }}
                      >
                        Anh → Việt
                      </button>
                      <button
                        type="button"
                        className={`tab-btn ${mcqDirection === 'vi-en' ? 'active' : ''}`}
                        onClick={() => {
                          clearMcqTimer();
                          setMcqDirection('vi-en');
                          setMcqSelectedIdx(null);
                        }}
                      >
                        Việt → Anh
                      </button>
                    </div>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={autoNextOnCorrect}
                        onChange={(e) => setAutoNextOnCorrect(e.target.checked)}
                      />
                      Đúng tự qua câu
                    </label>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div className="tabs">
                  {([
                    ['all', `Tất cả (${scopedWords.length})`],
                    ['single', `Chỉ Từ đơn (${scopedSingleWords.length})`],
                    ['phrase', `Chỉ Cụm từ (${scopedPhraseWords.length})`],
                  ] as Array<[ContentSubFilter, string]>).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`tab-btn ${contentSubFilter === val ? 'active' : ''}`}
                      onClick={() => {
                        clearMcqTimer();
                        setMcqSelectedIdx(null);
                        setContentSubFilter(val);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${autoReadEnabled ? 'btn-teal' : 'btn-secondary'}`}
                    onClick={() => {
                      setAutoReadEnabled((v) => {
                        if (v) stopAutoSpeak();
                        return !v;
                      });
                    }}
                    title="Tự động đọc 2 lần (cách nhau 2 giây) mỗi khi hiện từ mới"
                  >
                    <Volume2 size={15} /> Tự đọc 2× (2s): {autoReadEnabled ? 'BẬT' : 'TẮT'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      clearMcqTimer();
                      setStudyQueue(shuffleArray(activeInteractiveWords));
                      setStudyIdx(0);
                      setMcqSelectedIdx(null);
                      setQuizAnswer('');
                      setQuizResult(null);
                      setExactResult(null);
                    }}
                  >
                    <Shuffle size={15} /> Trộn câu hỏi
                  </button>
                </div>
              </div>

              {currentCard ? (
                <div className="card">
                  {/* Top Bar: Counter + Score / Streak */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className="badge badge-info">
                        Câu {studyIdx + 1} / {studyQueue.length}
                      </span>
                      <span className={`badge ${isPhraseWord(currentCard) ? 'badge-warning' : 'badge-neutral'}`}>
                        {getWordBadgeLabel(currentCard)}
                      </span>
                      {quizFormat === 'mcq' && mcqStats.total > 0 && (
                        <>
                          <span className="badge badge-success">
                            Đúng {mcqStats.correct}/{mcqStats.total} ({Math.round((mcqStats.correct / mcqStats.total) * 100)}%)
                          </span>
                          {mcqStats.streak >= 2 && (
                            <span className="badge badge-warning">Chuỗi {mcqStats.streak} 🔥</span>
                          )}
                        </>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      {quizFormat === 'mcq' && mcqStats.total > 0 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setMcqStats({ correct: 0, total: 0, streak: 0 })}
                        >
                          Reset điểm
                        </button>
                      )}
                      {(quizFormat === 'typing' || mcqDirection === 'en-vi' || mcqSelectedIdx !== null) && (
                        <button
                          type="button"
                          className={`btn btn-sm ${ctrlReplayFlash ? 'btn-primary' : 'btn-ghost'}`}
                          onClick={replayCurrentCard}
                        >
                          <Volume2 size={17} /> Nghe từ (Ctrl)
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Question Prompt */}
                  <div style={{ textAlign: 'center', padding: '18px 0 22px' }}>
                    {quizFormat === 'mcq' && mcqDirection === 'vi-en' ? (
                      <>
                        <div style={{ fontSize: 13.5, color: 'var(--text-light)', marginBottom: 6 }}>
                          Chọn từ tiếng Anh đúng với nghĩa sau:
                        </div>
                        <div style={{ fontSize: 32, fontWeight: 800, color: '#0f766e' }}>{currentCard.meaningVi}</div>
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: 36, fontWeight: 800 }}>{currentCard.word}</div>
                        <div className="mono" style={{ color: 'var(--text-light)', marginTop: 4 }}>
                          {!isPhraseWord(currentCard) && currentCard.partOfSpeech === 'phrase' ? '' : currentCard.partOfSpeech}{' '}
                          {currentCard.phonetic}
                        </div>
                        {currentCard.exampleEn && (
                          <p style={{ marginTop: 12, fontSize: 15, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                            "{currentCard.exampleEn}"
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* SUB-MODE A: TRẮC NGHIỆM 4 ĐÁP ÁN */}
                  {quizFormat === 'mcq' ? (
                    <div>
                      <div className="vocab-mcq-grid">
                        {mcqOptions.map((opt, idx) => {
                          const letter = ['A', 'B', 'C', 'D'][idx];
                          const isAnswered = mcqSelectedIdx !== null;
                          const isChosen = mcqSelectedIdx === idx;
                          let cls = 'vocab-mcq-option';
                          if (isAnswered) {
                            if (opt.isCorrect) cls += ' correct';
                            else if (isChosen && !opt.isCorrect) cls += ' wrong';
                            else cls += ' muted';
                          }

                          return (
                            <button
                              key={`${currentCard.id}-${opt.id}-${idx}`}
                              type="button"
                              className={cls}
                              disabled={isAnswered}
                              onClick={() => handleSelectMcqOption(idx)}
                            >
                              <span className="vocab-mcq-letter">{letter}</span>
                              <span className="vocab-mcq-label">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {mcqSelectedIdx !== null && (
                        <div
                          className="card"
                          style={{
                            marginTop: 16,
                            padding: '14px 16px',
                            background: mcqOptions[mcqSelectedIdx]?.isCorrect ? '#f0fdf4' : '#fef2f2',
                            borderColor: mcqOptions[mcqSelectedIdx]?.isCorrect ? '#86efac' : '#fca5a5',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 10,
                          }}
                        >
                          <div>
                            <strong
                              style={{
                                fontSize: 16,
                                color: mcqOptions[mcqSelectedIdx]?.isCorrect ? '#15803d' : '#b91c1c',
                              }}
                            >
                              {mcqOptions[mcqSelectedIdx]?.isCorrect
                                ? '✓ Chính xác!'
                                : `✕ Chưa đúng — Đáp án đúng: "${
                                    mcqDirection === 'en-vi'
                                      ? currentCard.meaningVi
                                      : cleanWordForClassification(currentCard.word) || currentCard.word
                                  }"`}
                            </strong>
                            <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 3 }}>
                              {currentCard.word} = {currentCard.meaningVi}
                            </div>
                          </div>
                          <button type="button" className="btn btn-primary btn-sm" onClick={advanceQuiz}>
                            Câu tiếp theo (→)
                          </button>
                        </div>
                      )}

                      <div
                        style={{
                          marginTop: 14,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          fontSize: 13.5,
                          color: 'var(--text-light)',
                        }}
                      >
                        <span>
                          Phím tắt: <strong>1–4</strong> / <strong>A–D</strong> chọn nhanh · <strong>Ctrl</strong> nghe lại · <strong>→</strong> sang câu tiếp
                        </span>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={advanceQuiz}>
                          Bỏ qua / Câu tiếp (→)
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* SUB-MODE B: GÕ NGHĨA (AI CHẤM 2 HÌNH THỨC) */
                    <>
                      <div style={{ marginTop: 10 }}>
                        <label className="label">
                          Nhập nghĩa tiếng Việt (<strong>Enter</strong> để chấm · <strong>Ctrl</strong> nghe lại · <strong>→</strong> hoặc <strong>Enter</strong> lần nữa sang từ tiếp theo)
                        </label>
                        <input
                          className="input"
                          value={quizAnswer}
                          onChange={(e) => setQuizAnswer(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key !== 'Enter' || e.repeat || e.nativeEvent.isComposing) return;
                            e.preventDefault();
                            if (quizChecking) return;
                            if (quizResult) {
                              advanceQuiz();
                            } else {
                              handleCheckQuiz();
                            }
                          }}
                          placeholder={
                            quizResult
                              ? 'Nhấn Enter để sang từ tiếp theo...'
                              : 'Gõ nghĩa tiếng Việt rồi nhấn Enter để chấm...'
                          }
                        />
                      </div>

                      <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-primary" onClick={handleCheckQuiz} disabled={quizChecking}>
                          {quizChecking ? <Loader2 size={16} className="spin" /> : <Check size={16} />} Kiểm tra nghĩa
                        </button>
                        <button type="button" className="btn btn-secondary" onClick={advanceQuiz}>
                          Từ tiếp theo (→)
                        </button>
                      </div>

                      {quizResult && (
                        <div className="grid-2" style={{ gap: 12, marginTop: 18 }}>
                          <div
                            className="card"
                            style={{
                              padding: 16,
                              background:
                                exactResult?.verdict === 'correct'
                                  ? '#f0fdf4'
                                  : exactResult?.verdict === 'partial'
                                    ? '#fffbeb'
                                    : '#fef2f2',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                              <strong>So với nghĩa bạn nhập</strong>
                              <span className="badge badge-info">{exactResult?.score ?? 0}%</span>
                            </div>
                            <div style={{ marginTop: 8, fontSize: 15 }}>
                              Nghĩa đã nhập: <strong>{currentCard.meaningVi}</strong>
                            </div>
                            {exactResult?.matched.length ? (
                              <div style={{ marginTop: 6, color: '#166534', fontSize: 14 }}>
                                Khớp: {exactResult.matched.join(', ')}
                              </div>
                            ) : (
                              <div style={{ marginTop: 6, color: '#b91c1c', fontSize: 14 }}>
                                Chưa khớp nghĩa đã nhập.
                              </div>
                            )}
                          </div>

                          <div
                            className="card"
                            style={{
                              padding: 16,
                              background:
                                quizResult.verdict === 'correct'
                                  ? '#f0fdf4'
                                  : quizResult.verdict === 'partial'
                                    ? '#fffbeb'
                                    : '#fef2f2',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                              <strong>AI đánh giá ngữ nghĩa</strong>
                              <span className="badge badge-info">{quizResult.score}%</span>
                            </div>
                            <div style={{ marginTop: 8, fontSize: 15 }}>{quizResult.feedback_vi}</div>
                            <div style={{ marginTop: 6, fontSize: 14, color: 'var(--text-muted)' }}>
                              Kết luận:{' '}
                              <strong>
                                {quizResult.verdict === 'correct'
                                  ? 'Đúng'
                                  : quizResult.verdict === 'partial'
                                    ? 'Gần đúng'
                                    : 'Chưa đúng'}
                              </strong>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div className="card" style={{ textAlign: 'center', padding: 36 }}>
                  <p style={{ color: 'var(--text-muted)' }}>Chưa có từ nào phù hợp để kiểm tra.</p>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: 34, background: '#f8fafc' }}>
          <CalendarDays size={36} color="#2563eb" />
          <div style={{ fontWeight: 700, fontSize: 18, marginTop: 10 }}>Chọn một buổi học ở phía trên</div>
          <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
            Sau khi chọn buổi, bạn sẽ thấy ngay 4 chế độ học: <strong>Flashcard</strong>, <strong>Từ đơn</strong>,{' '}
            <strong>Cụm từ</strong> và <strong>Kiểm tra</strong>.
          </p>
        </div>
      )}
    </div>
  );
};
