import React, { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Languages, Loader2, Volume2, X } from 'lucide-react';
import { api, speakEnglish } from '../api/client';

interface Props {
  enabled: boolean;
  onToast: (msg: string) => void;
}

interface PopupState {
  text: string;
  context: string;
  top: number;
  left: number;
  loading: boolean;
  translationVi: string;
  noteVi?: string;
  engine?: string;
  error?: string;
}

const translationCache = new Map<string, { translation_vi: string; note_vi?: string; engine: string }>();

function looksEnglish(text: string): boolean {
  const letters = text.match(/[A-Za-z]/g) || [];
  const viAccents =
    text.match(/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/gi) || [];
  // Require at least 2 ASCII English letters and not predominantly Vietnamese accented text
  return letters.length >= 2 && viAccents.length <= letters.length * 0.15;
}

export const GlobalSelectionTranslator: React.FC<Props> = ({ enabled, onToast }) => {
  const [popup, setPopup] = useState<PopupState | null>(null);
  const [saving, setSaving] = useState(false);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setPopup(null);
      return;
    }

    const handleSelection = (ev: MouseEvent | KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target && popupRef.current && popupRef.current.contains(target)) {
        return;
      }
      // Do not interfere when editing inside inputs/textareas
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      window.setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
          return;
        }
        const rawText = sel.toString().replace(/\s+/g, ' ').trim();
        if (rawText.length < 2 || rawText.length > 350 || !looksEnglish(rawText)) {
          return;
        }

        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (!rect || (rect.width === 0 && rect.height === 0)) return;

        // Extract surrounding sentence/paragraph for optional context
        const containerText = (range.commonAncestorContainer.textContent || '').replace(/\s+/g, ' ').trim();
        const context = containerText.length <= 260 ? containerText : '';

        const popupWidth = 370;
        const clampedLeft = Math.max(
          16,
          Math.min(window.innerWidth - popupWidth - 16, rect.left + rect.width / 2 - popupWidth / 2)
        );
        const placeBelow = rect.top < 200;
        const clampedTop = placeBelow
          ? Math.min(window.innerHeight - 190, rect.bottom + 12)
          : Math.max(16, rect.top - 165);

        const cacheKey = rawText.toLowerCase();
        const cached = translationCache.get(cacheKey);
        if (cached) {
          setPopup({
            text: rawText,
            context,
            top: clampedTop,
            left: clampedLeft,
            loading: false,
            translationVi: cached.translation_vi,
            noteVi: cached.note_vi,
            engine: cached.engine,
          });
          return;
        }

        const currentReqId = ++reqIdRef.current;
        setPopup({
          text: rawText,
          context,
          top: clampedTop,
          left: clampedLeft,
          loading: true,
          translationVi: '',
        });

        api
          .translateText(rawText, context || undefined)
          .then((res) => {
            if (reqIdRef.current !== currentReqId) return;
            translationCache.set(cacheKey, res);
            setPopup((prev) =>
              prev
                ? {
                    ...prev,
                    loading: false,
                    translationVi: res.translation_vi || '(Chưa có bản dịch)',
                    noteVi: res.note_vi,
                    engine: res.engine,
                  }
                : null
            );
          })
          .catch((err: any) => {
            if (reqIdRef.current !== currentReqId) return;
            setPopup((prev) =>
              prev ? { ...prev, loading: false, error: err.message || 'Lỗi dịch Gemini' } : null
            );
          });
      }, 20);
    };

    const handleMouseDown = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target && popupRef.current && popupRef.current.contains(target)) return;
      setPopup(null);
    };

    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setPopup(null);
    };

    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mouseup', handleSelection);
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled]);

  if (!popup) return null;

  const handleSaveVocab = async () => {
    setSaving(true);
    try {
      const saved = await api.createWord({
        word: popup.text,
        meaningVi: popup.translationVi || undefined,
        exampleEn: popup.context && popup.context !== popup.text ? popup.context : '',
        source: 'highlight-popup',
      });
      onToast(`Đã lưu "${saved.word}" (${saved.meaningVi}) vào Từ vựng!`);
    } catch (err: any) {
      onToast(`Không lưu được từ: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      ref={popupRef}
      className="selection-popup"
      style={{ top: `${popup.top}px`, left: `${popup.left}px` }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="selection-popup-header">
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13.5, color: '#1d4ed8' }}>
          <Languages size={16} /> Gemini Dịch nhanh
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ padding: 4 }}
          onClick={() => setPopup(null)}
          aria-label="Đóng"
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ fontWeight: 700, fontSize: 16, color: '#0f172a', marginBottom: 8, lineHeight: 1.4 }}>
        “{popup.text}”
      </div>

      {popup.loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569', fontSize: 14.5, padding: '6px 0' }}>
          <Loader2 size={16} className="spin" color="#2563eb" /> Đang dịch bằng Gemini...
        </div>
      ) : popup.error ? (
        <div style={{ color: '#b91c1c', fontSize: 14 }}>{popup.error}</div>
      ) : (
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#0f766e', lineHeight: 1.5 }}>
            {popup.translationVi}
          </div>
          {popup.noteVi && (
            <div style={{ fontSize: 13.5, color: '#475569', marginTop: 4 }}>{popup.noteVi}</div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 12, paddingTop: 10, borderTop: '1px solid #e2e8f0' }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => speakEnglish(popup.text, 0.9)}
        >
          <Volume2 size={15} /> Phát âm
        </button>
        <button
          type="button"
          className="btn btn-teal btn-sm"
          disabled={saving || popup.loading}
          onClick={handleSaveVocab}
        >
          <BookmarkPlus size={15} /> {saving ? 'Đang lưu...' : 'Lưu Từ vựng'}
        </button>
      </div>
    </div>
  );
};
