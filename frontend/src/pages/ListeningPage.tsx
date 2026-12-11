import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  Eye,
  EyeOff,
  FileAudio,
  FolderOpen,
  Headphones,
  HelpCircle,
  Loader2,
  Plus,
  SkipForward,
  Sparkles,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { api } from '../api/client';
import { DiffHighlighter } from '../components/DiffHighlighter';
import { SegmentAudioPlayer } from '../components/SegmentAudioPlayer';
import type {
  AudioLesson,
  AudioSegment,
  ListeningSegmentGrading,
  LocalAudioSample,
} from '../types';
import {
  buildProgressiveHint,
  checkFullSentenceLive,
  checkSingleBlankWord,
  detectLeadInTokenIndices,
} from '../utils/wordCheck';

interface Props {
  onToast: (msg: string) => void;
}

type DictationMode = 'blanks' | 'full';
type BlankDifficulty = 'easy' | 'medium' | 'hard';

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const ListeningPage: React.FC<Props> = ({ onToast }) => {
  const [lessons, setLessons] = useState<AudioLesson[]>([]);
  const [activeLesson, setActiveLesson] = useState<AudioLesson | null>(null);
  const [activeSegIdx, setActiveSegIdx] = useState(0);
  const [showUploader, setShowUploader] = useState(false);

  // Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [whisperModel, setWhisperModel] = useState('base');
  const [maxSegSec, setMaxSegSec] = useState(10);
  const [processing, setProcessing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [localSamples, setLocalSamples] = useState<LocalAudioSample[]>([]);
  const [selectedSamplePath, setSelectedSamplePath] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Practice state for active segment
  const [mode, setMode] = useState<DictationMode>('blanks');
  const [difficulty, setDifficulty] = useState<BlankDifficulty>('medium');
  const [liveCheckEnabled, setLiveCheckEnabled] = useState(true);
  const [skipLeadIn, setSkipLeadIn] = useState(true);
  const [blankInputs, setBlankInputs] = useState<string[]>([]);
  const [committedBlanks, setCommittedBlanks] = useState<boolean[]>([]);
  const [focusedSlotIdx, setFocusedSlotIdx] = useState<number | null>(null);
  const [fullDictation, setFullDictation] = useState('');
  const [userMeaning, setUserMeaning] = useState('');
  const [showHints, setShowHints] = useState(true);
  const [showAnswer, setShowAnswer] = useState(false);
  const [checking, setChecking] = useState(false);
  const [grading, setGrading] = useState<ListeningSegmentGrading | null>(null);

  const blankInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const meaningInputRef = useRef<HTMLTextAreaElement | null>(null);

  const loadLessons = async (selectId?: string) => {
    try {
      const list = await api.getLessons();
      setLessons(list);
      if (selectId) {
        const detail = await api.getLesson(selectId);
        setActiveLesson(detail);
        setActiveSegIdx(0);
        setShowUploader(false);
      } else if (!activeLesson && list.length > 0) {
        const detail = await api.getLesson(list[0].id);
        setActiveLesson(detail);
        setActiveSegIdx(0);
      } else if (list.length === 0) {
        setShowUploader(true);
      }
    } catch (err: any) {
      onToast(`Lỗi tải danh sách bài nghe: ${err.message}`);
    }
  };

  useEffect(() => {
    loadLessons();
    api
      .getLocalAudioSamples()
      .then((res) => {
        setLocalSamples(res.samples || []);
        if (res.samples?.length) setSelectedSamplePath(res.samples[0].relativePath);
      })
      .catch(() => {});
  }, []);

  const segments = activeLesson?.segments || [];
  const activeSegment: AudioSegment | null = segments[activeSegIdx] || null;

  const segmentTokens = useMemo(() => {
    if (!activeSegment) return [];
    return activeSegment.transcript.split(/\s+/).filter(Boolean);
  }, [activeSegment]);

  // Identify lead-in / discourse marker tokens in the current segment
  const leadInTokenIndices = useMemo(() => detectLeadInTokenIndices(segmentTokens), [segmentTokens]);

  const leadInWordsDisplay = useMemo(() => {
    return segmentTokens.filter((_, idx) => leadInTokenIndices.has(idx));
  }, [segmentTokens, leadInTokenIndices]);

  // Active blank slots: when skipLeadIn is ON, automatically exclude lead-in blanks (unless ALL blanks are lead-in)
  const activeBlankSlots = useMemo(() => {
    if (!activeSegment) return [];
    const rawSlots = activeSegment.blanks?.[difficulty] || [];
    if (!skipLeadIn) return rawSlots;
    const filtered = rawSlots.filter((slot) => !leadInTokenIndices.has(slot.index));
    return filtered.length > 0 ? filtered : rawSlots;
  }, [activeSegment, difficulty, skipLeadIn, leadInTokenIndices]);

  // Reset user inputs whenever segment, difficulty, or skipLeadIn changes
  useEffect(() => {
    setBlankInputs(activeBlankSlots.map(() => ''));
    setCommittedBlanks(activeBlankSlots.map(() => false));
    setFocusedSlotIdx(activeBlankSlots.length > 0 ? 0 : null);
    setFullDictation('');
    setUserMeaning('');
    setGrading(null);
    setShowAnswer(false);
    blankInputRefs.current = [];
  }, [activeSegment?.id, difficulty, skipLeadIn]);

  // Live per-word checks for Blanks mode
  const liveBlankResults = useMemo(() => {
    return activeBlankSlots.map((slot, idx) =>
      checkSingleBlankWord(blankInputs[idx] || '', slot.answer, Boolean(committedBlanks[idx]))
    );
  }, [activeBlankSlots, blankInputs, committedBlanks]);

  const liveBlankCorrectCount = useMemo(
    () => liveBlankResults.filter((r) => r.status === 'correct').length,
    [liveBlankResults]
  );

  // Live per-word checks for Full Dictation mode
  const liveFullResult = useMemo(() => {
    if (!activeSegment) return null;
    return checkFullSentenceLive(fullDictation, activeSegment.transcript, skipLeadIn);
  }, [fullDictation, activeSegment, skipLeadIn]);

  const focusNextIncompleteBlank = (fromIdx: number, nextValues: string[]) => {
    for (let i = fromIdx + 1; i < activeBlankSlots.length; i++) {
      const check = checkSingleBlankWord(nextValues[i] || '', activeBlankSlots[i].answer, true);
      if (check.status !== 'correct') {
        blankInputRefs.current[i]?.focus();
        return true;
      }
    }
    for (let i = 0; i < fromIdx; i++) {
      const check = checkSingleBlankWord(nextValues[i] || '', activeBlankSlots[i].answer, true);
      if (check.status !== 'correct') {
        blankInputRefs.current[i]?.focus();
        return true;
      }
    }
    return false;
  };

  const handleBlankCompletedCorrectly = (slotIdx: number, nextVals: string[]) => {
    window.requestAnimationFrame(() => {
      const moved = focusNextIncompleteBlank(slotIdx, nextVals);
      if (!moved) {
        onToast('Xuất sắc! Bạn đã điền đúng toàn bộ từ trong đoạn này.');
        if (!userMeaning.trim()) {
          meaningInputRef.current?.focus();
        }
      }
    });
  };

  const handleRevealCurrentBlank = () => {
    if (focusedSlotIdx === null || !activeBlankSlots[focusedSlotIdx]) return;
    const slot = activeBlankSlots[focusedSlotIdx];
    const nextVals = [...blankInputs];
    nextVals[focusedSlotIdx] = slot.answer;
    setBlankInputs(nextVals);
    const nextCommit = [...committedBlanks];
    nextCommit[focusedSlotIdx] = true;
    setCommittedBlanks(nextCommit);
    onToast(`Đã điền đáp án ô #${focusedSlotIdx + 1}: "${slot.answer}"`);
    handleBlankCompletedCorrectly(focusedSlotIdx, nextVals);
  };

  const handleFullDictationChange = (nextRaw: string) => {
    // Collapse accidental double spaces (e.g. if user presses Space right after auto-space)
    const collapsed = nextRaw.replace(/  +/g, ' ');
    const isTypingForward = collapsed.length > fullDictation.length;

    if (liveCheckEnabled && isTypingForward && activeSegment && !collapsed.endsWith(' ')) {
      const live = checkFullSentenceLive(collapsed, activeSegment.transcript, skipLeadIn);
      if (live.lastWordExactMatch && live.nextHintWord) {
        setFullDictation(`${collapsed} `);
        return;
      }
    }
    setFullDictation(collapsed);
  };

  const handleHintNextFullWord = () => {
    if (!liveFullResult?.nextHintWord) return;
    const hint = buildProgressiveHint(liveFullResult.nextHintWord, '');
    onToast(`Gợi ý từ tiếp theo: ${hint}`);
  };

  const handleInsertNextFullWord = () => {
    if (!liveFullResult?.nextHintWord) return;
    const base = fullDictation.trimEnd();
    const updated = base ? `${base} ${liveFullResult.nextHintWord} ` : `${liveFullResult.nextHintWord} `;
    setFullDictation(updated);
  };

  const handleOpenLesson = async (id: string) => {
    try {
      const detail = await api.getLesson(id);
      setActiveLesson(detail);
      setActiveSegIdx(0);
      setShowUploader(false);
    } catch (err: any) {
      onToast(`Không mở được bài nghe: ${err.message}`);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      onToast('Vui lòng chọn file âm thanh (.mp3, .wav, .m4a, .mp4...)');
      return;
    }
    setProcessing(true);
    try {
      const fd = new FormData();
      fd.append('audio', selectedFile);
      if (customTitle.trim()) fd.append('title', customTitle.trim());
      fd.append('model_size', whisperModel);
      fd.append('max_segment_seconds', String(maxSegSec));
      fd.append('language', 'en');
      fd.append('translate_to_vi', 'true');

      const created = await api.uploadLessonAudio(fd);
      onToast(`Gemini đã tách xong ${created.segmentCount} đoạn nghe!`);
      setSelectedFile(null);
      setCustomTitle('');
      await loadLessons(created.id);
    } catch (err: any) {
      onToast(`Lỗi xử lý file: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleImportSample = async () => {
    if (!selectedSamplePath) return;
    setProcessing(true);
    try {
      const created = await api.importLocalAudioSample({
        relativePath: selectedSamplePath,
        model_size: whisperModel,
        max_segment_seconds: maxSegSec,
      });
      onToast(`Gemini đã nghe và tách xong ${created.segmentCount} đoạn!`);
      await loadLessons(created.id);
    } catch (err: any) {
      onToast(`Lỗi xử lý file mẫu: ${err.message}`);
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteLesson = async (id: string) => {
    if (!window.confirm('Xóa bài nghe này cùng toàn bộ các đoạn đã tách?')) return;
    try {
      await api.deleteLesson(id);
      if (activeLesson?.id === id) setActiveLesson(null);
      await loadLessons();
      onToast('Đã xóa bài nghe.');
    } catch (err: any) {
      onToast(`Lỗi xóa: ${err.message}`);
    }
  };

  const handleCheckSegment = async () => {
    if (!activeSegment) return;
    const hasDict =
      mode === 'blanks'
        ? blankInputs.some((v) => v.trim().length > 0)
        : fullDictation.trim().length > 0;
    const hasMeaning = userMeaning.trim().length > 0;

    if (!hasDict && !hasMeaning) {
      onToast('Hãy điền ít nhất một từ hoặc điền nghĩa tiếng Việt trước khi chấm!');
      return;
    }

    setChecking(true);
    try {
      const res = await api.checkListeningSegment(activeSegment.id, {
        mode,
        userDictation: mode === 'full' ? fullDictation : '',
        blanksExpected: mode === 'blanks' ? activeBlankSlots.map((b) => b.answer) : null,
        blanksUser: mode === 'blanks' ? blankInputs : null,
        userMeaning,
        skipLeadIn,
      });
      setGrading(res.grading);

      setActiveLesson((prev) => {
        if (!prev || !prev.segments) return prev;
        return {
          ...prev,
          segments: prev.segments.map((s) => (s.id === res.segment.id ? res.segment : s)),
        };
      });
    } catch (err: any) {
      onToast(`Lỗi chấm Gemini: ${err.message}`);
    } finally {
      setChecking(false);
    }
  };

  const handleSaveWordToVocab = async (rawWord: string) => {
    const clean = rawWord.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
    if (clean.length < 2) return;
    try {
      const saved = await api.createWord({
        word: clean,
        exampleEn: activeSegment?.transcript || '',
        exampleVi: activeSegment?.translationVi || '',
        source: 'listening',
      });
      onToast(`Đã lưu "${saved.word}" (${saved.meaningVi}) vào kho Từ vựng!`);
    } catch (err: any) {
      onToast(`Không lưu được từ: ${err.message}`);
    }
  };

  const renderBlankExercise = () => {
    if (!activeSegment) return null;
    const slotByTokenIdx = new Map<number, { slotIdx: number; slot: (typeof activeBlankSlots)[0] }>();
    activeBlankSlots.forEach((slot, slotIdx) => {
      slotByTokenIdx.set(slot.index, { slotIdx, slot });
    });

    const serverBlankResults = grading?.dictation?.blank_results || [];
    const activeFocusedResult =
      focusedSlotIdx !== null && liveBlankResults[focusedSlotIdx] ? liveBlankResults[focusedSlotIdx] : null;

    return (
      <div>
        {leadInWordsDisplay.length > 0 && (
          <div className="lead-in-banner">
            <SkipForward size={17} color="#7c3aed" />
            <span>
              <strong>Phát hiện {leadInWordsDisplay.length} từ dẫn dắt:</strong>{' '}
              {leadInWordsDisplay.map((w, i) => (
                <span key={i} className="lead-in-tag" style={{ fontSize: 13, marginRight: 5 }}>
                  {w}
                </span>
              ))}
              {skipLeadIn
                ? '→ Đã tự động hiển thị sẵn để bạn tập trung điền từ nội dung chính.'
                : '→ Đang bật luyện cả từ dẫn dắt (đánh dấu khung nét đứt màu tím).'}
            </span>
          </div>
        )}

        <div className="blank-sentence">
          {segmentTokens.map((tok, tIdx) => {
            const isLeadIn = leadInTokenIndices.has(tIdx);
            const entry = slotByTokenIdx.get(tIdx);

            // Non-blank token: highlight lead-in words distinctly so user immediately distinguishes them
            if (!entry) {
              if (isLeadIn) {
                return (
                  <span
                    key={tIdx}
                    className="lead-in-token"
                    title="Từ dẫn dắt (có thể bỏ qua, không bắt buộc điền)"
                  >
                    <span>{tok}</span>
                    <span className="lead-in-tag">dẫn dắt</span>
                  </span>
                );
              }
              return (
                <span key={tIdx} style={{ marginRight: 8 }}>
                  {tok}
                </span>
              );
            }

            const { slotIdx, slot } = entry;
            const val = blankInputs[slotIdx] || '';
            const liveRes = liveBlankResults[slotIdx];
            const serverStatus = serverBlankResults[slotIdx]?.status || '';

            const displayStatus = liveCheckEnabled
              ? liveRes?.status === 'empty'
                ? serverStatus
                : liveRes?.status || ''
              : serverStatus;

            const widthCh = Math.max(slot.answer.length + 3, 8);

            return (
              <span key={tIdx} className="blank-slot-wrap">
                {slot.prefix && <span>{slot.prefix}</span>}
                <input
                  ref={(el) => {
                    blankInputRefs.current[slotIdx] = el;
                  }}
                  type="text"
                  className={`blank-input ${displayStatus} ${isLeadIn ? 'lead-in-blank' : ''}`}
                  style={{ width: `${widthCh}ch` }}
                  value={val}
                  placeholder={showHints ? slot.hint : '.....'}
                  aria-label={`Ô điền từ số ${slotIdx + 1}`}
                  title={isLeadIn ? 'Từ dẫn dắt (có thể bật "Bỏ qua từ dẫn dắt" để skip)' : undefined}
                  onFocus={() => setFocusedSlotIdx(slotIdx)}
                  onBlur={() => {
                    if (val.trim()) {
                      const nextCommit = [...committedBlanks];
                      nextCommit[slotIdx] = true;
                      setCommittedBlanks(nextCommit);
                    }
                  }}
                  onChange={(e) => {
                    const rawVal = e.target.value;

                    // Ignore stray leading Space right after auto-jumping into an empty blank
                    if (val === '' && rawVal.trim() === '') {
                      return;
                    }

                    // If user typed a trailing Space, commit current word & jump if correct
                    if (rawVal.endsWith(' ') && rawVal.trim().length > 0) {
                      const trimmed = rawVal.trim();
                      const nextVals = [...blankInputs];
                      nextVals[slotIdx] = trimmed;
                      setBlankInputs(nextVals);
                      const nextCommit = [...committedBlanks];
                      nextCommit[slotIdx] = true;
                      setCommittedBlanks(nextCommit);
                      const instant = checkSingleBlankWord(trimmed, slot.answer, true);
                      if (instant.status === 'correct') {
                        handleBlankCompletedCorrectly(slotIdx, nextVals);
                      }
                      return;
                    }

                    const nextVals = [...blankInputs];
                    nextVals[slotIdx] = rawVal;
                    setBlankInputs(nextVals);

                    // Instant auto-jump the moment the exact word is completed (no Space/Enter needed!)
                    if (liveCheckEnabled) {
                      const instant = checkSingleBlankWord(rawVal, slot.answer, false);
                      if (instant.status === 'correct') {
                        const nextCommit = [...committedBlanks];
                        nextCommit[slotIdx] = true;
                        setCommittedBlanks(nextCommit);
                        handleBlankCompletedCorrectly(slotIdx, nextVals);
                        return;
                      }
                    }

                    if (committedBlanks[slotIdx]) {
                      const nextCommit = [...committedBlanks];
                      nextCommit[slotIdx] = false;
                      setCommittedBlanks(nextCommit);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const nextCommit = [...committedBlanks];
                      nextCommit[slotIdx] = true;
                      setCommittedBlanks(nextCommit);
                      const instant = checkSingleBlankWord(val, slot.answer, true);
                      if (instant.status === 'correct') {
                        const moved = focusNextIncompleteBlank(slotIdx, blankInputs);
                        if (!moved) handleCheckSegment();
                      }
                    }
                  }}
                />
                {isLeadIn && (
                  <span className="lead-in-tag" title="Từ dẫn dắt">
                    dẫn dắt
                  </span>
                )}
                {liveCheckEnabled && displayStatus === 'correct' && (
                  <span className="blank-mini-badge correct" title="Chính xác!">
                    ✓
                  </span>
                )}
                {liveCheckEnabled && displayStatus === 'typo' && (
                  <span className="blank-mini-badge typo" title={liveRes?.messageVi}>
                    ~
                  </span>
                )}
                {liveCheckEnabled && displayStatus === 'wrong' && (
                  <span className="blank-mini-badge wrong" title={liveRes?.messageVi}>
                    ✕
                  </span>
                )}
                {slot.suffix && <span>{slot.suffix}</span>}
              </span>
            );
          })}
        </div>

        {/* Live Per-Word Feedback Bar */}
        {liveCheckEnabled && (
          <div
            className={`live-feedback-bar ${
              activeFocusedResult && activeFocusedResult.status !== 'empty' && activeFocusedResult.status !== 'typing'
                ? activeFocusedResult.status
                : ''
            }`}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                className={`badge ${
                  liveBlankCorrectCount === activeBlankSlots.length && activeBlankSlots.length > 0
                    ? 'badge-success'
                    : 'badge-info'
                }`}
              >
                Đúng tức thì: {liveBlankCorrectCount} / {activeBlankSlots.length} từ
              </span>
              {focusedSlotIdx !== null && activeFocusedResult && activeFocusedResult.messageVi ? (
                <span style={{ fontWeight: 600 }}>
                  Ô #{focusedSlotIdx + 1}: {activeFocusedResult.messageVi}
                </span>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>
                  Gõ đúng từ sẽ <strong>tự động nhảy sang ô tiếp theo</strong> · Nhấn phím <strong>Ctrl</strong> bất kỳ lúc nào để nghe lại đoạn này.
                </span>
              )}
            </div>

            {focusedSlotIdx !== null && activeBlankSlots[focusedSlotIdx] && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleRevealCurrentBlank}
                title="Điền giúp đáp án của ô đang chọn"
              >
                <HelpCircle size={15} /> Hiện từ ô #{focusedSlotIdx + 1}
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h2>Luyện Nghe · Gemini tự nghe, tách đoạn & chấm từng từ</h2>
          <p>
            Nhấn <strong>Ctrl</strong> để đọc lại nhanh · Nhập đúng 1 từ tự nhảy sang từ tiếp theo · Tự động phân biệt & cho phép bỏ qua từ dẫn dắt.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-primary" onClick={() => setShowUploader((v) => !v)}>
            <Plus size={18} /> {showUploader ? 'Đóng khung tải file' : 'Tải file Audio mới'}
          </button>
        </div>
      </div>

      {/* Upload & Auto-Segment Panel */}
      {showUploader && (
        <div className="card" style={{ borderColor: '#bfdbfe', background: '#fcfdff' }}>
          <div className="card-header">
            <h3 className="card-title">
              <Upload size={20} color="#2563eb" /> Gửi file Audio/Video để Gemini nghe & tách đoạn
            </h3>
            <span className="badge badge-info">Gemini API · Chạy trên cloud</span>
          </div>

          <div className="grid-2">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                className={`dropzone ${dragging ? 'dragging' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    setSelectedFile(file);
                    if (!customTitle) setCustomTitle(file.name.replace(/\.[^.]+$/, ''));
                  }
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,video/mp4,.mp3,.wav,.m4a,.ogg,.webm,.flac"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSelectedFile(file);
                      if (!customTitle) setCustomTitle(file.name.replace(/\.[^.]+$/, ''));
                    }
                  }}
                />
                <FileAudio size={40} color="#2563eb" style={{ marginBottom: 10 }} />
                {selectedFile ? (
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 17, color: '#1d4ed8' }}>{selectedFile.name}</div>
                    <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4 }}>
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Bấm để đổi file khác
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 17 }}>Kéo thả file hoặc bấm để chọn từ máy tính</div>
                    <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4 }}>
                      Hỗ trợ MP3, WAV, M4A, OGG, WEBM, MP4 (tối đa 120MB)
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="label">Tên bài nghe (tùy chọn)</label>
                <input
                  className="input"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="VD: TOEIC Lesson 3 - Onboarding Audio"
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div>
                  <label className="label">Engine nhận diện</label>
                  <input className="input" value="Gemini 2.5 Flash" readOnly />
                </div>
                <div>
                  <label className="label">Độ dài tối đa mỗi đoạn tách</label>
                  <select className="select" value={maxSegSec} onChange={(e) => setMaxSegSec(Number(e.target.value))}>
                    <option value={6}>Ngắn (~6 giây / đoạn)</option>
                    <option value={10}>Vừa (~10 giây / đoạn)</option>
                    <option value={15}>Dài (~15 giây / đoạn)</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                disabled={processing || !selectedFile}
                onClick={handleUploadSubmit}
              >
                {processing ? (
                  <>
                    <Loader2 size={18} className="spin" /> Gemini đang nghe, tách đoạn & dịch nghĩa...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} /> Bắt đầu Nghe & Tách đoạn bằng Gemini
                  </>
                )}
              </button>
            </div>

            <div className="card" style={{ background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, fontWeight: 700, fontSize: 16.5 }}>
                <FolderOpen size={20} color="#0d9488" /> Chọn nhanh Audio sẵn có trong thư mục học của bạn
              </div>
              <p style={{ margin: 0, fontSize: 14.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Hệ thống tự động phát hiện các file <code>.mp3</code> / <code>.wav</code> có sẵn trong thư mục{' '}
                <code>E:\tienganh\GIAI ĐOẠN 1</code> để bạn thử tách đoạn chỉ với 1 bấm.
              </p>

              {localSamples.length > 0 ? (
                <>
                  <div>
                    <label className="label">Chọn bài audio TOEIC có sẵn ({localSamples.length} file)</label>
                    <select
                      className="select"
                      value={selectedSamplePath}
                      onChange={(e) => setSelectedSamplePath(e.target.value)}
                    >
                      {localSamples.map((s) => (
                        <option key={s.relativePath} value={s.relativePath}>
                          {s.relativePath} ({(s.sizeBytes / 1024).toFixed(0)} KB)
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    className="btn btn-teal"
                    disabled={processing || !selectedSamplePath}
                    onClick={handleImportSample}
                  >
                    {processing ? (
                      <>
                        <Loader2 size={18} className="spin" /> Đang xử lý...
                      </>
                    ) : (
                      <>
                        <Headphones size={18} /> Tách đoạn file mẫu này ngay
                      </>
                    )}
                  </button>
                </>
              ) : (
                <div style={{ fontSize: 14.5, color: 'var(--text-light)' }}>
                  Không tìm thấy file audio mẫu cục bộ. Bạn có thể tải trực tiếp file bất kỳ ở khung bên trái.
                </div>
              )}

              <div style={{ marginTop: 'auto', fontSize: 13.5, color: 'var(--text-light)', lineHeight: 1.55 }}>
                <strong>Gemini API:</strong> Tất cả phiên âm, dịch nghĩa và chấm điểm đều được xử lý trên Gemini Cloud.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Saved Lessons Strip */}
      {lessons.length > 0 && (
        <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
          {lessons.map((lesson) => {
            const isActive = activeLesson?.id === lesson.id;
            return (
              <div
                key={lesson.id}
                onClick={() => handleOpenLesson(lesson.id)}
                style={{
                  minWidth: 280,
                  padding: '14px 16px',
                  borderRadius: 12,
                  border: isActive ? '2px solid #2563eb' : '1.5px solid var(--border)',
                  background: isActive ? '#eff6ff' : '#fff',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ overflow: 'hidden' }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 15.5,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {lesson.title}
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    {lesson.segmentCount} đoạn · {formatSec(lesson.duration)} · {lesson.masteredCount}/
                    {lesson.segmentCount} đạt
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  title="Xóa bài nghe"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteLesson(lesson.id);
                  }}
                >
                  <Trash2 size={16} color="#dc2626" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Main 2-Column Segment Practice Studio */}
      {activeLesson && activeSegment ? (
        <div className="listening-studio">
          {/* Left: Segment Timeline */}
          <div className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 16.5 }}>Các đoạn đã tách ({segments.length})</strong>
              <span className="badge badge-neutral mono">{activeLesson.modelUsed}</span>
            </div>

            <div className="segment-list">
              {segments.map((seg, idx) => {
                const isSelected = idx === activeSegIdx;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    className={`segment-item ${isSelected ? 'active' : ''} ${seg.mastered ? 'mastered' : ''}`}
                    onClick={() => setActiveSegIdx(idx)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: 16 }}>Đoạn {seg.segmentIndex}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {seg.attemptsCount > 0 && (
                          <span
                            className={`badge ${
                              seg.bestOverallScore >= 80
                                ? 'badge-success'
                                : seg.bestOverallScore >= 55
                                  ? 'badge-warning'
                                  : 'badge-danger'
                            }`}
                          >
                            {seg.bestOverallScore}%
                          </span>
                        )}
                        {seg.mastered && <CheckCircle2 size={18} color="#16a34a" />}
                      </div>
                    </div>
                    <div className="mono" style={{ fontSize: 13.5, color: 'var(--text-light)', marginTop: 5 }}>
                      {formatSec(seg.startTime)} → {formatSec(seg.endTime)} ({seg.duration.toFixed(1)}s)
                    </div>
                    <div
                      style={{
                        fontSize: 14,
                        color: 'var(--text-muted)',
                        marginTop: 6,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {seg.mastered
                        ? seg.transcript
                        : `${seg.transcript.split(/\s+/).length} từ · Chưa hoàn thành`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Segment Audio Player + Dictation + Meaning + AI Grading */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <SegmentAudioPlayer
              audioUrl={activeLesson.audioUrl}
              startTime={activeSegment.startTime}
              endTime={activeSegment.endTime}
              segmentIndex={activeSegment.segmentIndex}
              totalSegments={segments.length}
              onPrev={() => setActiveSegIdx((i) => Math.max(0, i - 1))}
              onNext={() => setActiveSegIdx((i) => Math.min(segments.length - 1, i + 1))}
            />

            {/* Step 1: Dictation with Instant Per-Word Check & Lead-in Skip */}
            <div className="card">
              <div className="card-header" style={{ flexWrap: 'wrap' }}>
                <h3 className="card-title">Bước 1 · Điền từ theo đoạn nghe</h3>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 14.5,
                      fontWeight: 700,
                      color: liveCheckEnabled ? '#15803d' : 'var(--text-muted)',
                      background: liveCheckEnabled ? '#dcfce7' : 'var(--surface-subtle)',
                      padding: '7px 12px',
                      borderRadius: 9,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={liveCheckEnabled}
                      onChange={(e) => setLiveCheckEnabled(e.target.checked)}
                    />
                    <Zap size={15} /> Chấm từng từ & tự nhảy
                  </label>

                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      fontSize: 14.5,
                      fontWeight: 700,
                      color: skipLeadIn ? '#6d28d9' : 'var(--text-muted)',
                      background: skipLeadIn ? '#f5f3ff' : 'var(--surface-subtle)',
                      border: skipLeadIn ? '1px dashed #a78bfa' : '1px solid transparent',
                      padding: '7px 12px',
                      borderRadius: 9,
                      cursor: 'pointer',
                    }}
                    title="Tự động bỏ qua số thứ tự (1., 2.) và các từ dẫn dắt (First, Finally, Please, Well, However...)"
                  >
                    <input
                      type="checkbox"
                      checked={skipLeadIn}
                      onChange={(e) => setSkipLeadIn(e.target.checked)}
                    />
                    <SkipForward size={15} /> Bỏ qua từ dẫn dắt
                  </label>

                  <div className="tabs">
                    <button
                      type="button"
                      className={`tab-btn ${mode === 'blanks' ? 'active' : ''}`}
                      onClick={() => setMode('blanks')}
                    >
                      Điền chỗ trống
                    </button>
                    <button
                      type="button"
                      className={`tab-btn ${mode === 'full' ? 'active' : ''}`}
                      onClick={() => setMode('full')}
                    >
                      Chép nguyên câu (100%)
                    </button>
                  </div>

                  {mode === 'blanks' && (
                    <select
                      className="select"
                      style={{ width: 'auto', padding: '8px 12px', fontSize: 14.5 }}
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as BlankDifficulty)}
                    >
                      <option value="easy">Dễ (25% chỗ trống)</option>
                      <option value="medium">Vừa (45% chỗ trống)</option>
                      <option value="hard">Khó (75% chỗ trống)</option>
                    </select>
                  )}
                </div>
              </div>

              {mode === 'blanks' ? (
                <div>
                  {renderBlankExercise()}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, flexWrap: 'wrap', gap: 10 }}>
                    <label
                      style={{
                        fontSize: 14.5,
                        color: 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        cursor: 'pointer',
                      }}
                    >
                      <input type="checkbox" checked={showHints} onChange={(e) => setShowHints(e.target.checked)} />
                      Hiện gợi ý chữ cái đầu ({activeBlankSlots.length} ô chính)
                    </label>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setBlankInputs(activeBlankSlots.map(() => ''));
                        setCommittedBlanks(activeBlankSlots.map(() => false));
                      }}
                    >
                      Xóa nhập lại
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  {leadInWordsDisplay.length > 0 && (
                    <div className="lead-in-banner">
                      <SkipForward size={17} color="#7c3aed" />
                      <span>
                        <strong>Từ dẫn dắt trong đoạn này:</strong>{' '}
                        {leadInWordsDisplay.map((w, i) => (
                          <span key={i} className="lead-in-tag" style={{ fontSize: 13, marginRight: 5 }}>
                            {w}
                          </span>
                        ))}
                        {skipLeadIn
                          ? '→ Bạn có thể bỏ qua, bắt đầu chép thẳng từ nội dung chính (AI sẽ không trừ điểm).'
                          : '→ Đang tính cả từ dẫn dắt.'}
                      </span>
                    </div>
                  )}

                  <textarea
                    className="textarea"
                    rows={3}
                    style={{ fontSize: 18 }}
                    value={fullDictation}
                    onChange={(e) => handleFullDictationChange(e.target.value)}
                    placeholder="Nghe đoạn trên (nhấn Ctrl để đọc lại) rồi gõ từng từ tiếng Anh — gõ đúng tự cách sang từ tiếp theo..."
                  />

                  {liveCheckEnabled && liveFullResult && (
                    <div className="live-word-strip">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span
                            className={`badge ${
                              liveFullResult.correctCount === liveFullResult.totalTargetWords &&
                              liveFullResult.totalTargetWords > 0
                                ? 'badge-success'
                                : 'badge-info'
                            }`}
                          >
                            Khớp tức thì: {liveFullResult.correctCount} / {liveFullResult.totalTargetWords} từ
                          </span>
                          {liveFullResult.skippedLeadInCount > 0 && (
                            <span className="badge" style={{ background: '#f5f3ff', color: '#6d28d9' }}>
                              Đã bỏ qua {liveFullResult.skippedLeadInCount} từ dẫn dắt
                            </span>
                          )}
                        </div>

                        {liveFullResult.nextHintWord && (
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={handleHintNextFullWord}>
                              <HelpCircle size={15} /> Gợi ý từ tiếp theo
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={handleInsertNextFullWord}>
                              + Điền từ tiếp theo
                            </button>
                          </div>
                        )}
                      </div>

                      {liveFullResult.items.length > 0 ? (
                        <div className="diff-wrap">
                          {liveFullResult.items.map((item) => {
                            if (item.status === 'skipped') {
                              return (
                                <span
                                  key={item.key}
                                  className="diff-token skipped"
                                  title="Từ dẫn dắt — đã tự động bỏ qua"
                                >
                                  ⏭ {item.expected}
                                </span>
                              );
                            }
                            if (item.status === 'correct') {
                              return (
                                <span key={item.key} className="diff-token correct" title="Chính xác!">
                                  ✓ {item.typed}
                                  {item.isLeadIn && <span className="lead-in-tag">dẫn dắt</span>}
                                </span>
                              );
                            }
                            if (item.status === 'typing') {
                              return (
                                <span key={item.key} className="diff-token pending" title="Đang gõ đúng hướng...">
                                  {item.typed}…
                                </span>
                              );
                            }
                            if (item.status === 'typo') {
                              return (
                                <span
                                  key={item.key}
                                  className="diff-token typo"
                                  title={`Gần đúng (${item.similarity}%) — gợi ý: ${item.hint}`}
                                >
                                  ~ {item.typed} ({item.hint})
                                </span>
                              );
                            }
                            if (item.status === 'wrong') {
                              return (
                                <span key={item.key} className="diff-token wrong" title={`Chưa đúng — gợi ý: ${item.hint}`}>
                                  ✕ {item.typed} ({item.hint})
                                </span>
                              );
                            }
                            return (
                              <span key={item.key} className="diff-token extra" title="Từ thừa so với câu gốc">
                                {item.typed}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ fontSize: 14.5, color: 'var(--text-muted)' }}>
                          Bắt đầu gõ câu tiếng Anh ở trên — mỗi từ bạn nhập đúng sẽ tự chuyển sang từ tiếp theo. Nhấn <strong>Ctrl</strong> bất kỳ lúc nào để đọc lại đoạn này.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Meaning */}
            <div className="card">
              <div className="card-header" style={{ flexWrap: 'wrap' }}>
                <h3 className="card-title">Bước 2 · Điền nghĩa tiếng Việt của đoạn này</h3>
                <span className="badge badge-neutral">Gemini chấm ngữ nghĩa (không cần khớp từng chữ)</span>
              </div>
              <textarea
                ref={meaningInputRef}
                className="textarea"
                rows={3}
                style={{ fontSize: 17 }}
                value={userMeaning}
                onChange={(e) => setUserMeaning(e.target.value)}
                placeholder="Nhập ý nghĩa tiếng Việt bạn hiểu từ đoạn nghe này..."
              />

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 16, alignItems: 'center' }}>
                <button type="button" className="btn btn-primary" disabled={checking} onClick={handleCheckSegment}>
                  {checking ? (
                    <>
                      <Loader2 size={18} className="spin" /> Gemini đang chấm bài & lưu điểm...
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} /> Chấm cả đoạn (Từ + Nghĩa) bằng Gemini
                    </>
                  )}
                </button>

                <button type="button" className="btn btn-secondary" onClick={() => setShowAnswer((v) => !v)}>
                  {showAnswer ? <EyeOff size={17} /> : <Eye size={17} />}
                  {showAnswer ? 'Ẩn đáp án gốc' : 'Xem đáp án & bản dịch'}
                </button>
              </div>
            </div>

            {/* Gemini Grading Result */}
            {grading && (
              <div
                className="card"
                style={{
                  borderColor:
                    grading.verdict === 'correct'
                      ? '#86efac'
                      : grading.verdict === 'partial'
                        ? '#fcd34d'
                        : '#fca5a5',
                  background: '#ffffff',
                }}
              >
                <div className="card-header">
                  <h3 className="card-title">Kết quả chấm từ Gemini</h3>
                  <span
                    className={`badge ${
                      grading.verdict === 'correct'
                        ? 'badge-success'
                        : grading.verdict === 'partial'
                          ? 'badge-warning'
                          : 'badge-danger'
                    }`}
                    style={{ fontSize: 15, padding: '6px 14px' }}
                  >
                    Tổng điểm: {grading.overall_score}% ·{' '}
                    {grading.verdict === 'correct'
                      ? 'ĐẠT CHUẨN'
                      : grading.verdict === 'partial'
                        ? 'GẦN ĐÚNG'
                        : 'CẦN NGHE LẠI'}
                  </span>
                </div>

                <div className="grid-2">
                  <div className="card" style={{ background: '#f8fafc', padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <strong style={{ fontSize: 16 }}>1. Chấm Điền từ (Dictation)</strong>
                      {grading.dictation && (
                        <span
                          className={`badge ${
                            grading.dictation.verdict === 'correct'
                              ? 'badge-success'
                              : grading.dictation.verdict === 'partial'
                                ? 'badge-warning'
                                : 'badge-danger'
                          }`}
                        >
                          {grading.dictation.score}%
                        </span>
                      )}
                    </div>
                    {grading.dictation ? (
                      <>
                        <p style={{ margin: '0 0 12px', fontSize: 15, color: 'var(--text-muted)' }}>
                          {grading.dictation.feedback_vi}
                        </p>
                        <DiffHighlighter diffs={grading.dictation.word_diffs} />
                      </>
                    ) : (
                      <div style={{ fontSize: 15, color: 'var(--text-light)' }}>Bạn chưa nộp phần điền từ.</div>
                    )}
                  </div>

                  <div className="card" style={{ background: '#f8fafc', padding: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <strong style={{ fontSize: 16 }}>2. Chấm Nghĩa tiếng Việt</strong>
                      {grading.meaning && (
                        <span
                          className={`badge ${
                            grading.meaning.verdict === 'correct'
                              ? 'badge-success'
                              : grading.meaning.verdict === 'partial'
                                ? 'badge-warning'
                                : 'badge-danger'
                          }`}
                        >
                          {grading.meaning.score}%
                        </span>
                      )}
                    </div>
                    {grading.meaning ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <p style={{ margin: 0, fontSize: 15, color: 'var(--text-muted)' }}>
                          {grading.meaning.feedback_vi}
                        </p>
                        <div
                          style={{
                            fontSize: 15,
                            padding: 12,
                            borderRadius: 10,
                            background: '#fff',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <div style={{ fontSize: 13, color: 'var(--text-light)', fontWeight: 700 }}>
                            Nghĩa tham khảo (Gemini):
                          </div>
                          <div style={{ marginTop: 4, fontWeight: 600 }}>
                            {grading.meaning.reference_vietnamese || activeSegment.translationVi}
                          </div>
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-light)' }} className="mono">
                          Engine: {grading.meaning.engine} · VI↔VI: {Math.round(grading.meaning.semantic_vi_vi * 100)}%
                          · VI↔EN: {Math.round(grading.meaning.semantic_vi_en * 100)}%
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: 15, color: 'var(--text-light)' }}>Bạn chưa nộp phần điền nghĩa.</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Revealed Transcript with Lead-in distinction & 1-Click Save to Vocabulary */}
            {(showAnswer || grading) && (
              <div className="card" style={{ background: '#f8fafc' }}>
                <div className="card-header" style={{ marginBottom: 10 }}>
                  <h3 className="card-title" style={{ fontSize: 17 }}>
                    <BookmarkPlus size={19} color="#7c3aed" /> Đáp án gốc (Bấm vào bất kỳ từ nào để lưu sang Từ vựng)
                  </h3>
                </div>
                <div style={{ fontSize: 19, lineHeight: 2.1, fontWeight: 500 }}>
                  {segmentTokens.map((w, idx) => {
                    const isLead = leadInTokenIndices.has(idx);
                    return (
                      <span
                        key={idx}
                        className={isLead ? 'lead-in-token clickable-word' : 'clickable-word'}
                        title={
                          isLead
                            ? `Từ dẫn dắt — Bấm để lưu "${w}" vào kho Từ vựng`
                            : `Bấm để lưu "${w}" vào kho Từ vựng`
                        }
                        onClick={() => handleSaveWordToVocab(w)}
                      >
                        {w}
                        {isLead && <span className="lead-in-tag">dẫn dắt</span>}{' '}
                      </span>
                    );
                  })}
                </div>
                {activeSegment.translationVi && (
                  <div
                    style={{
                      marginTop: 12,
                      paddingTop: 12,
                      borderTop: '1px solid var(--border)',
                      fontSize: 16,
                      color: 'var(--text-muted)',
                    }}
                  >
                    <strong>Bản dịch Gemini:</strong> {activeSegment.translationVi}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        !showUploader && (
          <div className="card" style={{ textAlign: 'center', padding: 48 }}>
            <Headphones size={48} color="#94a3b8" />
            <h3 style={{ marginTop: 14, fontSize: 22 }}>Chưa có bài nghe nào</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: 16 }}>
              Hãy bấm "Tải file Audio mới" để gửi file mp3/wav lên và để Gemini tự động nghe & tách đoạn cho bạn!
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setShowUploader(true)}>
              <Upload size={18} /> Tải file ngay
            </button>
          </div>
        )
      )}
    </div>
  );
};
