export type InvitationThemeId = 'rainbow' | 'royal-gold' | 'pastel-sakura' | 'cyber-holo';

export interface GraduationInvitationData {
  theme: InvitationThemeId;
  title: string;
  subtitle: string;
  classYear: string;
  recipientName: string;
  graduateName: string;
  degreeAndSchool: string;
  eventTime: string;
  eventDate: string;
  venue: string;
  dressCode: string;
  contactPhone: string;
  message: string;
  closingNote: string;
  avatarUrl?: string;
  enableFireworks: boolean;
  enableConfetti: boolean;
  enableEnvelope: boolean;
  enableTilt3D: boolean;
  enableMusic: boolean;
}

export interface ThemeMeta {
  id: InvitationThemeId;
  name: string;
  tagline: string;
  swatch: string;
  palette: string[];
}

export const INVITATION_THEMES: ThemeMeta[] = [
  {
    id: 'rainbow',
    name: 'Cầu Vồng Pháo Hoa',
    tagline: 'Viền 7 sắc xoay, pháo hoa rực rỡ, siêu nổi bật',
    swatch: 'linear-gradient(135deg, #ff0080, #ff8c00, #ffd700, #00e5a3, #00c3ff, #8b5cf6)',
    palette: ['#ff2e93', '#ff8c00', '#ffe600', '#00f5a0', '#00d2ff', '#a855f7', '#ffffff'],
  },
  {
    id: 'royal-gold',
    name: 'Hoàng Gia Ánh Kim',
    tagline: 'Xanh đêm vũ trụ, bụi vàng kim tuyến sang trọng',
    swatch: 'linear-gradient(135deg, #0f172a, #1e3a8a, #f59e0b, #fef08a)',
    palette: ['#fbbf24', '#fde047', '#f59e0b', '#38bdf8', '#ffffff', '#f472b6'],
  },
  {
    id: 'pastel-sakura',
    name: 'Kẹo Ngọt Lấp Lánh',
    tagline: 'Hồng sakura, tím lavender, mộng mơ dễ thương',
    swatch: 'linear-gradient(135deg, #f472b6, #c084fc, #38bdf8, #34d399)',
    palette: ['#f472b6', '#fb7185', '#c084fc', '#60a5fa', '#34d399', '#fde047', '#ffffff'],
  },
  {
    id: 'cyber-holo',
    name: 'Hologram Neon 3D',
    tagline: 'Đèn neon disco cyan-tím-hồng cực cháy',
    swatch: 'linear-gradient(135deg, #06b6d4, #ec4899, #8b5cf6, #22d3ee)',
    palette: ['#22d3ee', '#ec4899', '#a855f7', '#facc15', '#4ade80', '#ffffff'],
  },
];

export const DEFAULT_GRADUATION_INVITATION: GraduationInvitationData = {
  theme: 'rainbow',
  title: 'THƯ MỜI THAM DỰ LỄ TỐT NGHIỆP',
  subtitle: 'GRADUATION CEREMONY INVITATION',
  classYear: 'CLASS OF 2026',
  recipientName: 'Bạn thân mến & Những người thương quý',
  graduateName: 'Nguyễn Đức Quân',
  degreeAndSchool: 'Tân Cử Nhân / Kỹ Sư · Khóa 2022 – 2026',
  eventTime: '08:30 – 11:30',
  eventDate: 'Chủ Nhật, ngày 20/06/2026',
  venue: 'Hội trường lớn A1 · Trường Đại học',
  dressCode: 'Tươi sáng, lịch sự — Sẵn sàng chụp 1001 tấm ảnh nhé!',
  contactPhone: '09xx xxx xxx',
  message:
    'Hành trình thanh xuân đại học cuối cùng cũng đã chạm đến cột mốc rực rỡ nhất! Sự có mặt của bạn trong ngày lễ tốt nghiệp sẽ là món quà tuyệt vời, tiếp thêm thật nhiều niềm vui và lưu giữ những khoảnh khắc đáng nhớ nhất của tuổi trẻ. Hẹn gặp bạn tại buổi lễ nhé!',
  closingNote: 'Rất hân hạnh và mong được đón tiếp bạn!',
  avatarUrl: '',
  enableFireworks: true,
  enableConfetti: true,
  enableEnvelope: true,
  enableTilt3D: true,
  enableMusic: true,
};

export const MESSAGE_PRESETS: Array<{ id: string; label: string; message: string; closingNote: string; dressCode: string }> = [
  {
    id: 'friendly',
    label: 'Thân thiết · Vui vẻ',
    message:
      'Vậy là những năm tháng đại học đầy kỷ niệm cuối cùng cũng chính thức khép lại bằng ngày lễ tốt nghiệp thật đặc biệt! Mình cực kỳ mong có sự hiện diện của bạn để cùng cười thật tươi, chụp thật nhiều ảnh đẹp và ghi lại dấu ấn thanh xuân rực rỡ này. Đừng vắng mặt nhé!',
    closingNote: 'Hẹn gặp bạn cùng thật nhiều nụ cười & hoa xinh!',
    dressCode: 'Trang phục thật xinh/bảnh — Chuẩn bị tinh thần chụp ảnh mỏi tay!',
  },
  {
    id: 'formal',
    label: 'Trang trọng · Gia đình',
    message:
      'Trải qua chặng đường học tập đầy nỗ lực và trưởng thành, con/em xin trân trọng kính mời gia đình, thầy cô và quý anh chị đến chung vui trong Lễ Tốt Nghiệp. Sự hiện diện và lời chúc phúc của mọi người là niềm vinh hạnh và nguồn động lực to lớn cho hành trình mới phía trước.',
    closingNote: 'Trân trọng kính mời và chân thành cảm ơn!',
    dressCode: 'Trang phục lịch sự, trang nhã',
  },
  {
    id: 'bilingual',
    label: 'Song ngữ Anh – Việt',
    message:
      'A chapter closes and a bright new journey begins! Hành trình đại học khép lại với biết bao kỷ niệm tuyệt đẹp. I would be truly honored to celebrate this unforgettable Graduation Day with you. Hãy đến chung vui và lưu lại thật nhiều khoảnh khắc rực rỡ cùng mình nhé!',
    closingNote: 'See you at the ceremony · Rất mong được đón tiếp bạn!',
    dressCode: 'Smart & Bright · Đẹp rạng rỡ hết cỡ!',
  },
];

const DRAFT_STORAGE_KEY = 'vyhui-graduation-letter-draft-v1';

export function loadDraftInvitation(): GraduationInvitationData {
  if (typeof window === 'undefined') return { ...DEFAULT_GRADUATION_INVITATION };
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GRADUATION_INVITATION };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_GRADUATION_INVITATION, ...parsed };
  } catch {
    return { ...DEFAULT_GRADUATION_INVITATION };
  }
}

export function saveDraftInvitation(data: GraduationInvitationData) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues (e.g. very large embedded photo)
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ ...data, avatarUrl: '' }));
    } catch {}
  }
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): string {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Compact URL serializer so recipients can open the exact personalized
 * graduation invitation directly via ?invite=... with zero backend storage needed.
 */
export function encodeInvitationToQuery(data: GraduationInvitationData): string {
  const compact = {
    th: data.theme,
    ti: data.title,
    su: data.subtitle,
    cy: data.classYear,
    rn: data.recipientName,
    gn: data.graduateName,
    ds: data.degreeAndSchool,
    et: data.eventTime,
    ed: data.eventDate,
    vn: data.venue,
    dc: data.dressCode,
    cp: data.contactPhone,
    ms: data.message,
    cn: data.closingNote,
    fw: data.enableFireworks ? 1 : 0,
    cf: data.enableConfetti ? 1 : 0,
    ev: data.enableEnvelope ? 1 : 0,
    t3: data.enableTilt3D ? 1 : 0,
    mu: data.enableMusic ? 1 : 0,
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeInvitationFromQuery(token: string): GraduationInvitationData | null {
  try {
    const raw = fromBase64Url(token);
    const c = JSON.parse(raw);
    if (!c || typeof c !== 'object') return null;
    const validThemes: InvitationThemeId[] = ['rainbow', 'royal-gold', 'pastel-sakura', 'cyber-holo'];
    const theme: InvitationThemeId = validThemes.includes(c.th) ? c.th : 'rainbow';
    return {
      theme,
      title: typeof c.ti === 'string' ? c.ti : DEFAULT_GRADUATION_INVITATION.title,
      subtitle: typeof c.su === 'string' ? c.su : DEFAULT_GRADUATION_INVITATION.subtitle,
      classYear: typeof c.cy === 'string' ? c.cy : DEFAULT_GRADUATION_INVITATION.classYear,
      recipientName: typeof c.rn === 'string' ? c.rn : DEFAULT_GRADUATION_INVITATION.recipientName,
      graduateName: typeof c.gn === 'string' ? c.gn : DEFAULT_GRADUATION_INVITATION.graduateName,
      degreeAndSchool: typeof c.ds === 'string' ? c.ds : DEFAULT_GRADUATION_INVITATION.degreeAndSchool,
      eventTime: typeof c.et === 'string' ? c.et : DEFAULT_GRADUATION_INVITATION.eventTime,
      eventDate: typeof c.ed === 'string' ? c.ed : DEFAULT_GRADUATION_INVITATION.eventDate,
      venue: typeof c.vn === 'string' ? c.vn : DEFAULT_GRADUATION_INVITATION.venue,
      dressCode: typeof c.dc === 'string' ? c.dc : DEFAULT_GRADUATION_INVITATION.dressCode,
      contactPhone: typeof c.cp === 'string' ? c.cp : DEFAULT_GRADUATION_INVITATION.contactPhone,
      message: typeof c.ms === 'string' ? c.ms : DEFAULT_GRADUATION_INVITATION.message,
      closingNote: typeof c.cn === 'string' ? c.cn : DEFAULT_GRADUATION_INVITATION.closingNote,
      avatarUrl: '',
      enableFireworks: c.fw !== 0,
      enableConfetti: c.cf !== 0,
      enableEnvelope: c.ev !== 0,
      enableTilt3D: c.t3 !== 0,
      enableMusic: c.mu !== 0,
    };
  } catch {
    return null;
  }
}

export function buildShareableInvitationUrl(data: GraduationInvitationData): string {
  const token = encodeInvitationToQuery(data);
  if (typeof window === 'undefined') return `?invite=${token}`;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('invite', token);
  return url.toString();
}

/**
 * Pure Web Audio API celebratory chime (sparkling graduation fanfare) — zero external assets needed!
 */
export function playCelebrationChime(mode: 'open' | 'rsvp' | 'firework' = 'open') {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const sequences: Record<'open' | 'rsvp' | 'firework', Array<{ freq: number; delay: number; dur: number; gain: number }>> = {
      open: [
        { freq: 523.25, delay: 0.0, dur: 0.35, gain: 0.11 }, // C5
        { freq: 659.25, delay: 0.09, dur: 0.35, gain: 0.11 }, // E5
        { freq: 783.99, delay: 0.18, dur: 0.4, gain: 0.12 }, // G5
        { freq: 987.77, delay: 0.27, dur: 0.45, gain: 0.1 }, // B5
        { freq: 1046.5, delay: 0.36, dur: 0.75, gain: 0.14 }, // C6
        { freq: 1318.51, delay: 0.48, dur: 0.8, gain: 0.1 }, // E6
        { freq: 1567.98, delay: 0.58, dur: 0.95, gain: 0.09 }, // G6
      ],
      rsvp: [
        { freq: 587.33, delay: 0.0, dur: 0.28, gain: 0.12 }, // D5
        { freq: 739.99, delay: 0.08, dur: 0.28, gain: 0.12 }, // F#5
        { freq: 880.0, delay: 0.16, dur: 0.32, gain: 0.12 }, // A5
        { freq: 1174.66, delay: 0.25, dur: 0.65, gain: 0.14 }, // D6
        { freq: 1479.98, delay: 0.36, dur: 0.75, gain: 0.1 }, // F#6
      ],
      firework: [
        { freq: 698.46, delay: 0.0, dur: 0.22, gain: 0.08 },
        { freq: 880.0, delay: 0.06, dur: 0.26, gain: 0.09 },
        { freq: 1396.91, delay: 0.13, dur: 0.4, gain: 0.08 },
      ],
    };

    const notes = sequences[mode];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.delay);
      osc2.frequency.setValueAtTime(n.freq * 2, now + n.delay);

      gain.gain.setValueAtTime(0.0001, now + n.delay);
      gain.gain.exponentialRampToValueAtTime(n.gain, now + n.delay + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + n.dur);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + n.delay);
      osc2.start(now + n.delay);
      osc.stop(now + n.delay + n.dur + 0.05);
      osc2.stop(now + n.delay + n.dur + 0.05);
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1800);
  } catch {
    // Ignore autoplay restrictions gracefully
  }
}
