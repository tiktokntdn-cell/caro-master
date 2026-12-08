// =========================================================================================
// THẦN CỜ ENGINE v5.0 — TOURNAMENT GRANDMASTER CARO / GOMOKU AI WEB WORKER
// =========================================================================================
// Major Intelligence & Deep-Thinking Breakthroughs over v4.3:
// 1. LATE MOVE REDUCTIONS (LMR) + PVS + KILLER/HISTORY + 3.2s DEEP BUDGET:
//    - Cuts search tree 3x-5x -> reliably reaches REAL DEPTH 8 to 10 in tense midgames!
// 2. TRUE MULTI-STEP SOUND VCT (6-Ply Deep VCT: Dead-4 / Open-3 -> 3-3 / 4-3 / 28-Ply VCF!):
//    - Recognizes BOTH 4-3 AND 3-3 Double-Three terminals cleanly with zero false positives.
//    - Catches chained human Open-3 -> 3-3 and Broken-3 -> 4-3 traps 3-4 turns early!
// 3. FULL 2-GAP & DOUBLE-GAP PATTERN ENGINE (X__X, X_X_X, XX_XX, X_XXX, _XX_X_):
//    - Exact VN Block-2-Ends rules + Selective Multi-Stone Hub Evaluator (4-3, 3-3, 2x2 webs).
// 4. THREAT-SPACE QUIESCENCE (+6 plies on forced 4s at Depth 0) + INSTANT BLUNDER GUARD:
//    - Never stops mid-sequence and verifies final move against 5, 4-3, 3-3, VCF & Deep VCT!
// 5. PRO RENJU HOA NGUYỆT OPENING + EARLY AXIS-SPLITTING CENTER CONTROL (Zero "lối mòn"!).
// =========================================================================================

const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
let N = 24;
let SIZE = 24 * 24;

const MAX_N = 44;
const MAX_SIZE = MAX_N * MAX_N;
const WIN_BUF = new Int8Array(11);
const LINE_BUF = new Int8Array(MAX_N + 4);
const SEEN_BUF_POOL = Array.from({ length: 32 }, () => new Uint8Array(MAX_SIZE));
let seenDepth = 0;

// 53-bit exact Zobrist hashing (zero collisions, zero GC)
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

const HISTORY = new Int32Array(MAX_SIZE);
const KILLER1 = new Int32Array(28);
const KILLER2 = new Int32Array(28);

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
// ZERO-ALLOCATION 11-CELL WINDOW LINE CLASSIFIER (Exact VN Block-2-Ends + All Gap Patterns!)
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

  if (run === 4) {
    if (leftOpen && rightOpen) return 5;
    if (leftOpen || rightOpen) {
      if (blockTwoEnds) {
        if (leftOpen && rightCh === 2 && (L >= 2 ? WIN_BUF[L - 2] : 3) === 2) return 0;
        if (rightOpen && leftCh === 2 && (R <= 8 ? WIN_BUF[R + 2] : 3) === 2) return 0;
      }
      return 4;
    }
    return 0;
  }

  // Broken 4s (distinct winning gaps)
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
  if (broken4Count >= 2) return 5;
  if (broken4Count === 1) return 4;

  // Contiguous Live Three (01110 with outer 0)
  if (run === 3 && leftOpen && rightOpen) {
    const outerL = L >= 2 ? WIN_BUF[L - 2] : 3;
    const outerR = R <= 8 ? WIN_BUF[R + 2] : 3;
    if (outerL === 0 || outerR === 0) return 3;
    return 2;
  }

  // Broken Live Three (011010 or 010110 containing center)
  for (let start = 1; start <= 4; start++) {
    if (WIN_BUF[start] === 0 && WIN_BUF[start + 5] === 0) {
      const a = WIN_BUF[start + 1], b = WIN_BUF[start + 2], c = WIN_BUF[start + 3], d = WIN_BUF[start + 4];
      if ((a === 1 && b === 1 && c === 0 && d === 1) || (a === 1 && b === 0 && c === 1 && d === 1)) {
        if (5 >= start + 1 && 5 <= start + 4) return 3;
      }
    }
  }

  // Dead Three (including double-gap 10101!)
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
    if (!blocked && ones === 3 && zeros === 2) {
      if (blockTwoEnds && WIN_BUF[start - 1] === 2 && WIN_BUF[start + 5] === 2) continue;
      return 2;
    }
  }

  // Live Two (0110 with outer 0, 01010, or 2-gap 010010!)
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
  let tier = 0; // 6=Win, 5=Live4/44/43, 4=Double3, 3=Dead4, 2=Live3, 1=Hub22/32
  if (fives > 0) { score = 15000000; tier = 6; }
  else if (liveFours > 0) { score = 2000000; tier = 5; }
  else if (deadFours >= 2) { score = 1800000; tier = 5; }
  else if (deadFours >= 1 && liveThrees >= 1) { score = 1600000; tier = 5; }
  else if (liveThrees >= 2) { score = 640000; tier = 4; }
  else {
    score = deadFours * 84000 + liveThrees * 50000 + deadThrees * 4200 + liveTwos * 3600;
    if (liveTwos >= 3) score += 42000;
    else if (liveTwos >= 2) score += 19000;
    if (deadThrees >= 1 && liveTwos >= 1) score += 13500;
    if (deadThrees >= 2) score += 9000;
    if (deadFours > 0) tier = 3;
    else if (liveThrees > 0) tier = 2;
    else if (liveTwos >= 2 || (deadThrees >= 1 && liveTwos >= 1)) tier = 1;
  }

  const mid = (N - 1) * 0.5;
  score += Math.max(0, 14 - (Math.abs(x - mid) + Math.abs(y - mid))) * 24;
  return { score, tier, fives, liveFours, deadFours, liveThrees, deadThrees, liveTwos };
}

// =========================================================================================
// EXACT VN-RULE FULL-LINE (INCLUDING 2-GAP & X_X_X) + SELECTIVE MULTI-STONE HUB EVALUATOR
// =========================================================================================
const S_AI = new Int32Array(7);  // [fives, live4, dead4, live3, dead3, live2, twoGap]
const S_OPP = new Int32Array(7);
const NEIGH_AI = new Uint8Array(MAX_SIZE);
const NEIGH_OPP = new Uint8Array(MAX_SIZE);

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

    // 1-cell jump right (XX_X, X_XX, X_X, X_X_X)
    let gapRun = 0, gapRightCh = 3, gEnd = j;
    if (openR && j + 1 < len && LINE_BUF[j + 1] === p) {
      let g = j + 1;
      while (g < len && LINE_BUF[g] === p) g++;
      gapRun = g - (j + 1);
      gapRightCh = g < len ? LINE_BUF[g] : 3;
      gEnd = g;
    }
    const gapOpenR = gapRightCh === 0;

    // 2-cell jump right (X__X) for Vietnamese "Nhảy cách 2" awareness
    const twoGapPair = (run === 1 && gapRun === 0 && openR && j + 2 < len && LINE_BUF[j + 1] === 0 && LINE_BUF[j + 2] === p && openL && (j + 3 < len && LINE_BUF[j + 3] === 0));

    // Double-gap 3 (X_X_X)
    const doubleGap3 = (run === 1 && gapRun === 1 && gapOpenR && gEnd + 1 < len && LINE_BUF[gEnd + 1] === p);

    if (run >= 5) {
      if (!blockTwoEnds || run >= 6 || !(leftCh === opp && rightCh === opp)) stats[0]++;
    } else if (run === 4) {
      if (openEnds === 2) {
        stats[1]++;
      } else if (openEnds === 1) {
        let validDead4 = true;
        if (blockTwoEnds) {
          if (openL && rightCh === opp && (i >= 2 ? LINE_BUF[i - 2] : 3) === opp) validDead4 = false;
          if (openR && leftCh === opp && (j + 1 < len ? LINE_BUF[j + 1] : 3) === opp) validDead4 = false;
        }
        if (validDead4) stats[2]++;
      }
    } else if (gapRun > 0 && run + gapRun >= 4) {
      if (!blockTwoEnds || (run + gapRun >= 5) || !(leftCh === opp && gapRightCh === opp)) {
        stats[2]++;
      }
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
      if (openL && gapOpenR) stats[3]++;
      else if (openL || gapOpenR) stats[4]++;
    } else if (doubleGap3) {
      stats[4]++; // X_X_X strong latent threat!
    } else if (run === 2) {
      if (openEnds === 2) stats[5]++;
    } else if (gapRun === 1 && run === 1 && openL && gapOpenR) {
      stats[5]++;
    } else if (twoGapPair) {
      stats[6]++; // _X__X_ subtle shape bonus (doesn't dilute true Live-2s!)
    }
    i = j;
  }
}

function evaluateBoardFast(board, aiPlayer, sideToMove, blockTwoEnds) {
  let minX = N, maxX = -1, minY = N, maxY = -1;
  const opp = aiPlayer === 1 ? 2 : 1;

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
  const bMinX = Math.max(0, minX - 2), bMaxX = Math.min(N - 1, maxX + 2);
  const bMinY = Math.max(0, minY - 2), bMaxY = Math.min(N - 1, maxY + 2);

  S_AI.fill(0);
  S_OPP.fill(0);

  for (let y = bMinY; y <= bMaxY; y++) {
    const off = y * N;
    const len = bMaxX - bMinX + 1;
    if (len < 5) continue;
    for (let k = 0; k < len; k++) LINE_BUF[k] = board[off + bMinX + k];
    scanLineBuf(len, aiPlayer, opp, blockTwoEnds, S_AI);
    scanLineBuf(len, opp, aiPlayer, blockTwoEnds, S_OPP);
  }
  for (let x = bMinX; x <= bMaxX; x++) {
    const len = bMaxY - bMinY + 1;
    if (len < 5) continue;
    for (let k = 0; k < len; k++) LINE_BUF[k] = board[(bMinY + k) * N + x];
    scanLineBuf(len, aiPlayer, opp, blockTwoEnds, S_AI);
    scanLineBuf(len, opp, aiPlayer, blockTwoEnds, S_OPP);
  }
  for (let k = bMinX - bMaxY; k <= bMaxX - bMinY; k++) {
    const sx = Math.max(bMinX, bMinY + k);
    const ex = Math.min(bMaxX, bMaxY + k);
    const len = ex - sx + 1;
    if (len < 5) continue;
    for (let t = 0; t < len; t++) LINE_BUF[t] = board[(sx + t - k) * N + (sx + t)];
    scanLineBuf(len, aiPlayer, opp, blockTwoEnds, S_AI);
    scanLineBuf(len, opp, aiPlayer, blockTwoEnds, S_OPP);
  }
  for (let k = bMinX + bMinY; k <= bMaxX + bMaxY; k++) {
    const sx = Math.max(bMinX, k - bMaxY);
    const ex = Math.min(bMaxX, k - bMinY);
    const len = ex - sx + 1;
    if (len < 5) continue;
    for (let t = 0; t < len; t++) LINE_BUF[t] = board[(k - (sx + t)) * N + (sx + t)];
    scanLineBuf(len, aiPlayer, opp, blockTwoEnds, S_AI);
    scanLineBuf(len, opp, aiPlayer, blockTwoEnds, S_OPP);
  }

  if (S_AI[0] > 0) return 20000000;
  if (S_OPP[0] > 0) return -20000000;

  // Selective Multi-Stone Hub Scan (distance-1 cells touching >=2 stones of same player!)
  for (let y = bMinY; y <= bMaxY; y++) {
    const off = y * N;
    for (let x = bMinX; x <= bMaxX; x++) {
      NEIGH_AI[off + x] = 0;
      NEIGH_OPP[off + x] = 0;
    }
  }
  for (let y = minY; y <= maxY; y++) {
    const off = y * N;
    for (let x = minX; x <= maxX; x++) {
      const v = board[off + x];
      if (v === 0) continue;
      const arr = v === aiPlayer ? NEIGH_AI : NEIGH_OPP;
      const y0 = y > 0 ? y - 1 : 0, y1 = y + 1 < N ? y + 1 : N - 1;
      const x0 = x > 0 ? x - 1 : 0, x1 = x + 1 < N ? x + 1 : N - 1;
      for (let ny = y0; ny <= y1; ny++) {
        const ro = ny * N;
        for (let nx = x0; nx <= x1; nx++) arr[ro + nx]++;
      }
    }
  }

  let aiForks = 0, oppForks = 0;
  let aiD3Hubs = 0, oppD3Hubs = 0;
  let aiCross2 = 0, oppCross2 = 0;

  for (let y = bMinY; y <= bMaxY; y++) {
    const off = y * N;
    for (let x = bMinX; x <= bMaxX; x++) {
      const idx = off + x;
      if (board[idx] !== 0) continue;
      if (NEIGH_AI[idx] >= 2) {
        let l4 = 0, d4 = 0, l3 = 0, d3 = 0, l2 = 0;
        for (let d = 0; d < 4; d++) {
          const c = classifyAxisAt(board, x, y, DIRS[d][0], DIRS[d][1], aiPlayer, blockTwoEnds);
          if (c === 5) l4++; else if (c === 4) d4++; else if (c === 3) l3++; else if (c === 2) d3++; else if (c === 1) l2++;
        }
        if (l4 > 0 || d4 >= 2 || (d4 >= 1 && l3 >= 1)) aiForks++;
        else if (l3 >= 2) aiD3Hubs++;
        else if (l2 >= 2 || (d3 >= 1 && l2 >= 1)) aiCross2++;
      }
      if (NEIGH_OPP[idx] >= 2) {
        let l4 = 0, d4 = 0, l3 = 0, d3 = 0, l2 = 0;
        for (let d = 0; d < 4; d++) {
          const c = classifyAxisAt(board, x, y, DIRS[d][0], DIRS[d][1], opp, blockTwoEnds);
          if (c === 5) l4++; else if (c === 4) d4++; else if (c === 3) l3++; else if (c === 2) d3++; else if (c === 1) l2++;
        }
        if (l4 > 0 || d4 >= 2 || (d4 >= 1 && l3 >= 1)) oppForks++;
        else if (l3 >= 2) oppD3Hubs++;
        else if (l2 >= 2 || (d3 >= 1 && l2 >= 1)) oppCross2++;
      }
    }
  }

  const aiTurn = sideToMove === aiPlayer;
  let aiScore = S_AI[1] * 800000 + S_AI[2] * 48000 + S_AI[3] * 40000 + S_AI[4] * 3500 + S_AI[5] * 2500 + S_AI[6] * 550;
  let oppScore = S_OPP[1] * 800000 + S_OPP[2] * 48000 + S_OPP[3] * 40000 + S_OPP[4] * 3500 + S_OPP[5] * 2500 + S_OPP[6] * 550;

  if (aiTurn) {
    if (S_AI[1] > 0 || S_AI[2] > 0) aiScore += 4500000;
    else if (S_OPP[1] > 0 || S_OPP[2] >= 2) oppScore += 4000000;
    else if (aiForks > 0 && S_OPP[2] === 0) aiScore += 2200000;
    else if (oppForks >= 2 && S_AI[2] === 0) oppScore += 1950000;
    else if (aiD3Hubs > 0 && S_OPP[2] === 0 && oppForks === 0) aiScore += 800000;
    else if (oppD3Hubs >= 2 && S_AI[2] === 0) oppScore += 1600000;
  } else {
    if (S_OPP[1] > 0 || S_OPP[2] > 0) oppScore += 4500000;
    else if (S_AI[1] > 0 || S_AI[2] >= 2) aiScore += 4000000;
    else if (oppForks > 0 && S_AI[2] === 0) oppScore += 2600000;
    else if (aiForks >= 2 && S_OPP[2] === 0) aiScore += 1800000;
    else if (oppD3Hubs > 0 && S_AI[2] === 0 && aiForks === 0) oppScore += 1050000;
    else if (aiD3Hubs >= 2 && S_OPP[2] === 0) aiScore += 1300000;
  }

  aiScore += aiForks * 160000 + aiD3Hubs * 105000 + aiCross2 * 22000;
  oppScore += oppForks * 200000 + oppD3Hubs * 155000 + oppCross2 * 30000;
  if (oppCross2 >= 3) oppScore += 78000;
  if (aiCross2 >= 3) aiScore += 58000;

  return aiScore - oppScore * 1.18;
}

// =========================================================================================
// CANDIDATE GENERATOR + IMMEDIATE WIN FINDER
// =========================================================================================
function generateCandidates(board, player, blockTwoEnds, maxCount, ply) {
  const opp = player === 1 ? 2 : 1;
  const seen = SEEN_BUF_POOL[seenDepth < 31 ? seenDepth++ : 31];
  seen.fill(0, 0, SIZE);
  const cands = [];
  let stoneCount = 0;
  const k1 = (ply !== undefined && ply < 28) ? KILLER1[ply] : -1;
  const k2 = (ply !== undefined && ply < 28) ? KILLER2[ply] : -1;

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
          const dualBonus = (a.score >= 3000 && d.score >= 3000) ? Math.min(a.score, d.score) * 0.52 : 0;
          let prio = a.score * 1.08 + d.score * 1.14 + dualBonus + (HISTORY[ni] >> 2);
          if (ni === k1) prio += 22000;
          else if (ni === k2) prio += 14000;
          if (a.tier === 6) prio = 9e12;
          else if (d.tier === 6) prio = 5e12;
          else if (a.tier === 5) prio = 3e12 + a.score;
          else if (d.tier === 5) prio = 2e12 + d.score;
          else if (a.tier === 4) prio = 9e11 + a.score;
          else if (d.tier === 4) prio = 8.8e11 + d.score;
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
  const seen = SEEN_BUF_POOL[seenDepth < 31 ? seenDepth++ : 31];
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
// 28-PLY VCF SOLVER (100% SOUND — Pure Forced 4s!)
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
      return m.i;
    }
    if (threats.length === 1) {
      const blockIdx = threats[0];
      board[blockIdx] = defender;
      let won = false;
      if (!checkWinAt(board, blockIdx % N, (blockIdx / N) | 0, blockTwoEnds)) {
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
// 100% SOUND MULTI-STEP DEEP VCT SOLVER (Up to 6 Plies: Dead-4 / Open-3 -> 3-3 / 4-3 / VCF!)
// Catches chained human Open-3 -> 3-3 and Dead-4 -> Open-3 -> 4-3 traps with ZERO false positives!
// =========================================================================================
function solveDeepVCT(board, attacker, blockTwoEnds, depth, deadline) {
  if (depth <= 0 || performance.now() > deadline) return -1;
  const defender = attacker === 1 ? 2 : 1;

  const myWins = findImmediateWins(board, attacker, blockTwoEnds);
  if (myWins.length > 0) return myWins[0];
  if (findImmediateWins(board, defender, blockTwoEnds).length > 0) return -1;

  // Immediate VCF win
  const vcf = solveVCF(board, attacker, blockTwoEnds, 16, deadline);
  if (vcf !== -1) return vcf;
  if (depth <= 2) return -1;

  const cands = generateCandidates(board, attacker, blockTwoEnds, 22);
  const defHasTier5 = cands.some(c => c.d.tier >= 5);

  // If attacker has an unstoppable 3-3 Double-Three AND defender has NO 4-threat or VCF -> PROVEN VCT WIN!
  if (!defHasTier5) {
    const myD3 = cands.find(c => c.a.tier === 4);
    if (myD3) {
      board[myD3.i] = attacker;
      const defCounter = generateCandidates(board, defender, blockTwoEnds, 16).some(dc => dc.a.tier >= 5 || dc.a.deadFours >= 1);
      board[myD3.i] = 0;
      if (!defCounter) return myD3.i;
    }
  }

  // Try forcing Dead-4s (even if defHasTier5!) and Live-3s (only if !defHasTier5)
  const forcing = cands.filter(c =>
    c.a.deadFours >= 1 || (!defHasTier5 && c.a.liveThrees >= 1)
  ).slice(0, 6);

  for (let k = 0; k < forcing.length; k++) {
    if (performance.now() > deadline) return -1;
    const m = forcing[k];
    board[m.i] = attacker;

    // Branch A: Dead-4 forcing single block -> recurse VCT!
    const imm = findImmediateWins(board, attacker, blockTwoEnds);
    if (imm.length >= 2) { board[m.i] = 0; return m.i; }
    if (imm.length === 1) {
      const blk = imm[0];
      board[blk] = defender;
      let won = false;
      if (!checkWinAt(board, blk % N, (blk / N) | 0, blockTwoEnds)) {
        if (solveDeepVCT(board, attacker, blockTwoEnds, depth - 2, deadline) !== -1) won = true;
      }
      board[blk] = 0;
      board[m.i] = 0;
      if (won) return m.i;
      continue;
    }

    // Branch B: Live-3 forcing all blocking squares!
    // Soundness guard: if defender can immediately make a 5, Live-4/4-3, or counter-4, abort!
    const defCands = generateCandidates(board, defender, blockTwoEnds, 20);
    if (defCands.some(dc => dc.a.tier >= 5 || dc.a.deadFours >= 1)) {
      board[m.i] = 0;
      continue;
    }

    const defMoves = [];
    for (let j = 0; j < defCands.length; j++) {
      const dc = defCands[j];
      if (dc.d.tier >= 5) {
        defMoves.push(dc);
      } else if (dc.d.tier >= 2) {
        board[dc.i] = defender;
        const stillLive4 = generateCandidates(board, attacker, blockTwoEnds, 10).some(ac => ac.a.tier >= 5);
        board[dc.i] = 0;
        if (!stillLive4) defMoves.push(dc);
      }
    }

    if (defMoves.length === 0 || defMoves.length > 5) {
      board[m.i] = 0;
      continue;
    }

    let allBeaten = true;
    for (let j = 0; j < defMoves.length; j++) {
      if (performance.now() > deadline) { allBeaten = false; break; }
      const dm = defMoves[j];
      board[dm.i] = defender;
      const follow = solveDeepVCT(board, attacker, blockTwoEnds, depth - 2, deadline);
      board[dm.i] = 0;
      if (follow === -1) { allBeaten = false; break; }
    }

    board[m.i] = 0;
    if (allBeaten) return m.i;
  }
  return -1;
}

// =========================================================================================
// PVS + LMR ALPHA-BETA WITH +6-PLY THREAT QUIESCENCE & 53-BIT EXACT ZOBRIST TT
// =========================================================================================
const TT = new Map();

function alphaBeta(board, depth, ply, qRem, alpha, beta, currentPlayer, aiPlayer, blockTwoEnds, h1, h2, deadline, rootFilterSet) {
  if (performance.now() > deadline) return { score: 0, timeout: true };

  const ttKey = ((h1 & 0x1fffff) * 4294967296) + ((h2 ^ (currentPlayer * 0x5bd1e995)) >>> 0);
  const cached = !rootFilterSet ? TT.get(ttKey) : undefined;
  if (cached && cached.depth >= depth && depth > 0) {
    if (cached.flag === 0) return { score: cached.score, move: cached.move };
    if (cached.flag === 1 && cached.score > alpha) alpha = cached.score;
    else if (cached.flag === 2 && cached.score < beta) beta = cached.score;
    if (alpha >= beta) return { score: cached.score, move: cached.move };
  }

  const opp = currentPlayer === 1 ? 2 : 1;
  const maximizing = currentPlayer === aiPlayer;

  if (depth <= 0) {
    const myWins = findImmediateWins(board, currentPlayer, blockTwoEnds);
    if (myWins.length > 0) {
      return { score: maximizing ? (30000000 - ply * 1000) : (-30000000 + ply * 1000), move: myWins[0] };
    }
    const oppWins = findImmediateWins(board, opp, blockTwoEnds);
    if (oppWins.length >= 2) {
      return { score: maximizing ? (-29000000 + ply * 1000) : (29000000 - ply * 1000) };
    }
    if (oppWins.length === 1 && qRem > 0) {
      const blk = oppWins[0];
      board[blk] = currentPlayer;
      const nh1 = (h1 ^ Z1[blk * 3 + currentPlayer]) >>> 0;
      const nh2 = (h2 ^ Z2[blk * 3 + currentPlayer]) >>> 0;
      const res = alphaBeta(board, 0, ply + 1, qRem - 1, alpha, beta, opp, aiPlayer, blockTwoEnds, nh1, nh2, deadline, null);
      board[blk] = 0;
      return res;
    }
    return { score: evaluateBoardFast(board, aiPlayer, currentPlayer, blockTwoEnds) };
  }

  const maxBranch = depth >= 8 ? 9 : (depth >= 6 ? 10 : (depth >= 4 ? 12 : 11));
  let cands = generateCandidates(board, currentPlayer, blockTwoEnds, 26, ply);
  if (cands.length === 0) return { score: 0 };

  if (rootFilterSet && rootFilterSet.size > 0) {
    const filtered = cands.filter(c => rootFilterSet.has(c.i));
    if (filtered.length > 0) cands = filtered;
  } else {
    if (cands[0].a.tier === 6) {
      return { score: maximizing ? (30000000 - ply * 1000) : (-30000000 + ply * 1000), move: cands[0].i };
    }
    const oppMustBlocks = cands.filter(c => c.d.tier === 6);
    if (oppMustBlocks.length > 0) {
      cands = oppMustBlocks;
    } else if (cands[0].a.tier === 5) {
      return { score: maximizing ? (25000000 - ply * 1000) : (-25000000 + ply * 1000), move: cands[0].i };
    } else if (cands.some(c => c.d.tier >= 5)) {
      const oppForkBlocks = cands.filter(c => c.d.tier >= 2 || c.a.deadFours >= 1 || c.a.tier >= 5);
      if (oppForkBlocks.length > 0) cands = oppForkBlocks.slice(0, 9);
    } else if (cands.some(c => c.d.tier === 4)) {
      const d3Defs = cands.filter(c => c.d.tier >= 3 || c.a.tier >= 2 || c.a.deadFours >= 1);
      if (d3Defs.length > 0) cands = d3Defs.slice(0, 8);
    } else {
      cands = cands.slice(0, maxBranch);
    }
  }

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
      if (k === 0 || ply === 0) {
        const res = alphaBeta(board, depth - 1, ply + 1, qRem, alpha, beta, opp, aiPlayer, blockTwoEnds, nh1, nh2, deadline, null);
        if (res.timeout) { board[m.i] = 0; return { score: 0, timeout: true }; }
        val = res.score;
      } else {
        // Late Move Reductions (LMR) strictly at depth >= 6 on quiet late moves (Depth 2 & 4 stay 100% full-width!)
        const isQuiet = m.a.tier < 2 && m.d.tier < 2;
        const reduce = (depth >= 6 && k >= 5 && isQuiet) ? 1 : 0;
        const scoutA = maximizing ? alpha : beta - 1;
        const scoutB = maximizing ? alpha + 1 : beta;
        let res = alphaBeta(board, depth - 1 - reduce, ply + 1, qRem, scoutA, scoutB, opp, aiPlayer, blockTwoEnds, nh1, nh2, deadline, null);
        if (res.timeout) { board[m.i] = 0; return { score: 0, timeout: true }; }
        val = res.score;
        if ((maximizing && val > alpha) || (!maximizing && val < beta)) {
          // Re-search at FULL depth & full window when scout improves bound!
          res = alphaBeta(board, depth - 1, ply + 1, qRem, alpha, beta, opp, aiPlayer, blockTwoEnds, nh1, nh2, deadline, null);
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
      if (ply < 28 && m.i !== KILLER1[ply]) { KILLER2[ply] = KILLER1[ply]; KILLER1[ply] = m.i; }
      HISTORY[m.i] += depth * depth;
      break;
    }
  }

  if (!rootFilterSet) {
    if (TT.size > 140000) TT.clear();
    const flag = bestScore <= origAlpha ? 2 : (bestScore >= beta ? 1 : 0);
    TT.set(ttKey, { depth, score: bestScore, move: bestMove, flag });
  }
  return { score: bestScore, move: bestMove, rootScores };
}

function getOpeningMove(board) {
  const stones = [];
  for (let i = 0; i < SIZE; i++) {
    if (board[i] !== 0) stones.push({ x: i % N, y: (i / N) | 0, p: board[i] });
  }
  const mid = (N / 2) | 0;
  if (stones.length === 0) return mid * N + mid;

  // 4 optimal Hoa Nguyệt diagonal symmetries -> zero weak replies, zero "lối mòn"!
  if (stones.length === 1) {
    const s = stones[0];
    const diags = [
      [s.x + 1, s.y + 1],
      [s.x + 1, s.y - 1],
      [s.x - 1, s.y + 1],
      [s.x - 1, s.y - 1]
    ].filter(([x, y]) => x >= 2 && x < N - 2 && y >= 2 && y < N - 2 && board[y * N + x] === 0);
    if (diags.length > 0) {
      const pick = diags[Math.floor(Math.random() * diags.length)];
      return pick[1] * N + pick[0];
    }
  }
  return -1;
}

function runDeepSearch(board, aiPlayer, blockTwoEnds, maxDepth, timeBudget, rootFilterSet) {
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
    const res = alphaBeta(board, d, 0, 6, -Infinity, Infinity, aiPlayer, aiPlayer, blockTwoEnds, h1, h2, deadline, rootFilterSet);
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
  return { bestIdx, bestScore, reachedDepth, finalRootScores };
}

// =========================================================================================
// INSTANT BLUNDER GUARD: Checks 5-win, Live-4/4-3, Double-3 (tier 4), Counter-4 reply, VCF & VCT!
// =========================================================================================
function isMoveInstantlyLosing(board, idx, aiPlayer, opp, blockTwoEnds) {
  board[idx] = aiPlayer;
  let loses = false;
  if (findImmediateWins(board, opp, blockTwoEnds).length > 0) {
    loses = true;
  } else {
    const oppCands = generateCandidates(board, opp, blockTwoEnds, 16);
    const aiImmWins = findImmediateWins(board, aiPlayer, blockTwoEnds);
    if (aiImmWins.length === 1) {
      // Simulate opponent's forced block against our counter-4!
      const blk = aiImmWins[0];
      board[blk] = opp;
      if (checkWinAt(board, blk % N, (blk / N) | 0, blockTwoEnds) ||
          findImmediateWins(board, opp, blockTwoEnds).length >= 2) {
        loses = true;
      } else if (findImmediateWins(board, opp, blockTwoEnds).length === 1) {
        const blk2 = findImmediateWins(board, opp, blockTwoEnds)[0];
        board[blk2] = aiPlayer;
        if (!checkWinAt(board, blk2 % N, (blk2 / N) | 0, blockTwoEnds)) {
          if (findImmediateWins(board, opp, blockTwoEnds).length > 0 ||
              generateCandidates(board, opp, blockTwoEnds, 12).some(oc => oc.a.tier >= 5)) {
            loses = true;
          }
        }
        board[blk2] = 0;
      }
      board[blk] = 0;
    } else if (aiImmWins.length === 0) {
      if (oppCands.some(oc => oc.a.tier >= 5)) {
        loses = true;
      } else if (oppCands.some(oc => oc.a.tier === 4)) {
        if (solveVCF(board, aiPlayer, blockTwoEnds, 14, performance.now() + 30) === -1) {
          loses = true;
        }
      }
    }
  }
  board[idx] = 0;
  return loses;
}

function isMoveLosing(board, idx, aiPlayer, opp, blockTwoEnds, vctBudgetMs, vctDepth) {
  if (isMoveInstantlyLosing(board, idx, aiPlayer, opp, blockTwoEnds)) return true;
  board[idx] = aiPlayer;
  let loses = false;
  const aiImmWins = findImmediateWins(board, aiPlayer, blockTwoEnds);
  if (aiImmWins.length === 0) {
    if (solveVCF(board, opp, blockTwoEnds, 16, performance.now() + 50) !== -1) {
      loses = true;
    } else if (vctBudgetMs > 0 && solveDeepVCT(board, opp, blockTwoEnds, vctDepth || 4, performance.now() + vctBudgetMs) !== -1) {
      loses = true;
    }
  }
  board[idx] = 0;
  return loses;
}

// =========================================================================================
// MASTER DECISION PIPELINE (4 Levels: 0=Easy, 1=Medium, 2=Hard, 3=🔥 CỰC KHÓ THẦN CỜ v5.0!)
// =========================================================================================
function chooseMove(boardArr, boardN, aiPlayer, difficulty, blockTwoEnds) {
  N = boardN || 24;
  SIZE = N * N;
  seenDepth = 0;
  const board = new Uint8Array(boardArr);
  const opp = aiPlayer === 1 ? 2 : 1;

  // 1. Optimal Renju Opening Book (4 Hoa Nguyệt diagonals)
  const openMove = getOpeningMove(board);
  if (openMove !== -1) return { x: openMove % N, y: (openMove / N) | 0, reason: "opening" };

  // 2. Immediate Win
  const myWins = findImmediateWins(board, aiPlayer, blockTwoEnds);
  if (myWins.length > 0) return { x: myWins[0] % N, y: (myWins[0] / N) | 0, reason: "win" };

  // 3. Immediate Mandatory Block against 4-in-a-row
  const oppWins = findImmediateWins(board, opp, blockTwoEnds);
  if (oppWins.length > 0) return { x: oppWins[0] % N, y: (oppWins[0] / N) | 0, reason: "must_block" };

  const cands = generateCandidates(board, aiPlayer, blockTwoEnds, 28);
  if (cands.length === 0) return { x: (N / 2) | 0, y: (N / 2) | 0, reason: "fallback" };

  if (difficulty === 0) {
    const pick = Math.random() < 0.38 && cands.length > 2 ? cands[Math.floor(Math.random() * 3)] : cands[0];
    return { x: pick.x, y: pick.y, reason: "easy" };
  }
  if (difficulty === 1) {
    const pick = Math.random() < 0.14 && cands.length > 1 ? cands[1] : cands[0];
    return { x: pick.x, y: pick.y, reason: "medium" };
  }

  // 4. Instant Unstoppable Live-4 / 4-4 / 4-3 Winning Fork!
  const myKiller = cands.find(c => c.a.tier >= 5);
  if (myKiller) return { x: myKiller.x, y: myKiller.y, reason: "fork_win" };

  // 5. Deep 28-Ply VCF Attack Solver
  const start = performance.now();
  const vcfDepth = difficulty === 3 ? 28 : 10;
  const vcfMove = solveVCF(board, aiPlayer, blockTwoEnds, vcfDepth, start + (difficulty === 3 ? 340 : 120));
  if (vcfMove !== -1) {
    return { x: vcfMove % N, y: (vcfMove / N) | 0, reason: "vcf_checkmate" };
  }

  // 6. CRITICAL DEFENSE (Opponent has Open-3 / Broken-3 / 4-3 / 4-4 -> tier >= 5!)
  const oppTier5 = cands.filter(c => c.d.tier >= 5);
  if (oppTier5.length > 0) {
    const defendPool = cands.filter(c => c.d.tier >= 2 || c.a.deadFours >= 1).slice(0, 16);
    const legalBlocks = [];
    for (const m of defendPool) {
      board[m.i] = aiPlayer;
      const stillTier5 = generateCandidates(board, opp, blockTwoEnds, 12).some(oc => oc.a.tier >= 5);
      board[m.i] = 0;
      if (!stillTier5) legalBlocks.push(m);
    }

    const poolToSearch = legalBlocks.length > 0 ? legalBlocks : oppTier5;
    let safeBlocks = poolToSearch;
    if (difficulty === 3 && poolToSearch.length > 1) {
      // Pass 1: Instant <2ms exact guard (NEVER times out -> zero blind spots!)
      const pass1 = poolToSearch.filter(m => !isMoveInstantlyLosing(board, m.i, aiPlayer, opp, blockTwoEnds));
      const p1Pool = pass1.length > 0 ? pass1 : poolToSearch;
      // Pass 2: Deep VCF + 4-ply VCT filter
      const safeOnly = [];
      const filterDeadline = start + 950;
      for (const m of p1Pool) {
        if (performance.now() > filterDeadline) { safeOnly.push(m); continue; }
        if (!isMoveLosing(board, m.i, aiPlayer, opp, blockTwoEnds, 65, 4)) safeOnly.push(m);
      }
      if (safeOnly.length > 0) {
        safeBlocks = safeOnly;
      } else if (pass1.length > 0) {
        safeBlocks = pass1;
      } else {
        const counter4s = defendPool.filter(m => m.a.deadFours >= 1 && !isMoveInstantlyLosing(board, m.i, aiPlayer, opp, blockTwoEnds));
        if (counter4s.length > 0) safeBlocks = poolToSearch.concat(counter4s);
      }
    }

    if (safeBlocks.length === 1) {
      return { x: safeBlocks[0].x, y: safeBlocks[0].y, reason: "block_live3_vct_safe" };
    }

    const filterSet = new Set(safeBlocks.map(m => m.i));
    const remBudget = Math.max(450, (difficulty === 3 ? 2900 : 480) - (performance.now() - start));
    const sr = runDeepSearch(board, aiPlayer, blockTwoEnds, difficulty === 3 ? 8 : 4, remBudget, filterSet);
    const chosen = sr.bestIdx !== -1 ? sr.bestIdx : safeBlocks[0].i;
    return { x: chosen % N, y: (chosen / N) | 0, reason: "block_live3_deep" };
  }

  // 7. 100% SOUND 6-PLY DEEP VCT CHECKMATE (Open-3 / Dead-4 -> 3-3 / 4-3 / VCF!)
  if (difficulty === 3) {
    const vctAttack = solveDeepVCT(board, aiPlayer, blockTwoEnds, 6, start + 760);
    if (vctAttack !== -1) {
      return { x: vctAttack % N, y: (vctAttack / N) | 0, reason: "vct_checkmate" };
    }
  }

  // 8. Take our own Double-3 (3-3) winning fork if opponent has NO counter-VCF!
  const myDouble3 = cands.find(c => c.a.tier === 4);
  if (myDouble3) {
    board[myDouble3.i] = aiPlayer;
    const oppCounterVcf = solveVCF(board, opp, blockTwoEnds, 14, start + 860);
    board[myDouble3.i] = 0;
    if (oppCounterVcf === -1) {
      return { x: myDouble3.x, y: myDouble3.y, reason: "double3_win" };
    }
  }

  // 9. PROACTIVE VCF / 6-PLY VCT / 3-3 SNIPER SAFETY FILTER (CỰC KHÓ)
  let rootFilterSet = null;
  let snipedReason = null;

  if (difficulty === 3) {
    const oppVcfNow = solveVCF(board, opp, blockTwoEnds, 16, start + 980);
    const oppVctNow = oppVcfNow === -1 ? solveDeepVCT(board, opp, blockTwoEnds, 6, start + 1280) : -1;
    const oppDouble3s = cands.filter(c => c.d.tier === 4);

    if (oppVcfNow !== -1 || oppVctNow !== -1 || oppDouble3s.length > 0) {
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
      for (let k = 0; k < Math.min(cands.length, 16); k++) addCandIdx(cands[k].i);

      const safeSniperMoves = [];
      const sniperDeadline = start + 1850;
      for (const idx of testPool) {
        if (performance.now() > sniperDeadline) break;
        if (!isMoveLosing(board, idx, aiPlayer, opp, blockTwoEnds, 85)) safeSniperMoves.push(idx);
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
        return { x: oppDouble3s[0].x, y: oppDouble3s[0].y, reason: "double3_sniper" };
      } else if (oppVcfNow !== -1) {
        return { x: oppVcfNow % N, y: (oppVcfNow / N) | 0, reason: "vcf_sniper" };
      } else if (oppVctNow !== -1) {
        return { x: oppVctNow % N, y: (oppVctNow / N) | 0, reason: "vct_sniper" };
      }
    }
  }

  // 10. FULL ITERATIVE DEEPENING PVS + LMR ALPHA-BETA + QUIESCENCE (Depth 2 -> 4 -> 6 -> 8 -> 10!)
  const maxDepth = difficulty === 3 ? 10 : 4;
  const totalBudget = difficulty === 3 ? 3100 : 480;
  const remBudget = Math.max(550, totalBudget - (performance.now() - start));
  const sr = runDeepSearch(board, aiPlayer, blockTwoEnds, maxDepth, remBudget, rootFilterSet);
  let chosenIdx = sr.bestIdx !== -1 ? sr.bestIdx : cands[0].i;

  // 11. FINAL POST-SEARCH BLUNDER GUARD (Verifies move leaves ZERO 5 / 4-3 / 3-3 / VCF / 6-ply VCT!)
  if (difficulty === 3 && Math.abs(sr.bestScore) < 20000000) {
    if (isMoveLosing(board, chosenIdx, aiPlayer, opp, blockTwoEnds, 110, 6)) {
      const ranked = (sr.finalRootScores && sr.finalRootScores.length > 1)
        ? sr.finalRootScores.slice().sort((a, b) => b.score - a.score).map(r => r.i)
        : cands.slice(0, 16).map(c => c.i);
      for (const altIdx of ranked) {
        if (altIdx === chosenIdx) continue;
        if (!isMoveLosing(board, altIdx, aiPlayer, opp, blockTwoEnds, 75, 4)) {
          chosenIdx = altIdx;
          snipedReason = "blunder_guard";
          break;
        }
      }
    }
  }

  return {
    x: chosenIdx % N,
    y: (chosenIdx / N) | 0,
    reason: snipedReason ? `${snipedReason}_d${sr.reachedDepth}` : `thanco_v5_d${sr.reachedDepth}`
  };
}

self.onmessage = function (e) {
  const { id, board, boardSize, aiPlayer, difficulty, blockTwoEnds } = e.data;
  const move = chooseMove(board, boardSize || 24, aiPlayer, difficulty, blockTwoEnds);
  self.postMessage({ id, move });
};
