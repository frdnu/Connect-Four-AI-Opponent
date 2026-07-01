// main.js
// Game flow + DOM. Owns the live board state, handles clicks, calls the AI,
// renders pieces and stats, and shows the win/draw banner.

// ---- Game state ----
let board;          // current 2D board array (single source of truth)
let gameOver;       // true once someone wins or the board fills
let aiThinking;     // blocks input while the AI is searching

// ---- DOM refs (filled on DOMContentLoaded) ----
let boardEl, statusEl, statsEl, bannerEl, bannerTextEl, restartBtn;

// ---- Setup ----
document.addEventListener('DOMContentLoaded', () => {
  boardEl      = document.getElementById('board');
  statusEl     = document.getElementById('status');
  statsEl      = document.getElementById('stats');
  bannerEl     = document.getElementById('banner');
  bannerTextEl = document.getElementById('banner-text');
  restartBtn   = document.getElementById('restart');

  restartBtn.addEventListener('click', startNewGame);
  startNewGame();
});

function startNewGame() {
  board = createBoard();
  gameOver = false;
  aiThinking = false;
  statsEl.textContent = 'Stats will appear here after the AI moves.';
  bannerEl.classList.add('hidden');
  setStatus('Your turn (red). Click a column to drop a piece.');
  renderBoard();
}

// ---- Rendering ----
// We rebuild the cells once (on new game) and then just toggle classes on
// the disc elements to reflect the board array. Each column is a clickable
// vertical strip so the user can click anywhere in the column.
function renderBoard() {
  boardEl.innerHTML = '';
  for (let c = 0; c < COLS; c++) {
    const colEl = document.createElement('div');
    colEl.className = 'column';
    colEl.dataset.col = c;
    colEl.addEventListener('click', () => onColumnClick(c));

    for (let r = 0; r < ROWS; r++) {
      const cellEl = document.createElement('div');
      cellEl.className = 'cell';
      const disc = document.createElement('div');
      disc.className = 'disc';
      disc.dataset.row = r;
      disc.dataset.col = c;
      cellEl.appendChild(disc);
      colEl.appendChild(cellEl);
    }
    boardEl.appendChild(colEl);
  }
  paintAllDiscs();
}

// Sync the disc visuals with the board array. Called after every move.
function paintAllDiscs() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const disc = boardEl.querySelector(`.disc[data-row="${r}"][data-col="${c}"]`);
      disc.classList.remove('red', 'yellow', 'dropped');
      if (board[r][c] === HUMAN) disc.classList.add('red');
      if (board[r][c] === AI)    disc.classList.add('yellow');
    }
  }
}

// Add the "dropped" class to a single disc to trigger the CSS fall animation.
function animateDrop(row, col, piece) {
  const disc = boardEl.querySelector(`.disc[data-row="${row}"][data-col="${col}"]`);
  disc.classList.remove('red', 'yellow');
  disc.classList.add(piece === HUMAN ? 'red' : 'yellow');
  // Force a reflow so the animation re-triggers when the class is toggled.
  void disc.offsetWidth;
  disc.classList.add('dropped');
}

// ---- Input ----
function onColumnClick(col) {
  if (gameOver || aiThinking) return;
  if (!isValidMove(board, col)) return;

  const row = dropPiece(board, col, HUMAN);
  animateDrop(row, col, HUMAN);

  if (checkWin(board, HUMAN)) {
    endGame('You win! 🔴');
    return;
  }
  if (isBoardFull(board)) {
    endGame("It's a draw.");
    return;
  }

  // Hand off to the AI. We defer with setTimeout so the human's piece is
  // visibly painted before the AI's "thinking" pause begins.
  aiThinking = true;
  setStatus('AI is thinking…');
  setTimeout(aiMove, 50);
}

// ---- AI turn ----
function aiMove() {
  const { column, nodes, timeMs } = getBestMove(board);
  const row = dropPiece(board, column, AI);
  animateDrop(row, column, AI);

  statsEl.textContent =
    `AI played column ${column + 1} · nodes explored: ${nodes.toLocaleString()} · ` +
    `time: ${timeMs.toFixed(1)} ms · depth: ${SEARCH_DEPTH}`;

  if (checkWin(board, AI)) {
    endGame('AI wins! 🟡');
    return;
  }
  if (isBoardFull(board)) {
    endGame("It's a draw.");
    return;
  }

  aiThinking = false;
  setStatus('Your turn (red).');
}

// ---- End-of-game ----
function endGame(message) {
  gameOver = true;
  aiThinking = false;
  setStatus(message);
  bannerTextEl.textContent = message;
  bannerEl.classList.remove('hidden');
}

function setStatus(text) {
  statusEl.textContent = text;
}
