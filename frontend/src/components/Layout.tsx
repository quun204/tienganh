import React from 'react';
import {
  Award,
  BookOpen,
  Cpu,
  FileText,
  Gamepad2,
  Headphones,
  Languages,
  LayoutDashboard,
  Mail,
  Mic,
  PenTool,
} from 'lucide-react';
import type { AiStatusPayload, PageKey, ServiceStatusItem } from '../types';

interface Props {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
  services: ServiceStatusItem[];
  aiStatus: AiStatusPayload | null;
  highlightTranslateEnabled: boolean;
  onToggleHighlightTranslate: () => void;
  onOpenAiModal: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ key: PageKey; label: string; icon: React.ReactNode; badge?: string }> = [
  { key: 'dashboard', label: 'Tổng quan & Hệ thống', icon: <LayoutDashboard size={20} /> },
  { key: 'listening', label: 'Luyện Nghe · Tách đoạn', icon: <Headphones size={20} />, badge: 'AI' },
  { key: 'toeic', label: 'Ôn thi TOEIC (P1–P7)', icon: <Award size={20} />, badge: '7P' },
  { key: 'vocab', label: 'Từ vựng · SRS', icon: <BookOpen size={20} /> },
  { key: 'speaking', label: 'Luyện Nói · Phát âm', icon: <Mic size={20} /> },
  { key: 'reading', label: 'Luyện Đọc hiểu', icon: <FileText size={20} /> },
  { key: 'writing', label: 'Luyện Viết · Chấm AI', icon: <PenTool size={20} /> },
  { key: 'games', label: 'Trò chơi · Cờ Vua', icon: <Gamepad2 size={20} /> },
  { key: 'letters', label: 'Tạo thư gửi · Tốt nghiệp', icon: <Mail size={20} />, badge: 'NEW' },
];

export const Layout: React.FC<Props> = ({
  activePage,
  onNavigate,
  services,
  aiStatus,
  highlightTranslateEnabled,
  onToggleHighlightTranslate,
  onOpenAiModal,
  children,
}) => {
  const onlineCount = services.filter((s) => s.status === 'online').length;
  const aiOnline = Boolean(aiStatus);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">VH</div>
          <div>
            <h1>Vy húiiiiii</h1>
            <span>Microservices · MVC · Gemini AI</span>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-item ${activePage === item.key ? 'active' : ''}`}
              onClick={() => onNavigate(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge && <span className="nav-badge">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="btn btn-sm"
          onClick={onToggleHighlightTranslate}
          style={{
            marginBottom: 10,
            justifyContent: 'space-between',
            background: highlightTranslateEnabled ? '#eff6ff' : 'var(--surface-subtle)',
            color: highlightTranslateEnabled ? '#1d4ed8' : 'var(--text-muted)',
            borderColor: highlightTranslateEnabled ? '#93c5fd' : 'var(--border)',
          }}
          title="Bôi đen bất kỳ từ hoặc cụm tiếng Anh nào trên mọi trang để AI dịch ngay"
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Languages size={16} /> Bôi đen dịch AI
          </span>
          <strong>{highlightTranslateEnabled ? 'BẬT' : 'TẮT'}</strong>
        </button>

        <button type="button" className="ai-pill" onClick={onOpenAiModal}>
          <div className="ai-pill-top">
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Cpu size={16} color="#2563eb" /> Gemini AI
            </span>
            <span className={`status-dot ${aiOnline ? 'online' : 'offline'}`} />
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.55 }}>
            <div>
              Model: <strong className="mono">{aiStatus?.whisper.configured_model || 'chưa cấu hình'}</strong>
            </div>
            <div>
              Services: <strong>{onlineCount}/{services.length || 4}</strong> online
            </div>
          </div>
        </button>
      </aside>

      <main className="main-area">{children}</main>
    </div>
  );
};
