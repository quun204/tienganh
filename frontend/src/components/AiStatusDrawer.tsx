import React, { useEffect, useState } from 'react';
import { Cpu, RefreshCw, X } from 'lucide-react';
import { api } from '../api/client';
import type { AiStatusPayload } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
  aiStatus: AiStatusPayload | null;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}

export const AiStatusDrawer: React.FC<Props> = ({ open, onClose, aiStatus, onRefresh, onToast }) => {
  const [status, setStatus] = useState<AiStatusPayload | null>(aiStatus);
  const [statusError, setStatusError] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(false);

  useEffect(() => {
    if (aiStatus) setStatus(aiStatus);
  }, [aiStatus]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCheckingStatus(true);
    api.getAiStatus()
      .then((freshStatus) => {
        if (!cancelled) setStatus(freshStatus);
      })
      .catch((err: unknown) => {
        if (!cancelled) setStatusError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!cancelled) setCheckingStatus(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleRefreshStatus = async () => {
    setCheckingStatus(true);
    setStatusError('');
    try {
      setStatus(await api.getAiStatus());
      onRefresh();
    } catch (err: unknown) {
      setStatusError(err instanceof Error ? err.message : String(err));
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header" style={{ marginBottom: 18 }}>
          <h3 className="card-title" style={{ fontSize: 18 }}>
            <Cpu size={20} color="#2563eb" /> Trung tâm Gemini AI
          </h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {!status ? (
          <div className="card" style={{ background: '#fee2e2', borderColor: '#fecaca', color: '#b91c1c' }}>
            Không lấy được trạng thái Gemini AI.
            {statusError && <div style={{ marginTop: 6, fontSize: 13 }}>{statusError}</div>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="grid-2">
              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-light)', fontWeight: 700 }}>Nhà cung cấp</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>Google Gemini API</div>
                <span className={`badge ${status.whisper.status === 'ready' ? 'badge-success' : 'badge-warning'}`} style={{ marginTop: 8 }}>
                  {status.whisper.status === 'ready' ? 'Đã cấu hình' : 'Thiếu GEMINI_API_KEY'}
                </span>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text-light)', fontWeight: 700 }}>Model</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{status.whisper.configured_model}</div>
                <span className="badge badge-neutral mono" style={{ marginTop: 8 }}>gemini-cloud</span>
              </div>
            </div>
            <div className="card" style={{ background: '#f8fafc', padding: 16, color: 'var(--text-muted)', lineHeight: 1.7 }}>
              Dịch, phiên âm, chấm nói/đọc/viết và chấm nghĩa đều chạy qua Gemini API.
              Tất cả tác vụ AI được gửi tới Gemini API và không chạy model AI trên máy local.
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button type="button" className="btn btn-secondary" onClick={handleRefreshStatus} disabled={checkingStatus}>
            <RefreshCw size={15} className={checkingStatus ? 'spin' : ''} /> Kiểm tra lại
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onToast('Gemini API đang được sử dụng cho tất cả tính năng AI.')}>
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
};
