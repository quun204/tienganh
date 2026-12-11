import React, { useEffect, useState } from 'react';
import { BookmarkPlus, CheckCircle2, Languages, Loader2, Plus } from 'lucide-react';
import { api } from '../api/client';
import type { ReadingPassage } from '../types';

interface Props {
  onToast: (msg: string) => void;
}

export const ReadingPage: React.FC<Props> = ({ onToast }) => {
  const [passages, setPassages] = useState<ReadingPassage[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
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
  } | null>(null);

  // Instant AI translation of selected text
  const [selectedText, setSelectedText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [translating, setTranslating] = useState(false);

  // Custom passage form
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  const loadPassages = async () => {
    try {
      const list = await api.getReadingPassages();
      setPassages(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    } catch (err: any) {
      onToast(`Lỗi tải bài đọc: ${err.message}`);
    }
  };

  useEffect(() => {
    loadPassages();
  }, []);

  const activePassage = passages.find((p) => p.id === selectedId) || null;

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 2 && sel.length <= 300) {
      setSelectedText(sel);
      setTranslatedText('');
    }
  };

  const handleTranslateSelection = async () => {
    if (!selectedText) return;
    setTranslating(true);
    try {
      const res = await api.translateText(selectedText);
      setTranslatedText(res.translation_vi || '(Chưa dịch được)');
    } catch (err: any) {
      onToast(`Lỗi dịch Gemini: ${err.message}`);
    } finally {
      setTranslating(false);
    }
  };

  const handleSaveSelectedToVocab = async () => {
    if (!selectedText) return;
    try {
      const saved = await api.createWord({
        word: selectedText,
        meaningVi: translatedText || undefined,
        source: 'reading',
      });
      onToast(`Đã lưu "${saved.word}" vào kho Từ vựng!`);
    } catch (err: any) {
      onToast(`Không lưu được từ: ${err.message}`);
    }
  };

  const handleSubmitAnswers = async () => {
    if (!activePassage) return;
    setSubmitting(true);
    try {
      const res = await api.submitReadingAnswers(activePassage.id, answers);
      setResult(res);
    } catch (err: any) {
      onToast(`Lỗi chấm bài đọc: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreatePassage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    try {
      const created = await api.createReadingPassage({
        title: newTitle.trim(),
        content: newContent.trim(),
        questions: [],
      });
      setNewTitle('');
      setNewContent('');
      setShowCreate(false);
      await loadPassages();
      setSelectedId(created.id);
      onToast('Đã thêm bài đọc mới!');
    } catch (err: any) {
      onToast(`Lỗi tạo bài đọc: ${err.message}`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h2>Luyện Đọc hiểu · Bôi đen dịch ngay với Gemini</h2>
          <p>Bôi đen từ hoặc câu trong bài đọc để Gemini dịch và lưu vào Từ vựng.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate((v) => !v)}>
          <Plus size={16} /> Thêm bài đọc riêng
        </button>
      </div>

      {showCreate && (
        <form className="card" onSubmit={handleCreatePassage} style={{ background: '#fcfdff', borderColor: '#bfdbfe' }}>
          <div className="card-header">
            <h3 className="card-title">Dán bài đọc tiếng Anh của bạn</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              className="input"
              placeholder="Tiêu đề bài đọc..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
            <textarea
              className="textarea"
              rows={5}
              placeholder="Dán nội dung tiếng Anh vào đây..."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              required
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary">Lưu bài đọc</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Hủy</button>
            </div>
          </div>
        </form>
      )}

      {/* Passage selector chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {passages.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`btn btn-sm ${p.id === selectedId ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setSelectedId(p.id);
              setAnswers({});
              setResult(null);
              setSelectedText('');
              setTranslatedText('');
            }}
          >
            {p.title} ({p.level})
          </button>
        ))}
      </div>

      {activePassage && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          {/* Left: Passage + Selection translator */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card">
              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <span className="badge badge-info">{activePassage.category}</span>
                <span className="badge badge-neutral">{activePassage.level}</span>
              </div>
              <h3 style={{ margin: '0 0 16px', fontSize: 23 }}>{activePassage.title}</h3>
              <div
                onMouseUp={handleTextSelection}
                style={{
                  whiteSpace: 'pre-line',
                  lineHeight: 1.9,
                  fontSize: 17.5,
                  color: '#1e293b',
                  userSelect: 'text',
                }}
              >
                {activePassage.content}
              </div>
            </div>

            {selectedText && (
              <div className="card" style={{ background: '#eff6ff', borderColor: '#bfdbfe' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#1d4ed8' }}>Đoạn đang bôi đen:</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>"{selectedText}"</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleTranslateSelection}
                    disabled={translating}
                  >
                    {translating ? <Loader2 size={14} className="spin" /> : <Languages size={14} />} Dịch bằng Gemini
                  </button>
                  <button type="button" className="btn btn-teal btn-sm" onClick={handleSaveSelectedToVocab}>
                    <BookmarkPlus size={14} /> Lưu vào Từ vựng
                  </button>
                </div>
                {translatedText && (
                  <div style={{ marginTop: 10, padding: 10, background: '#fff', borderRadius: 8, fontSize: 14 }}>
                    <strong>Nghĩa Gemini:</strong> {translatedText}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Comprehension Questions */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Câu hỏi đọc hiểu ({activePassage.questions.length})</h3>
              {result && (
                <span className={`badge ${result.score >= 75 ? 'badge-success' : 'badge-warning'}`}>
                  Điểm: {result.score}% ({result.correctCount}/{result.totalQuestions})
                </span>
              )}
            </div>

            {activePassage.questions.length === 0 ? (
              <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>
                Bài đọc tự tạo này chưa có câu hỏi. Bạn có thể bôi đen từ/câu bên trái để luyện đọc hiểu và lưu từ mới.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {activePassage.questions.map((q, idx) => {
                  const detail = result?.details.find((d) => d.questionId === q.id);
                  return (
                    <div key={q.id} className="card" style={{ background: '#f8fafc', padding: 14 }}>
                      <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>
                        Câu {idx + 1}: {q.question}
                      </div>

                      {q.type === 'mcq' && q.options ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                          {q.options.map((opt, oIdx) => {
                            const checked = answers[q.id] === oIdx;
                            return (
                              <label
                                key={oIdx}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  padding: '11px 14px',
                                  borderRadius: 10,
                                  border: checked ? '2px solid #2563eb' : '1.5px solid var(--border)',
                                  background: checked ? '#eff6ff' : '#fff',
                                  cursor: 'pointer',
                                  fontSize: 15.5,
                                }}
                              >
                                <input
                                  type="radio"
                                  name={q.id}
                                  checked={checked}
                                  onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <textarea
                          className="textarea"
                          rows={2}
                          value={String(answers[q.id] || '')}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          placeholder="Nhập câu trả lời của bạn (Gemini sẽ chấm theo ngữ nghĩa)..."
                        />
                      )}

                      {detail && (
                        <div
                          style={{
                            marginTop: 10,
                            padding: 10,
                            borderRadius: 8,
                            fontSize: 13,
                            background:
                              detail.verdict === 'correct'
                                ? '#dcfce7'
                                : detail.verdict === 'partial'
                                  ? '#fef3c7'
                                  : '#fee2e2',
                          }}
                        >
                          <strong>
                            {detail.verdict === 'correct' ? '✓ Đúng' : detail.verdict === 'partial' ? '≈ Gần đúng' : '✕ Chưa đúng'} ({detail.score}%):
                          </strong>{' '}
                          {detail.feedbackVi}
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSubmitAnswers}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="spin" /> Gemini đang chấm...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} /> Nộp bài & Chấm điểm
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
