// board.js
// Pure game-state logic for Connect Four.
// No DOM, no AI — just the rules of the board so the rest of the code
// (UI and AI) can be built and tested on top of it.

const ROWS = 6;
const COLS = 7;

// Piece values. Using small integers keeps the board cheap to copy
// and easy to compare. 0 = empty cell.
const EMPTY = 0;
const HUMAN = 1; // red
const AI    = 2; // yellow

// Create an empty 6x7 board as a 2D array of zeros.
// board[row][col] — row 0 is the TOP row, row 5 is the BOTTOM row.
function createBoard() {
  const board = [];
  for (let r = 0; r < ROWS; r++) {
    board.push(new Array(COLS).fill(EMPTY));
  }
  return board;
}

// A column is playable if its top cell (row 0) is still empty.
function isValidMove(board, col) {
  return col >= 0 && col < COLS && board[0][col] === EMPTY;
}

// List of column indices the current player can legally drop into.
function getValidMoves(board) {
  const moves = [];
  for (let c = 0; c < COLS; c++) {
    if (isValidMove(board, c)) moves.push(c);
  }
  return moves;
}

// Find the lowest empty row in a column (where the piece will land).
// Returns -1 if the column is full.
function getNextOpenRow(board, col) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === EMPTY) return r;
  }
  return -1;
}

// Drop a piece into the column. Mutates the board.
// Returns the row it landed in, or -1 if the column is full.
function dropPiece(board, col, piece) {
  const row = getNextOpenRow(board, col);
  if (row === -1) return -1;
  board[row][col] = piece;
  return row;
}

// Check whether `piece` has four in a row anywhere on the board.
// Strategy: from every cell, look in 4 directions (→, ↓, ↘, ↙).
// We don't need the other 4 directions because they're just the
// reverse of these and would be redundant.
function checkWin(board, piece) {
  const directions = [
    [0, 1],   // horizontal  →
    [1, 0],   // vertical    ↓
    [1, 1],   // diagonal    ↘
    [1, -1],  // diagonal    ↙
  ];

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== piece) continue;
      for (const [dr, dc] of directions) {
        // End cell of the 4-in-a-row must still be on the board.
        const endR = r + 3 * dr;
        const endC = c + 3 * dc;
        if (endR < 0 || endR >= ROWS || endC < 0 || endC >= COLS) continue;

        if (
          board[r + dr][c + dc] === piece &&
          board[r + 2 * dr][c + 2 * dc] === piece &&
          board[r + 3 * dr][c + 3 * dc] === piece
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

// Draw = no legal moves left and nobody has won.
// (Callers should check win first; isDraw alone just checks "board full".)
function isBoardFull(board) {
  for (let c = 0; c < COLS; c++) {
    if (board[0][c] === EMPTY) return false;
  }
  return true;
}

// Deep copy — needed by the AI so it can simulate moves on a scratch
// board without disturbing the real game state.
function cloneBoard(board) {
  return board.map(row => row.slice());
}
