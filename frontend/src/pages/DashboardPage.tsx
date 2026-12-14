import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Cpu,
  FileText,
  Gamepad2,
  Headphones,
  Mail,
  Mic,
  PenTool,
  RefreshCw,
  Server,
} from 'lucide-react';
import type { DashboardSummary, PageKey } from '../types';

interface Props {
  summary: DashboardSummary | null;
  onNavigate: (page: PageKey) => void;
  onRefresh: () => void;
  onOpenAiModal: () => void;
}

export const DashboardPage: React.FC<Props> = ({ summary, onNavigate, onRefresh, onOpenAiModal }) => {
  const listening = summary?.listening;
  const vocab = summary?.vocab;
  const skills = summary?.skills;
  const services = summary?.services || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h2>Trung tâm Học Tiếng Anh — Gemini Studio</h2>
          <p>
            Hệ thống học 5 kỹ năng (Từ vựng · Nghe · Nói · Đọc · Viết) chạy theo kiến trúc Microservices + MVC hoàn chỉnh.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={onRefresh}>
            <RefreshCw size={15} /> Làm mới trạng thái
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('listening')}>
            <Headphones size={15} /> Tải file Nghe & Tách đoạn ngay
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid-4">
        <div className="card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('listening')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-muted)' }}>Luyện Nghe tách đoạn</span>
            <Headphones size={22} color="#2563eb" />
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, marginTop: 10 }}>
            {listening?.lessonCount ?? 0} <span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-light)' }}>bài</span>
          </div>
          <div style={{ fontSize: 14.5, color: 'var(--text-muted)', marginTop: 6 }}>
            {listening?.masteredSegments ?? 0}/{listening?.segmentCount ?? 0} đoạn đạt chuẩn · TB {listening?.avgScore ?? 0}%
          </div>
        </div>

        <div className="card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('vocab')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-muted)' }}>Kho Từ vựng SRS</span>
            <BookOpen size={22} color="#0d9488" />
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, marginTop: 10 }}>
            {vocab?.wordCount ?? 0} <span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-light)' }}>từ</span>
          </div>
          <div style={{ fontSize: 14.5, color: 'var(--text-muted)', marginTop: 6 }}>
            {vocab?.dueToday ?? 0} từ cần ôn hôm nay · {vocab?.deckCount ?? 0} bộ từ
          </div>
        </div>

        <div className="card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('speaking')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-muted)' }}>Luyện Nói & Đọc</span>
            <Mic size={22} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, marginTop: 10 }}>
            {(skills?.speakingAttempts ?? 0) + (skills?.readingAttempts ?? 0)}{' '}
            <span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-light)' }}>lượt</span>
          </div>
          <div style={{ fontSize: 14.5, color: 'var(--text-muted)', marginTop: 6 }}>
            Nói TB {skills?.avgSpeakingScore ?? 0}% · Đọc TB {skills?.avgReadingScore ?? 0}%
          </div>
        </div>

        <div className="card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('writing')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-muted)' }}>Luyện Viết AI</span>
            <PenTool size={22} color="#ea580c" />
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, marginTop: 10 }}>
            {skills?.writingSubmissions ?? 0}{' '}
            <span style={{ fontSize: 16, fontWeight: 500, color: 'var(--text-light)' }}>bài viết</span>
          </div>
          <div style={{ fontSize: 14.5, color: 'var(--text-muted)', marginTop: 6 }}>
            Điểm trung bình: {skills?.avgWritingScore ?? 0}/100
          </div>
        </div>
      </div>

      {/* 5 Skill Launchers */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">5 Khu vực học tập tích hợp Gemini AI</h3>
        </div>
        <div className="grid-3">
          {[
            {
              key: 'listening' as PageKey,
              title: '1. Luyện Nghe — Tách đoạn thông minh',
              desc: 'Tải file mp3/wav/mp4 từ máy, Gemini tự nghe & cắt theo từng câu, nhấn Ctrl đọc lại và luyện nghe từng đoạn.',
              icon: <Headphones size={20} color="#2563eb" />,
              cta: 'Mở phòng Nghe',
            },
            {
              key: 'toeic' as PageKey,
              title: '2. Ôn thi TOEIC chuẩn ETS (Part 1–7)',
              desc: 'Luyện riêng từng Part 1→7 (Tranh, Hỏi-Đáp, Hội thoại, Bài nói, Ngữ pháp P5, Đoạn văn P6, Đọc đơn & kép P7) kèm ước tính điểm 990.',
              icon: <Award size={20} color="#1d4ed8" />,
              cta: 'Ôn thi TOEIC P1–P7',
            },
            {
              key: 'vocab' as PageKey,
              title: '4. Từ vựng & Flashcards SRS',
              desc: 'Học theo bộ từ TOEIC/Business, thuật toán lặp lại ngắt quãng SM-2, lưu từ trực tiếp từ bôi đen dịch AI & bài Nghe.',
              icon: <BookOpen size={20} color="#0d9488" />,
              cta: 'Học Từ vựng',
            },
            {
              key: 'speaking' as PageKey,
              title: '5. Luyện Nói — Chấm phát âm Gemini',
              desc: 'Ghi âm trực tiếp hoặc tải file, Gemini nhận diện giọng nói và chấm độ chính xác, trôi chảy.',
              icon: <Mic size={20} color="#9333ea" />,
              cta: 'Bắt đầu Nói',
            },
            {
              key: 'reading' as PageKey,
              title: '6. Luyện Đọc & Viết (Gemini)',
              desc: 'Bôi đen từ/câu để Gemini dịch ngay, chấm đọc hiểu và đánh giá Writing theo 4 tiêu chí.',
              icon: <FileText size={20} color="#ea580c" />,
              cta: 'Mở Luyện Đọc',
            },
            {
              key: 'games' as PageKey,
              title: '7. Trò chơi — Cờ Vua Quốc Tế',
              desc: 'Bàn cờ vua & quân cờ rõ nét, luật chuẩn FIDE (Nhập thành, Bắt tốt qua đường, Phong cấp) — đánh với AI hoặc 2 người.',
              icon: <Gamepad2 size={20} color="#2563eb" />,
              cta: 'Chơi Cờ Vua ngay',
            },
            {
              key: 'letters' as PageKey,
              title: '8. Tạo Thư Gửi — Thiệp Mời Tốt Nghiệp',
              desc: 'Thiết kế thư mời tham dự Lễ Tốt Nghiệp hiệu ứng màu mè: phong bì 3D mở thư, pháo hoa Canvas, confetti & link gửi trực tiếp.',
              icon: <Mail size={20} color="#db2777" />,
              cta: 'Tạo thiệp tốt nghiệp',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="card"
              style={{ background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {item.icon}
                <strong style={{ fontSize: 16.5 }}>{item.title}</strong>
              </div>
              <p style={{ margin: 0, fontSize: 14.5, color: 'var(--text-muted)', lineHeight: 1.6, flex: 1 }}>
                {item.desc}
              </p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate(item.key)}>
                {item.cta} <ArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Live Microservices + MVC Topology */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Server size={18} color="#2563eb" /> Trạng thái Microservices (Database-per-Service · MVC)
          </h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenAiModal}>
            <Cpu size={14} /> Trạng thái Gemini AI
          </button>
        </div>

        <div className="grid-4">
          {services.map((svc) => (
            <div key={svc.key} className="card" style={{ padding: 18, background: '#f8fafc' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong className="mono" style={{ fontSize: 15 }}>{svc.name}</strong>
                <span className={`status-dot ${svc.status === 'online' ? 'online' : 'offline'}`} />
              </div>
              <div style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 5 }}>{svc.label}</div>
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }} className="mono">
                <span>:{svc.port}</span>
                <span style={{ color: svc.status === 'online' ? '#15803d' : '#b91c1c', fontWeight: 700 }}>
                  {svc.status === 'online' ? `${svc.latencyMs}ms` : 'OFFLINE'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
