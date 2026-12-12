import { Chess, type Color, type Move, type PieceSymbol } from 'chess.js';

export type ChessDifficulty = 'easy' | 'medium' | 'hard';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-Square Tables from White's perspective (index 0 = a8 ... index 63 = h1)
const PAWN_PST = [
   0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
   5,  5, 10, 27, 27, 10,  5,  5,
   0,  0,  0, 24, 24,  0,  0,  0,
   5, -5,-10,  0,  0,-10, -5,  5,
   5, 10, 10,-20,-20, 10, 10,  5,
   0,  0,  0,  0,  0,  0,  0,  0,
];

const KNIGHT_PST = [
 -50,-40,-30,-30,-30,-30,-40,-50,
 -40,-20,  0,  0,  0,  0,-20,-40,
 -30,  0, 10, 15, 15, 10,  0,-30,
 -30,  5, 15, 20, 20, 15,  5,-30,
 -30,  0, 15, 20, 20, 15,  0,-30,
 -30,  5, 10, 15, 15, 10,  5,-30,
 -40,-20,  0,  5,  5,  0,-20,-40,
 -50,-40,-30,-30,-30,-30,-40,-50,
];

const BISHOP_PST = [
 -20,-10,-10,-10,-10,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5, 10, 10,  5,  0,-10,
 -10,  5,  5, 10, 10,  5,  5,-10,
 -10,  0, 10, 10, 10, 10,  0,-10,
 -10, 10, 10, 10, 10, 10, 10,-10,
 -10,  5,  0,  0,  0,  0,  5,-10,
 -20,-10,-10,-10,-10,-10,-10,-20,
];

const ROOK_PST = [
   0,  0,  0,  0,  0,  0,  0,  0,
   5, 10, 10, 10, 10, 10, 10,  5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
   0,  0,  0,  5,  5,  0,  0,  0,
];

const QUEEN_PST = [
 -20,-10,-10, -5, -5,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5,  5,  5,  5,  0,-10,
  -5,  0,  5,  5,  5,  5,  0, -5,
   0,  0,  5,  5,  5,  5,  0, -5,
 -10,  5,  5,  5,  5,  5,  0,-10,
 -10,  0,  5,  0,  0,  0,  0,-10,
 -20,-10,-10, -5, -5,-10,-10,-20,
];

const KING_MID_PST = [
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -20,-30,-30,-40,-40,-30,-30,-20,
 -10,-20,-20,-20,-20,-20,-20,-10,
  20, 20,  0,  0,  0,  0, 20, 20,
  20, 30, 10,  0,  0, 10, 30, 20,
];

const KING_END_PST = [
 -50,-40,-30,-20,-20,-30,-40,-50,
 -30,-20,-10,  0,  0,-10,-20,-30,
 -30,-10, 20, 30, 30, 20,-10,-30,
 -30,-10, 30, 40, 40, 30,-10,-30,
 -30,-10, 30, 40, 40, 30,-10,-30,
 -30,-10, 20, 30, 30, 20,-10,-30,
 -30,-30,  0,  0,  0,  0,-30,-30,
 -50,-30,-30,-30,-30,-30,-30,-50,
];

function getPstValue(type: PieceSymbol, color: Color, row: number, col: number, isEndgame: boolean): number {
  // Mirror vertically for Black so index 0 is Black's 8th rank (opponent's back rank)
  const r = color === 'w' ? row : 7 - row;
  const idx = r * 8 + col;
  switch (type) {
    case 'p':
      return PAWN_PST[idx];
    case 'n':
      return KNIGHT_PST[idx];
    case 'b':
      return BISHOP_PST[idx];
    case 'r':
      return ROOK_PST[idx];
    case 'q':
      return QUEEN_PST[idx];
    case 'k':
      return isEndgame ? KING_END_PST[idx] : KING_MID_PST[idx];
  }
}

/**
 * Evaluates the board from White's perspective (+ = White advantage, - = Black advantage).
 */
export function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
    return 0;
  }

  const board = chess.board();
  let nonPawnMaterial = 0;
  let whiteBishops = 0;
  let blackBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.type !== 'p' && p.type !== 'k') {
        nonPawnMaterial += PIECE_VALUES[p.type];
      }
      if (p.type === 'b') {
        if (p.color === 'w') whiteBishops++;
        else blackBishops++;
      }
    }
  }

  const isEndgame = nonPawnMaterial <= 2600;
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const val = PIECE_VALUES[p.type] + getPstValue(p.type, p.color, r, c, isEndgame);
      score += p.color === 'w' ? val : -val;
    }
  }

  // Bishop pair bonus
  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;

  return score;
}

function scoreMoveOrder(move: Move): number {
  let score = 0;
  if (move.captured) {
    // MVV-LVA: prefer capturing valuable piece with cheaper piece
    score += 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece];
  }
  if (move.promotion) {
    score += PIECE_VALUES[move.promotion] * 8;
  }
  if (move.san.includes('+')) score += 60;
  if (move.san === 'O-O' || move.san === 'O-O-O') score += 50;
  return score;
}

function quiescence(chess: Chess, alpha: number, beta: number, maximizing: boolean, qDepth: number): number {
  const standPat = evaluateBoard(chess);
  if (qDepth <= 0 || chess.isGameOver()) {
    return standPat;
  }

  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  const tacticalMoves = chess
    .moves({ verbose: true })
    .filter((m) => Boolean(m.captured || m.promotion))
    .sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  for (const move of tacticalMoves) {
    chess.move(move);
    const score = quiescence(chess, alpha, beta, !maximizing, qDepth - 1);
    chess.undo();

    if (maximizing) {
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    } else {
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
  }

  return maximizing ? alpha : beta;
}

function minimax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  useQuiescence: boolean,
  deadline: number
): number {
  if (chess.isGameOver()) {
    if (chess.isCheckmate()) {
      return chess.turn() === 'w' ? -90000 - depth * 100 : 90000 + depth * 100;
    }
    return 0;
  }

  if (depth <= 0 || Date.now() >= deadline) {
    return useQuiescence && Date.now() < deadline
      ? quiescence(chess, alpha, beta, maximizing, 2)
      : evaluateBoard(chess);
  }

  const moves = chess.moves({ verbose: true }).sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  if (maximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = minimax(chess, depth - 1, alpha, beta, false, useQuiescence, deadline);
      chess.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const ev = minimax(chess, depth - 1, alpha, beta, true, useQuiescence, deadline);
      chess.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

/**
 * Computes the best legal move for the current side to move using Alpha-Beta Minimax.
 */
export function computeBestChessMove(fen: string, difficulty: ChessDifficulty = 'medium'): Move | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  const isWhite = chess.turn() === 'w';
  const ordered = moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  // Instant mate-in-1 check (< 5ms)
  for (const move of ordered) {
    chess.move(move);
    const isMate = chess.isCheckmate();
    chess.undo();
    if (isMate) return move;
  }

  const depth = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3;
  const useQuiescence = difficulty === 'hard';
  const deadline = Date.now() + (difficulty === 'hard' ? 650 : 350);

  const scored: Array<{ move: Move; score: number }> = [];
  let rootAlpha = -Infinity;
  let rootBeta = Infinity;

  for (const move of ordered) {
    chess.move(move);
    const rawScore = minimax(
      chess,
      depth - 1,
      difficulty === 'hard' ? rootAlpha : -Infinity,
      difficulty === 'hard' ? rootBeta : Infinity,
      !isWhite,
      useQuiescence,
      deadline
    );
    chess.undo();

    if (difficulty === 'hard') {
      if (isWhite && rawScore > rootAlpha) rootAlpha = rawScore;
      if (!isWhite && rawScore < rootBeta) rootBeta = rawScore;
    }

    const perspectiveScore = isWhite ? rawScore : -rawScore;
    scored.push({ move, score: perspectiveScore });
  }

  scored.sort((a, b) => b.score - a.score);

  // Instant checkmate always played even on Easy
  if (scored[0].score > 80000) {
    return scored[0].move;
  }

  if (difficulty === 'easy') {
    // Pick among top 4 reasonable moves with slight randomness so beginners can win
    const poolSize = Math.min(4, scored.length);
    const chosen = scored[Math.floor(Math.random() * poolSize)];
    return chosen.move;
  }

  if (difficulty === 'medium') {
    // Pick randomly only among moves within 18 centipawns of the best move (natural opening variety)
    const best = scored[0].score;
    const nearBest = scored.filter((s) => best - s.score <= 18);
    return nearBest[Math.floor(Math.random() * nearBest.length)].move;
  }

  // Hard: pick strongest move (tiny tie-break only within 5cp)
  const best = scored[0].score;
  const topTies = scored.filter((s) => best - s.score <= 5);
  return topTies[Math.floor(Math.random() * topTies.length)].move;
}

export function getCapturedPieces(chess: Chess): {
  whiteCaptured: PieceSymbol[];
  blackCaptured: PieceSymbol[];
  whiteAdvantage: number;
} {
  const initial: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const currentW: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const currentB: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };

  for (const row of chess.board()) {
    for (const p of row) {
      if (!p) continue;
      if (p.color === 'w') currentW[p.type]++;
      else currentB[p.type]++;
    }
  }

  const order: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];
  const whiteCaptured: PieceSymbol[] = []; // Black pieces captured by White
  const blackCaptured: PieceSymbol[] = []; // White pieces captured by Black

  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const t of order) {
    whiteMaterial += currentW[t] * (PIECE_VALUES[t] / 100);
    blackMaterial += currentB[t] * (PIECE_VALUES[t] / 100);

    const missingBlack = Math.max(0, initial[t] - currentB[t]);
    for (let i = 0; i < missingBlack; i++) whiteCaptured.push(t);

    const missingWhite = Math.max(0, initial[t] - currentW[t]);
    for (let i = 0; i < missingWhite; i++) blackCaptured.push(t);
  }

  return {
    whiteCaptured,
    blackCaptured,
    whiteAdvantage: Math.round(whiteMaterial - blackMaterial),
  };
}
