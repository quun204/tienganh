import React, { useState } from 'react';
import { ArrowLeft, Crown, Gamepad2, Grid3X3, Sparkles } from 'lucide-react';
import { ChessGame } from '../components/chess/ChessGame';
import { ChessPieceSvg } from '../components/chess/ChessPieces';

interface Props {
  onToast: (msg: string) => void;
}

type ActiveGameId = 'hub' | 'chess';

export const GamesPage: React.FC<Props> = ({ onToast }) => {
  const [activeGame, setActiveGame] = useState<ActiveGameId>('chess');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h2>
            {activeGame === 'chess' ? 'Trò chơi · Cờ Vua Chuẩn Quốc Tế' : 'Khu vực Trò chơi giải trí & Tư duy'}
          </h2>
          <p>
            {activeGame === 'chess'
              ? 'Thư giãn sau giờ học tiếng Anh với bàn cờ vua sắc nét, đầy đủ luật FIDE (Nhập thành, Bắt tốt qua đường, Phong cấp) — chơi với AI 3 cấp độ hoặc 2 người.'
              : 'Tuyển tập các trò chơi trí tuệ giúp giải trí và rèn luyện tư duy ngay trong hệ thống.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {activeGame !== 'hub' ? (
            <button type="button" className="btn btn-secondary" onClick={() => setActiveGame('hub')}>
              <ArrowLeft size={16} /> Danh sách trò chơi
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setActiveGame('chess')}>
              <Crown size={16} /> Chơi Cờ Vua ngay
            </button>
          )}
        </div>
      </div>

      {/* Games Hub Catalog */}
      {activeGame === 'hub' && (
        <div className="grid-3">
          {/* Chess Card — Active & Ready */}
          <div
            className="card"
            style={{
              borderColor: '#93c5fd',
              background: 'linear-gradient(180deg, #ffffff, #eff6ff)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              cursor: 'pointer',
            }}
            onClick={() => setActiveGame('chess')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 14,
                  background: '#dbeafe',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <ChessPieceSvg type="n" color="w" size={44} />
              </div>
              <span className="badge badge-success">Sẵn sàng chơi</span>
            </div>

            <div>
              <h3 style={{ margin: 0, fontSize: 21 }}>Cờ Vua Quốc Tế (Chess)</h3>
              <p style={{ margin: '6px 0 0', fontSize: 15, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Bàn cờ & quân cờ Staunton sắc nét, luật chuẩn FIDE đầy đủ (Nhập thành, Bắt tốt qua đường, Phong cấp, Hòa Pat), 2 chế độ Đánh với AI (3 mức khó) & Đánh với Người (2P).
              </p>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 'auto' }}
              onClick={(e) => {
                e.stopPropagation();
                setActiveGame('chess');
              }}
            >
              <Gamepad2 size={17} /> Vào bàn Cờ Vua
            </button>
          </div>

          {/* Extensible Hub Placeholders */}
          <div className="card" style={{ background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 14, opacity: 0.85 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 14,
                  background: '#f1f5f9',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Sparkles size={28} color="#7c3aed" />
              </div>
              <span className="badge badge-neutral">Sắp ra mắt</span>
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 20 }}>Wordle Tiếng Anh</h3>
              <p style={{ margin: '6px 0 0', fontSize: 15, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Đoán từ vựng tiếng Anh 5 chữ cái mỗi ngày kết nối trực tiếp với kho từ vựng TOEIC của bạn.
              </p>
            </div>
          </div>

          <div className="card" style={{ background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 14, opacity: 0.85 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 14,
                  background: '#f1f5f9',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Grid3X3 size={28} color="#0d9488" />
              </div>
              <span className="badge badge-neutral">Sắp ra mắt</span>
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 20 }}>Cờ Caro 5 Ô (Gomoku)</h3>
              <p style={{ margin: '6px 0 0', fontSize: 15, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Cờ Caro 15×15 đối kháng với AI hoặc 2 người chơi ngay trên trình duyệt.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Active Chess Game */}
      {activeGame === 'chess' && <ChessGame onToast={onToast} />}
    </div>
  );
};
