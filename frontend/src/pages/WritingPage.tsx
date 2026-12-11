import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import type { WritingGrading, WritingPrompt, WritingSubmission } from '../types';

interface Props {
  onToast: (msg: string) => void;
}

export const WritingPage: React.FC<Props> = ({ onToast }) => {
  const [prompts, setPrompts] = useState<WritingPrompt[]>([]);
  const [submissions, setSubmissions] = useState<WritingSubmission[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<string>('');
  const [freeMode, setFreeMode] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [essayText, setEssayText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [grading, setGrading] = useState<WritingGrading | null>(null);

  const loadData = async () => {
    try {
      const [p, s] = await Promise.all([api.getWritingPrompts(), api.getWritingSubmissions()]);
      setPrompts(p);
      setSubmissions(s);
      if (!selectedPromptId && p.length > 0) setSelectedPromptId(p[0].id);
    } catch (err: any) {
      onToast(`Lỗi tải bài viết: ${err.message}`);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activePrompt = prompts.find((p) => p.id === selectedPromptId) || null;
  const wordCount = essayText.trim() ? essayText.trim().split(/\s+/).length : 0;
  const minWords = freeMode ? 60 : activePrompt?.minWords || 80;

  const handleSubmit = async () => {
    if (wordCount < 5) {
      onToast('Hãy viết ít nhất vài câu tiếng Anh trước khi chấm.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitWritingEssay({
        promptId: freeMode ? undefined : activePrompt?.id,
        promptTitle: freeMode ? customTitle || 'Free Writing' : activePrompt?.title,
        promptInstruction: freeMode ? customTitle : activePrompt?.instruction,
        essayText,
        minWords,
        targetLevel: activePrompt?.level || 'B1-B2',
      });
      setGrading(res.grading);
      await loadData();
      onToast('Gemini đã chấm xong bài viết của bạn!');
    } catch (err: any) {
      onToast(`Lỗi chấm viết: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h2>Luyện Viết · Chấm ngữ pháp, từ vựng & mạch lạc bằng Gemini</h2>
          <p>Gemini đánh giá ngữ pháp, từ vựng, mạch lạc, độ bám chủ đề và gợi ý bản viết cải thiện.</p>
        </div>
        <div className="tabs">
          <button type="button" className={`tab-btn ${!freeMode ? 'active' : ''}`} onClick={() => setFreeMode(false)}>
            Đề luyện tập có sẵn
          </button>
          <button type="button" className={`tab-btn ${freeMode ? 'active' : ''}`} onClick={() => setFreeMode(true)}>
            Viết tự do
          </button>
        </div>
      </div>

      <div className="listening-studio">
        {/* Left: Prompts + History */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card" style={{ padding: 14 }}>
            <strong style={{ fontSize: 14, display: 'block', marginBottom: 10 }}>Đề bài luyện viết ({prompts.length})</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {prompts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`segment-item ${!freeMode && p.id === selectedPromptId ? 'active' : ''}`}
                  onClick={() => {
                    setFreeMode(false);
                    setSelectedPromptId(p.id);
                    setGrading(null);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 15.5 }}>{p.title}</strong>
                    <span className="badge badge-info">{p.level}</span>
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--text-light)', marginTop: 4 }}>
                    {p.category} · Tối thiểu {p.minWords} từ
                  </div>
                </button>
              ))}
            </div>
          </div>

          {submissions.length > 0 && (
            <div className="card" style={{ padding: 14 }}>
              <strong style={{ fontSize: 13.5, display: 'block', marginBottom: 8 }}>Bài đã nộp gần đây</strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {submissions.slice(0, 6).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="segment-item"
                    style={{ padding: 9 }}
                    onClick={() => {
                      setEssayText(s.essayText);
                      setGrading(s.result);
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                      <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 165 }}>
                        {s.promptTitle}
                      </strong>
                      <span className="badge badge-success">{s.overallScore} ({s.estimatedLevel})</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Editor & Grading */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            {freeMode ? (
              <div style={{ marginBottom: 12 }}>
                <label className="label">Chủ đề bài viết tự do</label>
                <input
                  className="input"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="VD: Benefits of Learning Microservices Architecture"
                />
              </div>
            ) : (
              activePrompt && (
                <div style={{ marginBottom: 14, padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                    <span className="badge badge-info">{activePrompt.category}</span>
                    <span className="badge badge-neutral">Mục tiêu ≥ {activePrompt.minWords} từ</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>{activePrompt.title}</div>
                  <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: '#1e293b' }}>{activePrompt.instruction}</p>
                  {activePrompt.sampleOutlineVi && (
                    <div style={{ marginTop: 10, fontSize: 14.5, color: '#0d9488' }}>
                      <strong>Gợi ý dàn ý:</strong> {activePrompt.sampleOutlineVi}
                    </div>
                  )}
                </div>
              )
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label className="label" style={{ margin: 0 }}>Bài viết tiếng Anh của bạn</label>
              <span className={`badge ${wordCount >= minWords ? 'badge-success' : 'badge-neutral'} mono`}>
                {wordCount} / {minWords} từ
              </span>
            </div>

            <textarea
              className="textarea"
              rows={9}
              value={essayText}
              onChange={(e) => setEssayText(e.target.value)}
              placeholder="Write your English email, paragraph, or essay here..."
            />

            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleSubmit}>
                {submitting ? (
                  <>
                    <Loader2 size={16} className="spin" /> Gemini đang chấm bài viết...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Chấm bài viết bằng Gemini
                  </>
                )}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setEssayText('')}>
                Xóa trắng
              </button>
            </div>
          </div>

          {grading && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Đánh giá chi tiết từ Gemini</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="badge badge-info">Trình độ ước tính: {grading.estimated_level}</span>
                  <span className="badge badge-success" style={{ fontSize: 14 }}>
                    {grading.overall_score}/100
                  </span>
                </div>
              </div>

              <div className="grid-4" style={{ marginBottom: 14 }}>
                {[
                  { label: 'Ngữ pháp', val: grading.grammar_score },
                  { label: 'Từ vựng', val: grading.vocabulary_score },
                  { label: 'Mạch lạc', val: grading.coherence_score },
                  { label: 'Bám sát đề', val: grading.task_score },
                ].map((m) => (
                  <div key={m.label} className="card" style={{ padding: 12, background: '#f8fafc', textAlign: 'center' }}>
                    <div style={{ fontSize: 12, color: 'var(--text-light)' }}>{m.label}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: '#2563eb' }}>{m.val}</div>
                  </div>
                ))}
              </div>

              <div style={{ padding: 12, borderRadius: 10, background: '#eff6ff', fontSize: 13.5, lineHeight: 1.6 }}>
                <strong>Nhận xét tổng quan:</strong> {grading.summary_vi}
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-light)', marginTop: 4 }}>
                  Engine: {grading.engine}
                </div>
              </div>

              {grading.corrections && grading.corrections.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <strong style={{ fontSize: 14, display: 'block', marginBottom: 8 }}>
                    Gợi ý chỉnh sửa ({grading.corrections.length})
                  </strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {grading.corrections.map((c, idx) => (
                      <div key={idx} style={{ padding: 10, borderRadius: 8, background: '#fef2f2', border: '1px solid #fecaca', fontSize: 13.5 }}>
                        <span style={{ textDecoration: 'line-through', color: '#b91c1c', fontWeight: 600 }}>{c.original}</span>{' '}
                        → <span style={{ color: '#15803d', fontWeight: 700 }}>{c.suggestion}</span>
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>{c.explanation_vi}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {grading.corrections?.length === 0 && (
                <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6, color: '#15803d', fontSize: 13.5, fontWeight: 600 }}>
                  <CheckCircle2 size={16} /> Không phát hiện lỗi chính tả / chia động từ cơ bản!
                </div>
              )}

              {grading.improved_version && (
                <div style={{ marginTop: 14, padding: 14, borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                  <strong style={{ fontSize: 13.5, color: '#15803d' }}>Phiên bản gợi ý được cải thiện bởi Gemini:</strong>
                  <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.65, whiteSpace: 'pre-line' }}>
                    {grading.improved_version}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
