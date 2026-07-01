// ai.js
// Connect Four AI: Minimax with Alpha-Beta Pruning + heuristic evaluation.
//
// WHY THESE TECHNIQUES?
// Connect Four has a branching factor up to 7 and a game tree far too large
// to search exhaustively from the opening. So we do a *depth-limited* search:
// look ahead a fixed number of moves, and at the leaves use a heuristic
// function to estimate how good the position is. Alpha-Beta Pruning lets us
// skip exploring branches that cannot possibly affect the final decision,
// which makes a deeper search feasible.

// ---------------------------------------------------------------------------
// SEARCH DEPTH
// ---------------------------------------------------------------------------
// SEARCH_DEPTH = 5 means the AI looks 5 plies ahead (AI move, human reply,
// AI move, human reply, AI move). At depth 5 the worst-case node count is
// 7^5 = 16,807, but alpha-beta with center-first move ordering typically
// prunes 50-80% of that, so a move decision finishes in tens of milliseconds.
// Depth 6-7 plays stronger but starts to feel slow without further tricks
// (transposition tables, iterative deepening). Depth 5 is the sweet spot
// for a class assignment: clearly intelligent play, instant feel.
const SEARCH_DEPTH = 5;

// Length of an in-a-row needed to win.
const WIN_LENGTH = 4;

// Sentinel scores for terminal states. We use a large finite number rather
// than Infinity so that we can still add/subtract `depth` to prefer faster
// wins and slower losses (see minimax base case).
const WIN_SCORE = 1_000_000;

// ---------------------------------------------------------------------------
// HEURISTIC EVALUATION
// ---------------------------------------------------------------------------
// scorePosition returns a number that estimates how good `board` is for
// `piece`. Positive = good for `piece`, negative = good for the opponent.
//
// It has two components:
//   1. CENTER COLUMN BONUS — pieces in column 3 are worth a flat +3 each.
//      The center column participates in the most possible 4-in-a-rows
//      (horizontal, vertical, and both diagonals), so controlling it is
//      strategically valuable.
//   2. WINDOW SCORING — slide a 4-cell window over every row, column, and
//      diagonal. For each window, count how many of our pieces and the
//      opponent's pieces it contains, then score per evaluateWindow below.
//
// Summing all of these gives a single "how good is this position for me"
// number that minimax uses at the leaves of its search tree.
function scorePosition(board, piece) {
  let score = 0;
  const opponent = piece === AI ? HUMAN : AI;

  // --- 1. Center column control ---
  const centerCol = Math.floor(COLS / 2); // = 3
  let centerCount = 0;
  for (let r = 0; r < ROWS; r++) {
    if (board[r][centerCol] === piece) centerCount++;
  }
  score += centerCount * 3;

  // --- 2. Window scoring in all four directions ---

  // Horizontal: every row, every starting column where a 4-window fits.
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - WIN_LENGTH; c++) {
      const window = [board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]];
      score += evaluateWindow(window, piece, opponent);
    }
  }

  // Vertical: every column, every starting row where a 4-window fits.
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - WIN_LENGTH; r++) {
      const window = [board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]];
      score += evaluateWindow(window, piece, opponent);
    }
  }

  // Diagonal ↘ (down-right).
  for (let r = 0; r <= ROWS - WIN_LENGTH; r++) {
    for (let c = 0; c <= COLS - WIN_LENGTH; c++) {
      const window = [board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]];
      score += evaluateWindow(window, piece, opponent);
    }
  }

  // Diagonal ↗ (up-right) — start from the bottom of the window and go up.
  for (let r = WIN_LENGTH - 1; r < ROWS; r++) {
    for (let c = 0; c <= COLS - WIN_LENGTH; c++) {
      const window = [board[r][c], board[r-1][c+1], board[r-2][c+2], board[r-3][c+3]];
      score += evaluateWindow(window, piece, opponent);
    }
  }

  return score;
}

// Score a single 4-cell window from `piece`'s perspective.
// The numbers are tuned so that:
//   - Completing a 4-in-a-row dominates everything (+100 in-window; the
//     terminal +WIN_SCORE in minimax dominates further).
//   - A 3-in-a-row with one empty cell is a real threat (+5).
//   - A 2-in-a-row with two empties is a developing position (+2).
//   - Blocking an opponent's 3-in-a-row is worth -4 (slightly LESS than
//     making our own +5 so the AI prefers winning to merely blocking when
//     both are available on the same turn).
//   - A window with both colors in it is dead — neither side can complete
//     a 4-in-a-row through it, so it scores 0.
function evaluateWindow(window, piece, opponent) {
  let pieceCount    = 0;
  let opponentCount = 0;
  let emptyCount    = 0;

  for (const cell of window) {
    if      (cell === piece)    pieceCount++;
    else if (cell === opponent) opponentCount++;
    else                        emptyCount++;
  }

  // Mixed window — useless to both sides.
  if (pieceCount > 0 && opponentCount > 0) return 0;

  if (pieceCount === 4)                       return 100;
  if (pieceCount === 3 && emptyCount === 1)   return 5;
  if (pieceCount === 2 && emptyCount === 2)   return 2;
  if (opponentCount === 3 && emptyCount === 1) return -4;

  return 0;
}

// True when the search should stop and return a score: someone has won,
// or the board is full.
function isTerminal(board) {
  return checkWin(board, HUMAN) || checkWin(board, AI) || isBoardFull(board);
}

// ---------------------------------------------------------------------------
// MINIMAX WITH ALPHA-BETA PRUNING
// ---------------------------------------------------------------------------
// Standard textbook minimax:
//   - Maximizing player = AI (yellow). It wants the HIGHEST score.
//   - Minimizing player = human (red). It wants the LOWEST score.
// Alpha = best score the maximizer can guarantee so far.
// Beta  = best score the minimizer can guarantee so far.
// When alpha >= beta, the current branch can never influence the final
// decision (the other player would steer away from it), so we prune.
//
// `nodeCounter` is an object {n: 0} so it can be mutated by reference
// across recursive calls — used purely for the stats label in the UI.
function minimax(board, depth, alpha, beta, maximizingPlayer, nodeCounter) {
  nodeCounter.n++;

  const validMoves = getValidMoves(board);
  const terminal = isTerminal(board);

  // --- Base cases ---
  if (terminal) {
    if (checkWin(board, AI))    return { column: null, score:  WIN_SCORE + depth }; // win sooner = higher score
    if (checkWin(board, HUMAN)) return { column: null, score: -WIN_SCORE - depth }; // lose later  = less bad
    return { column: null, score: 0 }; // draw
  }
  if (depth === 0) {
    return { column: null, score: scorePosition(board, AI) };
  }

  // --- Move ordering: try center columns first ---
  // Alpha-beta prunes more aggressively when the best move is examined
  // first. In Connect Four, central columns are usually strongest, so
  // ordering moves by distance from the center gives much better cutoffs.
  const center = Math.floor(COLS / 2);
  validMoves.sort((a, b) => Math.abs(a - center) - Math.abs(b - center));

  if (maximizingPlayer) {
    let bestScore = -Infinity;
    let bestCol = validMoves[0]; // fallback, ensures we never return null
    for (const col of validMoves) {
      const child = cloneBoard(board);
      dropPiece(child, col, AI);
      const { score } = minimax(child, depth - 1, alpha, beta, false, nodeCounter);
      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
      alpha = Math.max(alpha, bestScore);
      if (alpha >= beta) break; // beta cutoff
    }
    return { column: bestCol, score: bestScore };
  } else {
    let bestScore = Infinity;
    let bestCol = validMoves[0];
    for (const col of validMoves) {
      const child = cloneBoard(board);
      dropPiece(child, col, HUMAN);
      const { score } = minimax(child, depth - 1, alpha, beta, true, nodeCounter);
      if (score < bestScore) {
        bestScore = score;
        bestCol = col;
      }
      beta = Math.min(beta, bestScore);
      if (alpha >= beta) break; // alpha cutoff
    }
    return { column: bestCol, score: bestScore };
  }
}

// Public entry point for main.js. Wraps the search and gathers stats.
function getBestMove(board) {
  const nodeCounter = { n: 0 };
  const start = performance.now();
  const { column, score } = minimax(
    board,
    SEARCH_DEPTH,
    -Infinity, Infinity,
    true,           // AI is the maximizing player
    nodeCounter
  );
  const timeMs = performance.now() - start;
  return { column, score, nodes: nodeCounter.n, timeMs };
}
