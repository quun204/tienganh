import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  Mail,
  MailOpen,
  Maximize2,
  Minimize2,
  Palette,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { GraduationInvitationView } from '../components/letters/GraduationInvitationView';
import {
  buildShareableInvitationUrl,
  DEFAULT_GRADUATION_INVITATION,
  INVITATION_THEMES,
  loadDraftInvitation,
  MESSAGE_PRESETS,
  saveDraftInvitation,
  type GraduationInvitationData,
} from '../utils/invitationShare';

interface Props {
  onToast: (msg: string) => void;
}

export const LettersPage: React.FC<Props> = ({ onToast }) => {
  const [data, setData] = useState<GraduationInvitationData>(() => loadDraftInvitation());
  const [burstSignal, setBurstSignal] = useState(0);
  const [envelopeResetSignal, setEnvelopeResetSignal] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveDraftInvitation(data);
  }, [data]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const shareUrl = useMemo(() => buildShareableInvitationUrl(data), [data]);

  const updateField = <K extends keyof GraduationInvitationData>(key: K, value: GraduationInvitationData[K]) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
      onToast(
        data.avatarUrl
          ? 'Đã copy link thiệp mời! (Lưu ý: ảnh tải từ máy chỉ hiển thị trên máy bạn, còn mọi nội dung & hiệu ứng đều có đủ trên link.)'
          : 'Đã copy link thiệp mời tốt nghiệp! Gửi ngay qua Zalo/Messenger cho bạn bè nhé 🎉'
      );
    } catch {
      onToast('Không tự copy được — bạn hãy bôi đen link ở khung bên dưới để copy nhé.');
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast('Vui lòng chọn tệp hình ảnh (PNG, JPG, WebP...).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('avatarUrl', reader.result);
        onToast('Đã gắn ảnh tốt nghiệp vào vòng cầu vồng trên thiệp!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetDefault = () => {
    setData({ ...DEFAULT_GRADUATION_INVITATION });
    setEnvelopeResetSignal((n) => n + 1);
    onToast('Đã khôi phục mẫu thư mời tốt nghiệp mặc định!');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Mail size={26} color="#db2777" />
            Tạo Thư Gửi — Thiệp Mời Tốt Nghiệp
            <span className="badge badge-warning" style={{ fontSize: 12.5 }}>
              Hiệu ứng màu mè ✨
            </span>
          </h2>
          <p>
            Thiết kế bức thư mời tham dự Lễ Tốt Nghiệp với phong bì 3D, pháo hoa Canvas, mưa kim tuyến confetti & khung
            hologram 7 sắc — tạo link gửi bạn bè mở trực tiếp toàn màn hình!
          </p>
        </div>

        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              updateField('enableEnvelope', true);
              setEnvelopeResetSignal((n) => n + 1);
            }}
          >
            <MailOpen size={15} /> Xem mở phong bì 3D
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setBurstSignal((n) => n + 1)}
          >
            <PartyPopper size={15} /> Bắn pháo hoa 🎆
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setFullscreen(true)}
          >
            <Maximize2 size={15} /> Xem toàn màn hình
          </button>

          <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyLink}>
            {copiedLink ? <Check size={15} /> : <Copy size={15} />}
            {copiedLink ? 'Đã copy link gửi!' : 'Copy link gửi bạn bè'}
          </button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="letters-studio-grid">
        {/* LEFT PANEL: EDITOR & EFFECT CONTROLS */}
        <div className="letters-editor-col">
          {/* 1. Theme Selector */}
          <div className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 16 }}>
                <Palette size={18} color="#db2777" /> Chọn phong cách màu mè
              </strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleResetDefault}>
                <RotateCcw size={14} /> Mẫu gốc
              </button>
            </div>

            <div className="letters-theme-grid">
              {INVITATION_THEMES.map((theme) => {
                const active = data.theme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    className={`letters-theme-card ${active ? 'active' : ''}`}
                    onClick={() => {
                      updateField('theme', theme.id);
                      setBurstSignal((n) => n + 1);
                    }}
                  >
                    <span className="letters-theme-swatch" style={{ background: theme.swatch }} />
                    <div style={{ textAlign: 'left', minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{theme.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{theme.tagline}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Effect Toggles */}
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                Hiệu ứng hoạt họa bật/tắt:
              </div>
              <div className="letters-toggle-wrap">
                {([
                  ['enableFireworks', '🎆 Pháo hoa'],
                  ['enableConfetti', '🎊 Mưa Confetti'],
                  ['enableEnvelope', '💌 Phong bì 3D'],
                  ['enableTilt3D', '✨ Nghiêng 3D Holo'],
                  ['enableMusic', '🎵 Nhạc chúc mừng'],
                ] as Array<[keyof GraduationInvitationData, string]>).map(([key, label]) => {
                  const checked = Boolean(data[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`letters-fx-pill ${checked ? 'on' : ''}`}
                      onClick={() => updateField(key, !checked as never)}
                    >
                      {label}: <strong>{checked ? 'BẬT' : 'TẮT'}</strong>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Content Form */}
          <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 16 }}>
                <Wand2 size={18} color="#2563eb" /> Nội dung thư mời tốt nghiệp
              </strong>
            </div>

            {/* Quick tone presets */}
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                Chọn nhanh văn phong lời mời:
              </div>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {MESSAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setData((prev) => ({
                        ...prev,
                        message: preset.message,
                        closingNote: preset.closingNote,
                        dressCode: preset.dressCode,
                      }));
                      onToast(`Đã áp dụng mẫu lời mời "${preset.label}"!`);
                    }}
                  >
                    <Sparkles size={13} /> {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="letters-form-grid">
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label">Tiêu đề thiệp</label>
                <input
                  className="input"
                  value={data.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="THƯ MỜI THAM DỰ LỄ TỐT NGHIỆP"
                />
              </div>

              <div>
                <label className="label">Niên khóa / Huy hiệu</label>
                <input
                  className="input"
                  value={data.classYear}
                  onChange={(e) => updateField('classYear', e.target.value)}
                  placeholder="CLASS OF 2026"
                />
              </div>

              <div>
                <label className="label">Dòng phụ tiếng Anh</label>
                <input
                  className="input"
                  value={data.subtitle}
                  onChange={(e) => updateField('subtitle', e.target.value)}
                  placeholder="GRADUATION CEREMONY INVITATION"
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label">Người nhận (Trân trọng kính mời)</label>
                <input
                  className="input"
                  value={data.recipientName}
                  onChange={(e) => updateField('recipientName', e.target.value)}
                  placeholder="VD: Bạn Vy thân mến / Gia đình & Bạn bè..."
                />
              </div>

              <div>
                <label className="label">Tên Tân Cử Nhân / Người mời</label>
                <input
                  className="input"
                  value={data.graduateName}
                  onChange={(e) => updateField('graduateName', e.target.value)}
                  placeholder="Nguyễn Đức Quân"
                />
              </div>

              <div>
                <label className="label">Ngành học / Trường</label>
                <input
                  className="input"
                  value={data.degreeAndSchool}
                  onChange={(e) => updateField('degreeAndSchool', e.target.value)}
                  placeholder="Tân Kỹ sư CNTT · ĐH ..."
                />
              </div>

              <div>
                <label className="label">Giờ tổ chức</label>
                <input
                  className="input"
                  value={data.eventTime}
                  onChange={(e) => updateField('eventTime', e.target.value)}
                  placeholder="08:30 – 11:30"
                />
              </div>

              <div>
                <label className="label">Ngày tổ chức</label>
                <input
                  className="input"
                  value={data.eventDate}
                  onChange={(e) => updateField('eventDate', e.target.value)}
                  placeholder="Chủ Nhật, ngày 20/06/2026"
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label">Địa điểm buổi lễ</label>
                <input
                  className="input"
                  value={data.venue}
                  onChange={(e) => updateField('venue', e.target.value)}
                  placeholder="Hội trường lớn A1 · Cơ sở chính"
                />
              </div>

              <div>
                <label className="label">Dress Code / Lưu ý</label>
                <input
                  className="input"
                  value={data.dressCode}
                  onChange={(e) => updateField('dressCode', e.target.value)}
                  placeholder="Tươi sáng, lịch sự"
                />
              </div>

              <div>
                <label className="label">Số điện thoại liên hệ</label>
                <input
                  className="input"
                  value={data.contactPhone}
                  onChange={(e) => updateField('contactPhone', e.target.value)}
                  placeholder="09xx xxx xxx"
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label">Lời mời tâm huyết</label>
                <textarea
                  className="textarea"
                  rows={4}
                  value={data.message}
                  onChange={(e) => updateField('message', e.target.value)}
                  placeholder="Viết vài dòng ấm áp mời bạn bè / người thân tới chung vui..."
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label">Lời kết (chữ viết tay)</label>
                <input
                  className="input"
                  value={data.closingNote}
                  onChange={(e) => updateField('closingNote', e.target.value)}
                  placeholder="Rất hân hạnh và mong được đón tiếp bạn!"
                />
              </div>

              {/* Optional Graduate Avatar Photo */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label">Ảnh tốt nghiệp / Avatar trên thiệp (tùy chọn)</label>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handlePhotoUpload}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus size={15} /> {data.avatarUrl ? 'Đổi ảnh khác' : 'Chọn ảnh từ máy'}
                  </button>
                  {data.avatarUrl && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => updateField('avatarUrl', '')}
                    >
                      <Trash2 size={14} /> Xóa ảnh (dùng mũ cử nhân)
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: LIVE INTERACTIVE PREVIEW & SHARE BOX */}
        <div className="letters-preview-col">
          <div className="letters-preview-shell">
            <GraduationInvitationView
              data={data}
              externalBurstSignal={burstSignal}
              externalEnvelopeResetSignal={envelopeResetSignal}
              onToast={onToast}
            />
          </div>

          {/* Share Link Card */}
          <div className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
              <strong style={{ fontSize: 15 }}>🔗 Link gửi trực tiếp cho người nhận</strong>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleCopyLink}>
                  {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                  {copiedLink ? 'Đã copy!' : 'Copy link'}
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={14} /> Mở thử tab mới
                </a>
              </div>
            </div>
            <input
              className="input mono"
              style={{ fontSize: 12.5, background: '#f8fafc' }}
              value={shareUrl}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
            />
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>
              Gửi link này cho bạn bè / người thân: họ bấm vào sẽ thấy ngay <strong>phong bì tốt nghiệp 3D</strong> toàn
              màn hình, bấm mở là bung pháo hoa + confetti + lời mời dành riêng cho họ!
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Overlay Modal */}
      {fullscreen && (
        <div className="grad-fullscreen-overlay">
          <button
            type="button"
            className="grad-fullscreen-close"
            onClick={() => setFullscreen(false)}
          >
            <Minimize2 size={16} /> Thoát toàn màn hình (Esc)
          </button>
          <GraduationInvitationView
            data={data}
            standalone
            externalBurstSignal={burstSignal}
            externalEnvelopeResetSignal={envelopeResetSignal}
            onExitStandalone={() => setFullscreen(false)}
            onToast={onToast}
          />
        </div>
      )}
    </div>
  );
};
