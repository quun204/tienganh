import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import type { ToeicOverview, ToeicScriptTurn, ToeicSet, ToeicSubmitResult } from '../types';

interface Props {
  onToast: (msg: string) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export const ToeicPage: React.FC<Props> = ({ onToast }) => {
  const [overview, setOverview] = useState<ToeicOverview | null>(null);
  const [activePart, setActivePart] = useState<number>(1);
  const [partSets, setPartSets] = useState<ToeicSet[]>([]);
  const [activeSetId, setActiveSetId] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitResult, setSubmitResult] = useState<ToeicSubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showScript, setShowScript] = useState(false);

  // Audio TTS playback for TOEIC Listening Parts 1-4
  const [playingAudio, setPlayingAudio] = useState(false);
  const [playingTurnIdx, setPlayingTurnIdx] = useState<number>(-1);
  const [audioSpeed, setAudioSpeed] = useState<number>(0.95);
  const playCancelledRef = useRef(false);

  // Custom question creator
  const [showCreate, setShowCreate] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [customOptA, setCustomOptA] = useState('');
  const [customOptB, setCustomOptB] = useState('');
  const [customOptC, setCustomOptC] = useState('');
  const [customOptD, setCustomOptD] = useState('');
  const [customCorrect, setCustomCorrect] = useState(0);
  const [customExplain, setCustomExplain] = useState('');

  const stopSpeech = useCallback(() => {
    playCancelledRef.current = true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingAudio(false);
    setPlayingTurnIdx(-1);
  }, []);

  const loadOverview = async () => {
    try {
      const ov = await api.getToeicOverview();
      setOverview(ov);
    } catch (err: any) {
      onToast(`Lỗi tải tổng quan TOEIC: ${err.message}`);
    }
  };

  const loadPart = async (part: number, keepSetId?: string) => {
    stopSpeech();
    try {
      const sets = await api.getToeicPartSets(part);
      setPartSets(sets);
      if (keepSetId && sets.some((s) => s.id === keepSetId)) {
        setActiveSetId(keepSetId);
      } else if (sets.length > 0) {
        setActiveSetId(sets[0].id);
      } else {
        setActiveSetId('');
      }
      setAnswers({});
      setSubmitResult(null);
      setShowScript(false);
    } catch (err: any) {
      onToast(`Lỗi tải Part ${part}: ${err.message}`);
    }
  };

  useEffect(() => {
    loadOverview();
    loadPart(1);
    return () => stopSpeech();
  }, []);

  const activeSet = partSets.find((s) => s.id === activeSetId) || partSets[0] || null;
  const activePartMeta = overview?.parts.find((p) => p.part === activePart) || null;
  const isListeningPart = activePart <= 4;

  const playScriptTurns = useCallback(
    (turns: ToeicScriptTurn[], startIdx = 0) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || turns.length === 0) {
        onToast('Trình duyệt không hỗ trợ đọc giọng nói.');
        return;
      }
      window.speechSynthesis.cancel();
      playCancelledRef.current = false;
      setPlayingAudio(true);

      const speakNext = (idx: number) => {
        if (playCancelledRef.current || idx >= turns.length) {
          setPlayingAudio(false);
          setPlayingTurnIdx(-1);
          return;
        }
        const turn = turns[idx];
        setPlayingTurnIdx(idx);
        const utter = new SpeechSynthesisUtterance(turn.text);
        utter.lang = 'en-US';
        utter.rate = audioSpeed;
        // Differentiate Man / Woman speaker pitch for Part 3 conversations
        if (/woman/i.test(turn.speaker)) utter.pitch = 1.18;
        else if (/man/i.test(turn.speaker)) utter.pitch = 0.85;
        else utter.pitch = 1.0;

        utter.onend = () => {
          if (playCancelledRef.current) return;
          window.setTimeout(() => speakNext(idx + 1), 450);
        };
        utter.onerror = () => {
          setPlayingAudio(false);
          setPlayingTurnIdx(-1);
        };
        window.speechSynthesis.speak(utter);
      };

      speakNext(startIdx);
    },
    [audioSpeed, onToast]
  );

  // Tap Ctrl alone to replay current TOEIC Listening audio cleanly
  useEffect(() => {
    if (!isListeningPart || !activeSet || !activeSet.audioScript.length) return;
    let ctrlAlone = false;
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'Control' && !e.repeat) ctrlAlone = true;
      else ctrlAlone = false;
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'Control' && ctrlAlone) {
        ctrlAlone = false;
        playScriptTurns(activeSet.audioScript, 0);
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [isListeningPart, activeSet, playScriptTurns]);

  const handleSelectPart = (part: number) => {
    setActivePart(part);
    setShowCreate(false);
    loadPart(part);
  };

  const handleSubmit = async () => {
    if (!activeSet) return;
    setSubmitting(true);
    try {
      const res = await api.submitToeicSet(activeSet.id, answers);
      setSubmitResult(res);
      setShowScript(true);
      await loadOverview();
      // Refresh best score badges
      const updatedSets = await api.getToeicPartSets(activePart);
      setPartSets(updatedSets);
      onToast(`Hoàn thành Part ${activePart}: Đúng ${res.correctCount}/${res.totalCount} (${res.scorePct}%)!`);
    } catch (err: any) {
      onToast(`Lỗi chấm bài TOEIC: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !customPrompt.trim()) return;
    const opts =
      activePart === 2
        ? [customOptA || 'Option A', customOptB || 'Option B', customOptC || 'Option C']
        : [customOptA || 'Option A', customOptB || 'Option B', customOptC || 'Option C', customOptD || 'Option D'];
    try {
      const created = await api.createToeicSet({
        part: activePart,
        title: customTitle.trim(),
        topic: 'Tự tạo',
        difficulty: '650+',
        audioScript:
          activePart <= 4
            ? [
                { speaker: 'Question', text: customPrompt.trim() },
                ...opts.map((o, i) => ({ speaker: `Option ${LETTERS[i]}`, text: `${LETTERS[i]}. ${o}` })),
              ]
            : [],
        questions: [
          {
            id: `custom-${Date.now()}`,
            number: 1,
            prompt: customPrompt.trim(),
            options: opts,
            correctIndex: Math.min(customCorrect, opts.length - 1),
            explanationVi: customExplain.trim() || 'Câu hỏi tự thêm bởi người học.',
          },
        ],
      });
      setCustomTitle('');
      setCustomPrompt('');
      setCustomOptA('');
      setCustomOptB('');
      setCustomOptC('');
      setCustomOptD('');
      setCustomExplain('');
      setShowCreate(false);
      await loadOverview();
      await loadPart(activePart, created.id);
      onToast(`Đã thêm câu mới vào TOEIC Part ${activePart}!`);
    } catch (err: any) {
      onToast(`Lỗi thêm câu hỏi: ${err.message}`);
    }
  };

  // Helper to highlight [131] [132] placeholders nicely inside Part 6 passages
  const renderPassageBody = (body: string) => {
    const parts = body.split(/(\[\d+\])/g);
    return parts.map((chunk, i) => {
      if (/^\[\d+\]$/.test(chunk)) {
        return (
          <span key={i} className="toeic-blank-pill">
            {chunk}
          </span>
        );
      }
      return <React.Fragment key={i}>{chunk}</React.Fragment>;
    });
  };

  // Play single Part 2 question (4 turns: Q + A + B + C)
  const playPart2SingleQuestion = (qIndex: number) => {
    if (!activeSet) return;
    const start = qIndex * 4;
    const slice = activeSet.audioScript.slice(start, start + 4);
    if (slice.length > 0) playScriptTurns(slice, 0);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header + Estimated Score */}
      <div className="page-header">
        <div>
          <h2>Ôn thi TOEIC chuẩn ETS · Luyện riêng từng Part 1 → Part 7</h2>
          <p>
            Chọn từng Part độc lập (Listening P1–P4 · Reading P5–P7). Bôi đen từ/cụm tiếng Anh trong đề để Gemini dịch ngay!
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {overview && (
            <div
              className="card"
              style={{
                padding: '10px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                background: '#eff6ff',
                borderColor: '#93c5fd',
              }}
            >
              <Award size={24} color="#1d4ed8" />
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1d4ed8' }}>Điểm TOEIC ước tính</div>
                <div style={{ fontSize: 20, fontWeight: 800 }}>
                  {overview.estimatedTotal}/990{' '}
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-muted)' }}>
                    (L: {overview.estimatedListening} · R: {overview.estimatedReading})
                  </span>
                </div>
              </div>
            </div>
          )}

          <button type="button" className="btn btn-primary" onClick={() => setShowCreate((v) => !v)}>
            <Plus size={18} /> Thêm câu vào Part {activePart}
          </button>
        </div>
      </div>

      {/* 7 Separate TOEIC Part Selector Cards */}
      <div className="toeic-part-tabs">
        {(overview?.parts || [1, 2, 3, 4, 5, 6, 7].map((p) => ({
          part: p,
          section: p <= 4 ? 'Listening' : 'Reading',
          name: `Part ${p}`,
          shortName: '',
          desc: '',
          setCount: 0,
          questionCount: 0,
          attemptsCount: 0,
          avgScorePct: 0,
          bestScorePct: 0,
        }))).map((p) => {
          const isActive = p.part === activePart;
          return (
            <button
              key={p.part}
              type="button"
              className={`toeic-part-card ${isActive ? 'active' : ''}`}
              onClick={() => handleSelectPart(p.part)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <strong style={{ fontSize: 17, color: isActive ? '#1d4ed8' : 'var(--text)' }}>Part {p.part}</strong>
                <span
                  className="badge"
                  style={{
                    fontSize: 11.5,
                    padding: '2px 7px',
                    background: p.part <= 4 ? '#dbeafe' : '#ccfbf1',
                    color: p.part <= 4 ? '#1d4ed8' : '#0f766e',
                  }}
                >
                  {p.part <= 4 ? 'Nghe' : 'Đọc'}
                </span>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text)', lineHeight: 1.35 }}>
                {p.shortName || `Part ${p.part}`}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-light)', marginTop: 6 }}>
                {p.questionCount} câu · {p.attemptsCount > 0 ? `Tốt nhất ${p.bestScorePct}%` : 'Chưa làm'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Part Header & Set Selector */}
      <div className="card" style={{ background: '#fcfdff', borderColor: '#cbd5e1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {isListeningPart ? <Headphones size={22} color="#2563eb" /> : <BookOpen size={22} color="#0d9488" />}
              <h3 style={{ margin: 0, fontSize: 21 }}>{activePartMeta?.name || `TOEIC Part ${activePart}`}</h3>
              <span className="badge badge-info">{isListeningPart ? 'Listening Section' : 'Reading Section'}</span>
            </div>
            {activePartMeta?.desc && (
              <p style={{ margin: '6px 0 0', fontSize: 15, color: 'var(--text-muted)' }}>{activePartMeta.desc}</p>
            )}
          </div>
        </div>

        {/* Sets within this Part */}
        {partSets.length > 0 && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
            {partSets.map((s) => {
              const selected = activeSet?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`btn btn-sm ${selected ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => {
                    stopSpeech();
                    setActiveSetId(s.id);
                    setAnswers({});
                    setSubmitResult(null);
                    setShowScript(false);
                  }}
                >
                  {s.title}
                  {s.bestScorePct !== null && (
                    <span style={{ opacity: 0.9, fontWeight: 800 }}>· {s.bestScorePct}%</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Custom Question Creator for Current Part */}
      {showCreate && (
        <form className="card" onSubmit={handleCreateCustom} style={{ borderColor: '#93c5fd', background: '#f8fafc' }}>
          <div className="card-header">
            <h3 className="card-title">Thêm câu luyện tập mới vào Part {activePart}</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              className="input"
              placeholder="Tiêu đề đề (VD: Part 5 - Bị động ETS 2026)"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              required
            />
            <textarea
              className="textarea"
              rows={2}
              placeholder="Nội dung câu hỏi tiếng Anh..."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              required
            />
            <div className="grid-2" style={{ gap: 10 }}>
              <input className="input" placeholder="Đáp án A" value={customOptA} onChange={(e) => setCustomOptA(e.target.value)} required />
              <input className="input" placeholder="Đáp án B" value={customOptB} onChange={(e) => setCustomOptB(e.target.value)} required />
              <input className="input" placeholder="Đáp án C" value={customOptC} onChange={(e) => setCustomOptC(e.target.value)} required />
              {activePart !== 2 && (
                <input className="input" placeholder="Đáp án D" value={customOptD} onChange={(e) => setCustomOptD(e.target.value)} required />
              )}
            </div>
            <div className="grid-2" style={{ gap: 10 }}>
              <div>
                <label className="label">Đáp án đúng</label>
                <select className="select" value={customCorrect} onChange={(e) => setCustomCorrect(Number(e.target.value))}>
                  <option value={0}>A</option>
                  <option value={1}>B</option>
                  <option value={2}>C</option>
                  {activePart !== 2 && <option value={3}>D</option>}
                </select>
              </div>
              <div>
                <label className="label">Giải thích tiếng Việt</label>
                <input
                  className="input"
                  placeholder="Giải thích ngữ pháp / từ khóa..."
                  value={customExplain}
                  onChange={(e) => setCustomExplain(e.target.value)}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary">Lưu vào Part {activePart}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Hủy</button>
            </div>
          </div>
        </form>
      )}

      {/* Active Set Workspace */}
      {activeSet && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* LISTENING AUDIO BAR (Parts 1, 2, 3, 4) */}
          {isListeningPart && activeSet.audioScript.length > 0 && (
            <div className="audio-player-box">
              <div className="audio-controls-row">
                <button
                  type="button"
                  className="audio-play-btn"
                  onClick={() => (playingAudio ? stopSpeech() : playScriptTurns(activeSet.audioScript, 0))}
                  title="Phát / Dừng bài nghe TOEIC"
                >
                  {playingAudio ? <Pause size={24} /> : <Play size={24} style={{ marginLeft: 3 }} />}
                </button>

                <button
                  type="button"
                  className="audio-chip"
                  onClick={() => playScriptTurns(activeSet.audioScript, 0)}
                >
                  <RotateCcw size={16} /> Phát lại toàn bài <kbd className="kbd-key">Ctrl</kbd>
                </button>

                <button
                  type="button"
                  className={`audio-chip ${showScript ? 'active' : ''}`}
                  onClick={() => setShowScript((v) => !v)}
                >
                  {showScript ? <EyeOff size={16} /> : <Eye size={16} />}
                  {showScript ? 'Ẩn Script' : 'Xem Script Anh–Việt'}
                </button>

                <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 13.5, color: '#cbd5e1', marginRight: 4 }}>Tốc độ:</span>
                  {[0.8, 0.95, 1.15].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      className={`audio-chip ${audioSpeed === sp ? 'active' : ''}`}
                      onClick={() => setAudioSpeed(sp)}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              {playingAudio && playingTurnIdx >= 0 && (
                <div style={{ marginTop: 12, fontSize: 14, color: '#93c5fd', fontWeight: 600 }}>
                  🔊 Đang phát lượt {playingTurnIdx + 1}/{activeSet.audioScript.length} ({activeSet.audioScript[playingTurnIdx]?.speaker})...
                </div>
              )}
            </div>
          )}

          {/* Layout: 2-Column when there is a Photo (Part 1), Graphic Table (Part 3/4), or Passage (Part 6/7) */}
          <div
            className={
              activeSet.sceneSvg || activeSet.visualTable || activeSet.passages.length > 0 ? 'grid-2' : ''
            }
            style={{ alignItems: 'start', gap: 22 }}
          >
            {/* LEFT STIMULUS COLUMN (Photo / Graphic / Passages / Script) */}
            {(activeSet.sceneSvg || activeSet.visualTable || activeSet.passages.length > 0) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Part 1 Photograph Scene */}
                {activeSet.sceneSvg && (
                  <div className="card" style={{ padding: 16 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 10, color: 'var(--text-muted)' }}>
                      Hình ảnh Part 1 — Quan sát kỹ hành động, đồ vật và vị trí:
                    </div>
                    <div
                      style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)' }}
                      dangerouslySetInnerHTML={{ __html: activeSet.sceneSvg }}
                    />
                  </div>
                )}

                {/* Part 3 / Part 4 Visual Schedule/Directory Table */}
                {activeSet.visualTable && (
                  <div className="card" style={{ background: '#f8fafc' }}>
                    <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 12 }}>
                      📊 {activeSet.visualTable.title}
                    </div>
                    <table className="toeic-table">
                      <thead>
                        <tr>
                          {activeSet.visualTable.headers.map((h, i) => (
                            <th key={i}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeSet.visualTable.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Part 6 / Part 7 Passages (Single or Double Passage) */}
                {activeSet.passages.map((p, idx) => (
                  <div key={idx} className="card">
                    {p.header && (
                      <div style={{ marginBottom: 8 }}>
                        <span className="badge badge-info">{p.header}</span>
                      </div>
                    )}
                    {p.title && <h3 style={{ margin: '0 0 12px', fontSize: 20 }}>{p.title}</h3>}
                    <div style={{ whiteSpace: 'pre-line', fontSize: 16.5, lineHeight: 1.85, color: '#1e293b' }}>
                      {renderPassageBody(p.body)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* RIGHT QUESTIONS COLUMN */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="card-header" style={{ marginBottom: 4 }}>
                <h3 className="card-title">
                  Câu hỏi ({activeSet.questions.length} câu · {activeSet.difficulty})
                </h3>
                {submitResult && (
                  <span
                    className={`badge ${submitResult.scorePct >= 75 ? 'badge-success' : 'badge-warning'}`}
                    style={{ fontSize: 15, padding: '6px 14px' }}
                  >
                    Kết quả: {submitResult.correctCount}/{submitResult.totalCount} ({submitResult.scorePct}%)
                  </span>
                )}
              </div>

              {activeSet.questions.map((q, qIdx) => {
                const detail = submitResult?.details.find((d) => d.questionId === q.id);
                const selectedOpt = answers[q.id];

                return (
                  <div key={q.id} className="card" style={{ background: '#f8fafc', padding: 18 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 10,
                        marginBottom: 12,
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 17, lineHeight: 1.55 }}>
                        <span className="badge badge-info" style={{ marginRight: 8 }}>
                          Câu {q.number}
                        </span>
                        {q.prompt}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        {q.grammarTag && <span className="badge badge-neutral">{q.grammarTag}</span>}
                        {activePart === 2 && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => playPart2SingleQuestion(qIdx)}
                            title="Nghe riêng câu hỏi & 3 đáp án này"
                          >
                            <Volume2 size={15} /> Nghe câu này
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                      {q.options.map((opt, oIdx) => {
                        const isPicked = selectedOpt === oIdx;
                        let optClass = 'toeic-option';
                        if (detail) {
                          if (oIdx === detail.correctIndex) optClass += ' correct';
                          else if (isPicked && !detail.isCorrect) optClass += ' wrong';
                        } else if (isPicked) {
                          optClass += ' selected';
                        }

                        return (
                          <label key={oIdx} className={optClass}>
                            <input
                              type="radio"
                              name={q.id}
                              checked={isPicked}
                              onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                              style={{ marginTop: 4 }}
                            />
                            <span>
                              <strong style={{ marginRight: 6 }}>({LETTERS[oIdx]})</strong>
                              {opt.replace(/^\([A-D]\)\s*/, '')}
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    {detail && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '12px 14px',
                          borderRadius: 10,
                          background: detail.isCorrect ? '#dcfce7' : '#fee2e2',
                          color: detail.isCorrect ? '#14532d' : '#7f1d1d',
                          fontSize: 15,
                          lineHeight: 1.6,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
                          {detail.isCorrect ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                          {detail.isCorrect
                            ? 'Chính xác!'
                            : `Chưa đúng — Đáp án chuẩn là (${LETTERS[detail.correctIndex]})`}
                        </div>
                        <div>{detail.explanationVi}</div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>
                  {submitting ? (
                    <>
                      <Loader2 size={17} className="spin" /> Đang chấm điểm...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} /> Nộp bài & Xem giải thích chi tiết
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setAnswers({});
                    setSubmitResult(null);
                  }}
                >
                  Làm lại đề này
                </button>
              </div>
            </div>
          </div>

          {/* Bilingual Audio Script Reveal for Listening Parts 1–4 */}
          {isListeningPart && showScript && activeSet.audioScript.length > 0 && (
            <div className="card" style={{ background: '#f8fafc' }}>
              <div className="card-header">
                <h3 className="card-title">Script song ngữ Anh – Việt (Bôi đen từ bất kỳ để AI dịch chi tiết)</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activeSet.audioScript.map((turn, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '12px 15px',
                      borderRadius: 10,
                      background: playingTurnIdx === idx ? '#eff6ff' : '#ffffff',
                      border: playingTurnIdx === idx ? '1.5px solid #3b82f6' : '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ color: '#1d4ed8', fontSize: 14.5 }}>{turn.speaker}</strong>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => playScriptTurns([turn], 0)}
                        title="Nghe riêng câu này"
                      >
                        <Volume2 size={15} />
                      </button>
                    </div>
                    <div style={{ fontSize: 16.5, fontWeight: 500, marginTop: 4 }}>{turn.text}</div>
                    {turn.translationVi && (
                      <div style={{ fontSize: 15, color: '#0f766e', marginTop: 4 }}>{turn.translationVi}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
