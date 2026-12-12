import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  Bot,
  Clock,
  Crown,
  Flag,
  FlipVertical2,
  Lightbulb,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Undo2,
  Users,
} from 'lucide-react';
import { ChessPieceSvg, PIECE_LABELS } from './ChessPieces';
import { computeBestChessMove, getCapturedPieces, type ChessDifficulty } from '../../utils/chessAi';

interface Props {
  onToast: (msg: string) => void;
}

type GameMode = 'ai' | 'pvp';
type BoardTheme = 'wood' | 'green' | 'slate';

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

interface GameOverState {
  title: string;
  subtitle: string;
  winner: Color | 'draw';
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const BOARD_THEMES: Record<BoardTheme, { label: string; light: string; dark: string }> = {
  wood: { label: 'Gỗ cổ điển', light: '#f0d9b5', dark: '#b58863' },
  green: { label: 'Giải đấu xanh', light: '#eeeed2', dark: '#769656' },
  slate: { label: 'Đá hiện đại', light: '#e2e8f0', dark: '#64748b' },
};

const TIME_OPTIONS = [
  { label: 'Không giới hạn', seconds: 0 },
  { label: 'Blitz 5 phút', seconds: 300 },
  { label: 'Rapid 10 phút', seconds: 600 },
  { label: '15 phút', seconds: 900 },
];

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getGameOverFromChess(chess: Chess): GameOverState | null {
  if (!chess.isGameOver()) return null;
  if (chess.isCheckmate()) {
    const winner: Color = chess.turn() === 'w' ? 'b' : 'w';
    return {
      title: winner === 'w' ? 'Quân Trắng thắng — Chiếu hết (Checkmate)!' : 'Quân Đen thắng — Chiếu hết (Checkmate)!',
      subtitle: 'Vua đối phương không còn nước đi hợp lệ để thoát chiếu.',
      winner,
    };
  }
  if (chess.isStalemate()) {
    return {
      title: 'Hòa cờ — Hòa Pat (Stalemate)!',
      subtitle: 'Bên đến lượt không bị chiếu nhưng không còn nước đi hợp lệ nào.',
      winner: 'draw',
    };
  }
  if (chess.isThreefoldRepetition()) {
    return {
      title: 'Hòa cờ — Lặp lại thế cờ 3 lần (Threefold Repetition)!',
      subtitle: 'Cùng một thế cờ xuất hiện 3 lần theo luật FIDE.',
      winner: 'draw',
    };
  }
  if (chess.isInsufficientMaterial()) {
    return {
      title: 'Hòa cờ — Không đủ lực lượng chiếu hết (Insufficient Material)!',
      subtitle: 'Cả hai bên không còn đủ quân để có thể chiếu hết đối phương.',
      winner: 'draw',
    };
  }
  return {
    title: 'Hòa cờ — Luật 50 nước đi (Fifty-Move Rule)!',
    subtitle: '50 nước liên tiếp không có ăn quân hoặc đi tốt.',
    winner: 'draw',
  };
}

export const ChessGame: React.FC<Props> = ({ onToast }) => {
  const chessRef = useRef<Chess>(new Chess());

  // Settings
  const [mode, setMode] = useState<GameMode>('ai');
  const [difficulty, setDifficulty] = useState<ChessDifficulty>('medium');
  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [autoFlipPvp, setAutoFlipPvp] = useState(false);
  const [theme, setTheme] = useState<BoardTheme>('wood');
  const [timeControlSec, setTimeControlSec] = useState<number>(0);

  // Live board state
  const [fen, setFen] = useState<string>(() => chessRef.current.fen());
  const [flipped, setFlipped] = useState<boolean>(false);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Move[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [hintMove, setHintMove] = useState<{ from: Square; to: Square; san: string } | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [manualGameOver, setManualGameOver] = useState<GameOverState | null>(null);

  // Clocks
  const [whiteTime, setWhiteTime] = useState<number>(0);
  const [blackTime, setBlackTime] = useState<number>(0);

  const historyRef = useRef<HTMLDivElement | null>(null);

  const chess = chessRef.current;
  const turn: Color = chess.turn();
  const inCheck = chess.inCheck();
  const engineGameOver = getGameOverFromChess(chess);
  const gameOver = manualGameOver || engineGameOver;

  const moveHistory = chess.history({ verbose: true });
  const movePairs = useMemo(() => {
    const pairs: Array<{ moveNumber: number; white: Move; black?: Move }> = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: moveHistory[i],
        black: moveHistory[i + 1],
      });
    }
    return pairs;
  }, [fen]);

  const captured = useMemo(() => getCapturedPieces(chessRef.current), [fen]);

  // Locate checked King square for red glow
  const checkedKingSquare = useMemo<Square | null>(() => {
    if (!inCheck) return null;
    const b = chessRef.current.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (p && p.type === 'k' && p.color === turn) {
          return `${FILES[c]}${RANKS[r]}` as Square;
        }
      }
    }
    return null;
  }, [fen, inCheck, turn]);

  // Auto-scroll move history
  useEffect(() => {
    if (historyRef.current) {
      historyRef.current.scrollTop = historyRef.current.scrollHeight;
    }
  }, [movePairs.length]);

  // Chess clock countdown
  useEffect(() => {
    if (timeControlSec <= 0 || gameOver || moveHistory.length === 0) return;
    const id = window.setInterval(() => {
      if (chessRef.current.turn() === 'w') {
        setWhiteTime((prev) => {
          if (prev <= 1) {
            setManualGameOver({
              title: 'Quân Đen thắng — Hết giờ (Time Out)!',
              subtitle: 'Quân Trắng đã hết thời gian thi đấu.',
              winner: 'b',
            });
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev <= 1) {
            setManualGameOver({
              title: 'Quân Trắng thắng — Hết giờ (Time Out)!',
              subtitle: 'Quân Đen đã hết thời gian thi đấu.',
              winner: 'w',
            });
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timeControlSec, gameOver, moveHistory.length]);

  const announceSpecialMove = useCallback(
    (move: Move) => {
      if (chessRef.current.isCheckmate()) {
        onToast(`Chiếu hết (Checkmate)! ${move.color === 'w' ? 'Quân Trắng' : 'Quân Đen'} chiến thắng!`);
      } else if (chessRef.current.isStalemate()) {
        onToast('Hòa Pat (Stalemate)!');
      } else if (move.san === 'O-O') {
        onToast('Nhập thành cánh Vua (Kingside Castling · O-O)');
      } else if (move.san === 'O-O-O') {
        onToast('Nhập thành cánh Hậu (Queenside Castling · O-O-O)');
      } else if (move.flags.includes('e')) {
        onToast('Bắt tốt qua đường (En Passant)!');
      } else if (move.promotion) {
        onToast(`Phong cấp Tốt thành ${PIECE_LABELS[move.promotion].vi} (${PIECE_LABELS[move.promotion].en})!`);
      } else if (chessRef.current.inCheck()) {
        onToast('Chiếu (Check)!');
      }
    },
    [onToast]
  );

  const commitMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      try {
        const moved = chessRef.current.move({ from, to, promotion });
        if (!moved) return false;
        setFen(chessRef.current.fen());
        setLastMove({ from: moved.from, to: moved.to });
        setSelectedSquare(null);
        setLegalTargets([]);
        setHintMove(null);
        setPendingPromotion(null);
        announceSpecialMove(moved);

        if (mode === 'pvp' && autoFlipPvp && !chessRef.current.isGameOver()) {
          setFlipped(chessRef.current.turn() === 'b');
        }
        return true;
      } catch (_) {
        return false;
      }
    },
    [announceSpecialMove, mode, autoFlipPvp]
  );

  // Trigger AI move automatically when it is AI's turn
  const aiColor: Color = playerColor === 'w' ? 'b' : 'w';
  useEffect(() => {
    if (mode !== 'ai' || gameOver || pendingPromotion) return;
    if (chessRef.current.turn() !== aiColor) return;

    setAiThinking(true);
    const currentFen = chessRef.current.fen();
    const timer = window.setTimeout(() => {
      const best = computeBestChessMove(currentFen, difficulty);
      setAiThinking(false);
      if (best && chessRef.current.fen() === currentFen) {
        commitMove(best.from, best.to, best.promotion);
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
    };
  }, [fen, mode, aiColor, difficulty, gameOver, pendingPromotion, commitMove]);

  const startNewGame = useCallback(
    (
      nextMode: GameMode = mode,
      nextPlayerColor: Color = playerColor,
      nextTimeSec: number = timeControlSec
    ) => {
      chessRef.current = new Chess();
      setFen(chessRef.current.fen());
      setSelectedSquare(null);
      setLegalTargets([]);
      setLastMove(null);
      setHintMove(null);
      setPendingPromotion(null);
      setManualGameOver(null);
      setAiThinking(false);
      setWhiteTime(nextTimeSec);
      setBlackTime(nextTimeSec);
      setFlipped(nextMode === 'ai' && nextPlayerColor === 'b');
    },
    [mode, playerColor, timeControlSec]
  );

  const canHumanControlSquare = (sqColor: Color): boolean => {
    if (gameOver || aiThinking || pendingPromotion) return false;
    if (mode === 'ai') return sqColor === playerColor && turn === playerColor;
    return sqColor === turn;
  };

  const tryMoveOrPromptPromotion = (from: Square, to: Square) => {
    const matchingMoves = chessRef.current.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (matchingMoves.length === 0) return false;

    const isPromotion = matchingMoves.some((m) => Boolean(m.promotion));
    if (isPromotion) {
      setPendingPromotion({ from, to, color: chessRef.current.turn() });
      return true;
    }
    return commitMove(from, to);
  };

  const handleSquareClick = (sq: Square) => {
    if (gameOver || aiThinking || pendingPromotion) return;
    if (mode === 'ai' && turn !== playerColor) return;

    // If a piece is already selected and clicked square is a legal target -> move!
    if (selectedSquare) {
      if (selectedSquare === sq) {
        setSelectedSquare(null);
        setLegalTargets([]);
        return;
      }
      const isLegalDest = legalTargets.some((m) => m.to === sq);
      if (isLegalDest) {
        tryMoveOrPromptPromotion(selectedSquare, sq);
        return;
      }
    }

    // Otherwise try selecting own piece on this square
    const piece = chessRef.current.get(sq);
    if (piece && canHumanControlSquare(piece.color)) {
      const moves = chessRef.current.moves({ square: sq, verbose: true });
      setSelectedSquare(sq);
      setLegalTargets(moves);
    } else {
      setSelectedSquare(null);
      setLegalTargets([]);
    }
  };

  const handleDragStart = (e: React.DragEvent, sq: Square) => {
    const piece = chessRef.current.get(sq);
    if (!piece || !canHumanControlSquare(piece.color)) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('text/plain', sq);
    e.dataTransfer.effectAllowed = 'move';
    setSelectedSquare(sq);
    setLegalTargets(chessRef.current.moves({ square: sq, verbose: true }));
  };

  const handleDrop = (e: React.DragEvent, targetSq: Square) => {
    e.preventDefault();
    const fromSq = (e.dataTransfer.getData('text/plain') || selectedSquare || '') as Square;
    if (!fromSq || fromSq === targetSq) return;
    tryMoveOrPromptPromotion(fromSq, targetSq);
  };

  const handleUndo = () => {
    if (aiThinking || moveHistory.length === 0) return;
    setManualGameOver(null);
    setPendingPromotion(null);
    setSelectedSquare(null);
    setLegalTargets([]);
    setHintMove(null);

    if (mode === 'ai') {
      // Undo back to player's turn cleanly
      chessRef.current.undo();
      if (chessRef.current.turn() !== playerColor && chessRef.current.history().length > 0) {
        chessRef.current.undo();
      }
    } else {
      chessRef.current.undo();
    }

    const hist = chessRef.current.history({ verbose: true });
    const prev = hist.length > 0 ? hist[hist.length - 1] : null;
    setLastMove(prev ? { from: prev.from, to: prev.to } : null);
    setFen(chessRef.current.fen());
    if (mode === 'pvp' && autoFlipPvp) {
      setFlipped(chessRef.current.turn() === 'b');
    }
  };

  const handleHint = () => {
    if (gameOver || aiThinking) return;
    const best = computeBestChessMove(chessRef.current.fen(), 'medium');
    if (!best) return;
    setHintMove({ from: best.from, to: best.to, san: best.san });
    onToast(`Gợi ý AI: ${best.from.toUpperCase()} → ${best.to.toUpperCase()} (${best.san})`);
  };

  const handleResign = () => {
    if (gameOver) return;
    const loser: Color = mode === 'ai' ? playerColor : turn;
    const winner: Color = loser === 'w' ? 'b' : 'w';
    setManualGameOver({
      title: `${winner === 'w' ? 'Quân Trắng' : 'Quân Đen'} thắng — Đối thủ đầu hàng!`,
      subtitle: `${loser === 'w' ? 'Quân Trắng' : 'Quân Đen'} đã xin thua (Resigned).`,
      winner,
    });
  };

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;
  const boardColors = BOARD_THEMES[theme];

  const topColor: Color = flipped ? 'w' : 'b';
  const bottomColor: Color = flipped ? 'b' : 'w';

  const renderPlayerStrip = (side: Color) => {
    const isActive = !gameOver && turn === side;
    const isAiPlayer = mode === 'ai' && side === aiColor;
    const label = isAiPlayer
      ? `AI Cờ Vua (${difficulty === 'easy' ? 'Dễ' : difficulty === 'medium' ? 'Trung bình' : 'Khó'})`
      : mode === 'ai'
        ? `Bạn (${side === 'w' ? 'Quân Trắng' : 'Quân Đen'})`
        : side === 'w'
          ? 'Người chơi 1 (Quân Trắng)'
          : 'Người chơi 2 (Quân Đen)';

    const capPieces = side === 'w' ? captured.whiteCaptured : captured.blackCaptured;
    const capColor: Color = side === 'w' ? 'b' : 'w';
    const advantage = side === 'w' ? captured.whiteAdvantage : -captured.whiteAdvantage;
    const clockSec = side === 'w' ? whiteTime : blackTime;

    return (
      <div className={`chess-player-bar ${isActive ? 'active' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div className={`chess-side-dot ${side === 'w' ? 'white' : 'black'}`} />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 15.5 }}>{label}</strong>
              {isActive && !aiThinking && <span className="badge badge-info">Đến lượt</span>}
              {isAiPlayer && aiThinking && (
                <span className="badge badge-warning">
                  <Loader2 size={13} className="spin" /> Đang tính nước...
                </span>
              )}
            </div>
            <div className="chess-captured-row">
              {capPieces.map((p, idx) => (
                <span key={`${p}-${idx}`} style={{ width: 20, height: 20, display: 'inline-block' }}>
                  <ChessPieceSvg type={p} color={capColor} size={20} />
                </span>
              ))}
              {advantage > 0 && (
                <span className="mono" style={{ fontSize: 13, fontWeight: 800, color: '#15803d', marginLeft: 4 }}>
                  +{advantage}
                </span>
              )}
            </div>
          </div>
        </div>

        {timeControlSec > 0 && (
          <div className={`chess-clock mono ${isActive ? 'running' : ''} ${clockSec <= 30 ? 'low' : ''}`}>
            <Clock size={15} /> {formatClock(clockSec)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Mode & Settings Bar */}
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            {/* Mode Switcher */}
            <div className="tabs">
              <button
                type="button"
                className={`tab-btn ${mode === 'ai' ? 'active' : ''}`}
                onClick={() => {
                  setMode('ai');
                  startNewGame('ai', playerColor, timeControlSec);
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Bot size={16} /> Đánh với AI
                </span>
              </button>
              <button
                type="button"
                className={`tab-btn ${mode === 'pvp' ? 'active' : ''}`}
                onClick={() => {
                  setMode('pvp');
                  startNewGame('pvp', 'w', timeControlSec);
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Users size={16} /> Đánh với Người (2P)
                </span>
              </button>
            </div>

            {/* AI Controls */}
            {mode === 'ai' && (
              <>
                <select
                  className="select"
                  style={{ width: 'auto', padding: '8px 12px', fontSize: 14.5 }}
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as ChessDifficulty)}
                  aria-label="Độ khó AI"
                >
                  <option value="easy">AI Dễ (~800 ELO)</option>
                  <option value="medium">AI Trung bình (~1300 ELO)</option>
                  <option value="hard">AI Khó (~1700 ELO)</option>
                </select>

                <select
                  className="select"
                  style={{ width: 'auto', padding: '8px 12px', fontSize: 14.5 }}
                  value={playerColor}
                  onChange={(e) => {
                    const nextColor = e.target.value as Color;
                    setPlayerColor(nextColor);
                    startNewGame('ai', nextColor, timeControlSec);
                  }}
                  aria-label="Chọn màu quân"
                >
                  <option value="w">Bạn cầm quân Trắng (Đi trước)</option>
                  <option value="b">Bạn cầm quân Đen (AI đi trước)</option>
                </select>
              </>
            )}

            {/* PvP auto flip toggle */}
            {mode === 'pvp' && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 14.5, cursor: 'pointer', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={autoFlipPvp}
                  onChange={(e) => setAutoFlipPvp(e.target.checked)}
                />
                Tự xoay bàn cờ mỗi lượt
              </label>
            )}

            {/* Time Control */}
            <select
              className="select"
              style={{ width: 'auto', padding: '8px 12px', fontSize: 14.5 }}
              value={timeControlSec}
              onChange={(e) => {
                const sec = Number(e.target.value);
                setTimeControlSec(sec);
                startNewGame(mode, playerColor, sec);
              }}
              aria-label="Thời gian mỗi bên"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={t.seconds} value={t.seconds}>
                  {t.label}
                </option>
              ))}
            </select>

            {/* Theme */}
            <select
              className="select"
              style={{ width: 'auto', padding: '8px 12px', fontSize: 14.5 }}
              value={theme}
              onChange={(e) => setTheme(e.target.value as BoardTheme)}
              aria-label="Màu bàn cờ"
            >
              {Object.entries(BOARD_THEMES).map(([k, v]) => (
                <option key={k} value={k}>
                  Bàn cờ: {v.label}
                </option>
              ))}
            </select>
          </div>

          <button type="button" className="btn btn-primary" onClick={() => startNewGame()}>
            <RotateCcw size={16} /> Ván mới
          </button>
        </div>
      </div>

      {/* Main 2-Column Chess Arena */}
      <div className="chess-arena">
        {/* Left: Chessboard + Player Strips */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {renderPlayerStrip(topColor)}

          <div className="chess-board-shell">
            <div className="chess-board" role="grid" aria-label="Bàn cờ vua 8x8">
              {displayRanks.map((rank, rIdx) =>
                displayFiles.map((file, fIdx) => {
                  const sq = `${file}${rank}` as Square;
                  const piece = chess.get(sq);
                  const isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 0;
                  const isSelected = selectedSquare === sq;
                  const targetMove = legalTargets.find((m) => m.to === sq);
                  const isLastFromOrTo = lastMove?.from === sq || lastMove?.to === sq;
                  const isHint = hintMove?.from === sq || hintMove?.to === sq;
                  const isKingChecked = checkedKingSquare === sq;
                  const canDrag = Boolean(piece && canHumanControlSquare(piece.color));

                  return (
                    <div
                      key={sq}
                      role="gridcell"
                      className={`chess-square ${isSelected ? 'selected' : ''} ${
                        isLastFromOrTo ? 'last-move' : ''
                      } ${isHint ? 'hint-square' : ''} ${isKingChecked ? 'in-check' : ''}`}
                      style={{
                        backgroundColor: isLight ? boardColors.light : boardColors.dark,
                      }}
                      onClick={() => handleSquareClick(sq)}
                      onDragOver={(e) => {
                        if (targetMove) e.preventDefault();
                      }}
                      onDrop={(e) => handleDrop(e, sq)}
                    >
                      {/* Rank label on leftmost column */}
                      {fIdx === 0 && (
                        <span
                          className="chess-coord rank"
                          style={{ color: isLight ? boardColors.dark : boardColors.light }}
                        >
                          {rank}
                        </span>
                      )}

                      {/* File label on bottommost row */}
                      {rIdx === 7 && (
                        <span
                          className="chess-coord file"
                          style={{ color: isLight ? boardColors.dark : boardColors.light }}
                        >
                          {file}
                        </span>
                      )}

                      {/* Legal move indicator */}
                      {targetMove && !piece && <span className="chess-move-dot" />}
                      {targetMove && piece && <span className="chess-capture-ring" />}

                      {/* Piece SVG */}
                      {piece && (
                        <div
                          className={`chess-piece-wrap ${canDrag ? 'draggable' : ''}`}
                          draggable={canDrag}
                          onDragStart={(e) => handleDragStart(e, sq)}
                        >
                          <ChessPieceSvg type={piece.type} color={piece.color} />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Pawn Promotion Modal Overlay */}
            {pendingPromotion && (
              <div className="chess-promo-backdrop">
                <div className="chess-promo-card">
                  <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 12, textAlign: 'center' }}>
                    Phong cấp Tốt (Pawn Promotion) — Chọn quân:
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                    {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((promoPiece) => (
                      <button
                        key={promoPiece}
                        type="button"
                        className="chess-promo-btn"
                        onClick={() => commitMove(pendingPromotion.from, pendingPromotion.to, promoPiece)}
                      >
                        <ChessPieceSvg type={promoPiece} color={pendingPromotion.color} size={52} />
                        <span style={{ fontWeight: 700, fontSize: 14 }}>{PIECE_LABELS[promoPiece].vi}</span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ marginTop: 10, width: '100%' }}
                    onClick={() => setPendingPromotion(null)}
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}
          </div>

          {renderPlayerStrip(bottomColor)}
        </div>

        {/* Right: Game Status, Controls, Move History, FIDE Rules */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Game Over or Live Status Banner */}
          {gameOver ? (
            <div
              className="card"
              style={{
                background: gameOver.winner === 'draw' ? '#fffbeb' : '#f0fdf4',
                borderColor: gameOver.winner === 'draw' ? '#fcd34d' : '#86efac',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                <Crown size={24} color={gameOver.winner === 'draw' ? '#b45309' : '#15803d'} />
                <strong style={{ fontSize: 18 }}>{gameOver.title}</strong>
              </div>
              <p style={{ margin: '0 0 14px', fontSize: 14.5, color: 'var(--text-muted)' }}>{gameOver.subtitle}</p>
              <button type="button" className="btn btn-primary" onClick={() => startNewGame()}>
                <RotateCcw size={16} /> Chơi ván mới ngay
              </button>
            </div>
          ) : (
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <strong style={{ fontSize: 16.5 }}>Trạng thái ván đấu</strong>
                <span className={`badge ${inCheck ? 'badge-danger' : 'badge-info'}`}>
                  {inCheck
                    ? `⚠ ${turn === 'w' ? 'Trắng' : 'Đen'} đang bị Chiếu!`
                    : `Lượt: ${turn === 'w' ? 'Quân Trắng' : 'Quân Đen'}`}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={moveHistory.length === 0 || aiThinking}
                  onClick={handleUndo}
                >
                  <Undo2 size={16} /> Đi lại (Undo)
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setFlipped((f) => !f)}
                >
                  <FlipVertical2 size={16} /> Xoay bàn cờ
                </button>
                <button
                  type="button"
                  className="btn btn-teal"
                  disabled={aiThinking}
                  onClick={handleHint}
                >
                  <Lightbulb size={16} /> Gợi ý nước đi
                </button>
                <button type="button" className="btn btn-danger" onClick={handleResign}>
                  <Flag size={16} /> Xin thua
                </button>
              </div>
            </div>
          )}

          {/* Move History Table */}
          <div className="card" style={{ padding: 18 }}>
            <div className="card-header" style={{ marginBottom: 10 }}>
              <h3 className="card-title" style={{ fontSize: 16.5 }}>
                Biên bản nước đi ({moveHistory.length} lượt)
              </h3>
            </div>
            <div ref={historyRef} className="chess-history-box">
              {movePairs.length === 0 ? (
                <div style={{ color: 'var(--text-light)', fontSize: 14.5, padding: '14px 4px' }}>
                  Chưa có nước đi nào. Bấm hoặc kéo quân Trắng (ví dụ Tốt e2 → e4) để bắt đầu!
                </div>
              ) : (
                <table className="chess-history-table mono">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Trắng</th>
                      <th>Đen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movePairs.map((pair) => (
                      <tr key={pair.moveNumber}>
                        <td style={{ color: 'var(--text-light)' }}>{pair.moveNumber}.</td>
                        <td style={{ fontWeight: 700 }}>{pair.white.san}</td>
                        <td style={{ fontWeight: 700 }}>{pair.black?.san || ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Standard FIDE Rules Card */}
          <div className="card" style={{ padding: 18, background: '#f8fafc' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 15.5, marginBottom: 10 }}>
              <ShieldCheck size={18} color="#0d9488" /> Luật Cờ Vua Chuẩn Quốc Tế (FIDE)
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.7 }}>
              <li>
                <strong>Nhập thành (Castling):</strong> Chọn Vua đi 2 ô về phía Xe (cánh Vua <code>O-O</code> hoặc cánh Hậu <code>O-O-O</code>) khi chưa di chuyển và không bị chiếu qua đường đi.
              </li>
              <li>
                <strong>Bắt tốt qua đường (En Passant):</strong> Tự động cho phép ăn chéo khi tốt đối phương vừa tiến 2 ô ngang hàng.
              </li>
              <li>
                <strong>Phong cấp (Promotion):</strong> Khi Tốt đi tới hàng cuối, hiện bảng chọn phong Hậu / Xe / Tượng / Mã.
              </li>
              <li>
                <strong>Chiếu hết & Hòa chuẩn:</strong> Tự động kiểm tra Chiếu hết, Hòa Pat (Stalemate), Lặp 3 lần, Không đủ lực lượng và Luật 50 nước.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
