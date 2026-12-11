import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Loader2,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { api, speakEnglish } from '../api/client';
import type { MeaningGrading, VocabDeck, VocabWord } from '../types';

interface Props {
  onToast: (msg: string) => void;
}

type VocabTab = 'list' | 'flashcard' | 'ai-quiz' | 'sessions';

export const VocabularyPage: React.FC<Props> = ({ onToast }) => {
  const [decks, setDecks] = useState<VocabDeck[]>([]);
  const [words, setWords] = useState<VocabWord[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<VocabTab>('list');
  const [sessionName, setSessionName] = useState('');
  const [sessionText, setSessionText] = useState('');
  const [importingSession, setImportingSession] = useState(false);
  const [sessionPlaying, setSessionPlaying] = useState(false);
  const sessionRunId = useRef(0);

  // Add Word modal state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newPhonetic, setNewPhonetic] = useState('');
  const [newPos, setNewPos] = useState('n.');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExample, setNewExample] = useState('');
  const [translating, setTranslating] = useState(false);

  // Flashcard & Quiz state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizChecking, setQuizChecking] = useState(false);
  const [quizResult, setQuizResult] = useState<MeaningGrading | null>(null);

  const loadData = async () => {
    try {
      const [d, w] = await Promise.all([
        api.getDecks(),
        api.getWords({ deckId: selectedDeckId || undefined, search: search || undefined }),
      ]);
      setDecks(d);
      setWords(w);
    } catch (err: any) {
      onToast(`Lỗi tải từ vựng: ${err.message}`);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDeckId, search]);

  const currentWord = words[cardIdx] || words[0] || null;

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
    try {
      await api.createWord({
        deckId: selectedDeckId || decks[0]?.id,
        word: newWord.trim(),
        phonetic: newPhonetic.trim(),
        partOfSpeech: newPos,
        meaningVi: newMeaning.trim(),
        exampleEn: newExample.trim(),
      });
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
      await api.deleteWord(id);
      await loadData();
      onToast('Đã xóa từ vựng.');
    } catch (err: any) {
      onToast(`Lỗi xóa từ: ${err.message}`);
    }
  };

  const handleImportSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionText.trim()) return;
    setImportingSession(true);
    try {
      const res = await api.importVocabSession({
        deckName: sessionName.trim() || `Buổi ${decks.length + 1}`,
        description: 'Bộ từ vựng nhập theo buổi học',
        category: 'Session',
        text: sessionText,
      });
      setSessionName('');
      setSessionText('');
      setSelectedDeckId(res.deck.id);
      await loadData();
      onToast(`Đã import ${res.createdCount} từ vào buổi học${res.skippedCount ? ` · bỏ qua ${res.skippedCount} dòng` : ''}!`);
    } catch (err: any) {
      onToast(`Lỗi import buổi học: ${err.message}`);
    } finally {
      setImportingSession(false);
    }
  };

  const handleStopSession = () => {
    sessionRunId.current += 1;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSessionPlaying(false);
  };

  const handlePlaySession = () => {
    if (!words.length) {
      onToast('Buổi học này chưa có từ để nghe.');
      return;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSessionPlaying(true);
    const runId = ++sessionRunId.current;
    let index = 0;
    const playNext = () => {
      if (runId !== sessionRunId.current) return;
      if (index >= words.length) {
        setSessionPlaying(false);
        onToast('Đã nghe hết buổi học!');
        return;
      }
      const word = words[index++];
      speakEnglish(word.word, 0.88, playNext);
    };
    playNext();
  };

  const handleRateCard = async (quality: number) => {
    if (!currentWord) return;
    try {
      await api.reviewWord(currentWord.id, quality);
      setFlipped(false);
      setCardIdx((i) => (words.length > 0 ? (i + 1) % words.length : 0));
      await loadData();
    } catch (err: any) {
      onToast(`Lỗi cập nhật SRS: ${err.message}`);
    }
  };

  const handleCheckQuiz = async () => {
    if (!currentWord || !quizAnswer.trim()) return;
    setQuizChecking(true);
    try {
      const res = await api.checkVocabMeaning(currentWord.id, quizAnswer.trim());
      setQuizResult(res.grading);
      await loadData();
    } catch (err: any) {
      onToast(`Lỗi chấm nghĩa AI: ${err.message}`);
    } finally {
      setQuizChecking(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h2>Kho Từ vựng & Flashcards SRS</h2>
          <p>Học từ vựng theo bộ TOEIC/Business, ôn tập ngắt quãng SM-2 và kiểm tra nghĩa bằng Gemini.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="tabs">
            <button type="button" className={`tab-btn ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>
              Danh sách ({words.length})
            </button>
            <button type="button" className={`tab-btn ${tab === 'sessions' ? 'active' : ''}`} onClick={() => setTab('sessions')}>
              Buổi học
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'flashcard' ? 'active' : ''}`}
              onClick={() => {
                setTab('flashcard');
                setCardIdx(0);
                setFlipped(false);
              }}
            >
              Flashcards SRS
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'ai-quiz' ? 'active' : ''}`}
              onClick={() => {
                setTab('ai-quiz');
                setCardIdx(0);
                setQuizResult(null);
                setQuizAnswer('');
              }}
            >
              Kiểm tra nghĩa AI
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setShowAddForm((v) => !v)}>
            <Plus size={16} /> Thêm từ mới
          </button>
        </div>
      </div>

      {/* Deck Chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          className={`btn btn-sm ${selectedDeckId === '' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setSelectedDeckId('')}
        >
          Tất cả bộ từ
        </button>
        {decks.map((d) => (
          <button
            key={d.id}
            type="button"
            className={`btn btn-sm ${selectedDeckId === d.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSelectedDeckId(d.id)}
          >
            {d.name} ({d.word_count})
          </button>
        ))}

        <div style={{ marginLeft: 'auto', position: 'relative', minWidth: 230 }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: 11, color: '#94a3b8' }} />
          <input
            className="input"
            style={{ paddingLeft: 34, paddingTop: 7, paddingBottom: 7 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm từ tiếng Anh / tiếng Việt..."
          />
        </div>
      </div>

      {tab === 'sessions' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form className="card" onSubmit={handleImportSession} style={{ background: '#fcfdff', borderColor: '#bfdbfe' }}>
            <div className="card-header">
              <h3 className="card-title">Thêm buổi học mới</h3>
              <span className="badge badge-info">Import hàng loạt</span>
            </div>
            <div>
              <label className="label">Tên buổi học</label>
              <input
                className="input"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder={`Buổi ${decks.length + 1}`}
              />
            </div>
            <div style={{ marginTop: 12 }}>
              <label className="label">Danh sách từ vựng</label>
              <textarea
                className="input"
                style={{ minHeight: 210, resize: 'vertical', lineHeight: 1.65 }}
                value={sessionText}
                onChange={(e) => setSessionText(e.target.value)}
                placeholder={'apple, quả táo\nnegotiate | đàm phán\nefficient, hiệu quả'}
              />
              <div style={{ marginTop: 7, color: 'var(--text-light)', fontSize: 13.5 }}>
                Mỗi dòng: <strong>từ tiếng Anh, nghĩa Việt</strong> hoặc <strong>từ tiếng Anh | nghĩa Việt</strong>. Có thể để trống nghĩa để AI tự dịch.
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }} disabled={importingSession || !sessionText.trim()}>
              {importingSession ? <Loader2 size={16} className="spin" /> : <Upload size={16} />}
              {importingSession ? ' Đang import...' : ' Tạo buổi học từ danh sách'}
            </button>
          </form>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Học buổi đang chọn</h3>
              {selectedDeckId && (
                <div style={{ display: 'flex', gap: 8 }}>
                  {sessionPlaying ? (
                    <button type="button" className="btn btn-danger btn-sm" onClick={handleStopSession}>
                      Dừng nghe
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary btn-sm" onClick={handlePlaySession}>
                      <Volume2 size={15} /> Nghe cả buổi
                    </button>
                  )}
                </div>
              )}
            </div>
            {selectedDeckId ? (
              words.length ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {words.map((w) => (
                    <div
                      key={w.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '10px 12px',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        background: '#fff',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 17 }}>{w.word}</strong>
                        <span style={{ color: 'var(--text-muted)', marginLeft: 10 }}>{w.meaningVi}</span>
                      </div>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => speakEnglish(w.word)} title="Nghe từ này">
                        <Volume2 size={16} color="#2563eb" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)' }}>Buổi học này chưa có từ vựng.</p>
              )
            ) : (
              <p style={{ color: 'var(--text-muted)' }}>Chọn một buổi ở thanh bộ từ phía trên hoặc import buổi mới.</p>
            )}
          </div>
        </div>
      )}

      {/* Add Word Form */}
      {showAddForm && (
        <form className="card" onSubmit={handleCreateWord} style={{ background: '#fcfdff', borderColor: '#bfdbfe' }}>
          <div className="card-header">
            <h3 className="card-title">Thêm từ vựng mới</h3>
          </div>
          <div className="grid-3">
            <div>
              <label className="label">Từ tiếng Anh *</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input"
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder="VD: negotiate"
                  required
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleAutoTranslate}
                  disabled={translating || !newWord.trim()}
                  title="Dịch tự động bằng Gemini"
                >
                  {translating ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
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
                <select className="select" style={{ width: 90 }} value={newPos} onChange={(e) => setNewPos(e.target.value)}>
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

      {/* TAB 1: Word List */}
      {tab === 'list' && (
        <div className="grid-3">
          {words.map((w) => (
            <div key={w.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 21 }}>{w.word}</strong>
                    {w.partOfSpeech && <span className="badge badge-info">{w.partOfSpeech}</span>}
                  </div>
                  {w.phonetic && (
                    <div className="mono" style={{ fontSize: 14.5, color: 'var(--text-light)', marginTop: 3 }}>
                      {w.phonetic}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => speakEnglish(w.word)}
                    title="Nghe phát âm"
                  >
                    <Volume2 size={16} color="#2563eb" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDeleteWord(w.id)}
                    title="Xóa từ"
                  >
                    <Trash2 size={15} color="#dc2626" />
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

              <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: 'var(--text-light)' }}>
                <span>{w.deckName}</span>
                <span>SRS cấp {w.repetitions} · {w.correctCount}✓</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: Flashcards SRS */}
      {tab === 'flashcard' && currentWord && (
        <div style={{ maxWidth: 660, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            Thẻ {cardIdx + 1} / {words.length} · Bấm vào thẻ để lật xem nghĩa
          </div>

          <div className="flashcard" onClick={() => setFlipped((f) => !f)}>
            <span className="badge badge-info" style={{ marginBottom: 12 }}>{currentWord.deckName}</span>
            <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.02em' }}>{currentWord.word}</div>
            <div className="mono" style={{ fontSize: 17, color: 'var(--text-light)', marginTop: 6 }}>
              {currentWord.partOfSpeech} {currentWord.phonetic}
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: 14 }}
              onClick={(e) => {
                e.stopPropagation();
                speakEnglish(currentWord.word);
              }}
            >
              <Volume2 size={15} /> Nghe phát âm
            </button>

            {flipped ? (
              <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)', width: '100%' }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#0d9488' }}>{currentWord.meaningVi}</div>
                {currentWord.exampleEn && (
                  <p style={{ margin: '10px 0 0', fontSize: 14, color: 'var(--text-muted)' }}>
                    {currentWord.exampleEn}
                    {currentWord.exampleVi && <span style={{ display: 'block', marginTop: 4 }}>{currentWord.exampleVi}</span>}
                  </p>
                )}
              </div>
            ) : (
              <div style={{ marginTop: 22, fontSize: 13, color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <RotateCw size={14} /> Bấm vào thẻ để xem đáp án
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
            <button type="button" className="btn btn-danger" onClick={() => handleRateCard(1)}>Quên (1 ngày)</button>
            <button type="button" className="btn btn-secondary" onClick={() => handleRateCard(3)}>Khó</button>
            <button type="button" className="btn btn-primary" onClick={() => handleRateCard(4)}>Nhớ tốt</button>
            <button type="button" className="btn btn-teal" onClick={() => handleRateCard(5)}>Rất dễ</button>
          </div>
        </div>
      )}

      {/* TAB 3: Gemini Meaning Quiz */}
      {tab === 'ai-quiz' && currentWord && (
        <div className="card" style={{ maxWidth: 660, margin: '0 auto', width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <span className="badge badge-info">Câu {cardIdx + 1} / {words.length}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => speakEnglish(currentWord.word)}>
              <Volume2 size={16} /> Nghe từ
            </button>
          </div>

          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{ fontSize: 32, fontWeight: 800 }}>{currentWord.word}</div>
            <div className="mono" style={{ color: 'var(--text-light)', marginTop: 4 }}>
              {currentWord.partOfSpeech} {currentWord.phonetic}
            </div>
            {currentWord.exampleEn && (
              <p style={{ marginTop: 12, fontSize: 14, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                "{currentWord.exampleEn}"
              </p>
            )}
          </div>

          <div style={{ marginTop: 10 }}>
            <label className="label">Nhập nghĩa tiếng Việt (Gemini chấp nhận cả từ đồng nghĩa)</label>
            <input
              className="input"
              value={quizAnswer}
              onChange={(e) => setQuizAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCheckQuiz();
              }}
              placeholder="Gõ nghĩa tiếng Việt rồi nhấn Enter..."
            />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button type="button" className="btn btn-primary" onClick={handleCheckQuiz} disabled={quizChecking}>
              {quizChecking ? <Loader2 size={15} className="spin" /> : <Check size={15} />} Kiểm tra bằng Gemini
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setCardIdx((i) => (i + 1) % words.length);
                setQuizAnswer('');
                setQuizResult(null);
              }}
            >
              Từ tiếp theo →
            </button>
          </div>

          {quizResult && (
            <div
              className="card"
              style={{
                marginTop: 16,
                background:
                  quizResult.verdict === 'correct'
                    ? '#f0fdf4'
                    : quizResult.verdict === 'partial'
                      ? '#fffbeb'
                      : '#fef2f2',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{quizResult.feedback_vi}</strong>
                <span className="badge badge-info">{quizResult.score}%</span>
              </div>
              <div style={{ marginTop: 8, fontSize: 14 }}>
                Đáp án chuẩn: <strong>{currentWord.meaningVi}</strong>
              </div>
            </div>
          )}
        </div>
      )}

      {words.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: 36 }}>
          <BookOpen size={36} color="#94a3b8" />
          <p style={{ color: 'var(--text-muted)' }}>Chưa có từ vựng nào khớp bộ lọc hiện tại.</p>
        </div>
      )}
    </div>
  );
};
