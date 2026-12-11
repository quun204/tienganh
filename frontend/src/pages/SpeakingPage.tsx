import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Square, Upload, Volume2 } from 'lucide-react';
import { api, speakEnglish } from '../api/client';
import { DiffHighlighter } from '../components/DiffHighlighter';
import type { SpeakingAttempt, SpeakingGrading, SpeakingPrompt } from '../types';

interface Props {
  onToast: (msg: string) => void;
}

export const SpeakingPage: React.FC<Props> = ({ onToast }) => {
  const [prompts, setPrompts] = useState<SpeakingPrompt[]>([]);
  const [attempts, setAttempts] = useState<SpeakingAttempt[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<string>('');
  const [customMode, setCustomMode] = useState(false);
  const [customText, setCustomText] = useState('');

  // Mic Recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string>('');
  const [evaluating, setEvaluating] = useState(false);
  const [grading, setGrading] = useState<SpeakingGrading | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = async () => {
    try {
      const [p, a] = await Promise.all([api.getSpeakingPrompts(), api.getSpeakingAttempts()]);
      setPrompts(p);
      setAttempts(a);
      if (!selectedPromptId && p.length > 0) setSelectedPromptId(p[0].id);
    } catch (err: any) {
      onToast(`Lỗi tải bài luyện nói: ${err.message}`);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, []);

  const activePrompt = prompts.find((p) => p.id === selectedPromptId) || null;
  const targetText = customMode ? customText.trim() : activePrompt?.targetText || '';

  const startRecording = async () => {
    if (!targetText) {
      onToast('Vui lòng chọn câu mẫu hoặc nhập câu tiếng Anh để luyện nói.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setRecordSeconds(0);
      setGrading(null);
      timerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch (err: any) {
      onToast(`Không truy cập được Micro: ${err.message}. Bạn vẫn có thể tải file ghi âm lên.`);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleEvaluateBlob = async (blob: Blob, filename = 'recording.webm') => {
    if (!targetText) {
      onToast('Chưa có câu mục tiêu để chấm.');
      return;
    }
    setEvaluating(true);
    try {
      const fd = new FormData();
      fd.append('audio', blob, filename);
      fd.append('targetText', targetText);
      if (!customMode && activePrompt) fd.append('promptId', activePrompt.id);
      const res = await api.evaluateSpeaking(fd);
      setGrading(res.grading);
      await loadData();
    } catch (err: any) {
      onToast(`Lỗi chấm phát âm Gemini: ${err.message}`);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h2>Luyện Nói · Chấm phát âm & độ trôi chảy bằng Gemini</h2>
          <p>Nghe giọng mẫu → Ghi âm đọc theo (Shadowing) → Gemini nhận diện và đánh giá từng từ phát âm chưa chuẩn.</p>
        </div>
        <div className="tabs">
          <button type="button" className={`tab-btn ${!customMode ? 'active' : ''}`} onClick={() => setCustomMode(false)}>
            Bài mẫu TOEIC / Giao tiếp
          </button>
          <button type="button" className={`tab-btn ${customMode ? 'active' : ''}`} onClick={() => setCustomMode(true)}>
            Tự nhập câu muốn luyện
          </button>
        </div>
      </div>

      <div className="listening-studio">
        {/* Left: Prompts list */}
        <div className="card" style={{ padding: 14 }}>
          <strong style={{ fontSize: 14, display: 'block', marginBottom: 10 }}>Chọn bài luyện nói ({prompts.length})</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {prompts.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`segment-item ${!customMode && p.id === selectedPromptId ? 'active' : ''}`}
                onClick={() => {
                  setCustomMode(false);
                  setSelectedPromptId(p.id);
                  setGrading(null);
                  setRecordedBlob(null);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 15.5 }}>{p.title}</strong>
                  <span className="badge badge-info">{p.level}</span>
                </div>
                <div style={{ fontSize: 13.5, color: 'var(--text-light)', marginTop: 4 }}>{p.category}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Practice + Recorder */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            {customMode ? (
              <div>
                <label className="label">Nhập đoạn tiếng Anh bạn muốn luyện nói</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="VD: Hello everyone, today I would like to present our Q3 sales results."
                />
              </div>
            ) : (
              activePrompt && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div>
                      <span className="badge badge-info">{activePrompt.category}</span>{' '}
                      <span className="badge badge-neutral">{activePrompt.level}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => speakEnglish(activePrompt.targetText, 0.8)}
                      >
                        <Volume2 size={14} /> Nghe chậm (0.8x)
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => speakEnglish(activePrompt.targetText, 1.0)}
                      >
                        <Volume2 size={14} /> Nghe chuẩn (1.0x)
                      </button>
                    </div>
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.7, padding: 18, background: '#f8fafc', borderRadius: 12 }}>
                    {activePrompt.targetText}
                  </div>
                  {activePrompt.translationVi && (
                    <div style={{ marginTop: 12, fontSize: 16, color: 'var(--text-muted)' }}>
                      <strong>Nghĩa:</strong> {activePrompt.translationVi}
                    </div>
                  )}
                  {activePrompt.tipsVi && (
                    <div style={{ marginTop: 8, fontSize: 15, color: '#0d9488' }}>
                      <strong>Mẹo phát âm:</strong> {activePrompt.tipsVi}
                    </div>
                  )}
                </div>
              )
            )}

            {/* Recorder Controls */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              {!recording ? (
                <button type="button" className="btn btn-primary" onClick={startRecording}>
                  <Mic size={16} /> Bắt đầu ghi âm
                </button>
              ) : (
                <button type="button" className="btn btn-danger rec-pulse" onClick={stopRecording}>
                  <Square size={15} /> Dừng ghi âm ({recordSeconds}s)
                </button>
              )}

              {recordedBlob && !recording && (
                <>
                  <audio controls src={recordedUrl} style={{ height: 38 }} />
                  <button
                    type="button"
                    className="btn btn-teal"
                    disabled={evaluating}
                    onClick={() => handleEvaluateBlob(recordedBlob, 'mic-recording.webm')}
                  >
                    {evaluating ? (
                      <>
                        <Loader2 size={15} className="spin" /> Gemini đang chấm...
                      </>
                    ) : (
                      'Chấm phát âm bằng Gemini'
                    )}
                  </button>
                </>
              )}

              <input
                ref={uploadInputRef}
                type="file"
                accept="audio/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleEvaluateBlob(file, file.name);
                }}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginLeft: 'auto' }}
                disabled={evaluating}
                onClick={() => uploadInputRef.current?.click()}
              >
                <Upload size={14} /> Hoặc tải file ghi âm
              </button>
            </div>
          </div>

          {/* Grading Output */}
          {grading && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Kết quả chấm phát âm Gemini</h3>
                <span className={`badge ${grading.verdict === 'correct' ? 'badge-success' : grading.verdict === 'partial' ? 'badge-warning' : 'badge-danger'}`}>
                  Tổng: {grading.overall_score}%
                </span>
              </div>

              <div className="grid-3" style={{ marginBottom: 14 }}>
                <div className="card" style={{ background: '#f8fafc', padding: 12 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-light)' }}>Độ chính xác từng từ</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#2563eb' }}>{grading.accuracy_score}%</div>
                </div>
                <div className="card" style={{ background: '#f8fafc', padding: 12 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-light)' }}>Độ trôi chảy</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#0d9488' }}>{grading.fluency_score}%</div>
                </div>
                <div className="card" style={{ background: '#f8fafc', padding: 12 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-light)' }}>Tốc độ nói</div>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>{grading.wpm} <span style={{ fontSize: 13 }}>WPM</span></div>
                </div>
              </div>

              <div style={{ marginBottom: 12, fontSize: 13.5 }}>
                <strong>AI nghe được:</strong>{' '}
                <span style={{ color: 'var(--text-muted)' }}>{grading.spoken_transcript || '(Không nhận diện được lời nói)'}</span>
              </div>

              <DiffHighlighter diffs={grading.word_diffs} />

              <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: '#eff6ff', fontSize: 13.5 }}>
                <strong>Nhận xét:</strong> {grading.feedback_vi}
                <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-light)', marginTop: 4 }}>
                  Engine: {grading.engine}
                </div>
              </div>
            </div>
          )}

          {/* Recent Attempts */}
          {attempts.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ fontSize: 14.5 }}>Lịch sử luyện nói gần đây</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {attempts.slice(0, 5).map((a) => (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: '#f8fafc',
                      fontSize: 13,
                    }}
                  >
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>
                      {a.spokenTranscript || a.targetText}
                    </div>
                    <span className="badge badge-info">{a.overallScore}% · {a.wpm} WPM</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
