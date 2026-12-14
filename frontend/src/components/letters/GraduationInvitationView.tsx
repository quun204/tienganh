import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Heart,
  MailOpen,
  MapPin,
  PartyPopper,
  Phone,
  Shirt,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  INVITATION_THEMES,
  playCelebrationChime,
  type GraduationInvitationData,
} from '../../utils/invitationShare';
import { CelebrationCanvas, type CelebrationCanvasHandle } from './CelebrationCanvas';

interface Props {
  data: GraduationInvitationData;
  standalone?: boolean;
  externalBurstSignal?: number;
  externalEnvelopeResetSignal?: number;
  onExitStandalone?: () => void;
  onToast?: (msg: string) => void;
}

interface FloatingWish {
  id: number;
  text: string;
  leftPct: number;
}

const FLOATING_ICONS = ['🎓', '✨', '🎉', '🌟', '💐', '🎊', '📜', '💫', '🎆', '🏆'];

const QUICK_WISHES = [
  '🎓 Chúc mừng tốt nghiệp!',
  '🌟 Tương lai rực rỡ nhé!',
  '💐 Quá xuất sắc luôn!',
  '🥂 Hẹn chụp 1001 tấm ảnh!',
];

export const GraduationInvitationView: React.FC<Props> = ({
  data,
  standalone = false,
  externalBurstSignal = 0,
  externalEnvelopeResetSignal = 0,
  onExitStandalone,
  onToast,
}) => {
  const canvasRef = useRef<CelebrationCanvasHandle | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [envelopePhase, setEnvelopePhase] = useState<'sealed' | 'opening' | 'opened'>(
    data.enableEnvelope ? 'sealed' : 'opened'
  );
  const [rsvpConfirmed, setRsvpConfirmed] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(data.enableMusic);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [floatingWishes, setFloatingWishes] = useState<FloatingWish[]>([]);
  const wishCounterRef = useRef(0);

  const themeMeta = useMemo(
    () => INVITATION_THEMES.find((t) => t.id === data.theme) || INVITATION_THEMES[0],
    [data.theme]
  );

  // Sync envelope toggle from studio controls
  useEffect(() => {
    if (!data.enableEnvelope) {
      setEnvelopePhase('opened');
    }
  }, [data.enableEnvelope]);

  useEffect(() => {
    setMusicEnabled(data.enableMusic);
  }, [data.enableMusic]);

  // External burst button from studio toolbar
  useEffect(() => {
    if (externalBurstSignal > 0) {
      canvasRef.current?.launchMegaSalvo();
      if (musicEnabled) playCelebrationChime('firework');
    }
  }, [externalBurstSignal]);

  // External envelope replay button from studio toolbar
  useEffect(() => {
    if (externalEnvelopeResetSignal > 0) {
      setEnvelopePhase('sealed');
      setRsvpConfirmed(false);
    }
  }, [externalEnvelopeResetSignal]);

  // Initial subtle celebratory burst when opened directly without envelope
  useEffect(() => {
    if (envelopePhase === 'opened') {
      const t = window.setTimeout(() => {
        canvasRef.current?.launchCornerCannons();
      }, 240);
      return () => window.clearTimeout(t);
    }
  }, [envelopePhase]);

  const handleOpenEnvelope = () => {
    if (envelopePhase !== 'sealed') return;
    setEnvelopePhase('opening');
    if (musicEnabled) playCelebrationChime('open');
    canvasRef.current?.launchMegaSalvo();
    window.setTimeout(() => {
      setEnvelopePhase('opened');
    }, 680);
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only trigger click firework when clicking background or card gently (ignore buttons)
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea')) return;
    canvasRef.current?.launchFirework(e.clientX, e.clientY, true);
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!data.enableTilt3D || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const ry = (x - 0.5) * 12;
    const rx = (0.5 - y) * 10;
    setTilt({ rx, ry, gx: x * 100, gy: y * 100, active: true });
  };

  const handleCardMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const handleConfirmRsvp = () => {
    setRsvpConfirmed(true);
    canvasRef.current?.launchMegaSalvo();
    if (musicEnabled) playCelebrationChime('rsvp');
    spawnFloatingWish('🎉 Hẹn gặp nhau tại Lễ Tốt Nghiệp!');
    onToast?.('Tuyệt vời! Đã xác nhận tham dự — Bắn pháo hoa ăn mừng thôi! 🎆');
  };

  const spawnFloatingWish = (text: string) => {
    const id = ++wishCounterRef.current;
    const leftPct = 14 + Math.random() * 72;
    setFloatingWishes((prev) => [...prev.slice(-10), { id, text, leftPct }]);
    canvasRef.current?.launchFirework(undefined, undefined, true);
    if (musicEnabled) playCelebrationChime('firework');
    window.setTimeout(() => {
      setFloatingWishes((prev) => prev.filter((w) => w.id !== id));
    }, 3200);
  };

  const isOpened = envelopePhase === 'opened';

  return (
    <div
      className={`grad-stage theme-${data.theme} ${standalone ? 'grad-stage-standalone' : ''}`}
      onClick={handleStageClick}
    >
      {/* Animated colorful aurora glow blobs */}
      <div className="grad-aurora-orb orb-1" aria-hidden="true" />
      <div className="grad-aurora-orb orb-2" aria-hidden="true" />
      <div className="grad-aurora-orb orb-3" aria-hidden="true" />

      {/* Drifting festive graduation icons */}
      <div className="grad-floating-layer" aria-hidden="true">
        {FLOATING_ICONS.map((icon, idx) => (
          <span
            key={idx}
            className="grad-float-item"
            style={{
              left: `${(idx * 10.3 + 4) % 94}%`,
              animationDelay: `${(idx * 0.85) % 6}s`,
              animationDuration: `${7 + (idx % 5) * 1.6}s`,
              fontSize: `${18 + (idx % 3) * 7}px`,
            }}
          >
            {icon}
          </span>
        ))}
      </div>

      {/* Interactive Fireworks & Confetti Canvas */}
      <CelebrationCanvas
        ref={canvasRef}
        palette={themeMeta.palette}
        enableFireworks={data.enableFireworks}
        enableConfetti={data.enableConfetti}
        active={isOpened || envelopePhase === 'opening'}
      />

      {/* Floating sent wish bubbles */}
      <div className="grad-wish-layer" aria-hidden="true">
        {floatingWishes.map((w) => (
          <div key={w.id} className="grad-wish-bubble" style={{ left: `${w.leftPct}%` }}>
            {w.text}
          </div>
        ))}
      </div>

      {/* Standalone shared-link top action bar */}
      {standalone && (
        <div className="grad-standalone-bar">
          <button
            type="button"
            className="grad-glass-btn"
            onClick={() => {
              canvasRef.current?.launchMegaSalvo();
              if (musicEnabled) playCelebrationChime('firework');
            }}
          >
            <PartyPopper size={16} /> Bắn pháo hoa
          </button>
          <button
            type="button"
            className="grad-glass-btn"
            onClick={() => setMusicEnabled((v) => !v)}
            title="Bật/tắt âm thanh chúc mừng"
          >
            {musicEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {musicEnabled ? 'Âm thanh: BẬT' : 'Âm thanh: TẮT'}
          </button>
          {onExitStandalone && (
            <button type="button" className="grad-glass-btn grad-glass-btn-accent" onClick={onExitStandalone}>
              <Sparkles size={16} /> Tạo thiệp của riêng bạn
            </button>
          )}
        </div>
      )}

      {/* VIEW 1: 3D SEALED MAGICAL ENVELOPE */}
      {!isOpened ? (
        <div className="grad-envelope-scene">
          <div className="grad-envelope-kicker">
            <Sparkles size={16} /> Bạn có một bức thư mời tốt nghiệp siêu đặc biệt!
          </div>

          <div
            className={`grad-envelope-wrap ${envelopePhase === 'opening' ? 'is-opening' : ''}`}
            onClick={handleOpenEnvelope}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpenEnvelope();
              }
            }}
          >
            <div className="grad-envelope-glow" />
            <div className="grad-envelope-body">
              <div className="grad-envelope-letter-peek">
                <span className="grad-peek-cap">🎓</span>
                <strong>{data.classYear || 'CLASS OF 2026'}</strong>
                <span>{data.graduateName}</span>
              </div>

              <div className="grad-envelope-flap" />
              <div className="grad-envelope-pocket" />

              <div className="grad-envelope-front-info">
                <span className="grad-envelope-to-label">THÂN GỬI</span>
                <div className="grad-envelope-to-name">{data.recipientName || 'Bạn thân mến'}</div>
              </div>

              <button
                type="button"
                className="grad-wax-seal"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenEnvelope();
                }}
              >
                <GraduationCap size={28} />
                <span>MỞ THIỆP</span>
              </button>
            </div>
          </div>

          <div className="grad-envelope-hint">
            Bấm vào con dấu <strong>MỞ THIỆP 🎓</strong> để bung pháo hoa & mở thư mời
          </div>
        </div>
      ) : (
        /* VIEW 2: FULL ANIMATED RAINBOW HOLOGRAPHIC INVITATION CARD */
        <div
          ref={cardRef}
          className="grad-card-perspective"
          onMouseMove={handleCardMouseMove}
          onMouseLeave={handleCardMouseLeave}
          style={{
            transform: data.enableTilt3D
              ? `perspective(1200px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
              : undefined,
          }}
        >
          <div className="grad-card-rainbow-frame">
            <div className="grad-card-inner">
              {/* Holographic rainbow mouse-tracking glare */}
              {data.enableTilt3D && (
                <div
                  className="grad-holo-sheen"
                  style={{
                    opacity: tilt.active ? 0.55 : 0.18,
                    background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.52), rgba(255,0,180,0.18) 28%, rgba(0,230,255,0.18) 54%, transparent 72%)`,
                  }}
                />
              )}

              {/* Corner sparkly ornaments */}
              <span className="grad-corner-sparkle tl">✦</span>
              <span className="grad-corner-sparkle tr">✦</span>
              <span className="grad-corner-sparkle bl">✦</span>
              <span className="grad-corner-sparkle br">✦</span>

              {/* Top Emblem / Photo */}
              <div className="grad-emblem-row">
                <div className="grad-emblem-ring">
                  {data.avatarUrl ? (
                    <img src={data.avatarUrl} alt={data.graduateName} className="grad-avatar-img" />
                  ) : (
                    <div className="grad-cap-badge">
                      <GraduationCap size={42} />
                    </div>
                  )}
                </div>
              </div>

              {/* Class Year Shimmer Pill */}
              {data.classYear && (
                <div className="grad-class-pill">
                  <Sparkles size={14} />
                  <span>{data.classYear}</span>
                  <Sparkles size={14} />
                </div>
              )}

              {/* Grand Shimmering Title */}
              <h1 className="grad-main-title">{data.title || 'THƯ MỜI THAM DỰ LỄ TỐT NGHIỆP'}</h1>
              {data.subtitle && <div className="grad-sub-title">{data.subtitle}</div>}

              {/* Decorative Rainbow Divider */}
              <div className="grad-divider">
                <span className="grad-divider-line" />
                <span className="grad-divider-gem">🎓</span>
                <span className="grad-divider-line" />
              </div>

              {/* Recipient Ribbon */}
              <div className="grad-recipient-box">
                <span className="grad-recipient-label">TRÂN TRỌNG KÍNH MỜI</span>
                <div className="grad-recipient-name">{data.recipientName || 'Bạn thân mến'}</div>
              </div>

              {/* Graduate Name Hero */}
              <div className="grad-graduate-hero">
                <div className="grad-graduate-prefix">Đến chung vui Lễ Tốt Nghiệp của</div>
                <div className="grad-graduate-name">{data.graduateName || 'Tân Cử Nhân'}</div>
                {data.degreeAndSchool && <div className="grad-degree-line">{data.degreeAndSchool}</div>}
              </div>

              {/* Heartfelt Message Box */}
              {data.message && (
                <div className="grad-message-card">
                  <p>{data.message}</p>
                </div>
              )}

              {/* Event Info Cards */}
              <div className="grad-info-grid">
                <div className="grad-info-tile">
                  <div className="grad-info-icon icon-pink">
                    <Clock size={18} />
                  </div>
                  <div>
                    <div className="grad-info-label">Thời gian</div>
                    <div className="grad-info-value">{data.eventTime || '08:30'}</div>
                  </div>
                </div>

                <div className="grad-info-tile">
                  <div className="grad-info-icon icon-amber">
                    <Calendar size={18} />
                  </div>
                  <div>
                    <div className="grad-info-label">Ngày tổ chức</div>
                    <div className="grad-info-value">{data.eventDate || 'Đang cập nhật'}</div>
                  </div>
                </div>

                <div className="grad-info-tile">
                  <div className="grad-info-icon icon-cyan">
                    <MapPin size={18} />
                  </div>
                  <div>
                    <div className="grad-info-label">Địa điểm</div>
                    <div className="grad-info-value">{data.venue || 'Hội trường lớn'}</div>
                  </div>
                </div>

                <div className="grad-info-tile">
                  <div className="grad-info-icon icon-violet">
                    <Shirt size={18} />
                  </div>
                  <div>
                    <div className="grad-info-label">Dress Code / Lưu ý</div>
                    <div className="grad-info-value">{data.dressCode || 'Tươi sáng, lịch sự'}</div>
                  </div>
                </div>
              </div>

              {data.contactPhone && (
                <div className="grad-contact-strip">
                  <Phone size={15} />
                  <span>
                    Liên hệ đón tiếp / chụp ảnh: <strong>{data.contactPhone}</strong>
                  </span>
                </div>
              )}

              {/* Closing Script Note */}
              {data.closingNote && <div className="grad-closing-script">{data.closingNote}</div>}

              {/* Interactive RSVP & Fireworks Actions */}
              <div className="grad-action-row">
                <button
                  type="button"
                  className={`grad-cta-primary ${rsvpConfirmed ? 'confirmed' : ''}`}
                  onClick={handleConfirmRsvp}
                >
                  {rsvpConfirmed ? <CheckCircle2 size={18} /> : <Heart size={18} />}
                  {rsvpConfirmed ? 'Đã chốt lịch tham dự! 🎉' : 'Chắc chắn sẽ đến dự! 🎉'}
                </button>

                <button
                  type="button"
                  className="grad-cta-secondary"
                  onClick={() => {
                    canvasRef.current?.launchMegaSalvo();
                    if (musicEnabled) playCelebrationChime('firework');
                  }}
                >
                  <PartyPopper size={17} /> Bắn pháo hoa 🎆
                </button>

                {data.enableEnvelope && (
                  <button
                    type="button"
                    className="grad-cta-ghost"
                    onClick={() => setEnvelopePhase('sealed')}
                    title="Đóng phong bì để xem lại hiệu ứng mở thư 3D"
                  >
                    <MailOpen size={16} /> Mở lại phong bì
                  </button>
                )}
              </div>

              {/* Quick tap celebratory wishes */}
              <div className="grad-wish-bar">
                <span className="grad-wish-bar-title">Thả lời chúc bay lên:</span>
                <div className="grad-wish-chips">
                  {QUICK_WISHES.map((wish) => (
                    <button
                      key={wish}
                      type="button"
                      className="grad-wish-chip"
                      onClick={() => spawnFloatingWish(wish)}
                    >
                      {wish}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grad-click-tip">
                💡 Mẹo: Chạm bất kỳ đâu trên nền thiệp để tự tay bắn pháo hoa màu mè!
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
