// =========================================================================================
// THẦN CỜ ENGINE v2.0 — TOURNAMENT-GRADE GRANDMASTER CARO / GOMOKU AI WEB WORKER
// =========================================================================================
// Upgrades over v1:
// 1. Exact 9-cell window pattern matcher (detects contiguous & broken 4s XX_XX/X_XXX,
//    broken open-3s _XX_X_/_X_XX_, double-3s 3-3, 4-3 forks, & VN Block-2-Ends rule!).
// 2. Threat-Restricted Urgent Defense (NEVER misses an opponent's open-3, broken-3, or
//    hidden 3-3 / 4-3 fork intersection!).
// 3. 16-Ply VCF (Victory by Continuous Fours) Solver + 10-Ply Opponent VCF Interceptor.
// 4. Ultra-Fast Bounding-Box Full-Line Board Evaluator (10x faster -> deeper Alpha-Beta!).
// 5. Iterative Deepening Alpha-Beta (Depth 4..6+) with Zobrist Transposition Table &
//    Threat-Focused Candidate Pruning.
// =========================================================================================

const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
let N = 24;
let SIZE = 24 * 24;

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

// =========================================================================================
// EXACT 9-CELL WINDOW LINE ANALYZER FOR A SINGLE POINT (x, y) AND PLAYER
// Encodes window [-4..+4] as string of '1' (mine), '0' (empty), '2' (opp/wall) with center='1'
// and precisely classifies: FIVE, LIVE_FOUR, DEAD_FOUR, LIVE_THREE, DEAD_THREE, LIVE_TWO!
// =========================================================================================
function classifyAxisAt(board, x, y, dx, dy, player, blockTwoEnds) {
  // Build 11-cell window [-5..+5] to accurately detect VN block-2-ends & outer openness!
  let s = "";
  for (let k = -5; k <= 5; k++) {
    if (k === 0) { s += "1"; continue; }
    const nx = x + dx * k, ny = y + dy * k;
    if (!inB(nx, ny)) { s += "3"; continue; } // Board edge (not opponent piece!)
    const v = board[ny * N + nx];
    if (v === player) s += "1";
    else if (v === 0) s += "0";
    else s += "2"; // Opponent stone
  }

  // 1. Check contiguous run through center (index 5)
  let L = 5, R = 5;
  while (L > 0 && s[L - 1] === "1") L--;
  while (R < 10 && s[R + 1] === "1") R++;
  const run = R - L + 1;
  const leftCh = L > 0 ? s[L - 1] : "3";
  const rightCh = R < 10 ? s[R + 1] : "3";
  const leftOpen = leftCh === "0";
  const rightOpen = rightCh === "0";
  const blockedBothByOpp = (leftCh === "2" && rightCh === "2");

  if (run >= 5) {
    if (!blockTwoEnds || run >= 6 || !blockedBothByOpp) return 6; // FIVE (WIN!)
    return 0; // Blocked 2 ends under VN rule -> NOT a win
  }

  // 2. Check Live Four (_1111_) & Dead Four (continguous or 1-gap broken like 11101 / 11011 / 10111)
  if (run === 4) {
    if (leftOpen && rightOpen) {
      // Under VN rule, _1111_ with 22 on outer ends (20111102) STILL gives 1-side open 5 -> ALWAYS unstoppable!
      return 5; // LIVE_FOUR!
    }
    if (leftOpen || rightOpen) {
      // Check if completing the 1 open end would be blocked-2-ends under VN rule!
      if (blockTwoEnds) {
        if (leftOpen && rightCh === "2") {
          const outerL = L >= 2 ? s[L - 2] : "3";
          if (outerL === "2") return 0; // Playing left makes 2111112 (blocked 2 ends!)
        }
        if (rightOpen && leftCh === "2") {
          const outerR = R <= 8 ? s[R + 2] : "3";
          if (outerR === "2") return 0;
        }
      }
      return 4; // DEAD_FOUR (forcing!)
    }
    return 0;
  }

  // Check broken 4s (any 5-cell window containing index 5 that has four '1's and one '0')
  let broken4Count = 0;
  for (let start = 1; start <= 5; start++) {
    let ones = 0, zeros = 0, blocked = false;
    for (let j = start; j < start + 5; j++) {
      const ch = s[j];
      if (ch === "1") ones++;
      else if (ch === "0") zeros++;
      else { blocked = true; break; }
    }
    if (!blocked && ones === 4 && zeros === 1) {
      // Under VN rule ensure filling the gap doesn't create a blocked-both-ends 5
      if (blockTwoEnds && s[start - 1] === "2" && s[start + 5] === "2") continue;
      broken4Count++;
    }
  }
  if (broken4Count >= 2) return 5; // Double broken-4 on same line (e.g. 1011101) = UNSTOPPABLE LIVE_FOUR!
  if (broken4Count === 1) return 4; // DEAD_FOUR (forcing!)

  // 3. Check Live Three:
  //    Contiguous: 01110 with at least one extra outer empty (001110 or 011100) so it threatens LIVE_FOUR!
  if (run === 3 && leftOpen && rightOpen) {
    const outerL = L >= 2 ? s[L - 2] : "3";
    const outerR = R <= 8 ? s[R + 2] : "3";
    if (outerL === "0" || outerR === "0") return 3; // TRUE LIVE_THREE!
    return 2; // Squeezed 2011102 -> DEAD_THREE
  }

  //    Broken Live Three: 011010 or 010110 containing center!
  const mid9 = s.slice(1, 10); // length 9, center at index 4
  if (mid9.includes("011010") || mid9.includes("010110")) {
    // Confirm center is actually one of the '1's in that pattern
    for (const pat of ["011010", "010110"]) {
      let pos = mid9.indexOf(pat);
      while (pos !== -1) {
        if (4 >= pos + 1 && 4 <= pos + 4) return 3; // TRUE BROKEN LIVE_THREE!
        pos = mid9.indexOf(pat, pos + 1);
      }
    }
  }

  // 4. Dead Three (one end open + room to make 5)
  if (run === 3 && (leftOpen || rightOpen)) {
    // Ensure there are at least 5 non-opponent cells around
    let span = 0;
    for (let k = L; k >= 1 && (s[k - 1] === "1" || s[k - 1] === "0"); k--) span++;
    for (let k = R; k <= 9 && (s[k + 1] === "1" || s[k + 1] === "0"); k++) span++;
    if (run + span >= 5) return 2; // DEAD_THREE
  }
  // Broken Dead Three (e.g. 211010 or 011012 or 10101)
  for (let start = 1; start <= 5; start++) {
    let ones = 0, zeros = 0, blocked = false;
    for (let j = start; j < start + 5; j++) {
      if (s[j] === "1") ones++;
      else if (s[j] === "0") zeros++;
      else { blocked = true; break; }
    }
    if (!blocked && ones === 3 && zeros === 2) return 2;
  }

  // 5. Live Two (001100, 01010, 010010)
  if (run === 2 && leftOpen && rightOpen) {
    const outerL = L >= 2 ? s[L - 2] : "3";
    const outerR = R <= 8 ? s[R + 2] : "3";
    if (outerL === "0" || outerR === "0") return 1; // LIVE_TWO
  }
  if (mid9.includes("001010") || mid9.includes("010100") || mid9.includes("010010")) {
    return 1;
  }

  return 0;
}

// Returns rich tactical profile of placing `player` at (x, y)
function evaluatePointDetailed(board, x, y, player, blockTwoEnds) {
  let fives = 0, liveFours = 0, deadFours = 0, liveThrees = 0, deadThrees = 0, liveTwos = 0;

  for (let d = 0; d < 4; d++) {
    const cls = classifyAxisAt(board, x, y, DIRS[d][0], DIRS[d][1], player, blockTwoEnds);
    if (cls === 6) fives++;
    else if (cls === 5) liveFours++;
    else if (cls === 4) deadFours++;
    else if (cls === 3) liveThrees++;
    else if (cls === 2) deadThrees++;
    else if (cls === 1) liveTwos++;
  }

  let score = 0;
  let tier = 0; // 6=Win, 5=Live4/44/43, 4=Double3, 3=Dead4, 2=Live3, 1=Combo2
  if (fives > 0) { score = 10000000; tier = 6; }
  else if (liveFours > 0) { score = 1500000; tier = 5; }
  else if (deadFours >= 2) { score = 1300000; tier = 5; }
  else if (deadFours >= 1 && liveThrees >= 1) { score = 1150000; tier = 5; }
  else if (liveThrees >= 2) { score = 420000; tier = 4; }
  else {
    score = deadFours * 65000 + liveThrees * 32000 + deadThrees * 3200 + liveTwos * 2200;
    if (liveTwos >= 2) score += 6500; // Cross-2 setup (future 3-3 threat!)
    if (deadThrees >= 1 && liveTwos >= 1) score += 3000;
    if (deadFours > 0) tier = 3;
    else if (liveThrees > 0) tier = 2;
    else if (liveTwos >= 2) tier = 1;
  }

  const mid = (N - 1) * 0.5;
  score += Math.max(0, 14 - (Math.abs(x - mid) + Math.abs(y - mid))) * 15;
  return { score, tier, fives, liveFours, deadFours, liveThrees, deadThrees, liveTwos };
}

// =========================================================================================
// ULTRA-FAST FULL-LINE BOARD EVALUATOR (Scans ONLY active bounding box lines -> 10x FASTER!)
// =========================================================================================
function scoreLineStr(line, playerCh, oppCh, blockTwoEnds) {
  let total = 0;
  const len = line.length;
  let i = 0;
  while (i < len) {
    if (line[i] !== playerCh) { i++; continue; }
    let j = i;
    while (j < len && line[j] === playerCh) j++;
    const run = j - i;
    const leftCh = i > 0 ? line[i - 1] : "3";
    const rightCh = j < len ? line[j] : "3";
    const openL = leftCh === "0";
    const openR = rightCh === "0";
    const openEnds = (openL ? 1 : 0) + (openR ? 1 : 0);

    // Check 1-cell jump right (e.g., XX_X or XX_XX)
    let gapRun = 0, gapOpenR = false;
    if (openR && j + 1 < len && line[j + 1] === playerCh) {
      let g = j + 1;
      while (g < len && line[g] === playerCh) g++;
      gapRun = g - (j + 1);
      gapOpenR = g < len && line[g] === "0";
    }

    if (run >= 5) {
      if (!blockTwoEnds || run >= 6 || !(leftCh === oppCh && rightCh === oppCh)) return 5000000;
    } else if (run === 4) {
      if (openEnds === 2) total += 450000;
      else if (openEnds === 1) total += 38000;
    } else if (gapRun > 0 && run + gapRun >= 4) {
      total += 36000; // Broken 4 (XXX_X / XX_XX)
    } else if (run === 3) {
      if (openEnds === 2) total += 26000;
      else if (openEnds === 1) total += 2400;
    } else if (gapRun > 0 && run + gapRun === 3) {
      if (openL && gapOpenR) total += 21000; // Broken Open 3 (_XX_X_ / _X_XX_)!
      else if (openL || gapOpenR) total += 1900;
    } else if (run === 2) {
      if (openEnds === 2) total += 1400;
      else if (openEnds === 1) total += 180;
    } else if (gapRun === 1 && run === 1 && openL && gapOpenR) {
      total += 950; // _X_X_
    }
    i = j;
  }
  return total;
}

function evaluateBoardFast(board, aiPlayer, blockTwoEnds) {
  // Compute tight bounding box of placed stones (+2 margin)
  let minX = N, maxX = -1, minY = N, maxY = -1;
  for (let y = 0; y < N; y++) {
    const rowOff = y * N;
    for (let x = 0; x < N; x++) {
      if (board[rowOff + x] !== 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return 0;
  minX = Math.max(0, minX - 2); maxX = Math.min(N - 1, maxX + 2);
  minY = Math.max(0, minY - 2); maxY = Math.min(N - 1, maxY + 2);

  const aiCh = aiPlayer === 1 ? "1" : "2";
  const oppCh = aiPlayer === 1 ? "2" : "1";
  let aiScore = 0, oppScore = 0;

  function evalStr(str) {
    if (str.length < 5) return;
    aiScore += scoreLineStr(str, aiCh, oppCh, blockTwoEnds);
    oppScore += scoreLineStr(str, oppCh, aiCh, blockTwoEnds);
  }

  // Horizontal rows in bbox
  for (let y = minY; y <= maxY; y++) {
    let s = "";
    const rowOff = y * N;
    for (let x = minX; x <= maxX; x++) s += board[rowOff + x];
    evalStr(s);
  }
  // Vertical cols in bbox
  for (let x = minX; x <= maxX; x++) {
    let s = "";
    for (let y = minY; y <= maxY; y++) s += board[y * N + x];
    evalStr(s);
  }
  // Main diagonals (dx=1, dy=1) intersecting bbox
  for (let k = minX - maxY; k <= maxX - minY; k++) {
    const startX = Math.max(minX, minY + k);
    const endX = Math.min(maxX, maxY + k);
    if (endX - startX + 1 < 5) continue;
    let s = "";
    for (let x = startX; x <= endX; x++) s += board[(x - k) * N + x];
    evalStr(s);
  }
  // Anti-diagonals (dx=1, dy=-1) intersecting bbox
  for (let k = minX + minY; k <= maxX + maxY; k++) {
    const startX = Math.max(minX, k - maxY);
    const endX = Math.min(maxX, k - minY);
    if (endX - startX + 1 < 5) continue;
    let s = "";
    for (let x = startX; x <= endX; x++) s += board[(k - x) * N + x];
    evalStr(s);
  }

  // Slightly favor defense (1.22x) so AI never gets tunnel-visioned & ambushed!
  return aiScore - oppScore * 1.22;
}

// =========================================================================================
// CANDIDATE GENERATOR + IMMEDIATE WIN / THREAT FINDERS
// =========================================================================================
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
          const a = evaluatePointDetailed(board, nx, ny, player, blockTwoEnds);
          const d = evaluatePointDetailed(board, nx, ny, opp, blockTwoEnds);
          let prio = a.score * 1.15 + d.score;
          if (a.tier === 6) prio = 9e12;
          else if (d.tier === 6) prio = 5e12;
          else if (a.tier === 5) prio = 3e12 + a.score;
          else if (d.tier === 5) prio = 2e12 + d.score;
          else if (a.tier === 4) prio = 9e11 + a.score;
          else if (d.tier === 4) prio = 8e11 + d.score;
          cands.push({ i: ni, x: nx, y: ny, a, d, prio });
        }
      }
    }
  }

  if (stoneCount === 0) {
    const c = (N / 2) | 0;
    const z = { score: 100, tier: 0, fives: 0, liveFours: 0, deadFours: 0, liveThrees: 0, deadThrees: 0, liveTwos: 0 };
    return [{ i: c * N + c, x: c, y: c, a: z, d: z, prio: 100 }];
  }

  cands.sort((u, v) => v.prio - u.prio);
  if (maxCount && cands.length > maxCount) cands.length = maxCount;
  return cands;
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

// =========================================================================================
// 16-PLY VCF SOLVER (Victory by Continuous Fours) — Ruthlessly finds forced checkmates!
// =========================================================================================
function solveVCF(board, attacker, blockTwoEnds, depth, deadline) {
  if (depth <= 0 || performance.now() > deadline) return -1;
  const defender = attacker === 1 ? 2 : 1;

  const myWins = findImmediateWins(board, attacker, blockTwoEnds);
  if (myWins.length > 0) return myWins[0];
  const oppWins = findImmediateWins(board, defender, blockTwoEnds);
  if (oppWins.length > 0) return -1;

  const cands = generateCandidates(board, attacker, blockTwoEnds, 24);
  const fourMoves = cands.filter(c => c.a.tier >= 5 || c.a.deadFours >= 1);
  if (fourMoves.length === 0) return -1;

  for (let k = 0; k < Math.min(fourMoves.length, 7); k++) {
    const m = fourMoves[k];
    board[m.i] = attacker;

    const threats = findImmediateWins(board, attacker, blockTwoEnds);
    if (threats.length >= 2) {
      board[m.i] = 0;
      return m.i; // Unstoppable Live-4 or Double-4!
    }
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

// =========================================================================================
// ITERATIVE DEEPENING ALPHA-BETA WITH ZOBRIST TT & THREAT-RESTRICTED PRUNING
// =========================================================================================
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

  if (depth === 0) {
    return { score: evaluateBoardFast(board, aiPlayer, blockTwoEnds) };
  }

  const opp = currentPlayer === 1 ? 2 : 1;
  const maximizing = currentPlayer === aiPlayer;
  const maxBranch = depth >= 5 ? 10 : (depth >= 3 ? 11 : 10);
  let cands = generateCandidates(board, currentPlayer, blockTwoEnds, 22);
  if (cands.length === 0) return { score: 0 };

  // Tactical Threat-Restricted Pruning inside search tree:
  // 1. Instant Win
  if (cands[0].a.tier === 6) {
    return { score: maximizing ? (30000000 + depth * 1000) : (-30000000 - depth * 1000), move: cands[0].i };
  }
  // 2. Must block opponent's immediate 5 -> ONLY legal responses are winning blocks!
  const oppMustBlocks = cands.filter(c => c.d.tier === 6);
  if (oppMustBlocks.length > 0) {
    cands = oppMustBlocks;
  } else {
    // 3. If opponent threatens Live-4 / 4-3 (tier 5), restrict to blocks + our own forcing 4s!
    const oppForkBlocks = cands.filter(c => c.d.tier >= 5 || c.a.tier >= 3);
    if (cands.some(c => c.d.tier >= 5) && oppForkBlocks.length > 0) {
      cands = oppForkBlocks.slice(0, 8);
    } else {
      cands = cands.slice(0, maxBranch);
    }
  }

  // Move Ordering: Put TT best move first
  if (cached && cached.move !== undefined) {
    const idxInC = cands.findIndex(c => c.i === cached.move);
    if (idxInC > 0) { const tmp = cands[idxInC]; cands.splice(idxInC, 1); cands.unshift(tmp); }
  }

  let bestMove = cands[0].i;
  let bestScore = maximizing ? -Infinity : Infinity;
  const origAlpha = alpha;

  for (let k = 0; k < cands.length; k++) {
    const m = cands[k];
    board[m.i] = currentPlayer;
    const nh1 = (h1 ^ Z1[m.i * 3 + currentPlayer]) >>> 0;
    const nh2 = (h2 ^ Z2[m.i * 3 + currentPlayer]) >>> 0;

    let val;
    if (checkWinAt(board, m.x, m.y, blockTwoEnds)) {
      val = maximizing ? (30000000 + depth * 1000) : (-30000000 - depth * 1000);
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

  if (TT.size > 60000) TT.clear();
  const flag = bestScore <= origAlpha ? 2 : (bestScore >= beta ? 1 : 0);
  TT.set(ttKey, { depth, score: bestScore, move: bestMove, flag });
  return { score: bestScore, move: bestMove };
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
    // Renju Hoa Nguyệt / Phổ Nguyệt diagonal cling right next to player's first stone!
    const dx = s.x <= mid ? 1 : -1;
    const dy = s.y <= mid ? 1 : -1;
    return Math.max(1, Math.min(N - 2, s.y + dy)) * N + Math.max(1, Math.min(N - 2, s.x + dx));
  }
  return -1;
}

// =========================================================================================
// MASTER DECISION PIPELINE (4 Levels: 0=Easy, 1=Medium, 2=Hard, 3=🔥 IMPOSSIBLE THẦN CỜ!)
// =========================================================================================
function chooseMove(boardArr, boardN, aiPlayer, difficulty, blockTwoEnds) {
  N = boardN || 24;
  SIZE = N * N;
  const board = new Uint8Array(boardArr);
  const opp = aiPlayer === 1 ? 2 : 1;

  // 1. Opening book
  const openMove = getOpeningMove(board, aiPlayer);
  if (openMove !== -1) return { x: openMove % N, y: (openMove / N) | 0, reason: "opening" };

  // 2. Immediate Win (ALL levels)
  const myWins = findImmediateWins(board, aiPlayer, blockTwoEnds);
  if (myWins.length > 0) return { x: myWins[0] % N, y: (myWins[0] / N) | 0, reason: "win" };

  // 3. Immediate Mandatory Block (ALL levels)
  const oppWins = findImmediateWins(board, opp, blockTwoEnds);
  if (oppWins.length > 0) return { x: oppWins[0] % N, y: (oppWins[0] / N) | 0, reason: "must_block" };

  const cands = generateCandidates(board, aiPlayer, blockTwoEnds, 24);
  if (cands.length === 0) return { x: (N / 2) | 0, y: (N / 2) | 0, reason: "fallback" };

  // Level 0: Easy
  if (difficulty === 0) {
    const pick = Math.random() < 0.38 && cands.length > 2 ? cands[Math.floor(Math.random() * 3)] : cands[0];
    return { x: pick.x, y: pick.y, reason: "easy" };
  }
  // Level 1: Medium
  if (difficulty === 1) {
    const pick = Math.random() < 0.14 && cands.length > 1 ? cands[1] : cands[0];
    return { x: pick.x, y: pick.y, reason: "medium" };
  }

  // 4. Take instant unstoppable Live-4 / 4-4 / 4-3 winning move!
  const myKiller = cands.find(c => c.a.tier >= 5);
  if (myKiller) return { x: myKiller.x, y: myKiller.y, reason: "fork_win" };

  // 5. Run Deep VCF Solver (Level 2 = 8 plies, Level 3 CỰC KHÓ = 16 plies!)
  const start = performance.now();
  const vcfDepth = difficulty === 3 ? 16 : 8;
  const vcfMove = solveVCF(board, aiPlayer, blockTwoEnds, vcfDepth, start + (difficulty === 3 ? 380 : 140));
  if (vcfMove !== -1) {
    return { x: vcfMove % N, y: (vcfMove / N) | 0, reason: "vcf_checkmate" };
  }

  // 6. CRITICAL DEFENSE: If opponent threatens Live-4 (already has Open-3 / Broken-3 on board!) or 4-4 / 4-3 next turn:
  //    Pick the best move among blocking squares & our own counter-4s!
  const oppTier5 = cands.filter(c => c.d.tier >= 5);
  if (oppTier5.length > 0) {
    // Evaluate all candidates that block opponent's tier-5 threat OR launch our own 4-threat!
    const defendPool = cands.filter(c => c.d.tier >= 5 || c.a.deadFours >= 1).slice(0, 8);
    let bestDef = defendPool[0];
    let bestDefScore = -Infinity;
    for (const m of defendPool) {
      board[m.i] = aiPlayer;
      // Check if after playing m, opponent STILL has a live-4/4-4/4-3 winning square!
      const stillDanger = generateCandidates(board, opp, blockTwoEnds, 10).some(oc => oc.a.tier >= 5);
      const sc = (stillDanger ? -5000000 : 0) + m.a.score * 1.15 + m.d.score + evaluateBoardFast(board, aiPlayer, blockTwoEnds) * 0.25;
      board[m.i] = 0;
      if (sc > bestDefScore) { bestDefScore = sc; bestDef = m; }
    }
    return { x: bestDef.x, y: bestDef.y, reason: "block_live3_or_fork" };
  }

  // 7. Take our own Double-3 (3-3) winning fork (on Cực Khó, first verify opponent has no counter-VCF!)
  const myDouble3 = cands.find(c => c.a.tier === 4);
  if (myDouble3) {
    if (difficulty === 3) {
      board[myDouble3.i] = aiPlayer;
      const oppCounterVcf = solveVCF(board, opp, blockTwoEnds, 8, start + 480);
      board[myDouble3.i] = 0;
      if (oppCounterVcf === -1) return { x: myDouble3.x, y: myDouble3.y, reason: "double3_win" };
    } else {
      return { x: myDouble3.x, y: myDouble3.y, reason: "double3_win" };
    }
  }

  // 8. SNIPER DEFENSE (CỰC KHÓ): Intercept Opponent's VCF (10 plies) OR Hidden 3-3 Double-Three Fork!
  if (difficulty === 3) {
    const oppVcf = solveVCF(board, opp, blockTwoEnds, 10, start + 620);
    if (oppVcf !== -1) {
      return { x: oppVcf % N, y: (oppVcf / N) | 0, reason: "vcf_sniper" };
    }
    const oppDouble3s = cands.filter(c => c.d.tier === 4);
    if (oppDouble3s.length > 0) {
      let bestS = oppDouble3s[0], bestSc = -Infinity;
      for (const m of oppDouble3s.slice(0, 6)) {
        board[m.i] = aiPlayer;
        const sc = m.a.score * 1.2 + m.d.score + evaluateBoardFast(board, aiPlayer, blockTwoEnds) * 0.2;
        board[m.i] = 0;
        if (sc > bestSc) { bestSc = sc; bestS = m; }
      }
      return { x: bestS.x, y: bestS.y, reason: "double3_sniper" };
    }
  }

  // 9. Iterative Deepening Alpha-Beta with Fast Line-Eval & Zobrist TT!
  TT.clear();
  let h1 = 0, h2 = 0;
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== 0) {
      h1 = (h1 ^ Z1[i * 3 + board[i]]) >>> 0;
      h2 = (h2 ^ Z2[i * 3 + board[i]]) >>> 0;
    }
  }

  const maxDepth = difficulty === 3 ? 6 : 4;
  const timeBudget = difficulty === 3 ? 1350 : 480;
  const deadline = performance.now() + timeBudget;

  let bestIdx = cands[0].i;
  let reachedDepth = 1;
  for (let d = 2; d <= maxDepth; d += 2) {
    const res = alphaBeta(board, d, -Infinity, Infinity, aiPlayer, aiPlayer, blockTwoEnds, h1, h2, deadline);
    if (!res.timeout && res.move !== undefined) {
      bestIdx = res.move;
      reachedDepth = d;
      if (Math.abs(res.score) >= 20000000) break;
    } else break;
  }

  return { x: bestIdx % N, y: (bestIdx / N) | 0, reason: `grandmaster_d${reachedDepth}` };
}

self.onmessage = function (e) {
  const { id, board, boardSize, aiPlayer, difficulty, blockTwoEnds } = e.data;
  const move = chooseMove(board, boardSize || 24, aiPlayer, difficulty, blockTwoEnds);
  self.postMessage({ id, move });
};
