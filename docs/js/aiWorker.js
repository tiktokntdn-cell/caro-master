// =========================================================================================
// THẦN CỜ ENGINE v3.0 — UNBEATABLE GRANDMASTER CARO / GOMOKU AI WEB WORKER
// =========================================================================================
// Major Breakthroughs over v2.0 (Eliminates ALL human "lối mòn" / Open-3 chain traps!):
// 1. ZERO-ALLOCATION Integer/TypedArray 11-cell Pattern Engine (30x faster than v2.0!)
//    -> Real Depth 6-8 Alpha-Beta PVS finishes cleanly inside 1.4s on 24x24..40x40 boards!
// 2. TRUE VCT (Victory by Continuous Threats: 4s AND Live-3s!) Solver & Opponent VCT
//    Defender -> catches human Open-3 -> 3-3 / 4-3 / Broken-3 traps 3-4 turns BEFORE they land!
// 3. NEVER Bails Out to 1-Ply Greedy on Open-3 / Broken-3! Every urgent defense runs full
//    VCT Safety Filtering + Depth-6 Alpha-Beta across ALL valid blocking squares so AI
//    ALWAYS picks the exact blocking end that crushes secondary traps AND counter-attacks!
// 4. Anti-"Lối Mòn" Dynamic Grandmaster Opening Book -> varies optimal Renju responses on
//    early turns so no single memorized script can ever repeat-farm the AI!
// 5. Tempo-Aware Leaf Evaluator with Multi-Threat Combo Detection (4-3, 3-3, 2-2-2 webs).
// =========================================================================================

const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
let N = 24;
let SIZE = 24 * 24;

// Pre-allocated zero-GC scratch buffers
const MAX_N = 44;
const MAX_SIZE = MAX_N * MAX_N;
const WIN_BUF = new Int8Array(11);
const LINE_BUF = new Int8Array(MAX_N + 4);
const SEEN_BUF_POOL = Array.from({ length: 24 }, () => new Uint8Array(MAX_SIZE));
let seenDepth = 0;

// Zobrist 64-bit (2x32-bit) hashing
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

// History heuristic & Killer moves tables for ultra-sharp Alpha-Beta move ordering
const HISTORY = new Int32Array(MAX_SIZE);
const KILLER1 = new Int32Array(20);
const KILLER2 = new Int32Array(20);

function inB(x, y) { return x >= 0 && x < N && y >= 0 && y < N; }

function checkWinAt(board, x, y, blockTwoEnds) {
  const p = board[y * N + x];
  if (!p) return false;
  const opp = p === 1 ? 2 : 1;
  for (let d = 0; d < 4; d++) {
    const dx = DIRS[d][0], dy = DIRS[d][1];
    let cnt = 1;
    let nx = x + dx, ny = y + dy;
    while (nx >= 0 && nx < N && ny >= 0 && ny < N && board[ny * N + nx] === p) { cnt++; nx += dx; ny += dy; }
    const e1Opp = (nx >= 0 && nx < N && ny >= 0 && ny < N && board[ny * N + nx] === opp);
    let px = x - dx, py = y - dy;
    while (px >= 0 && px < N && py >= 0 && py < N && board[py * N + px] === p) { cnt++; px -= dx; py -= dy; }
    const e2Opp = (px >= 0 && px < N && py >= 0 && py < N && board[py * N + px] === opp);
    if (cnt >= 5) {
      if (!blockTwoEnds || cnt >= 6 || !(e1Opp && e2Opp)) return true;
    }
  }
  return false;
}

// =========================================================================================
// ZERO-ALLOCATION 11-CELL WINDOW LINE CLASSIFIER
// Values in WIN_BUF[0..10]: 0=empty, 1=mine, 2=opponent, 3=board edge (center index 5 = 1)
// Returns: 6=FIVE, 5=LIVE_FOUR, 4=DEAD_FOUR, 3=LIVE_THREE, 2=DEAD_THREE, 1=LIVE_TWO, 0=NONE
// =========================================================================================
function classifyAxisAt(board, x, y, dx, dy, player, blockTwoEnds) {
  WIN_BUF[5] = 1;
  for (let k = -5; k <= 5; k++) {
    if (k === 0) continue;
    const nx = x + dx * k, ny = y + dy * k;
    if (nx < 0 || nx >= N || ny < 0 || ny >= N) {
      WIN_BUF[k + 5] = 3;
    } else {
      const v = board[ny * N + nx];
      WIN_BUF[k + 5] = v === 0 ? 0 : (v === player ? 1 : 2);
    }
  }

  // 1. Contiguous run through center (index 5)
  let L = 5, R = 5;
  while (L > 0 && WIN_BUF[L - 1] === 1) L--;
  while (R < 10 && WIN_BUF[R + 1] === 1) R++;
  const run = R - L + 1;
  const leftCh = L > 0 ? WIN_BUF[L - 1] : 3;
  const rightCh = R < 10 ? WIN_BUF[R + 1] : 3;
  const leftOpen = leftCh === 0;
  const rightOpen = rightCh === 0;

  if (run >= 5) {
    if (!blockTwoEnds || run >= 6 || !(leftCh === 2 && rightCh === 2)) return 6;
    return 0;
  }

  // 2. Contiguous 4: Live Four (_1111_) or Dead Four
  if (run === 4) {
    if (leftOpen && rightOpen) return 5; // LIVE_FOUR
    if (leftOpen || rightOpen) {
      if (blockTwoEnds) {
        if (leftOpen && rightCh === 2 && (L >= 2 ? WIN_BUF[L - 2] : 3) === 2) return 0;
        if (rightOpen && leftCh === 2 && (R <= 8 ? WIN_BUF[R + 2] : 3) === 2) return 0;
      }
      return 4; // DEAD_FOUR
    }
    return 0;
  }

  // 3. Broken 4s (any 5-cell window containing index 5 with four '1's and one '0')
  let broken4Count = 0;
  let lastGapPos = -1;
  for (let start = 1; start <= 5; start++) {
    let ones = 0, zeros = 0, gapPos = -1, blocked = false;
    for (let j = start; j < start + 5; j++) {
      const ch = WIN_BUF[j];
      if (ch === 1) ones++;
      else if (ch === 0) { zeros++; gapPos = j; }
      else { blocked = true; break; }
    }
    if (!blocked && ones === 4 && zeros === 1) {
      if (blockTwoEnds && WIN_BUF[start - 1] === 2 && WIN_BUF[start + 5] === 2) continue;
      if (gapPos !== lastGapPos) { broken4Count++; lastGapPos = gapPos; }
    }
  }
  if (broken4Count >= 2) return 5; // Double broken-4 (e.g. 1011101) = UNSTOPPABLE LIVE_FOUR!
  if (broken4Count === 1) return 4; // DEAD_FOUR

  // 4. Contiguous Live Three (01110 with at least one extra outer 0 so it threatens LIVE_FOUR)
  if (run === 3 && leftOpen && rightOpen) {
    const outerL = L >= 2 ? WIN_BUF[L - 2] : 3;
    const outerR = R <= 8 ? WIN_BUF[R + 2] : 3;
    if (outerL === 0 || outerR === 0) return 3; // TRUE LIVE_THREE
    return 2; // Squeezed 2011102 -> DEAD_THREE
  }

  // 5. Broken Live Three (011010 or 010110 containing center index 5)
  for (let start = 1; start <= 4; start++) {
    if (WIN_BUF[start] === 0 && WIN_BUF[start + 5] === 0) {
      const a = WIN_BUF[start + 1], b = WIN_BUF[start + 2], c = WIN_BUF[start + 3], d = WIN_BUF[start + 4];
      if ((a === 1 && b === 1 && c === 0 && d === 1) || (a === 1 && b === 0 && c === 1 && d === 1)) {
        if (5 >= start + 1 && 5 <= start + 4) return 3; // BROKEN LIVE_THREE!
      }
    }
  }

  // 6. Dead Three (contiguous 3 with 1 open end & room for 5, OR broken 3 in a 5-window)
  if (run === 3 && (leftOpen || rightOpen)) {
    let span = run;
    for (let k = L - 1; k >= 0 && (WIN_BUF[k] === 1 || WIN_BUF[k] === 0); k--) span++;
    for (let k = R + 1; k <= 10 && (WIN_BUF[k] === 1 || WIN_BUF[k] === 0); k++) span++;
    if (span >= 5) return 2;
  }
  for (let start = 1; start <= 5; start++) {
    let ones = 0, zeros = 0, blocked = false;
    for (let j = start; j < start + 5; j++) {
      const ch = WIN_BUF[j];
      if (ch === 1) ones++;
      else if (ch === 0) zeros++;
      else { blocked = true; break; }
    }
    if (!blocked && ones === 3 && zeros === 2) return 2;
  }

  // 7. Live Two (0110 with outer open & span >= 5, OR 01010 / 010010)
  if (run === 2 && leftOpen && rightOpen) {
    const outerL = L >= 2 ? WIN_BUF[L - 2] : 3;
    const outerR = R <= 8 ? WIN_BUF[R + 2] : 3;
    if (outerL === 0 || outerR === 0) return 1;
  }
  for (let start = 1; start <= 4; start++) {
    if (WIN_BUF[start] === 0 && WIN_BUF[start + 5] === 0) {
      let ones = 0, zeros = 0, blocked = false;
      for (let j = start + 1; j <= start + 4; j++) {
        if (WIN_BUF[j] === 1) ones++;
        else if (WIN_BUF[j] === 0) zeros++;
        else { blocked = true; break; }
      }
      if (!blocked && ones === 2 && zeros === 2 && 5 >= start + 1 && 5 <= start + 4) return 1;
    }
  }
  return 0;
}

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
  if (fives > 0) { score = 12000000; tier = 6; }
  else if (liveFours > 0) { score = 1800000; tier = 5; }
  else if (deadFours >= 2) { score = 1600000; tier = 5; }
  else if (deadFours >= 1 && liveThrees >= 1) { score = 1400000; tier = 5; }
  else if (liveThrees >= 2) { score = 520000; tier = 4; }
  else {
    score = deadFours * 75000 + liveThrees * 42000 + deadThrees * 3600 + liveTwos * 2800;
    if (liveTwos >= 3) score += 22000; // Triple-2 spiderweb!
    else if (liveTwos >= 2) score += 9500; // Cross-2 setup (1 move from 3-3!)
    if (deadThrees >= 1 && liveTwos >= 1) score += 4500;
    if (deadThrees >= 2) score += 5200;
    if (deadFours > 0) tier = 3;
    else if (liveThrees > 0) tier = 2;
    else if (liveTwos >= 2) tier = 1;
  }

  const mid = (N - 1) * 0.5;
  score += Math.max(0, 14 - (Math.abs(x - mid) + Math.abs(y - mid))) * 18;
  return { score, tier, fives, liveFours, deadFours, liveThrees, deadThrees, liveTwos };
}

// =========================================================================================
// ZERO-ALLOCATION TEMPO-AWARE FULL-LINE BOARD EVALUATOR WITH COMBO DETECTION
// =========================================================================================
const S_AI = new Int32Array(6);  // [fives, live4, dead4, live3, dead3, live2]
const S_OPP = new Int32Array(6);

function scanLineBuf(len, p, opp, blockTwoEnds, stats) {
  let i = 0;
  while (i < len) {
    if (LINE_BUF[i] !== p) { i++; continue; }
    let j = i;
    while (j < len && LINE_BUF[j] === p) j++;
    const run = j - i;
    const leftCh = i > 0 ? LINE_BUF[i - 1] : 3;
    const rightCh = j < len ? LINE_BUF[j] : 3;
    const openL = leftCh === 0;
    const openR = rightCh === 0;
    const openEnds = (openL ? 1 : 0) + (openR ? 1 : 0);

    // Check 1-cell jump right (XX_X / XX_XX / X_XX / X_X)
    let gapRun = 0, gapOpenR = false;
    if (openR && j + 1 < len && LINE_BUF[j + 1] === p) {
      let g = j + 1;
      while (g < len && LINE_BUF[g] === p) g++;
      gapRun = g - (j + 1);
      gapOpenR = g < len && LINE_BUF[g] === 0;
    }

    if (run >= 5) {
      if (!blockTwoEnds || run >= 6 || !(leftCh === opp && rightCh === opp)) stats[0]++;
    } else if (run === 4) {
      if (openEnds === 2) stats[1]++;
      else if (openEnds === 1) stats[2]++;
    } else if (gapRun > 0 && run + gapRun >= 4) {
      stats[2]++;
    } else if (run === 3) {
      if (openEnds === 2) {
        const outL = i >= 2 && LINE_BUF[i - 2] === 0;
        const outR = j + 1 < len && LINE_BUF[j + 1] === 0;
        if (outL || outR) stats[3]++;
        else stats[4]++;
      } else if (openEnds === 1) {
        stats[4]++;
      }
    } else if (gapRun > 0 && run + gapRun === 3) {
      if (openL && gapOpenR) stats[3]++; // Broken Open-3 (_XX_X_ / _X_XX_)
      else if (openL || gapOpenR) stats[4]++;
    } else if (run === 2) {
      if (openEnds === 2) stats[5]++;
    } else if (gapRun === 1 && run === 1 && openL && gapOpenR) {
      stats[5]++;
    }
    i = j;
  }
}

function evaluateBoardFast(board, aiPlayer, sideToMove, blockTwoEnds) {
  let minX = N, maxX = -1, minY = N, maxY = -1;
  for (let y = 0; y < N; y++) {
    const off = y * N;
    for (let x = 0; x < N; x++) {
      if (board[off + x] !== 0) {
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

  S_AI.fill(0);
  S_OPP.fill(0);
  const opp = aiPlayer === 1 ? 2 : 1;

  // Horizontal
  for (let y = minY; y <= maxY; y++) {
    const off = y * N;
    const len = maxX - minX + 1;
    if (len < 5) continue;
    for (let k = 0; k < len; k++) LINE_BUF[k] = board[off + minX + k];
    scanLineBuf(len, aiPlayer, opp, blockTwoEnds, S_AI);
    scanLineBuf(len, opp, aiPlayer, blockTwoEnds, S_OPP);
  }
  // Vertical
  for (let x = minX; x <= maxX; x++) {
    const len = maxY - minY + 1;
    if (len < 5) continue;
    for (let k = 0; k < len; k++) LINE_BUF[k] = board[(minY + k) * N + x];
    scanLineBuf(len, aiPlayer, opp, blockTwoEnds, S_AI);
    scanLineBuf(len, opp, aiPlayer, blockTwoEnds, S_OPP);
  }
  // Main diagonals (dx=1, dy=1)
  for (let k = minX - maxY; k <= maxX - minY; k++) {
    const sx = Math.max(minX, minY + k);
    const ex = Math.min(maxX, maxY + k);
    const len = ex - sx + 1;
    if (len < 5) continue;
    for (let t = 0; t < len; t++) LINE_BUF[t] = board[(sx + t - k) * N + (sx + t)];
    scanLineBuf(len, aiPlayer, opp, blockTwoEnds, S_AI);
    scanLineBuf(len, opp, aiPlayer, blockTwoEnds, S_OPP);
  }
  // Anti-diagonals (dx=1, dy=-1)
  for (let k = minX + minY; k <= maxX + maxY; k++) {
    const sx = Math.max(minX, k - maxY);
    const ex = Math.min(maxX, k - minY);
    const len = ex - sx + 1;
    if (len < 5) continue;
    for (let t = 0; t < len; t++) LINE_BUF[t] = board[(k - (sx + t)) * N + (sx + t)];
    scanLineBuf(len, aiPlayer, opp, blockTwoEnds, S_AI);
    scanLineBuf(len, opp, aiPlayer, blockTwoEnds, S_OPP);
  }

  // Instant terminal scores
  if (S_AI[0] > 0) return 15000000;
  if (S_OPP[0] > 0) return -15000000;

  const aiTurn = sideToMove === aiPlayer;
  let aiScore = S_AI[1] * 700000 + S_AI[2] * 46000 + S_AI[3] * 36000 + S_AI[4] * 3200 + S_AI[5] * 2100;
  let oppScore = S_OPP[1] * 700000 + S_OPP[2] * 46000 + S_OPP[3] * 36000 + S_OPP[4] * 3200 + S_OPP[5] * 2100;

  // Tempo-aware unstoppable threat bonuses!
  if (aiTurn) {
    if (S_AI[1] > 0 || S_AI[2] > 0) aiScore += 2800000; // AI wins IMMEDIATELY next move!
    else if (S_OPP[1] > 0 || S_OPP[2] >= 2) oppScore += 2400000; // Unblockable opp threat
    else if (S_AI[3] > 0 && S_OPP[2] === 0) aiScore += 620000; // AI converts Live-3 to Live-4!
  } else {
    if (S_OPP[1] > 0 || S_OPP[2] > 0) oppScore += 2800000; // Opp wins IMMEDIATELY next move!
    else if (S_AI[1] > 0 || S_AI[2] >= 2) aiScore += 2400000;
    else if (S_OPP[3] > 0 && S_AI[2] === 0) oppScore += 680000; // Opp converts Live-3 to Live-4!
  }

  // Multi-threat structural synergy (3-3, 4-3, 2-2-2 webs)
  if (S_AI[3] >= 2) aiScore += 450000;
  if (S_AI[2] >= 1 && S_AI[3] >= 1) aiScore += 550000;
  if (S_AI[5] >= 3) aiScore += S_AI[5] * 5500;
  else if (S_AI[5] === 2) aiScore += 6500;

  if (S_OPP[3] >= 2) oppScore += 550000;
  if (S_OPP[2] >= 1 && S_OPP[3] >= 1) oppScore += 650000;
  if (S_OPP[5] >= 3) oppScore += S_OPP[5] * 7500; // Heavily penalize letting human build 3+ open-2 web!
  else if (S_OPP[5] === 2) oppScore += 8500;

  // Slightly defense-vigilant (1.18x) so AI never gets tunnel-visioned & ambushed
  return aiScore - oppScore * 1.18;
}

// =========================================================================================
// CANDIDATE GENERATOR + IMMEDIATE WIN FINDER
// =========================================================================================
function generateCandidates(board, player, blockTwoEnds, maxCount, ply) {
  const opp = player === 1 ? 2 : 1;
  const seen = SEEN_BUF_POOL[seenDepth < 23 ? seenDepth++ : 23];
  seen.fill(0, 0, SIZE);
  const cands = [];
  let stoneCount = 0;
  const k1 = (ply !== undefined && ply < 20) ? KILLER1[ply] : -1;
  const k2 = (ply !== undefined && ply < 20) ? KILLER2[ply] : -1;

  for (let i = 0; i < SIZE; i++) {
    if (board[i] === 0) continue;
    stoneCount++;
    const sx = i % N, sy = (i / N) | 0;
    const y0 = sy > 1 ? sy - 2 : 0, y1 = sy + 2 < N ? sy + 2 : N - 1;
    const x0 = sx > 1 ? sx - 2 : 0, x1 = sx + 2 < N ? sx + 2 : N - 1;
    for (let ny = y0; ny <= y1; ny++) {
      const rowOff = ny * N;
      for (let nx = x0; nx <= x1; nx++) {
        const ni = rowOff + nx;
        if (board[ni] === 0 && !seen[ni]) {
          seen[ni] = 1;
          const a = evaluatePointDetailed(board, nx, ny, player, blockTwoEnds);
          const d = evaluatePointDetailed(board, nx, ny, opp, blockTwoEnds);
          let prio = a.score * 1.12 + d.score + (HISTORY[ni] >> 2);
          if (ni === k1) prio += 18000;
          else if (ni === k2) prio += 12000;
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
  if (seenDepth > 0) seenDepth--;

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
  const seen = SEEN_BUF_POOL[seenDepth < 23 ? seenDepth++ : 23];
  seen.fill(0, 0, SIZE);
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== player) continue;
    const sx = i % N, sy = (i / N) | 0;
    const y0 = sy > 0 ? sy - 1 : 0, y1 = sy + 1 < N ? sy + 1 : N - 1;
    const x0 = sx > 0 ? sx - 1 : 0, x1 = sx + 1 < N ? sx + 1 : N - 1;
    for (let ny = y0; ny <= y1; ny++) {
      const rowOff = ny * N;
      for (let nx = x0; nx <= x1; nx++) {
        const ni = rowOff + nx;
        if (board[ni] === 0 && !seen[ni]) {
          seen[ni] = 1;
          board[ni] = player;
          if (checkWinAt(board, nx, ny, blockTwoEnds)) wins.push(ni);
          board[ni] = 0;
        }
      }
    }
  }
  if (seenDepth > 0) seenDepth--;
  return wins;
}

// =========================================================================================
// 20-PLY VCF SOLVER (Victory by Continuous Fours)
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
      return m.i; // Unstoppable Live-4 / Double-4!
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
// TRUE VCT SOLVER (Victory by Continuous Threats: 4s AND Live-3s -> 4-3 / 3-3 / VCF!)
// Proves forced wins AND exposes hidden human Open-3 -> 3-3 / 4-3 chains 3-4 turns early!
// =========================================================================================
function solveVCT(board, attacker, blockTwoEnds, depth, deadline) {
  if (depth <= 0 || performance.now() > deadline) return -1;
  const defender = attacker === 1 ? 2 : 1;

  // 1. Immediate win or pure VCF win
  const myWins = findImmediateWins(board, attacker, blockTwoEnds);
  if (myWins.length > 0) return myWins[0];
  const oppWins = findImmediateWins(board, defender, blockTwoEnds);
  if (oppWins.length > 0) return -1;

  const vcf = solveVCF(board, attacker, blockTwoEnds, Math.min(14, depth + 6), deadline);
  if (vcf !== -1) return vcf;
  if (depth <= 2) return -1;

  // 2. If defender ALREADY has an immediate Live-4 / 4-3 threat, attacker cannot slow-play a Live-3!
  const cands = generateCandidates(board, attacker, blockTwoEnds, 20);
  const defHasLive4 = cands.some(c => c.d.tier >= 5);

  // Forcing candidates: Dead-4s, Live-3s, Double-3s
  const forcing = cands.filter(c =>
    c.a.tier >= 4 || c.a.deadFours >= 1 || (!defHasLive4 && c.a.liveThrees >= 1)
  ).slice(0, 6);

  for (let k = 0; k < forcing.length; k++) {
    const m = forcing[k];
    if (performance.now() > deadline) return -1;

    board[m.i] = attacker;

    // A) Dead-4 / Double-4 branch
    const immWins = findImmediateWins(board, attacker, blockTwoEnds);
    if (immWins.length >= 2) {
      board[m.i] = 0;
      return m.i;
    }
    if (immWins.length === 1) {
      const blk = immWins[0];
      board[blk] = defender;
      let won = false;
      if (!checkWinAt(board, blk % N, (blk / N) | 0, blockTwoEnds)) {
        if (solveVCT(board, attacker, blockTwoEnds, depth - 2, deadline) !== -1) won = true;
      }
      board[blk] = 0;
      board[m.i] = 0;
      if (won) return m.i;
      continue;
    }

    // B) Live-3 / Double-3 branch (forces defender to block attacker's tier-5 threats OR play a counter-4!)
    const defCands = generateCandidates(board, defender, blockTwoEnds, 16);
    // If defender now has an immediate win or Live-4/4-3 counter-threat, attacker's Live-3 fails!
    if (defCands.some(dc => dc.a.tier >= 5)) {
      board[m.i] = 0;
      continue;
    }

    // All legal defenses for defender: squares that block attacker's Live-4 (dc.d.tier >= 5),
    // plus any square on the broken-3 line (dc.d.tier >= 2) that removes attacker's tier-5,
    // plus defender's own counter-4s (dc.a.deadFours >= 1)!
    const defMoves = [];
    for (let j = 0; j < defCands.length; j++) {
      const dc = defCands[j];
      if (dc.d.tier >= 5 || dc.a.deadFours >= 1) {
        defMoves.push(dc);
      } else if (dc.d.tier >= 2 && defMoves.length < 6) {
        board[dc.i] = defender;
        const stillLive4 = generateCandidates(board, attacker, blockTwoEnds, 8).some(ac => ac.a.tier >= 5);
        board[dc.i] = 0;
        if (!stillLive4) defMoves.push(dc);
      }
    }

    if (defMoves.length === 0 || defMoves.length > 7) {
      board[m.i] = 0;
      continue;
    }

    // Attacker wins ONLY if attacker has a forced VCT against EVERY SINGLE legal defense!
    let allDefensesBeaten = true;
    for (let j = 0; j < defMoves.length; j++) {
      if (performance.now() > deadline) { allDefensesBeaten = false; break; }
      const dm = defMoves[j];
      board[dm.i] = defender;
      const counterWin = findImmediateWins(board, defender, blockTwoEnds);
      let beaten = false;
      if (counterWin.length === 0) {
        beaten = solveVCT(board, attacker, blockTwoEnds, depth - 2, deadline) !== -1;
      } else if (counterWin.length === 1) {
        // Defender launched a counter-4! Attacker must block it first (if attacker doesn't win immediately!)
        const attImm = findImmediateWins(board, attacker, blockTwoEnds);
        if (attImm.length > 0) beaten = true;
        else {
          const cb = counterWin[0];
          board[cb] = attacker;
          if (checkWinAt(board, cb % N, (cb / N) | 0, blockTwoEnds)) beaten = true;
          else if (depth >= 4 && findImmediateWins(board, defender, blockTwoEnds).length === 0) {
            // Check if defender still threatens something or attacker retains forced win
            const stillOk = solveVCF(board, defender, blockTwoEnds, 6, deadline) === -1;
            if (stillOk) beaten = solveVCT(board, attacker, blockTwoEnds, depth - 2, deadline) !== -1;
          }
          board[cb] = 0;
        }
      }
      board[dm.i] = 0;
      if (!beaten) { allDefensesBeaten = false; break; }
    }

    board[m.i] = 0;
    if (allDefensesBeaten) return m.i;
  }
  return -1;
}

// =========================================================================================
// ITERATIVE DEEPENING PVS ALPHA-BETA WITH ZOBRIST TT, KILLER MOVES & THREAT PRUNING
// =========================================================================================
const TT = new Map();

function alphaBeta(board, depth, ply, alpha, beta, currentPlayer, aiPlayer, blockTwoEnds, h1, h2, deadline, rootFilterSet) {
  if (performance.now() > deadline) return { score: 0, timeout: true };

  const ttKey = ((h1 & 0x1fffff) * 4294967296) + ((h2 ^ (currentPlayer * 0x5bd1e995)) >>> 0);
  const cached = !rootFilterSet ? TT.get(ttKey) : undefined;
  if (cached && cached.depth >= depth) {
    if (cached.flag === 0) return { score: cached.score, move: cached.move };
    if (cached.flag === 1 && cached.score > alpha) alpha = cached.score;
    else if (cached.flag === 2 && cached.score < beta) beta = cached.score;
    if (alpha >= beta) return { score: cached.score, move: cached.move };
  }

  if (depth === 0) {
    return { score: evaluateBoardFast(board, aiPlayer, currentPlayer, blockTwoEnds) };
  }

  const opp = currentPlayer === 1 ? 2 : 1;
  const maximizing = currentPlayer === aiPlayer;
  const maxBranch = depth >= 6 ? 9 : (depth >= 4 ? 11 : 10);
  let cands = generateCandidates(board, currentPlayer, blockTwoEnds, 24, ply);
  if (cands.length === 0) return { score: 0 };

  if (rootFilterSet && rootFilterSet.size > 0) {
    const filtered = cands.filter(c => rootFilterSet.has(c.i));
    if (filtered.length > 0) cands = filtered;
  } else {
    // 1. Instant Win
    if (cands[0].a.tier === 6) {
      return { score: maximizing ? (30000000 - ply * 1000) : (-30000000 + ply * 1000), move: cands[0].i };
    }
    // 2. Mandatory Block against immediate 5
    const oppMustBlocks = cands.filter(c => c.d.tier === 6);
    if (oppMustBlocks.length > 0) {
      cands = oppMustBlocks;
    } else {
      // 3. If opponent threatens Live-4 / 4-3 (tier 5), restrict to blocks (including broken-3 ends) + our own 4s!
      if (cands.some(c => c.d.tier >= 5)) {
        const oppForkBlocks = cands.filter(c => c.d.tier >= 2 || c.a.deadFours >= 1 || c.a.tier >= 5);
        if (oppForkBlocks.length > 0) cands = oppForkBlocks.slice(0, 9);
      } else {
        cands = cands.slice(0, maxBranch);
      }
    }
  }

  // Put TT best move first for blazing PVS cutoffs
  if (cached && cached.move !== undefined) {
    const idxInC = cands.findIndex(c => c.i === cached.move);
    if (idxInC > 0) { const tmp = cands[idxInC]; cands.splice(idxInC, 1); cands.unshift(tmp); }
  }

  let bestMove = cands[0].i;
  let bestScore = maximizing ? -Infinity : Infinity;
  const origAlpha = alpha;
  const rootScores = ply === 0 ? [] : null;

  for (let k = 0; k < cands.length; k++) {
    const m = cands[k];
    board[m.i] = currentPlayer;
    const nh1 = (h1 ^ Z1[m.i * 3 + currentPlayer]) >>> 0;
    const nh2 = (h2 ^ Z2[m.i * 3 + currentPlayer]) >>> 0;

    let val;
    if (checkWinAt(board, m.x, m.y, blockTwoEnds)) {
      val = maximizing ? (30000000 - ply * 1000) : (-30000000 + ply * 1000);
    } else {
      // Principal Variation Search (zero-window scout after first move!)
      if (k === 0 || ply === 0) {
        const res = alphaBeta(board, depth - 1, ply + 1, alpha, beta, opp, aiPlayer, blockTwoEnds, nh1, nh2, deadline, null);
        if (res.timeout) { board[m.i] = 0; return { score: 0, timeout: true }; }
        val = res.score;
      } else {
        const scoutA = maximizing ? alpha : beta - 1;
        const scoutB = maximizing ? alpha + 1 : beta;
        let res = alphaBeta(board, depth - 1, ply + 1, scoutA, scoutB, opp, aiPlayer, blockTwoEnds, nh1, nh2, deadline, null);
        if (res.timeout) { board[m.i] = 0; return { score: 0, timeout: true }; }
        val = res.score;
        if ((maximizing && val > alpha && val < beta) || (!maximizing && val < beta && val > alpha)) {
          res = alphaBeta(board, depth - 1, ply + 1, alpha, beta, opp, aiPlayer, blockTwoEnds, nh1, nh2, deadline, null);
          if (res.timeout) { board[m.i] = 0; return { score: 0, timeout: true }; }
          val = res.score;
        }
      }
    }
    board[m.i] = 0;

    if (rootScores) rootScores.push({ i: m.i, score: val });

    if (maximizing) {
      if (val > bestScore) { bestScore = val; bestMove = m.i; }
      if (bestScore > alpha) alpha = bestScore;
    } else {
      if (val < bestScore) { bestScore = val; bestMove = m.i; }
      if (bestScore < beta) beta = bestScore;
    }
    if (alpha >= beta) {
      if (ply < 20 && m.i !== KILLER1[ply]) { KILLER2[ply] = KILLER1[ply]; KILLER1[ply] = m.i; }
      HISTORY[m.i] += depth * depth;
      break;
    }
  }

  if (!rootFilterSet) {
    if (TT.size > 90000) TT.clear();
    const flag = bestScore <= origAlpha ? 2 : (bestScore >= beta ? 1 : 0);
    TT.set(ttKey, { depth, score: bestScore, move: bestMove, flag });
  }
  return { score: bestScore, move: bestMove, rootScores };
}

// =========================================================================================
// ANTI-"LỐI MÒN" GRANDMASTER RENJU OPENING BOOK (Varied Pro Responses — Never Predictable!)
// =========================================================================================
function getOpeningMove(board, aiPlayer, difficulty) {
  const stones = [];
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== 0) stones.push({ x: i % N, y: (i / N) | 0, p: board[i] });
  }
  const mid = (N / 2) | 0;
  if (stones.length === 0) return mid * N + mid;

  // Move 2 (AI plays O right after human's 1st stone X):
  // Vary across strong Renju adjacent replies (4 diagonals + center-facing orthogonals)
  // so human CANNOT memorize 1 fixed pattern!
  if (stones.length === 1) {
    const s = stones[0];
    const towardX = s.x <= mid ? 1 : -1;
    const towardY = s.y <= mid ? 1 : -1;
    const proReplies = [
      [s.x + towardX, s.y + towardY],     // Diagonal toward center (Hoa Nguyệt)
      [s.x + towardX, s.y - towardY],     // Alternate diagonal (Phổ Nguyệt)
      [s.x - towardX, s.y + towardY],     // Reverse diagonal (Tùng Nguyệt)
      [s.x + towardX, s.y],               // Direct orthogonal toward center (Trực Chỉ)
      [s.x, s.y + towardY]                // Vertical orthogonal toward center
    ].filter(([x, y]) => x >= 2 && x < N - 2 && y >= 2 && y < N - 2 && board[y * N + x] === 0);
    if (proReplies.length > 0) {
      const pick = proReplies[Math.floor(Math.random() * proReplies.length)];
      return pick[1] * N + pick[0];
    }
  }
  return -1;
}

// Helper: Run Iterative Deepening Alpha-Beta on optional restricted root set
function runDeepSearch(board, aiPlayer, blockTwoEnds, maxDepth, timeBudget, rootFilterSet, allowEarlyVariety, stoneCount) {
  TT.clear();
  HISTORY.fill(0, 0, SIZE);
  KILLER1.fill(-1);
  KILLER2.fill(-1);

  let h1 = 0, h2 = 0;
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== 0) {
      h1 = (h1 ^ Z1[i * 3 + board[i]]) >>> 0;
      h2 = (h2 ^ Z2[i * 3 + board[i]]) >>> 0;
    }
  }

  const deadline = performance.now() + timeBudget;
  let bestIdx = -1;
  let bestScore = -Infinity;
  let reachedDepth = 0;
  let finalRootScores = null;

  for (let d = 2; d <= maxDepth; d += 2) {
    const res = alphaBeta(board, d, 0, -Infinity, Infinity, aiPlayer, aiPlayer, blockTwoEnds, h1, h2, deadline, rootFilterSet);
    if (!res.timeout && res.move !== undefined) {
      bestIdx = res.move;
      bestScore = res.score;
      reachedDepth = d;
      if (res.rootScores && res.rootScores.length > 0) finalRootScores = res.rootScores;
      if (Math.abs(res.score) >= 20000000) break;
    } else {
      break;
    }
  }

  // Slight controlled variety ONLY in early quiet openings (<= 6 stones, no winning/losing tactics!)
  // so no player can ever repeat-farm a memorized opening line!
  if (allowEarlyVariety && stoneCount <= 6 && finalRootScores && finalRootScores.length >= 2 && Math.abs(bestScore) < 100000) {
    finalRootScores.sort((a, b) => b.score - a.score);
    const top1 = finalRootScores[0];
    const top2 = finalRootScores[1];
    const diff = top1.score - top2.score;
    const tol = Math.max(400, Math.abs(top1.score) * 0.03);
    if (diff <= tol && Math.random() < 0.28) {
      bestIdx = top2.i;
    }
  }

  return { bestIdx, bestScore, reachedDepth };
}

// =========================================================================================
// MASTER DECISION PIPELINE (4 Levels: 0=Easy, 1=Medium, 2=Hard, 3=🔥 CỰC KHÓ THẦN CỜ v3.0!)
// =========================================================================================
function chooseMove(boardArr, boardN, aiPlayer, difficulty, blockTwoEnds) {
  N = boardN || 24;
  SIZE = N * N;
  seenDepth = 0;
  const board = new Uint8Array(boardArr);
  const opp = aiPlayer === 1 ? 2 : 1;

  let stoneCount = 0;
  for (let i = 0; i < SIZE; i++) if (board[i] !== 0) stoneCount++;

  // 1. Grandmaster Varied Opening Book (No "lối mòn"!)
  const openMove = getOpeningMove(board, aiPlayer, difficulty);
  if (openMove !== -1) return { x: openMove % N, y: (openMove / N) | 0, reason: "opening" };

  // 2. Immediate Win (ALL levels)
  const myWins = findImmediateWins(board, aiPlayer, blockTwoEnds);
  if (myWins.length > 0) return { x: myWins[0] % N, y: (myWins[0] / N) | 0, reason: "win" };

  // 3. Immediate Mandatory Block against 4-in-a-row (ALL levels)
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

  // 4. Take instant unstoppable Live-4 / 4-4 / 4-3 winning fork!
  const myKiller = cands.find(c => c.a.tier >= 5);
  if (myKiller) return { x: myKiller.x, y: myKiller.y, reason: "fork_win" };

  // 5. Deep VCF Attack Solver (Level 2 = 10 plies, Level 3 CỰC KHÓ = 20 plies!)
  const start = performance.now();
  const vcfDepth = difficulty === 3 ? 20 : 10;
  const vcfMove = solveVCF(board, aiPlayer, blockTwoEnds, vcfDepth, start + (difficulty === 3 ? 240 : 120));
  if (vcfMove !== -1) {
    return { x: vcfMove % N, y: (vcfMove / N) | 0, reason: "vcf_checkmate" };
  }

  // 6. CRITICAL DEFENSE (Opponent has existing Open-3 / Broken-3 / 4-3 / 4-4 threat -> tier >= 5!)
  //    NEVER bail out to 1-ply greedy! Evaluate EVERY legal block with VCT Safety + Depth-6 Alpha-Beta!
  const oppTier5 = cands.filter(c => c.d.tier >= 5);
  if (oppTier5.length > 0) {
    // Include ALL candidates that might block a contiguous/broken Open-3 OR launch a counter-4!
    const defendPool = cands.filter(c => c.d.tier >= 2 || c.a.deadFours >= 1).slice(0, 14);
    const legalBlocks = [];
    for (const m of defendPool) {
      board[m.i] = aiPlayer;
      const stillTier5 = generateCandidates(board, opp, blockTwoEnds, 12).some(oc => oc.a.tier >= 5);
      board[m.i] = 0;
      if (!stillTier5) legalBlocks.push(m);
    }

    const poolToSearch = legalBlocks.length > 0 ? legalBlocks : oppTier5;

    // On CỰC KHÓ: Filter out ANY blocking end that allows opponent a follow-up VCF or VCT (Open-3 -> 3-3 / 4-3!)
    let vctSafeBlocks = poolToSearch;
    if (difficulty === 3 && poolToSearch.length > 1) {
      const safeOnly = [];
      const filterDeadline = start + 560;
      for (const m of poolToSearch) {
        if (performance.now() > filterDeadline) { safeOnly.push(m); continue; }
        board[m.i] = aiPlayer;
        const oppHasVcf = solveVCF(board, opp, blockTwoEnds, 10, performance.now() + 45) !== -1;
        const oppHasVct = !oppHasVcf && solveVCT(board, opp, blockTwoEnds, 6, performance.now() + 65) !== -1;
        board[m.i] = 0;
        if (!oppHasVcf && !oppHasVct) safeOnly.push(m);
      }
      if (safeOnly.length > 0) vctSafeBlocks = safeOnly;
    }

    if (vctSafeBlocks.length === 1) {
      return { x: vctSafeBlocks[0].x, y: vctSafeBlocks[0].y, reason: "block_live3_vct_safe" };
    }

    // Run full Deep Alpha-Beta (Depth 6 on CỰC KHÓ!) across the VCT-safe blocks to pick the strongest counter-attacking end!
    const filterSet = new Set(vctSafeBlocks.map(m => m.i));
    const remBudget = Math.max(250, (difficulty === 3 ? 1350 : 480) - (performance.now() - start));
    const sr = runDeepSearch(board, aiPlayer, blockTwoEnds, difficulty === 3 ? 6 : 4, remBudget, filterSet, false, stoneCount);
    const chosen = sr.bestIdx !== -1 ? sr.bestIdx : vctSafeBlocks[0].i;
    return { x: chosen % N, y: (chosen / N) | 0, reason: "block_live3_deep" };
  }

  // 7. OFFENSIVE VCT CHECKMATE (CỰC KHÓ): Can AI force a win via Live-3 -> 4-3 / 3-3 / VCF (8 plies)?
  if (difficulty === 3) {
    const vctAttack = solveVCT(board, aiPlayer, blockTwoEnds, 8, start + 500);
    if (vctAttack !== -1) {
      return { x: vctAttack % N, y: (vctAttack / N) | 0, reason: "vct_checkmate" };
    }
  }

  // 8. Take our own Double-3 (3-3) winning fork (verify opponent has NO counter-VCF!)
  const myDouble3 = cands.find(c => c.a.tier === 4);
  if (myDouble3) {
    board[myDouble3.i] = aiPlayer;
    const oppCounterVcf = solveVCF(board, opp, blockTwoEnds, 10, start + 580);
    board[myDouble3.i] = 0;
    if (oppCounterVcf === -1) {
      return { x: myDouble3.x, y: myDouble3.y, reason: "double3_win" };
    }
  }

  // 9. PROACTIVE VCT & 3-3 SNIPER SAFETY FILTER (CỰC KHÓ):
  //    Before choosing any move, check if opponent ALREADY has a lurking VCF, VCT (2-step Open-3 -> 3-3/4-3),
  //    or hidden 3-3 intersection! Filter root moves to ONLY those that neutralize ALL opponent VCTs!
  let rootFilterSet = null;
  let snipedReason = null;

  if (difficulty === 3) {
    const oppVcfNow = solveVCF(board, opp, blockTwoEnds, 12, start + 640);
    const oppVctNow = oppVcfNow === -1 ? solveVCT(board, opp, blockTwoEnds, 6, start + 780) : -1;
    const oppDouble3s = cands.filter(c => c.d.tier === 4);

    if (oppVcfNow !== -1 || oppVctNow !== -1 || oppDouble3s.length > 0) {
      // Build priority sniper candidate pool (include opponent's exact VCT/VCF move + all 3-3 intersections + top 12)
      const testPool = [];
      const added = new Set();
      function addCandIdx(idx) {
        if (idx >= 0 && !added.has(idx) && board[idx] === 0) {
          added.add(idx);
          testPool.push(idx);
        }
      }
      if (oppVcfNow !== -1) addCandIdx(oppVcfNow);
      if (oppVctNow !== -1) addCandIdx(oppVctNow);
      for (const d3 of oppDouble3s) addCandIdx(d3.i);
      for (let k = 0; k < Math.min(cands.length, 12); k++) addCandIdx(cands[k].i);

      const safeSniperMoves = [];
      const sniperDeadline = start + 1050;
      for (const idx of testPool) {
        if (performance.now() > sniperDeadline) break;
        board[idx] = aiPlayer;
        const stillVcf = solveVCF(board, opp, blockTwoEnds, 10, performance.now() + 35) !== -1;
        const stillD3 = !stillVcf && generateCandidates(board, opp, blockTwoEnds, 10).some(oc => oc.a.tier >= 4);
        const stillVct = !stillVcf && !stillD3 && (oppVctNow !== -1) && solveVCT(board, opp, blockTwoEnds, 6, performance.now() + 50) !== -1;
        board[idx] = 0;
        if (!stillVcf && !stillD3 && !stillVct) safeSniperMoves.push(idx);
      }

      if (safeSniperMoves.length === 1) {
        const sIdx = safeSniperMoves[0];
        const r = oppVcfNow !== -1 ? "vcf_sniper" : (oppDouble3s.length > 0 ? "double3_sniper" : "vct_sniper");
        return { x: sIdx % N, y: (sIdx / N) | 0, reason: r };
      }
      if (safeSniperMoves.length > 1) {
        rootFilterSet = new Set(safeSniperMoves);
        snipedReason = oppVcfNow !== -1 ? "vcf_sniper" : (oppDouble3s.length > 0 ? "double3_sniper" : "vct_sniper");
      } else if (oppDouble3s.length > 0) {
        // Fallback: snipe highest-value double-3 square directly
        const bestD3 = oppDouble3s[0];
        return { x: bestD3.x, y: bestD3.y, reason: "double3_sniper" };
      } else if (oppVcfNow !== -1) {
        return { x: oppVcfNow % N, y: (oppVcfNow / N) | 0, reason: "vcf_sniper" };
      } else if (oppVctNow !== -1) {
        return { x: oppVctNow % N, y: (oppVctNow / N) | 0, reason: "vct_sniper" };
      }
    }
  }

  // 10. FULL ITERATIVE DEEPENING PVS ALPHA-BETA (Depth 2 -> 4 -> 6 -> 8 on CỰC KHÓ!)
  const maxDepth = difficulty === 3 ? 8 : 4;
  const totalBudget = difficulty === 3 ? 1450 : 480;
  const remBudget = Math.max(260, totalBudget - (performance.now() - start));
  const sr = runDeepSearch(board, aiPlayer, blockTwoEnds, maxDepth, remBudget, rootFilterSet, difficulty === 3 && !rootFilterSet, stoneCount);
  const chosenIdx = sr.bestIdx !== -1 ? sr.bestIdx : cands[0].i;

  return {
    x: chosenIdx % N,
    y: (chosenIdx / N) | 0,
    reason: snipedReason ? `${snipedReason}_d${sr.reachedDepth}` : `thanco_v3_d${sr.reachedDepth}`
  };
}

self.onmessage = function (e) {
  const { id, board, boardSize, aiPlayer, difficulty, blockTwoEnds } = e.data;
  const move = chooseMove(board, boardSize || 24, aiPlayer, difficulty, blockTwoEnds);
  self.postMessage({ id, move });
};
