// GRANDMASTER CARO / GOMOKU AI WEB WORKER ("THẦN CỜ — IMPOSSIBLE" ENGINE)
// Supports dynamic large boards: 20x20, 24x24 (default), and 30x30 with localized candidate search!
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
let N = 24;
let SIZE = 24 * 24;

// Preallocate Zobrist tables for up to 44x44 auto-expanded boards (1936 cells * 3 states)
const MAX_SIZE = 44 * 44;
const Z1 = new Uint32Array(MAX_SIZE * 3);
const Z2 = new Uint32Array(MAX_SIZE * 3);
(function initZobrist() {
  let s = 0x9e3779b9;
  function nextU32() {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17; s >>>= 0;
    s ^= s << 5; s >>>= 0;
    return s;
  }
  for (let i = 0; i < MAX_SIZE * 3; i++) {
    Z1[i] = nextU32();
    Z2[i] = nextU32();
  }
})();

function inB(x, y) { return x >= 0 && x < N && y >= 0 && y < N; }

function checkWinAt(board, x, y, blockTwoEnds) {
  const p = board[y * N + x];
  if (!p) return false;
  const opp = p === 1 ? 2 : 1;
  for (let d = 0; d < 4; d++) {
    const dx = DIRS[d][0], dy = DIRS[d][1];
    let cnt = 1;
    let nx = x + dx, ny = y + dy;
    while (inB(nx, ny) && board[ny * N + nx] === p) { cnt++; nx += dx; ny += dy; }
    const e1Opp = inB(nx, ny) && board[ny * N + nx] === opp;
    let px = x - dx, py = y - dy;
    while (inB(px, py) && board[py * N + px] === p) { cnt++; px -= dx; py -= dy; }
    const e2Opp = inB(px, py) && board[py * N + px] === opp;
    if (cnt >= 5) {
      if (!blockTwoEnds || cnt >= 6 || !(e1Opp && e2Opp)) return true;
    }
  }
  return false;
}

function evaluatePointForPlayer(board, x, y, player, blockTwoEnds) {
  const opp = player === 1 ? 2 : 1;
  let score = 0;
  let fives = 0, liveFours = 0, deadFours = 0, liveThrees = 0, deadThrees = 0, liveTwos = 0;

  for (let d = 0; d < 4; d++) {
    const dx = DIRS[d][0], dy = DIRS[d][1];

    let cPos = 0, gapPos = 0, openPos = 0, oppPos = 0;
    let nx = x + dx, ny = y + dy;
    while (inB(nx, ny) && board[ny * N + nx] === player) { cPos++; nx += dx; ny += dy; }
    if (inB(nx, ny) && board[ny * N + nx] === 0) {
      openPos = 1;
      let gx = nx + dx, gy = ny + dy;
      while (inB(gx, gy) && board[gy * N + gx] === player) { gapPos++; gx += dx; gy += dy; }
      if (gapPos > 0 && inB(gx, gy) && board[gy * N + gx] === 0) openPos = 2;
    } else if (inB(nx, ny) && board[ny * N + nx] === opp) {
      oppPos = 1;
    }

    let cNeg = 0, gapNeg = 0, openNeg = 0, oppNeg = 0;
    let px = x - dx, py = y - dy;
    while (inB(px, py) && board[py * N + px] === player) { cNeg++; px -= dx; py -= dy; }
    if (inB(px, py) && board[py * N + px] === 0) {
      openNeg = 1;
      let gx = px - dx, gy = py - dy;
      while (inB(gx, gy) && board[gy * N + gx] === player) { gapNeg++; gx -= dx; gy -= dy; }
      if (gapNeg > 0 && inB(gx, gy) && board[gy * N + gx] === 0) openNeg = 2;
    } else if (inB(px, py) && board[py * N + px] === opp) {
      oppNeg = 1;
    }

    const run = 1 + cPos + cNeg;
    const openEnds = (openPos > 0 ? 1 : 0) + (openNeg > 0 ? 1 : 0);

    if (run >= 5) {
      if (!blockTwoEnds || run >= 6 || !(oppPos && oppNeg)) { fives++; continue; }
    }
    if (run === 4) {
      if (openEnds === 2) liveFours++;
      else if (openEnds === 1) deadFours++;
      continue;
    }
    const broken4Pos = (openPos > 0 && gapPos > 0 && run + gapPos >= 4);
    const broken4Neg = (openNeg > 0 && gapNeg > 0 && run + gapNeg >= 4);
    if (broken4Pos || broken4Neg) {
      if (broken4Pos && broken4Neg) liveFours++;
      else deadFours++;
      continue;
    }
    if (run === 3) {
      if (openEnds === 2) liveThrees++;
      else if (openEnds === 1) deadThrees++;
      continue;
    }
    const broken3Pos = (openPos === 2 && gapPos > 0 && run + gapPos === 3 && openNeg > 0);
    const broken3Neg = (openNeg === 2 && gapNeg > 0 && run + gapNeg === 3 && openPos > 0);
    if (broken3Pos || broken3Neg) { liveThrees++; continue; }

    if (run === 2 && openEnds === 2) liveTwos++;
    else if ((openPos === 2 && gapPos === 1 && run === 1 && openNeg > 0) ||
             (openNeg === 2 && gapNeg === 1 && run === 1 && openPos > 0)) {
      liveTwos++;
    }
  }

  if (fives > 0) return 10000000;
  if (liveFours > 0) return 1200000;
  if (deadFours >= 2) return 950000;
  if (deadFours >= 1 && liveThrees >= 1) return 850000;
  if (liveThrees >= 2) return 280000;

  score += deadFours * 52000;
  score += liveThrees * 24000;
  score += deadThrees * 2600;
  score += liveTwos * 1500;
  const mid = (N - 1) * 0.5;
  const distCenter = Math.abs(x - mid) + Math.abs(y - mid);
  score += Math.max(0, N - distCenter) * 10;
  return score;
}

function generateCandidates(board, player, blockTwoEnds, maxCount) {
  const opp = player === 1 ? 2 : 1;
  const seen = new Uint8Array(SIZE);
  const cands = [];
  let stoneCount = 0;

  for (let i = 0; i < SIZE; i++) {
    if (board[i] === 0) continue;
    stoneCount++;
    const sx = i % N, sy = (i / N) | 0;
    for (let dy = -2; dy <= 2; dy++) {
      const ny = sy + dy;
      if (ny < 0 || ny >= N) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const nx = sx + dx;
        if (nx < 0 || nx >= N) continue;
        const ni = ny * N + nx;
        if (board[ni] === 0 && !seen[ni]) {
          seen[ni] = 1;
          const atk = evaluatePointForPlayer(board, nx, ny, player, blockTwoEnds);
          const def = evaluatePointForPlayer(board, nx, ny, opp, blockTwoEnds);
          let prio = atk * 1.12 + def;
          if (atk >= 10000000) prio = 9e12;
          else if (def >= 10000000) prio = 5e12;
          else if (atk >= 850000) prio = 2e12 + atk;
          else if (def >= 850000) prio = 1e12 + def;
          cands.push({ i: ni, x: nx, y: ny, atk, def, prio });
        }
      }
    }
  }

  if (stoneCount === 0) {
    const c = (N / 2) | 0;
    return [{ i: c * N + c, x: c, y: c, atk: 100, def: 0, prio: 100 }];
  }

  cands.sort((a, b) => b.prio - a.prio);
  if (maxCount && cands.length > maxCount) cands.length = maxCount;
  return cands;
}

function evaluateBoard(board, aiPlayer, blockTwoEnds) {
  const opp = aiPlayer === 1 ? 2 : 1;
  let aiScore = 0, oppScore = 0;
  const seen = new Uint8Array(SIZE);
  for (let i = 0; i < SIZE; i++) {
    if (board[i] === 0) continue;
    const sx = i % N, sy = (i / N) | 0;
    for (let dy = -2; dy <= 2; dy++) {
      const ny = sy + dy;
      if (ny < 0 || ny >= N) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const nx = sx + dx;
        if (nx < 0 || nx >= N) continue;
        const ni = ny * N + nx;
        if (board[ni] === 0 && !seen[ni]) {
          seen[ni] = 1;
          aiScore += evaluatePointForPlayer(board, nx, ny, aiPlayer, blockTwoEnds);
          oppScore += evaluatePointForPlayer(board, nx, ny, opp, blockTwoEnds);
        }
      }
    }
  }
  return aiScore - oppScore * 1.18;
}

function findImmediateWins(board, player, blockTwoEnds) {
  const wins = [];
  const seen = new Uint8Array(SIZE);
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== player) continue;
    const sx = i % N, sy = (i / N) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = sy + dy;
      if (ny < 0 || ny >= N) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const nx = sx + dx;
        if (nx < 0 || nx >= N) continue;
        const ni = ny * N + nx;
        if (board[ni] === 0 && !seen[ni]) {
          seen[ni] = 1;
          board[ni] = player;
          if (checkWinAt(board, nx, ny, blockTwoEnds)) wins.push(ni);
          board[ni] = 0;
        }
      }
    }
  }
  return wins;
}

function solveVCF(board, attacker, blockTwoEnds, depth, deadline) {
  if (depth <= 0 || performance.now() > deadline) return -1;
  const defender = attacker === 1 ? 2 : 1;
  const myWins = findImmediateWins(board, attacker, blockTwoEnds);
  if (myWins.length > 0) return myWins[0];
  const oppWins = findImmediateWins(board, defender, blockTwoEnds);
  if (oppWins.length > 0) return -1;

  const cands = generateCandidates(board, attacker, blockTwoEnds, 20);
  const fourMoves = cands.filter(c => c.atk >= 50000);
  if (fourMoves.length === 0) return -1;

  for (let k = 0; k < Math.min(fourMoves.length, 6); k++) {
    const m = fourMoves[k];
    board[m.i] = attacker;
    const threats = findImmediateWins(board, attacker, blockTwoEnds);
    if (threats.length >= 2) { board[m.i] = 0; return m.i; }
    if (threats.length === 1) {
      const blockIdx = threats[0];
      board[blockIdx] = defender;
      const bx = blockIdx % N, by = (blockIdx / N) | 0;
      let won = false;
      if (!checkWinAt(board, bx, by, blockTwoEnds)) {
        if (solveVCF(board, attacker, blockTwoEnds, depth - 2, deadline) !== -1) won = true;
      }
      board[blockIdx] = 0;
      board[m.i] = 0;
      if (won) return m.i;
    } else {
      board[m.i] = 0;
    }
  }
  return -1;
}

function getOpeningMove(board, aiPlayer) {
  const stones = [];
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== 0) stones.push({ x: i % N, y: (i / N) | 0, p: board[i] });
  }
  const mid = (N / 2) | 0;
  if (stones.length === 0) return mid * N + mid;
  if (stones.length === 1) {
    const s = stones[0];
    const dx = s.x <= mid ? 1 : -1;
    const dy = s.y <= mid ? 1 : -1;
    const nx = Math.max(1, Math.min(N - 2, s.x + dx));
    const ny = Math.max(1, Math.min(N - 2, s.y + dy));
    return ny * N + nx;
  }
  if (stones.length === 2 && aiPlayer === 1) {
    const prefs = [[mid-1, mid-1], [mid+1, mid+1], [mid-1, mid+1], [mid+1, mid-1]];
    for (const [x, y] of prefs) {
      if (inB(x, y) && board[y * N + x] === 0) return y * N + x;
    }
  }
  return -1;
}

const TT = new Map();

function alphaBeta(board, depth, alpha, beta, currentPlayer, aiPlayer, blockTwoEnds, h1, h2, deadline) {
  if (performance.now() > deadline) return { score: 0, timeout: true };

  const ttKey = `${h1}_${h2}_${currentPlayer}`;
  const cached = TT.get(ttKey);
  if (cached && cached.depth >= depth) {
    if (cached.flag === 0) return { score: cached.score, move: cached.move };
    if (cached.flag === 1 && cached.score > alpha) alpha = cached.score;
    else if (cached.flag === 2 && cached.score < beta) beta = cached.score;
    if (alpha >= beta) return { score: cached.score, move: cached.move };
  }

  if (depth === 0) return { score: evaluateBoard(board, aiPlayer, blockTwoEnds) };

  const maxBranch = depth >= 4 ? 11 : (depth === 3 ? 10 : 9);
  const cands = generateCandidates(board, currentPlayer, blockTwoEnds, maxBranch);
  if (cands.length === 0) return { score: 0 };

  const opp = currentPlayer === 1 ? 2 : 1;
  const maximizing = currentPlayer === aiPlayer;
  let bestMove = cands[0].i;
  let bestScore = maximizing ? -Infinity : Infinity;
  const origAlpha = alpha;

  if (cached && cached.move !== undefined) {
    const idxInC = cands.findIndex(c => c.i === cached.move);
    if (idxInC > 0) { const tmp = cands[idxInC]; cands.splice(idxInC, 1); cands.unshift(tmp); }
  }

  for (let k = 0; k < cands.length; k++) {
    const m = cands[k];
    board[m.i] = currentPlayer;
    const nh1 = (h1 ^ Z1[m.i * 3 + currentPlayer]) >>> 0;
    const nh2 = (h2 ^ Z2[m.i * 3 + currentPlayer]) >>> 0;

    let val;
    if (checkWinAt(board, m.x, m.y, blockTwoEnds)) {
      val = maximizing ? (20000000 + depth * 1000) : (-20000000 - depth * 1000);
    } else {
      const res = alphaBeta(board, depth - 1, alpha, beta, opp, aiPlayer, blockTwoEnds, nh1, nh2, deadline);
      if (res.timeout) { board[m.i] = 0; return { score: 0, timeout: true }; }
      val = res.score;
    }
    board[m.i] = 0;

    if (maximizing) {
      if (val > bestScore) { bestScore = val; bestMove = m.i; }
      if (bestScore > alpha) alpha = bestScore;
    } else {
      if (val < bestScore) { bestScore = val; bestMove = m.i; }
      if (bestScore < beta) beta = bestScore;
    }
    if (alpha >= beta) break;
  }

  if (TT.size > 45000) TT.clear();
  const flag = bestScore <= origAlpha ? 2 : (bestScore >= beta ? 1 : 0);
  TT.set(ttKey, { depth, score: bestScore, move: bestMove, flag });
  return { score: bestScore, move: bestMove };
}

function chooseMove(boardArr, boardN, aiPlayer, difficulty, blockTwoEnds) {
  N = boardN || 24;
  SIZE = N * N;
  const board = new Uint8Array(boardArr);
  const opp = aiPlayer === 1 ? 2 : 1;

  const openMove = getOpeningMove(board, aiPlayer);
  if (openMove !== -1) return { x: openMove % N, y: (openMove / N) | 0, reason: "opening" };

  const myWins = findImmediateWins(board, aiPlayer, blockTwoEnds);
  if (myWins.length > 0) return { x: myWins[0] % N, y: (myWins[0] / N) | 0, reason: "win" };

  const oppWins = findImmediateWins(board, opp, blockTwoEnds);
  if (oppWins.length > 0) return { x: oppWins[0] % N, y: (oppWins[0] / N) | 0, reason: "must_block" };

  const cands = generateCandidates(board, aiPlayer, blockTwoEnds, 16);
  if (cands.length === 0) return { x: (N/2)|0, y: (N/2)|0, reason: "fallback" };

  if (difficulty === 0) {
    const pick = Math.random() < 0.35 && cands.length > 2 ? cands[Math.floor(Math.random() * 3)] : cands[0];
    return { x: pick.x, y: pick.y, reason: "easy" };
  }
  if (difficulty === 1) {
    const pick = Math.random() < 0.14 && cands.length > 1 ? cands[1] : cands[0];
    return { x: pick.x, y: pick.y, reason: "medium" };
  }
  if (cands[0].atk >= 850000) return { x: cands[0].x, y: cands[0].y, reason: "fork_win" };

  const start = performance.now();
  // 4 Levels: 0=Easy, 1=Medium, 2=Hard (VCF d6 + Alpha-Beta d4), 3=IMPOSSIBLE (VCF d12 + Opp VCF Block + Alpha-Beta d6)
  if (difficulty >= 2) {
    const vcfMove = solveVCF(board, aiPlayer, blockTwoEnds, difficulty === 3 ? 12 : 6, start + (difficulty === 3 ? 320 : 120));
    if (vcfMove !== -1) return { x: vcfMove % N, y: (vcfMove / N) | 0, reason: "vcf_checkmate" };
    if (difficulty === 3) {
      const oppVcf = solveVCF(board, opp, blockTwoEnds, 8, start + 520);
      if (oppVcf !== -1) return { x: oppVcf % N, y: (oppVcf / N) | 0, reason: "vcf_block" };
    }
  }

  const urgentDef = cands.find(c => c.def >= 850000);
  if (urgentDef) return { x: urgentDef.x, y: urgentDef.y, reason: "block_fork" };

  TT.clear();
  let h1 = 0, h2 = 0;
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== 0) {
      h1 = (h1 ^ Z1[i * 3 + board[i]]) >>> 0;
      h2 = (h2 ^ Z2[i * 3 + board[i]]) >>> 0;
    }
  }

  const maxDepth = difficulty === 3 ? 6 : 4;
  const timeBudget = difficulty === 3 ? 1200 : 480;
  const deadline = performance.now() + timeBudget;

  let bestIdx = cands[0].i;
  let reachedDepth = 1;
  for (let d = 2; d <= maxDepth; d += 2) {
    const res = alphaBeta(board, d, -Infinity, Infinity, aiPlayer, aiPlayer, blockTwoEnds, h1, h2, deadline);
    if (!res.timeout && res.move !== undefined) {
      bestIdx = res.move;
      reachedDepth = d;
      if (Math.abs(res.score) >= 15000000) break;
    } else break;
  }

  return { x: bestIdx % N, y: (bestIdx / N) | 0, reason: `alphabeta_d${reachedDepth}` };
}

self.onmessage = function (e) {
  const { id, board, boardSize, aiPlayer, difficulty, blockTwoEnds } = e.data;
  const move = chooseMove(board, boardSize || 24, aiPlayer, difficulty, blockTwoEnds);
  self.postMessage({ id, move });
};
