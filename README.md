# Connect Four AI Opponent

A browser-based Connect Four game where you play (red) against an AI (yellow)
powered by the **Minimax algorithm with Alpha-Beta Pruning** and a
**heuristic board-evaluation function**.

Built for an Artificial Intelligence course assignment (Assignment 4, CLO 3)
in plain HTML, CSS, and JavaScript — no frameworks, no build step, no server.

---

## How to run

Just open `index.html` in any modern browser.

```bash
# macOS
open index.html

# Linux
xdg-open index.html

# Windows
start index.html
```

That's it. There is nothing to install or compile.

---

## Project structure

```
connect-four-ai-opponent/
├── index.html     # Markup: board container, status line, stats, restart button.
├── style.css      # Visual design: blue board, red/yellow discs, drop animation.
├── board.js       # Game rules: board state, valid moves, win/draw detection.
├── ai.js          # Minimax + alpha-beta pruning + heuristic evaluation.
├── main.js        # DOM rendering, click handling, game flow, stats display.
└── README.md      # This file.
```

The JavaScript is intentionally split by responsibility so each file can be
explained on its own.

---

## AI techniques used

### 1. Minimax algorithm

The AI views the game as a tree. Each node is a board position; each branch
is a possible move. Two players alternate:

- **Maximizing player (AI):** chooses the move that leads to the highest
  evaluation score.
- **Minimizing player (human):** assumed to choose the move that leads to
  the lowest score (worst for the AI).

The algorithm recurses through the tree assuming both players play
optimally, then propagates scores back up.

Because the full Connect Four game tree is enormous, the search is
**depth-limited** to a fixed number of plies (`SEARCH_DEPTH = 5`).

### 2. Alpha-Beta Pruning

A standard optimization on top of minimax. We maintain two bounds:

- **`alpha`** — the best (highest) score the maximizer can already guarantee.
- **`beta`** — the best (lowest) score the minimizer can already guarantee.

Inside any node, as soon as `alpha >= beta` the remaining children can be
skipped: the parent would never let play reach this branch, so its score
cannot influence the final decision. This dramatically reduces the number
of nodes explored — typically by 50–80% with good move ordering — without
ever changing the final move chosen.

We also use **center-first move ordering**: legal moves are sorted by
distance from the center column before being explored. The strongest moves
are almost always central in Connect Four, so examining them first sets a
strong `alpha` early and lets the algorithm prune the weaker siblings.

### 3. Heuristic board-evaluation function

Because we can't search all the way to the end of the game, the leaves of
the depth-limited tree are scored with a heuristic. It estimates "how good
is this non-terminal position for the AI" by combining:

- **Center column bonus.** Each AI piece in the center column (column 3)
  is worth +3. The center participates in more potential four-in-a-rows
  than any other column.
- **Window scoring.** Slide every 4-cell window (horizontal, vertical,
  both diagonals) across the board. For each window:

  | Window contents                    | Score |
  | ---------------------------------- | ----- |
  | 4 AI pieces                        | +100  |
  | 3 AI pieces + 1 empty              | +5    |
  | 2 AI pieces + 2 empties            | +2    |
  | 3 opponent pieces + 1 empty        | −4    |
  | Mixed (both colors)                | 0     |

  The block-threat penalty (−4) is intentionally *smaller* than the
  build-threat reward (+5) so that, if both creating our own 4 and
  blocking the opponent's 4 are available, the AI prefers to **win**
  rather than merely block.

Terminal states (a confirmed win / loss / draw discovered during search)
return `±WIN_SCORE ± depth`. Adding `depth` to the score makes the AI
prefer **faster wins and slower losses** — without it, all winning lines
would look equal and the AI might delay an obvious win.

---

## Search depth choice

`SEARCH_DEPTH = 5` (defined at the top of `ai.js`). Trade-off:

- Worst-case node count at depth 5: 7⁵ = 16,807.
  With alpha-beta + center-first ordering this is pruned to a few thousand.
  → instant feel (typically 10–50 ms per move).
- Depth 5 gives the AI enough lookahead to consistently block 3-in-a-row
  threats and set up its own multi-step combinations.
- Depth 6–7 plays noticeably stronger but starts to feel laggy without
  further optimizations (transposition tables, iterative deepening, more
  aggressive pruning), which would push the implementation beyond what
  is reasonable to defend in a viva.

You can change the depth on a single line in `ai.js`.

---

## What is displayed

- **Turn indicator** above the board.
- **Drop animation** when either side plays.
- **Win / draw banner** with a "Play again" button.
- **Stats line** under the board after each AI move:
  - Column the AI chose
  - Number of search-tree nodes explored
  - Time taken (ms)
  - Search depth used
- **Restart button** at the bottom of the page.

---

## Algorithm walkthrough (for documentation / viva)

1. **Human clicks a column** → `dropPiece` mutates the board → check win/draw.
2. If the game is not over, control transfers to the AI:
   `getBestMove(board)` is called.
3. `getBestMove` invokes `minimax(board, depth=5, α=-∞, β=+∞, maximizing=true)`.
4. `minimax` recursively:
   - returns immediately if a terminal state is reached or `depth == 0`,
   - otherwise generates legal moves, orders them center-first, simulates
     each on a cloned board, recurses with the perspective flipped, and
     applies alpha-beta cutoffs.
5. The column at the root with the best backed-up score is returned along
   with `nodes` and `timeMs` for display.
6. The AI plays that column, the UI animates the drop, and the game
   continues or ends.

---

## Files I expect to be asked to explain line-by-line

`ai.js` — minimax, alpha-beta cutoffs, `evaluateWindow`, `scorePosition`,
and the depth/score sentinels. Every non-obvious choice has an inline
comment giving the *reason* (not just the *what*).
