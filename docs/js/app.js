// CARO MASTER — Main Game Orchestrator (AI Cực Khó Web Worker + Online P2P + 15 Puzzles + 4 Board Themes + Voice Taunts)
(function () {
  let N = window.CaroState.data.settings.boardSize || 24;
  const SCREENS = ["menu", "aisetup", "online", "gameplay", "puzzles", "leaderboard", "themes", "settings"];

  let currentScreen = "menu";
  let mode = "ai"; // "ai" | "local" | "online" | "puzzle"
  let aiDifficulty = 3; // 4 Levels: 0=Dễ, 1=Trung Bình, 2=Khó, 3=🔥 CỰC KHÓ (Thần Cờ)
  let humanSide = 1; // 1 = X, 2 = O
  let blockTwoEnds = true;
  let board = new Uint8Array(N * N);
  let moveHistory = [];
  let currentTurn = 1;
  let gameOver = false;
  let winLine = null;
  let aiThinking = false;
  let pendingCell = null; // For Confirm-Tap mode
  let hoverCell = null; // Live fingertip/mouse hover target cell (prevents mis-clicks!)
  let hintCell = null;
  let zoomMode = 1; // 1 = Balanced Crisp 23px/cell (Smooth Drag Pan!), 2 = Close-up 30px, 0 = Full Board Overview
  let turnTimeLeft = 20.0;
  let activePuzzle = null;
  let puzzleMovesUsed = 0;
  let puzzleShuffleBag = [];
  let lastRandomPuzzleId = -1;
  let lobbyRefreshTimer = null;
  let lastRealRooms = [];

  function pickRandomPuzzle() {
    const list = window.CaroPuzzles ? window.CaroPuzzles.PUZZLES : [];
    if (list.length === 0) return null;
    if (puzzleShuffleBag.length === 0) {
      puzzleShuffleBag = list.map(p => p.id);
      for (let i = puzzleShuffleBag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [puzzleShuffleBag[i], puzzleShuffleBag[j]] = [puzzleShuffleBag[j], puzzleShuffleBag[i]];
      }
      if (puzzleShuffleBag.length > 1 && puzzleShuffleBag[puzzleShuffleBag.length - 1] === lastRandomPuzzleId) {
        [puzzleShuffleBag[0], puzzleShuffleBag[puzzleShuffleBag.length - 1]] = [puzzleShuffleBag[puzzleShuffleBag.length - 1], puzzleShuffleBag[0]];
      }
    }
    const nextId = puzzleShuffleBag.pop();
    lastRandomPuzzleId = nextId;
    return list.find(p => p.id === nextId) || list[0];
  }

  function startRandomPuzzle() {
    const puz = pickRandomPuzzle();
    if (puz) startMatch("puzzle", { puzzle: puz });
  }

  function cleanPuzzleTitle(raw) {
    return (raw || "").replace(/\s*\(\d+\s*(Nước|Moves?)\)/gi, "").trim();
  }

  // Dedicated Grandmaster AI Web Worker (never blocks 60 FPS UI!)
  let aiWorker = null;
  let aiReqId = 0;
  let pendingAiResolve = null;

  function initWorker() {
    if (aiWorker) aiWorker.terminate();
    aiWorker = new Worker("js/aiWorker.js?v=57");
    aiWorker.onmessage = function (e) {
      const { id, move } = e.data;
      if (id === aiReqId && pendingAiResolve) {
        const fn = pendingAiResolve;
        pendingAiResolve = null;
        fn(move);
      }
    };
  }
  initWorker();

  function askAI(boardState, boardN, playerSide, diff, ruleBlock2) {
    return new Promise((resolve) => {
      aiReqId++;
      pendingAiResolve = resolve;
      aiWorker.postMessage({
        id: aiReqId,
        board: Array.from(boardState),
        boardSize: boardN,
        aiPlayer: playerSide,
        difficulty: diff,
        blockTwoEnds: ruleBlock2
      });
    });
  }

  // Clock & Toast
  function updateClock() {
    const el = document.getElementById("sbClock");
    if (!el) return;
    const d = new Date();
    el.textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  updateClock();
  setInterval(updateClock, 15000);

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toastBanner");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function navigateTo(scr) {
    if (scr === "puzzles") {
      // Random surprise endgame directly — no pre-picking list so AI keeps full tactical edge!
      startRandomPuzzle();
      return;
    }
    if (!SCREENS.includes(scr)) return;
    if (currentScreen === "gameplay" && scr !== "gameplay" && mode === "online") {
      window.CaroOnline.cleanup();
    }
    if (currentScreen === "online" && scr !== "online") {
      if (scr !== "gameplay") window.CaroOnline.cleanup();
      stopLobbyAutoRefresh();
      resetOnlineLobbyView();
    }
    currentScreen = scr;
    SCREENS.forEach(s => {
      const el = document.getElementById("screen-" + s);
      if (el) el.classList.toggle("active", s === scr);
    });
    document.getElementById("resultModal").classList.add("hidden");
    refreshAllUI();
    if (scr === "gameplay") resizeBoardCanvas();
    if (scr === "online") {
      resetOnlineLobbyView();
      refreshOnlineRooms();
      startLobbyAutoRefresh();
    }
  }

  // Board Rendering (4 Distinct HiDPI Themes: Notebook, Classic Wood, Imperial Jade, Cosmic Neon 3D)
  const canvas = document.getElementById("caroCanvas");
  const ctx = canvas.getContext("2d");
  let boardCssSize = 352;

  function resizeBoardCanvas(recenter) {
    const stage = document.getElementById("boardStage");
    if (!stage) return;
    const fitBase = Math.floor(Math.min(stage.clientWidth - 10, stage.clientHeight - 10));
    let sz;
    if (mode === "puzzle" || zoomMode === 0) {
      // Full board overview (or 15x15 puzzle fit)
      sz = Math.max(320, fitBase);
    } else if (zoomMode === 1) {
      // Balanced crisp 23px per square (~15x15 sharp squares visible + smooth drag pan across entire board!)
      sz = Math.max(fitBase, N * 23 + 20);
    } else {
      // Close-up 30px per square
      sz = Math.max(fitBase, N * 30 + 20);
    }
    boardCssSize = sz;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = sz + "px";
    canvas.style.height = sz + "px";
    canvas.width = Math.floor(sz * dpr);
    canvas.height = Math.floor(sz * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    stage.style.alignItems = sz > stage.clientHeight ? "flex-start" : "center";
    stage.style.justifyContent = sz > stage.clientWidth ? "flex-start" : "center";
    if (recenter && (sz > stage.clientWidth || sz > stage.clientHeight)) {
      stage.scrollLeft = Math.max(0, (sz - stage.clientWidth) / 2);
      stage.scrollTop = Math.max(0, (sz - stage.clientHeight) / 2);
    }
    drawBoard();
  }

  function scrollToCell(x, y, instant) {
    const stage = document.getElementById("boardStage");
    if (!stage || boardCssSize <= Math.min(stage.clientWidth, stage.clientHeight)) return;
    const pad = 10;
    const cell = (boardCssSize - pad * 2) / N;
    const cx = pad + (x + 0.5) * cell;
    const cy = pad + (y + 0.5) * cell;
    const margin = cell * 2.2;
    const inViewX = cx >= stage.scrollLeft + margin && cx <= stage.scrollLeft + stage.clientWidth - margin;
    const inViewY = cy >= stage.scrollTop + margin && cy <= stage.scrollTop + stage.clientHeight - margin;
    if (!inViewX || !inViewY) {
      const targetL = Math.max(0, cx - stage.clientWidth / 2);
      const targetT = Math.max(0, cy - stage.clientHeight / 2);
      if (instant) { stage.scrollLeft = targetL; stage.scrollTop = targetT; }
      else stage.scrollTo({ left: targetL, top: targetT, behavior: "smooth" });
    }
  }

  // Auto-expand board seamlessly (+6 rows & cols, +3 on each side, up to 40x40 = 1600 squares!)
  // whenever any move approaches within 2 squares of the edge!
  function expandBoardIfNearEdge(x, y) {
    if (mode === "puzzle" || N >= 40) return false;
    if (x > 1 && x < N - 2 && y > 1 && y < N - 2) return false;

    const addEachSide = Math.min(3, Math.floor((40 - N) / 2));
    if (addEachSide <= 0) return false;
    const oldN = N;
    const newN = oldN + addEachSide * 2;
    const newBoard = new Uint8Array(newN * newN);
    for (let ry = 0; ry < oldN; ry++) {
      for (let rx = 0; rx < oldN; rx++) {
        const v = board[ry * oldN + rx];
        if (v) newBoard[(ry + addEachSide) * newN + (rx + addEachSide)] = v;
      }
    }
    board = newBoard;
    N = newN;
    for (const m of moveHistory) { m.x += addEachSide; m.y += addEachSide; }
    if (pendingCell) { pendingCell.x += addEachSide; pendingCell.y += addEachSide; }
    if (hintCell) { hintCell.x += addEachSide; hintCell.y += addEachSide; }
    if (winLine) { for (const pt of winLine) { pt.x += addEachSide; pt.y += addEachSide; } }

    const stage = document.getElementById("boardStage");
    const prevCell = (boardCssSize - 20) / oldN;
    const prevSL = stage ? stage.scrollLeft : 0;
    const prevST = stage ? stage.scrollTop : 0;
    resizeBoardCanvas(false);
    if (stage && zoomMode !== 0) {
      const newCell = (boardCssSize - 20) / N;
      stage.scrollLeft = prevSL + addEachSide * newCell;
      stage.scrollTop = prevST + addEachSide * prevCell;
    }
    showToast(`✨ Đã tự mở rộng bàn cờ lên ${N}×${N} ô!`);
    return true;
  }

  function drawBoard() {
    const sz = boardCssSize;
    const theme = window.CaroState.data.settings.activeTheme || "notebook";
    const pad = 10;
    const cell = (sz - pad * 2) / N;
    ctx.clearRect(0, 0, sz, sz);

    // 1. Theme background + crisp high-contrast pixel-snapped grid lines
    let gridStroke = "rgba(37, 99, 235, 0.72)";
    let borderStroke = "rgba(30, 64, 175, 0.9)";
    if (theme === "notebook") {
      ctx.fillStyle = "#faf8f2";
      ctx.fillRect(0, 0, sz, sz);
      // Red school notebook left margin
      ctx.strokeStyle = "rgba(239, 68, 68, 0.42)";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(pad + cell * 0.45, 0); ctx.lineTo(pad + cell * 0.45, sz); ctx.stroke();
      gridStroke = "rgba(37, 99, 235, 0.68)";
      borderStroke = "rgba(30, 64, 175, 0.92)";
    } else if (theme === "wood") {
      const g = ctx.createLinearGradient(0, 0, sz, sz);
      g.addColorStop(0, "#f5d07a"); g.addColorStop(0.5, "#dfa84c"); g.addColorStop(1, "#c4842c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      gridStroke = "rgba(69, 26, 3, 0.82)";
      borderStroke = "rgba(69, 26, 3, 0.96)";
    } else if (theme === "jade") {
      const g = ctx.createLinearGradient(0, 0, sz, sz);
      g.addColorStop(0, "#065f46"); g.addColorStop(1, "#042f2e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      gridStroke = "rgba(253, 224, 71, 0.62)";
      borderStroke = "rgba(250, 204, 21, 0.88)";
    } else {
      const g = ctx.createLinearGradient(0, 0, sz, sz);
      g.addColorStop(0, "#0b1128"); g.addColorStop(1, "#040612");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sz, sz);
      gridStroke = "rgba(56, 189, 248, 0.58)";
      borderStroke = "rgba(125, 211, 252, 0.9)";
    }

    ctx.strokeStyle = gridStroke;
    ctx.lineWidth = 1.25;
    const xStart = Math.round(pad) + 0.5;
    const xEnd = Math.round(pad + cell * N) + 0.5;
    for (let i = 0; i <= N; i++) {
      const p = Math.round(pad + i * cell) + 0.5;
      ctx.beginPath(); ctx.moveTo(p, xStart); ctx.lineTo(p, xEnd); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xStart, p); ctx.lineTo(xEnd, p); ctx.stroke();
    }
    // Crisp outer frame around entire grid
    ctx.strokeStyle = borderStroke;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(xStart, xStart, xEnd - xStart, xEnd - xStart);

    // Center & corner star dots scaled dynamically to board size N
    const m = (N / 2) | 0;
    const edge = N >= 24 ? 4 : 3;
    const stars = [[edge,edge],[N-1-edge,edge],[m,m],[edge,N-1-edge],[N-1-edge,N-1-edge]];
    ctx.fillStyle = theme === "notebook" ? "rgba(30,64,175,0.65)" : (theme === "wood" ? "rgba(69,26,3,0.85)" : "rgba(250,204,21,0.8)");
    for (const [sx, sy] of stars) {
      ctx.beginPath();
      ctx.arc(pad + (sx + 0.5) * cell, pad + (sy + 0.5) * cell, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Live Fingertip / Cursor Hover Target Highlight (crystal-clear square selection before click!)
    if (hoverCell && !gameOver && !aiThinking && board[hoverCell.y * N + hoverCell.x] === 0) {
      const canPlaceNow =
        (mode === "local") ||
        (mode === "ai" && currentTurn === humanSide) ||
        (mode === "online" && currentTurn === window.CaroOnline.mySide) ||
        (mode === "puzzle" && currentTurn === 1);
      if (canPlaceNow) {
        const hx0 = pad + hoverCell.x * cell;
        const hy0 = pad + hoverCell.y * cell;
        ctx.save();
        ctx.fillStyle = currentTurn === 1 ? "rgba(37, 99, 235, 0.16)" : "rgba(225, 29, 72, 0.16)";
        ctx.fillRect(hx0 + 1, hy0 + 1, cell - 2, cell - 2);
        ctx.strokeStyle = currentTurn === 1 ? "#2563eb" : "#e11d48";
        if (theme === "neon" || theme === "jade") {
          ctx.strokeStyle = currentTurn === 1 ? "#38bdf8" : "#fb7185";
        }
        ctx.lineWidth = 2.2;
        ctx.strokeRect(hx0 + 1.2, hy0 + 1.2, cell - 2.4, cell - 2.4);
        ctx.restore();
        drawPiece(hoverCell.x, hoverCell.y, currentTurn, cell, pad, theme, 0.42, false);
      }
    }

    // Hint glow
    if (hintCell && !gameOver) {
      const hx = pad + (hintCell.x + 0.5) * cell;
      const hy = pad + (hintCell.y + 0.5) * cell;
      ctx.save();
      ctx.fillStyle = "rgba(16, 185, 129, 0.35)";
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(hx, hy, cell * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Pending preview cell (Confirm-Tap mode)
    if (pendingCell && !gameOver) {
      drawPiece(pendingCell.x, pendingCell.y, currentTurn, cell, pad, theme, 0.48, false);
    }

    // Last move reference
    const lastMove = moveHistory.length > 0 ? moveHistory[moveHistory.length - 1] : null;

    // Draw all placed stones
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const p = board[y * N + x];
        if (p) {
          const isLast = lastMove && lastMove.x === x && lastMove.y === y;
          drawPiece(x, y, p, cell, pad, theme, 1.0, isLast);
        }
      }
    }

    // Winning 5-in-a-row glowing beam
    if (winLine && winLine.length >= 5) {
      const first = winLine[0];
      const last = winLine[winLine.length - 1];
      ctx.save();
      ctx.strokeStyle = "#facc15";
      ctx.shadowColor = "#f59e0b";
      ctx.shadowBlur = 14;
      ctx.lineWidth = Math.max(4, cell * 0.22);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(pad + (first.x + 0.5) * cell, pad + (first.y + 0.5) * cell);
      ctx.lineTo(pad + (last.x + 0.5) * cell, pad + (last.y + 0.5) * cell);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPiece(x, y, player, cell, pad, theme, alpha, isLast) {
    const cx = pad + (x + 0.5) * cell;
    const cy = pad + (y + 0.5) * cell;
    const r = cell * 0.36;

    ctx.save();
    ctx.globalAlpha = alpha;

    if (isLast) {
      const x0 = pad + x * cell;
      const y0 = pad + y * cell;
      const isDark = theme === "neon" || theme === "jade";
      // Vivid high-contrast highlight square + bold frame so newest move stands out instantly!
      ctx.fillStyle = isDark ? "rgba(250, 204, 21, 0.44)" : "rgba(250, 204, 21, 0.80)";
      ctx.fillRect(x0 + 1, y0 + 1, cell - 2, cell - 2);
      ctx.strokeStyle = isDark ? "#facc15" : "#ea580c";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x0 + 1.4, y0 + 1.4, cell - 2.8, cell - 2.8);
    }

    if (theme === "wood" || theme === "jade") {
      // 3D glossy stone discs with X / O crest inside
      const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.12, cx, cy, r * 1.15);
      if (player === 1) {
        g.addColorStop(0, theme === "jade" ? "#60a5fa" : "#334155");
        g.addColorStop(1, theme === "jade" ? "#1d4ed8" : "#020617");
      } else {
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, theme === "jade" ? "#fda4af" : "#cbd5e1");
      }
      ctx.fillStyle = g;
      ctx.shadowColor = isLast ? "rgba(234,88,12,0.75)" : "rgba(0,0,0,0.45)";
      ctx.shadowBlur = isLast ? 9 : 5;
      ctx.shadowOffsetY = 2;
      ctx.beginPath(); ctx.arc(cx, cy, r * (isLast ? 1.16 : 1.12), 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = "transparent";

      if (isLast) {
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.strokeStyle = player === 1 ? (isLast ? "#7dd3fc" : "#38bdf8") : (isLast ? "#be123c" : "#e11d48");
      ctx.lineWidth = isLast ? Math.max(3.2, cell * 0.16) : Math.max(2.1, cell * 0.105);
      ctx.lineCap = "round";
      if (player === 1) {
        const d = r * (isLast ? 0.52 : 0.45);
        ctx.beginPath(); ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d); ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx - d, cy + d); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(cx, cy, r * (isLast ? 0.56 : 0.52), 0, Math.PI * 2); ctx.stroke();
      }
    } else {
      // Crisp Blue Ink X & Red Ink O (Notebook) or Glowing Laser X & O (Neon)
      // Newest move gets EXTRA-BOLD thicker stroke + deeper ultra-saturated color!
      ctx.lineCap = "round";
      const baseLw = Math.max(2.8, cell * 0.155);
      const boldLw = Math.max(4.3, cell * 0.225);
      ctx.lineWidth = isLast ? boldLw : baseLw;

      if (theme === "neon") {
        ctx.shadowBlur = isLast ? 16 : 10;
        ctx.shadowColor = player === 1 ? (isLast ? "#00f0ff" : "#38bdf8") : (isLast ? "#ff1f6d" : "#f472b6");
        ctx.strokeStyle = player === 1 ? (isLast ? "#e0f2fe" : "#38bdf8") : (isLast ? "#ffe4e6" : "#f472b6");
      } else {
        ctx.strokeStyle = player === 1
          ? (isLast ? "#0023a8" : "#1d4ed8")
          : (isLast ? "#b8001f" : "#e11d48");
        if (isLast) {
          ctx.shadowBlur = 4;
          ctx.shadowColor = player === 1 ? "rgba(0, 35, 168, 0.45)" : "rgba(184, 0, 31, 0.45)";
        }
      }
      if (player === 1) {
        const d = r * (isLast ? 0.88 : 0.84);
        ctx.beginPath();
        ctx.moveTo(cx - d, cy - d); ctx.lineTo(cx + d, cy + d);
        ctx.moveTo(cx + d, cy - d); ctx.lineTo(cx - d, cy + d);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, r * (isLast ? 0.90 : 0.86), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Place Stone + Rule Evaluation + Voice Commentary + AI/Online Turn Flow
  function commitMove(x, y, fromRemote) {
    if (gameOver || board[y * N + x] !== 0) return false;
    const p = currentTurn;
    board[y * N + x] = p;
    moveHistory.push({ x, y, player: p });
    pendingCell = null;
    hoverCell = null;
    hintCell = null;
    document.getElementById("btnConfirmMove").classList.add("hidden");

    window.CaroAudio.playStonePlace(p === 1);
    drawBoard();
    if (fromRemote || (mode === "ai" && p !== humanSide)) {
      scrollToCell(x, y, false);
    }

    if (mode === "online" && !fromRemote) {
      window.CaroOnline.sendMove(x, y);
    }

    // Check win
    const winRes = window.CaroRules.checkWinAt(board, x, y, blockTwoEnds, N);
    if (winRes) {
      gameOver = true;
      winLine = winRes.line;
      drawBoard();
      handleMatchEnd(winRes.winner);
      return true;
    }

    // Auto-expand board seamlessly if player/AI plays near the border!
    expandBoardIfNearEdge(x, y);

    if (window.CaroRules.isBoardFull(board, N)) {
      gameOver = true;
      handleMatchEnd(0);
      return true;
    }

    // Tactical & Savage "Mỏ Hỗn" Voice Commentary!
    const ev = window.CaroRules.analyzeMoveEvent(board, x, y, p, N);
    const isAiTurnJustPlayed = (mode === "ai" && p !== humanSide) || (mode === "puzzle" && p === 2);
    const aiSideNow = mode === "puzzle" ? 2 : (humanSide === 1 ? 2 : 1);
    let spokeBlunder = false;

    // Auto-detect Player Blunder ("đánh ngu / bỏ chặn 4 hoặc bỏ lỡ 3 thoáng của AI") -> Mỏ Hỗn cà khịa ngay!
    if ((mode === "ai" || mode === "puzzle") && !isAiTurnJustPlayed) {
      const missedFour = window.CaroRules.hasImmediateWin(board, aiSideNow, blockTwoEnds, N);
      const ignoredOpen3 = !missedFour && ev !== "four" && ev !== "double_threat" && window.CaroRules.hasOpenThree(board, aiSideNow, N);
      if (missedFour || ignoredOpen3) {
        window.CaroAudio.playThreatAlert();
        window.CaroVoice.speak("blunder", true);
        spokeBlunder = true;
      }
    }

    if (!spokeBlunder) {
      if (ev === "double_threat" || ev === "four") {
        window.CaroAudio.playThreatAlert();
        if (isAiTurnJustPlayed) window.CaroVoice.speak("threat");
        else window.CaroVoice.speak("attack");
      } else if (ev === "clutch_block" && !isAiTurnJustPlayed) {
        window.CaroVoice.speak("block");
      } else if (ev === "open_three" && moveHistory.length > 4) {
        if (isAiTurnJustPlayed) window.CaroVoice.speak("threat");
        else window.CaroVoice.speak("attack");
      }
    }

    // Switch turn
    currentTurn = p === 1 ? 2 : 1;
    turnTimeLeft = 20.0;
    updateGameplayHud();

    // Puzzle live move counter (UNLIMITED moves — battle Thần Cờ until win or lose!)
    if (mode === "puzzle" && activePuzzle && p === 1) {
      puzzleMovesUsed++;
      const isEn = window.CaroI18n.getLang() === "en";
      const pTitle = cleanPuzzleTitle(isEn ? activePuzzle.titleEn : activePuzzle.titleVi);
      const hudT = document.getElementById("puzzleTitleHud");
      if (hudT) hudT.textContent = `🎲 #${activePuzzle.id} • ${pTitle} (${isEn ? "Move" : "Nước"} ${puzzleMovesUsed} • ∞)`;
    }

    // Trigger AI move if needed
    if ((mode === "ai" && currentTurn !== humanSide) || (mode === "puzzle" && currentTurn === 2)) {
      runAiTurn();
    }
    return true;
  }

  async function runAiTurn() {
    if (gameOver) return;
    aiThinking = true;
    updateGameplayHud();
    const diff = mode === "puzzle" ? 3 : aiDifficulty; // Puzzle Boss uses full Thần Cờ v4.3!
    const minDelay = mode === "puzzle" ? 260 : 280;
    const tStart = performance.now();
    const move = await askAI(board, N, currentTurn, diff, blockTwoEnds);
    const elapsed = performance.now() - tStart;
    if (elapsed < minDelay) await new Promise(r => setTimeout(r, minDelay - elapsed));
    aiThinking = false;
    if (!gameOver && move && board[move.y * N + move.x] === 0) {
      commitMove(move.x, move.y, false);
    }
  }

  function handleMatchEnd(winner) {
    const isEn = window.CaroI18n.getLang() === "en";
    if (mode === "puzzle" && activePuzzle) {
      if (winner === 1) {
        const d = window.CaroState.data;
        const firstTime = !d.solvedPuzzles.includes(activePuzzle.id);
        if (firstTime) {
          d.solvedPuzzles.push(activePuzzle.id);
          d.coins += activePuzzle.reward;
          window.CaroState.save();
        }
        window.CaroFireworks.launch(
          isEn ? `🧩 ENDGAME #${activePuzzle.id} CONQUERED! 🎆` : `🧩 PHÁ THẾ TÀN CUỘC #${activePuzzle.id} THÀNH CÔNG! 🎆`,
          firstTime ? `+${activePuzzle.reward} 🪙` : (isEn ? "Masterful endgame victory!" : "Chiến thắng tàn cuộc quá đỉnh!"),
          false
        );
        window.CaroVoice.speak("win", true);
        showResultModal("win", firstTime ? `+${activePuzzle.reward} 🪙` : (isEn ? `Conquered in ${puzzleMovesUsed} moves!` : `Phá thế sau ${puzzleMovesUsed} nước!`), true);
      } else if (winner === 0) {
        showResultModal("draw", isEn ? "Tense endgame draw! Try a new random board!" : "Hòa cờ tàn cuộc! Thử thế ngẫu nhiên mới nhé!", true);
      } else {
        window.CaroAudio.playLoseTone();
        const isQuickWipeout = moveHistory.length <= 10;
        window.CaroVoice.speak(isQuickWipeout ? "quick_lose" : "lose", true);
        showResultModal("lose", isEn ? "Boss AI won the endgame! Retry or draw a new random board!" : "Thần Cờ phản đòn thành công! Đấu lại hoặc rút thế mới nhé!", true);
      }
      refreshAllUI();
      return;
    }

    if (mode === "local") {
      const msg = winner === 0 ? window.CaroI18n.t("drawTitle") : (winner === 1 ? (isEn ? "Player 1 (X) Wins!" : "Người 1 (✕) Chiến Thắng!") : (isEn ? "Player 2 (O) Wins!" : "Người 2 (◯) Chiến Thắng!"));
      if (winner !== 0) {
        window.CaroFireworks.launch(`🎆 ${msg} 🎆`, isEn ? "What a match!" : "Trận đấu quá đỉnh!", false);
        window.CaroVoice.speak("win");
      }
      showResultModal(winner === 0 ? "draw" : "win", msg, false);
      return;
    }

    const mySide = mode === "online" ? window.CaroOnline.mySide : humanSide;
    const outcome = winner === 0 ? "draw" : (winner === mySide ? "win" : "lose");
    const rec = window.CaroState.recordMatchResult(outcome, aiDifficulty, mode === "online");
    refreshAllUI();

    if (outcome === "win") {
      window.CaroVoice.speak("win");
      if (rec.beatWorldRank1) {
        window.CaroFireworks.launch(
          isEn ? "👑 #1 GLOBAL CARO GOD! 🎆" : "👑 KỶ LỤC #1 THẾ GIỚI! 🎆",
          isEn ? "You conquered the entire Global Leaderboard!" : "Anh vừa lên đỉnh #1 bảng xếp hạng toàn cầu!",
          true
        );
      } else if (rec.rankedUp) {
        const rn = isEn ? rec.newRank.nameEn : rec.newRank.nameVi;
        window.CaroFireworks.launch(
          isEn ? `🎆 RANK UP: ${rec.newRank.icon} ${rn}! 🎆` : `🎆 LÊN HẠNG: ${rec.newRank.icon} ${rn}! 🎆`,
          `+${rec.eloDelta} Elo • +${rec.coinsEarned} 🪙`,
          true
        );
      } else {
        window.CaroFireworks.launch(
          isEn ? "🎆 VICTORY! 🎆" : "🎆 CHIẾN THẮNG! 🎆",
          `+${rec.eloDelta} Elo • +${rec.coinsEarned} 🪙`,
          aiDifficulty === 3
        );
      }
      showResultModal("win", `+${rec.eloDelta} Elo • +${rec.coinsEarned} 🪙`, false);
    } else if (outcome === "lose") {
      window.CaroAudio.playLoseTone();
      // Thua sớm (<= 16 tổng nước đi, tức dưới 8 lượt mỗi bên) -> Mỏ Hỗn cà khịa cực nhức nhói!
      const isQuickWipeout = moveHistory.length <= 16;
      window.CaroVoice.speak(isQuickWipeout ? "quick_lose" : "lose", true);
      showResultModal("lose", `${rec.eloDelta} Elo • +${rec.coinsEarned} 🪙`, false);
    } else {
      showResultModal("draw", `+${rec.eloDelta} Elo • +${rec.coinsEarned} 🪙`, false);
    }
  }

  function showResultModal(outcome, sub, showNextPuzzle) {
    const m = document.getElementById("resultModal");
    document.getElementById("resEmoji").textContent = outcome === "win" ? "🏆" : (outcome === "draw" ? "🤝" : "😜");
    document.getElementById("resTitle").textContent = outcome === "win" ? window.CaroI18n.t("winTitle") : (outcome === "draw" ? window.CaroI18n.t("drawTitle") : window.CaroI18n.t("loseTitle"));
    document.getElementById("resSub").textContent = sub;
    const nxt = document.getElementById("btnResNextPuzzle");
    nxt.classList.toggle("hidden", !(showNextPuzzle && mode === "puzzle" && activePuzzle));
    setTimeout(() => m.classList.remove("hidden"), 550);
  }

  function startMatch(newMode, opts) {
    mode = newMode;
    opts = opts || {};
    N = (mode === "puzzle") ? 15 : (opts.boardSize || window.CaroState.data.settings.boardSize || 24);
    board = new Uint8Array(N * N);
    moveHistory = [];
    currentTurn = 1;
    gameOver = false;
    winLine = null;
    aiThinking = false;
    pendingCell = null;
    hoverCell = null;
    hintCell = null;
    zoomMode = (mode === "puzzle") ? 0 : 1; // Big eye-friendly 30px cells with 1-finger smooth pan!
    turnTimeLeft = 20.0;
    activePuzzle = null;
    puzzleMovesUsed = 0;

    blockTwoEnds = opts.blockTwoEnds !== undefined ? opts.blockTwoEnds : window.CaroState.data.settings.blockTwoEnds;
    document.getElementById("puzzleHintBar").classList.add("hidden");

    const prof = window.CaroState.data.playerProfile;
    const myFlag = window.CaroState.getCountryMeta(prof.country).flag;
    const isEn = window.CaroI18n.getLang() === "en";

    if (mode === "ai") {
      aiDifficulty = opts.difficulty !== undefined ? opts.difficulty : window.CaroState.data.settings.aiDifficulty;
      humanSide = opts.humanSide || 1;
      if (opts.arenaOpp) {
        const oppFlag = window.CaroState.getCountryMeta(opts.arenaOpp.country).flag;
        const oppLabel = `${oppFlag} ${opts.arenaOpp.name}`;
        document.getElementById("lblPlayerXName").textContent = humanSide === 1 ? `${myFlag} ${prof.name}` : oppLabel;
        document.getElementById("lblPlayerOName").textContent = humanSide === 2 ? `${myFlag} ${prof.name}` : oppLabel;
        document.getElementById("lblModeBadge").textContent = `ONLINE #${opts.arenaOpp.code}`;
      } else {
        const labelsVi = ["AI Dễ", "AI Trung Bình", "AI Khó", "Thần Cờ"];
        const labelsEn = ["Easy AI", "Medium AI", "Hard AI", "Caro God"];
        const aiLabel = isEn ? labelsEn[aiDifficulty] : labelsVi[aiDifficulty];
        document.getElementById("lblPlayerXName").textContent = humanSide === 1 ? `${myFlag} ${prof.name}` : `🤖 ${aiLabel}`;
        document.getElementById("lblPlayerOName").textContent = humanSide === 2 ? `${myFlag} ${prof.name}` : `🤖 ${aiLabel}`;
        const badgesVi = ["DỄ", "TRUNG BÌNH", "KHÓ", "CỰC KHÓ"];
        const badgesEn = ["EASY", "MEDIUM", "HARD", "IMPOSSIBLE"];
        document.getElementById("lblModeBadge").textContent = isEn ? badgesEn[aiDifficulty] : badgesVi[aiDifficulty];
      }
    } else if (mode === "local") {
      document.getElementById("lblPlayerXName").textContent = isEn ? "Player 1" : "Người 1";
      document.getElementById("lblPlayerOName").textContent = isEn ? "Player 2" : "Người 2";
      document.getElementById("lblModeBadge").textContent = "2P LOCAL";
    } else if (mode === "online") {
      const opp = window.CaroOnline.opponent;
      const oppFlag = window.CaroState.getCountryMeta(opp.country).flag;
      const hostName = window.CaroOnline.mySide === 1 ? `${myFlag} ${prof.name}` : `${oppFlag} ${opp.name}`;
      const guestName = window.CaroOnline.mySide === 2 ? `${myFlag} ${prof.name}` : `${oppFlag} ${opp.name}`;
      document.getElementById("lblPlayerXName").textContent = hostName;
      document.getElementById("lblPlayerOName").textContent = guestName;
      document.getElementById("lblModeBadge").textContent = `ONLINE #${window.CaroOnline.roomCode}`;
    } else if (mode === "puzzle" && opts.puzzle) {
      activePuzzle = opts.puzzle;
      blockTwoEnds = false; // Endgames use universal 5-in-a-row checkmate
      for (const [px, py] of activePuzzle.x) board[py * N + px] = 1;
      for (const [px, py] of activePuzzle.o) board[py * N + px] = 2;
      document.getElementById("lblPlayerXName").textContent = `${myFlag} ${prof.name}`;
      document.getElementById("lblPlayerOName").textContent = isEn ? "🤖 Caro God" : "🤖 Thần Cờ";
      document.getElementById("lblModeBadge").textContent = isEn ? `🎲 ENDGAME #${activePuzzle.id}` : `🎲 TÀN CUỘC #${activePuzzle.id}`;
      document.getElementById("puzzleHintBar").classList.remove("hidden");
      const pTitle = cleanPuzzleTitle(isEn ? activePuzzle.titleEn : activePuzzle.titleVi);
      document.getElementById("puzzleTitleHud").textContent = `🎲 #${activePuzzle.id} • ${pTitle} (${isEn ? "Unlimited ∞" : "Tự do ∞"})`;
      document.getElementById("puzzleHintHud").textContent = isEn
        ? "Random endgame vs Caro God AI — NO move limit! Battle until five in a row!"
        : "Thế cờ ngẫu nhiên đấu Thần Cờ — KHÔNG giới hạn lượt! Đánh tới khi nối 5 quân thắng mới thôi!";
    }

    navigateTo("gameplay");
    resizeBoardCanvas(true);
    updateGameplayHud();
    drawBoard();

    // Rotate to 1 fresh high-contrast commentator voice locked for this entire match & play opening line!
    if (window.CaroVoice && window.CaroVoice.selectVoiceForMatch) {
      const pickedVoice = window.CaroVoice.selectVoiceForMatch();
      if (pickedVoice) {
        showToast(isEn ? `${pickedVoice.ico} Match Host: ${pickedVoice.name}` : `${pickedVoice.ico} BLV ván này: ${pickedVoice.name}`);
      }
      setTimeout(() => { if (!gameOver && currentScreen === "gameplay") window.CaroVoice.speak("start", true); }, 280);
    }

    if (mode === "ai" && humanSide === 2) {
      runAiTurn();
    }
  }

  function updateGameplayHud() {
    document.getElementById("pillPlayerX").classList.toggle("active", currentTurn === 1 && !gameOver);
    document.getElementById("pillPlayerO").classList.toggle("active", currentTurn === 2 && !gameOver);

    const statusEl = document.getElementById("turnStatusText");
    if (aiThinking) {
      statusEl.textContent = "🤖 " + window.CaroI18n.t("turnAi");
    } else if (mode === "ai" || mode === "puzzle") {
      statusEl.textContent = currentTurn === (mode === "puzzle" ? 1 : humanSide)
        ? `⚡ ${window.CaroI18n.t("turnYou")} (${currentTurn === 1 ? "✕" : "◯"})`
        : "🤖 " + window.CaroI18n.t("turnAi");
    } else if (mode === "online") {
      statusEl.textContent = currentTurn === window.CaroOnline.mySide
        ? `⚡ ${window.CaroI18n.t("turnYou")} (${currentTurn === 1 ? "✕" : "◯"})`
        : `⏳ ${window.CaroI18n.t("turnOpp")}`;
    } else {
      statusEl.textContent = currentTurn === 1 ? window.CaroI18n.t("turnP1") : window.CaroI18n.t("turnP2");
    }

    document.getElementById("hudRuleChip").textContent = `${N}×${N} • ` + (blockTwoEnds ? window.CaroI18n.t("ruleVN") : window.CaroI18n.t("ruleIntl"));

    // Disable Undo & Hint on CỰC KHÓ (aiDifficulty === 3) and Online!
    const undoBtn = document.getElementById("btnUndo");
    const allowUndo = !gameOver && !aiThinking && moveHistory.length > 0 && mode !== "online" && !(mode === "ai" && aiDifficulty === 3);
    undoBtn.disabled = !allowUndo;

    const hintBtn = document.getElementById("btnHint");
    hintBtn.disabled = gameOver || aiThinking || mode === "online" || (mode === "ai" && aiDifficulty === 3);

    // Timer visibility
    const timed = (mode === "ai" && aiDifficulty === 3) || mode === "online";
    const tEl = document.getElementById("lblTurnTimer");
    tEl.textContent = timed ? `${Math.ceil(turnTimeLeft)}s` : "∞";
    tEl.classList.toggle("urgent", timed && turnTimeLeft <= 5.5);
  }

  // Silky 1-Finger Touch & Mouse Drag Panning + Crisp Pointer Hover Targeting + Tap Placement
  const boardStageEl = document.getElementById("boardStage");
  let panActive = false, panMoved = false, panStartX = 0, panStartY = 0, panInitL = 0, panInitT = 0;

  function pointerToCell(e) {
    const rect = canvas.getBoundingClientRect();
    const pad = 10;
    const cell = (boardCssSize - pad * 2) / N;
    const gx = Math.floor((e.clientX - rect.left - pad) / cell);
    const gy = Math.floor((e.clientY - rect.top - pad) / cell);
    if (gx < 0 || gx >= N || gy < 0 || gy >= N) return null;
    return { x: gx, y: gy };
  }

  canvas.addEventListener("pointerdown", (e) => {
    panActive = true;
    panMoved = false;
    panStartX = e.clientX;
    panStartY = e.clientY;
    panInitL = boardStageEl.scrollLeft;
    panInitT = boardStageEl.scrollTop;
    const hc = pointerToCell(e);
    hoverCell = (hc && board[hc.y * N + hc.x] === 0) ? hc : null;
    drawBoard();
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (panActive) {
      const dx = e.clientX - panStartX;
      const dy = e.clientY - panStartY;
      if (Math.hypot(dx, dy) > 7) {
        panMoved = true;
        hoverCell = null;
        boardStageEl.classList.add("panning");
        boardStageEl.scrollLeft = panInitL - dx;
        boardStageEl.scrollTop = panInitT - dy;
        drawBoard();
      }
      return;
    }
    // Live fingertip / cursor hover highlight!
    const hc = pointerToCell(e);
    const valid = hc && board[hc.y * N + hc.x] === 0 ? hc : null;
    const changed = (!hoverCell && valid) || (hoverCell && !valid) || (hoverCell && valid && (hoverCell.x !== valid.x || hoverCell.y !== valid.y));
    if (changed) {
      hoverCell = valid;
      drawBoard();
    }
  });

  canvas.addEventListener("pointerleave", () => {
    if (!panActive && hoverCell) {
      hoverCell = null;
      drawBoard();
    }
  });

  function endBoardPointer(e) {
    if (!panActive) return;
    const wasDrag = panMoved;
    panActive = false;
    boardStageEl.classList.remove("panning");
    if (wasDrag) return; // Dragged to pan board -> DO NOT place a stone!

    if (gameOver || aiThinking) return;
    if (mode === "ai" && currentTurn !== humanSide) return;
    if (mode === "online" && currentTurn !== window.CaroOnline.mySide) return;
    if (mode === "puzzle" && currentTurn !== 1) return;

    const pt = pointerToCell(e);
    if (!pt) return;
    const { x: gx, y: gy } = pt;
    if (board[gy * N + gx] !== 0) return;

    if (window.CaroState.data.settings.confirmMove) {
      if (pendingCell && pendingCell.x === gx && pendingCell.y === gy) {
        commitMove(gx, gy, false);
      } else {
        pendingCell = { x: gx, y: gy };
        document.getElementById("btnConfirmMove").classList.remove("hidden");
        drawBoard();
      }
    } else {
      commitMove(gx, gy, false);
    }
  }
  canvas.addEventListener("pointerup", endBoardPointer);
  canvas.addEventListener("pointercancel", () => { panActive = false; hoverCell = null; boardStageEl.classList.remove("panning"); drawBoard(); });

  document.getElementById("btnConfirmMove").addEventListener("click", () => {
    if (pendingCell) commitMove(pendingCell.x, pendingCell.y, false);
  });

  document.getElementById("btnUndo").addEventListener("click", () => {
    if (gameOver || aiThinking || moveHistory.length === 0) return;
    if (mode === "online" || (mode === "ai" && aiDifficulty === 3)) return;
    const steps = ((mode === "ai" || mode === "puzzle") && moveHistory.length >= 2) ? 2 : 1;
    for (let i = 0; i < steps; i++) {
      const m = moveHistory.pop();
      if (m) { board[m.y * N + m.x] = 0; currentTurn = m.player; }
    }
    if (mode === "puzzle") puzzleMovesUsed = Math.max(0, puzzleMovesUsed - 1);
    pendingCell = null;
    updateGameplayHud();
    drawBoard();
  });

  document.getElementById("btnHint").addEventListener("click", async () => {
    if (gameOver || aiThinking) return;
    showToast("💡 Đang phân tích nước đi tối ưu...");
    const mv = await askAI(board, N, currentTurn, 3, blockTwoEnds);
    if (mv) {
      hintCell = mv;
      drawBoard();
    }
  });

  document.getElementById("btnToggleZoom").addEventListener("click", () => {
    zoomMode = (zoomMode + 1) % 3;
    resizeBoardCanvas(true);
    const isEn = window.CaroI18n.getLang() === "en";
    const labels = isEn
      ? ["🔍 Full Board Overview", "🔍 Balanced Crisp 23px (Drag to pan)", "🔍 Close-Up 30px"]
      : ["🔍 Toàn bàn (nhìn tổng thể)", "🔍 Ô vừa mắt rõ nét 23px (kéo lướt)", "🔍 Phóng to cận cảnh 30px"];
    showToast(labels[zoomMode]);
  });

  document.getElementById("btnGameRestart").addEventListener("click", () => {
    if (mode === "online" && window.CaroOnline.isConnected()) {
      window.CaroOnline.sendRematch();
      startMatch("online", { blockTwoEnds });
    } else if (mode === "puzzle") {
      startRandomPuzzle();
    } else {
      startMatch(mode, { difficulty: aiDifficulty, humanSide, blockTwoEnds });
    }
  });

  // 6 Live Voiced Cheeky Taunt Buttons!
  document.querySelectorAll(".taunt-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.taunt);
      const lang = window.CaroI18n.getLang();
      const prof = window.CaroState.data.playerProfile;
      window.CaroVoice.playExact("taunt", idx, lang, prof.name);
      if (mode === "online" && window.CaroOnline.isConnected()) {
        window.CaroOnline.sendTaunt(idx, lang);
      }
    });
  });

  // UI Refresh & Lists
  function populateCountrySelect(selId) {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const isEn = window.CaroI18n.getLang() === "en";
    if (sel.options.length === 0) {
      window.CaroState.COUNTRIES.forEach(c => {
        const o = document.createElement("option");
        o.value = c.code;
        sel.appendChild(o);
      });
    }
    for (let i = 0; i < sel.options.length; i++) {
      const c = window.CaroState.COUNTRIES[i];
      if (c) sel.options[i].textContent = `${c.flag} ${isEn ? c.nameEn : c.nameVi}`;
    }
    sel.value = window.CaroState.data.playerProfile.country || "VN";
  }

  function refreshAllUI() {
    if (window.CaroI18n && window.CaroI18n.applyDOM) window.CaroI18n.applyDOM();
    const d = window.CaroState.data;
    const isEn = window.CaroI18n.getLang() === "en";
    const rank = window.CaroState.getRank(d.elo);

    document.getElementById("btnQuickLang").textContent = window.CaroI18n.t("langLabel");
    document.getElementById("menuCoins").textContent = d.coins;
    document.getElementById("puzCoins").textContent = d.coins;
    document.getElementById("themesCoins").textContent = d.coins;
    document.getElementById("menuRankBadge").textContent = `${rank.icon} ${isEn ? rank.nameEn : rank.nameVi} • ${d.elo} Elo`;
    document.getElementById("heroSubTxt").textContent = window.CaroI18n.t("heroSub");
    document.getElementById("statWins").textContent = d.wins;
    document.getElementById("statImpossible").textContent = d.impossibleWins;
    document.getElementById("statPuzzles").textContent = `${d.solvedPuzzles.length}/15`;

    document.getElementById("btnMenuPlayAi").textContent = window.CaroI18n.t("btnPlayAi");
    document.getElementById("btnMenuOnline").textContent = window.CaroI18n.t("btnPlayOnline");
    document.getElementById("lblMenuLocal").textContent = window.CaroI18n.t("btnPlayLocal");
    document.getElementById("lblMenuPuzzles").textContent = window.CaroI18n.t("btnPuzzles");
    document.getElementById("lblMenuLb").textContent = window.CaroI18n.t("btnLeaderboard");
    document.getElementById("lblMenuThemes").textContent = window.CaroI18n.t("btnThemes");

    const activeTheme = window.CaroState.THEMES.find(t => t.id === d.settings.activeTheme) || window.CaroState.THEMES[0];
    document.getElementById("lblActiveThemeShort").textContent = isEn ? activeTheme.nameEn : activeTheme.nameVi;

    // Taunt chip labels + action bar localization
    const tLabels = window.CaroI18n.t("taunts");
    document.querySelectorAll(".taunt-chip").forEach((el, i) => { if (tLabels[i]) el.textContent = tLabels[i]; });
    document.getElementById("btnUndo").textContent = window.CaroI18n.t("btnUndo");
    document.getElementById("btnHint").textContent = window.CaroI18n.t("btnHint");
    document.getElementById("btnConfirmMove").textContent = window.CaroI18n.t("btnConfirm");
    document.getElementById("btnGameRestart").textContent = window.CaroI18n.t("btnRestart");

    // AI Setup sync
    document.querySelectorAll("#aiDiffList .diff-opt").forEach(btn => {
      btn.classList.toggle("active", Number(btn.dataset.diff) === d.settings.aiDifficulty);
    });
    document.getElementById("aiDiffDesc").textContent = window.CaroI18n.t("diffDescs")[d.settings.aiDifficulty];
    document.querySelectorAll("#sizePair .seg-pill").forEach(b => {
      b.classList.toggle("active", Number(b.dataset.size) === (d.settings.boardSize || 24));
    });
    document.querySelectorAll("#rulePair .seg-pill").forEach(b => {
      b.classList.toggle("active", (b.dataset.rule === "vn") === d.settings.blockTwoEnds);
    });
    document.querySelectorAll("#sidePair .seg-pill").forEach(b => {
      b.classList.toggle("active", Number(b.dataset.side) === humanSide);
    });

    // Settings checkboxes
    document.getElementById("optBlockTwoEnds").checked = d.settings.blockTwoEnds;
    document.getElementById("optConfirmMove").checked = d.settings.confirmMove;
    document.getElementById("optVoiceTaunt").checked = d.settings.voiceTaunt;
    document.getElementById("optSfx").checked = d.settings.sfx;
    document.getElementById("optMusic").checked = d.settings.music;
    document.getElementById("optWeather").checked = d.settings.weather;
    document.getElementById("btnHudMusic").classList.toggle("active", d.settings.music);
    document.querySelectorAll(".lang-pill").forEach(b => b.classList.toggle("active", b.dataset.lang === (isEn ? "en" : "vi")));

    // Profile fields
    populateCountrySelect("lbCountrySelect");
    populateCountrySelect("onlineMyCountry");
    ["lbPlayerName", "onlineMyName"].forEach(id => {
      const el = document.getElementById(id);
      if (el && document.activeElement !== el) el.value = d.playerProfile.name || "";
    });

    renderPuzzlesList();
    renderLeaderboard();
    renderThemesList();
    renderOnlineRoomsList(lastRealRooms);
  }
  window.__refreshCaroUI = refreshAllUI;

  function renderPuzzlesList() {
    const box = document.getElementById("puzzlesList");
    if (!box) return;
    const solved = window.CaroState.data.solvedPuzzles;
    const isEn = window.CaroI18n.getLang() === "en";
    box.innerHTML = "";
    window.CaroPuzzles.PUZZLES.forEach(p => {
      const done = solved.includes(p.id);
      const card = document.createElement("div");
      card.className = "puz-card" + (done ? " solved" : "");
      card.innerHTML = `
        <div class="puz-meta">
          <h4>${done ? "✅" : "🧩"} #${p.id} ${isEn ? p.titleEn : p.titleVi}</h4>
          <p>${isEn ? p.hintEn : p.hintVi} (+${p.reward} 🪙)</p>
        </div>
        <button class="puz-play-btn">${done ? "↻" : "▶"}</button>
      `;
      card.querySelector("button").addEventListener("click", () => startMatch("puzzle", { puzzle: p }));
      box.appendChild(card);
    });
  }

  function renderLeaderboard() {
    const box = document.getElementById("leaderboardList");
    if (!box) return;
    const isEn = window.CaroI18n.getLang() === "en";
    const rows = window.CaroState.getLeaderboard();
    box.innerHTML = "";
    rows.forEach(r => {
      const cm = window.CaroState.getCountryMeta(r.country);
      const rk = window.CaroState.getRank(r.elo);
      const medal = r.rank === 1 ? "👑" : (r.rank === 2 ? "🥈" : (r.rank === 3 ? "🥉" : `#${r.rank}`));
      const div = document.createElement("div");
      div.className = "lb-row" + (r.isSelf ? " lb-self" : "") + (r.rank === 1 ? " lb-top1" : "");
      div.innerHTML = `
        <div class="lb-rank">${medal}</div>
        <div class="lb-flag">${cm.flag}</div>
        <div class="lb-user">
          <strong>${r.name}${r.isSelf ? (isEn ? " (You)" : " (Bạn)") : ""}</strong>
          <small>${isEn ? cm.nameEn : cm.nameVi} • ${rk.icon} ${isEn ? rk.nameEn : rk.nameVi}</small>
        </div>
        <div class="lb-score"><strong>${r.elo}</strong><span>Elo</span></div>
      `;
      box.appendChild(div);
    });
  }

  function renderThemesList() {
    const box = document.getElementById("themesList");
    if (!box) return;
    const d = window.CaroState.data;
    const isEn = window.CaroI18n.getLang() === "en";
    box.innerHTML = "";
    window.CaroState.THEMES.forEach(t => {
      const owned = d.unlockedThemes.includes(t.id);
      const active = d.settings.activeTheme === t.id;
      const card = document.createElement("div");
      card.className = "theme-card";
      card.innerHTML = `
        <div class="theme-swatch" style="background:${t.grad}"></div>
        <div class="theme-meta">
          <h4>${isEn ? t.nameEn : t.nameVi}</h4>
          <p>${isEn ? t.descEn : t.descVi}</p>
        </div>
        <button class="theme-action-btn ${active ? "active" : ""}">
          ${active ? (isEn ? "Active" : "Đang dùng") : (owned ? (isEn ? "Use" : "Chọn") : `🔓 ${t.cost} 🪙`)}
        </button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        if (!owned) {
          if (d.coins < t.cost) { showToast(`Còn thiếu ${t.cost - d.coins} 🪙!`); return; }
          d.coins -= t.cost;
          d.unlockedThemes.push(t.id);
        }
        d.settings.activeTheme = t.id;
        window.CaroState.save();
        refreshAllUI();
      });
      box.appendChild(card);
    });
  }

  // Bind Navigation & Buttons
  document.querySelectorAll("[data-nav]").forEach(btn => {
    btn.addEventListener("click", () => {
      window.CaroAudio.ensureCtx();
      navigateTo(btn.dataset.nav);
    });
  });

  document.getElementById("btnMenuLocal").addEventListener("click", () => startMatch("local"));
  document.getElementById("btnBackFromGame").addEventListener("click", () => navigateTo("menu"));
  document.getElementById("btnQuickLang").addEventListener("click", () => {
    window.CaroI18n.toggleLang();
    showToast(window.CaroI18n.t("langSwitched"));
  });
  document.querySelectorAll(".lang-pill").forEach(b => b.addEventListener("click", () => {
    window.CaroI18n.setLang(b.dataset.lang);
    showToast(window.CaroI18n.t("langSwitched"));
  }));

  document.querySelectorAll("#aiDiffList .diff-opt").forEach(btn => {
    btn.addEventListener("click", () => {
      window.CaroState.data.settings.aiDifficulty = Number(btn.dataset.diff);
      window.CaroState.save();
      refreshAllUI();
    });
  });
  document.querySelectorAll("#sizePair .seg-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      window.CaroState.data.settings.boardSize = Number(btn.dataset.size);
      window.CaroState.save();
      refreshAllUI();
    });
  });
  document.querySelectorAll("#rulePair .seg-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      window.CaroState.data.settings.blockTwoEnds = btn.dataset.rule === "vn";
      window.CaroState.save();
      refreshAllUI();
    });
  });
  document.querySelectorAll("#sidePair .seg-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      humanSide = Number(btn.dataset.side);
      refreshAllUI();
    });
  });
  document.getElementById("btnStartAiMatch").addEventListener("click", () => {
    startMatch("ai", {
      difficulty: window.CaroState.data.settings.aiDifficulty,
      humanSide,
      blockTwoEnds: window.CaroState.data.settings.blockTwoEnds
    });
  });

  // Global Online Room Lobby (Create Open Room to Wait, OR Pick Any Empty Room to Battle!)
  const ARENA_ROOMS = [
    { code: "04", hostName: "Hoàng Nam",   hostCountry: "VN", hostElo: 1380, blockTwoEnds: true,  busy: false, diff: 2 },
    { code: "06", hostName: "Kenji Sato",  hostCountry: "JP", hostElo: 1540, blockTwoEnds: true,  busy: false, diff: 3 },
    { code: "08", hostName: "Min-ji Park", hostCountry: "KR", hostElo: 1470, blockTwoEnds: false, busy: false, diff: 2 },
    { code: "10", hostName: "Thảo Vy",     hostCountry: "VN", hostElo: 1290, blockTwoEnds: true,  busy: false, diff: 1 },
    { code: "12", hostName: "Alex Rivera", hostCountry: "US", hostElo: 1620, blockTwoEnds: true,  busy: true,  diff: 3 }
  ];

  function stopLobbyAutoRefresh() {
    if (lobbyRefreshTimer) { clearInterval(lobbyRefreshTimer); lobbyRefreshTimer = null; }
  }
  function startLobbyAutoRefresh() {
    stopLobbyAutoRefresh();
    lobbyRefreshTimer = setInterval(() => {
      if (currentScreen === "online" && !window.CaroOnline.isWaiting) {
        refreshOnlineRooms(true);
      }
    }, 7000);
  }

  function resetOnlineLobbyView() {
    const wb = document.getElementById("roomWaitingBox");
    const cb = document.getElementById("btnCreateOnlineRoom");
    const rc = document.getElementById("onlineRoomsCard");
    if (wb) wb.classList.add("hidden");
    if (cb) cb.classList.remove("hidden");
    if (rc) rc.classList.remove("hidden");
  }

  function syncOnlineProfile() {
    const n = document.getElementById("onlineMyName").value.trim();
    const c = document.getElementById("onlineMyCountry").value;
    if (n) window.CaroState.data.playerProfile.name = n.slice(0, 16);
    if (c) window.CaroState.data.playerProfile.country = c;
    window.CaroState.save();
  }

  function renderOnlineRoomsList(realRooms) {
    const box = document.getElementById("onlineRoomsList");
    if (!box) return;
    const isEn = window.CaroI18n.getLang() === "en";
    const usedCodes = new Set((realRooms || []).map(r => r.code));
    const combined = [...(realRooms || [])];
    for (const ar of ARENA_ROOMS) {
      if (!usedCodes.has(ar.code)) combined.push(ar);
    }

    box.innerHTML = "";
    combined.forEach(r => {
      const flag = window.CaroState.getCountryMeta(r.hostCountry).flag;
      const ruleTxt = r.blockTwoEnds ? (isEn ? "VN Rule" : "Luật VN") : (isEn ? "Intl" : "Quốc tế");
      const statusTxt = r.busy
        ? (isEn ? "🔴 Full 2/2" : "🔴 Đang đấu (2/2)")
        : (r.isReal ? (isEn ? "🟢 Open 1/2 • LIVE" : "🟢 Trống (1/2) • LIVE") : (isEn ? "🟢 Open 1/2" : "🟢 Trống (1/2)"));
      const btnTxt = r.busy ? (isEn ? "Full" : "Đầy") : (isEn ? "⚔️ Battle" : "⚔️ Vào Chiến");

      const row = document.createElement("div");
      row.className = "room-row" + (r.isReal ? " is-real" : "") + (r.busy ? " is-full" : "");
      row.innerHTML = `
        <div class="room-row-info">
          <div class="room-row-top">
            <span class="room-num-pill">#${r.code}</span>
            <span>${flag} ${r.hostName}</span>
          </div>
          <div class="room-row-sub">
            <span>${r.hostElo} Elo</span>
            <span>•</span>
            <span>${ruleTxt}</span>
            <span>•</span>
            <span class="${r.busy ? "room-status-full" : "room-status-open"}">${statusTxt}</span>
          </div>
        </div>
        <button class="room-join-btn" ${r.busy ? "disabled" : ""}>${btnTxt}</button>
      `;

      if (!r.busy) {
        row.querySelector("button").addEventListener("click", () => {
          syncOnlineProfile();
          if (r.isReal) {
            showToast(isEn ? `🚀 Joining Room #${r.code}...` : `🚀 Đang vào Phòng #${r.code}...`);
            window.CaroOnline.joinOpenRoom(r.slot, window.CaroState.data.playerProfile, window.CaroState.data.elo, onlineCallbacks);
          } else {
            showToast(isEn ? `⚡ Joined Room #${r.code} vs ${flag} ${r.hostName}!` : `⚡ Đã vào Phòng #${r.code} gặp ${flag} ${r.hostName}!`);
            startMatch("ai", {
              difficulty: r.diff,
              humanSide: 1,
              blockTwoEnds: r.blockTwoEnds,
              boardSize: window.CaroState.data.settings.boardSize || 24,
              arenaOpp: { name: r.hostName, country: r.hostCountry, elo: r.hostElo, code: r.code }
            });
          }
        });
      }
      box.appendChild(row);
    });
  }

  function refreshOnlineRooms(silent) {
    renderOnlineRoomsList(lastRealRooms);
    if (!silent) {
      const btn = document.getElementById("btnRefreshRooms");
      if (btn) btn.textContent = window.CaroI18n.getLang() === "en" ? "⏳ Scanning..." : "⏳ Đang quét...";
    }
    window.CaroOnline.scanOpenRooms((found) => {
      lastRealRooms = found || [];
      renderOnlineRoomsList(lastRealRooms);
      const btn = document.getElementById("btnRefreshRooms");
      if (btn) btn.textContent = window.CaroI18n.t("btnRefreshRooms");
    });
  }

  const onlineCallbacks = {
    onRoomWaiting: (info) => {
      const isEn = window.CaroI18n.getLang() === "en";
      document.getElementById("btnCreateOnlineRoom").classList.add("hidden");
      document.getElementById("onlineRoomsCard").classList.add("hidden");
      document.getElementById("roomWaitingBox").classList.remove("hidden");
      document.getElementById("roomCodeDisplay").textContent = isEn ? `Room #${info.code}` : `Phòng #${info.code}`;
      showToast(isEn ? `🌐 Room #${info.code} is open — Waiting for opponent!` : `🌐 Đã mở Phòng #${info.code} — Đang chờ đối thủ vào chiến!`);
    },
    onConnected: (info) => {
      stopLobbyAutoRefresh();
      resetOnlineLobbyView();
      const oppFlag = window.CaroState.getCountryMeta(info.opponent.country).flag;
      showToast(`⚡ Đã ghép trận với ${oppFlag} ${info.opponent.name}!`);
      startMatch("online", { blockTwoEnds: info.blockTwoEnds, boardSize: info.boardSize || 24 });
    },
    onRemoteMove: (x, y) => { commitMove(x, y, true); },
    onRemoteTaunt: (idx, lang, senderName) => { window.CaroVoice.playExact("taunt", idx, lang, senderName); },
    onRemoteRematch: () => {
      showToast("↻ Đối thủ yêu cầu đấu lại ván mới!");
      startMatch("online", { blockTwoEnds });
    },
    onDisconnected: () => { showToast("⚠️ Đối thủ đã rời phòng Online."); },
    onError: (msg) => {
      resetOnlineLobbyView();
      showToast("❌ " + msg);
    }
  };

  document.getElementById("btnCreateOnlineRoom").addEventListener("click", () => {
    syncOnlineProfile();
    showToast(window.CaroI18n.getLang() === "en" ? "⚡ Opening global room..." : "⚡ Đang mở phòng trên sảnh toàn cầu...");
    window.CaroOnline.createOpenRoom(
      window.CaroState.data.playerProfile,
      window.CaroState.data.elo,
      window.CaroState.data.settings.blockTwoEnds,
      window.CaroState.data.settings.boardSize || 24,
      onlineCallbacks
    );
  });
  document.getElementById("btnCancelOnlineRoom").addEventListener("click", () => {
    window.CaroOnline.cleanup();
    resetOnlineLobbyView();
    refreshOnlineRooms();
    showToast(window.CaroI18n.getLang() === "en" ? "Room closed." : "Đã hủy phòng chờ.");
  });
  document.getElementById("btnRefreshRooms").addEventListener("click", () => refreshOnlineRooms(false));
  document.getElementById("btnHeaderRefreshRooms").addEventListener("click", () => refreshOnlineRooms(false));

  // Result modal actions
  document.getElementById("btnResRematch").addEventListener("click", () => {
    if (mode === "puzzle" && activePuzzle) {
      startMatch("puzzle", { puzzle: activePuzzle });
    } else {
      document.getElementById("btnGameRestart").click();
    }
  });
  document.getElementById("btnResNextPuzzle").addEventListener("click", () => {
    startRandomPuzzle();
  });
  document.getElementById("btnResViewBoard").addEventListener("click", () => document.getElementById("resultModal").classList.add("hidden"));
  document.getElementById("btnResMenu").addEventListener("click", () => {
    navigateTo("menu");
    const d = window.CaroState.data;
    if (window.CaroRateModal) window.CaroRateModal.maybeAutoPrompt(d.wins, d.wins + d.losses + d.draws);
  });

  // Leaderboard Save Profile
  document.getElementById("btnSaveLbProfile").addEventListener("click", () => {
    const n = document.getElementById("lbPlayerName").value.trim();
    const c = document.getElementById("lbCountrySelect").value;
    window.CaroState.data.playerProfile = { name: n ? n.slice(0, 16) : "Kỳ Thủ", country: c || "VN" };
    window.CaroState.save();
    refreshAllUI();
    showToast("✅ Đã lưu tên & cờ quốc gia!");
  });

  // Settings Toggles
  const bindToggle = (id, key, extra) => {
    document.getElementById(id).addEventListener("change", (e) => {
      window.CaroState.data.settings[key] = e.target.checked;
      window.CaroState.save();
      if (extra) extra(e.target.checked);
      refreshAllUI();
    });
  };
  bindToggle("optBlockTwoEnds", "blockTwoEnds");
  bindToggle("optConfirmMove", "confirmMove");
  bindToggle("optVoiceTaunt", "voiceTaunt");
  bindToggle("optSfx", "sfx");
  bindToggle("optMusic", "music", (on) => window.CaroAudio.toggleMusic(on));
  bindToggle("optWeather", "weather", () => window.CaroWeather.notifyUI());
  document.getElementById("btnHudMusic").addEventListener("click", () => {
    const next = !window.CaroState.data.settings.music;
    window.CaroState.data.settings.music = next;
    window.CaroState.save();
    window.CaroAudio.toggleMusic(next);
    refreshAllUI();
  });
  document.getElementById("btnResetCaro").addEventListener("click", () => {
    window.CaroState.reset();
    refreshAllUI();
    showToast("Đã đặt lại toàn bộ dữ liệu.");
  });

  // Weather Location Picker
  const locModal = document.getElementById("locationModal");
  const openLoc = () => { locModal.classList.remove("hidden"); };
  document.getElementById("menuWeatherPill").addEventListener("click", openLoc);
  document.getElementById("btnOpenLocFromSettings").addEventListener("click", openLoc);
  document.getElementById("btnCloseLocModal").addEventListener("click", () => locModal.classList.add("hidden"));
  document.querySelectorAll(".loc-chip").forEach(chip => {
    chip.addEventListener("click", async () => {
      locModal.classList.add("hidden");
      showToast(`📍 Đang cập nhật thời tiết ${chip.dataset.name}...`);
      await window.CaroWeather.selectLocation(chip.dataset.lat, chip.dataset.lon, chip.dataset.name);
    });
  });
  document.getElementById("btnLocSearch").addEventListener("click", async () => {
    const q = document.getElementById("locSearchInput").value.trim();
    const resBox = document.getElementById("locSearchResults");
    if (q.length < 2) return;
    resBox.classList.remove("hidden");
    resBox.innerHTML = '<div class="small-note">Đang tìm...</div>';
    const items = await window.CaroWeather.searchLocations(q);
    resBox.innerHTML = "";
    items.forEach(it => {
      const b = document.createElement("button");
      b.className = "loc-res-item";
      b.textContent = `📍 ${it.name}${it.country ? " (" + it.country + ")" : ""}`;
      b.addEventListener("click", async () => {
        locModal.classList.add("hidden");
        await window.CaroWeather.selectLocation(it.lat, it.lon, it.name);
      });
      resBox.appendChild(b);
    });
  });

  // PC Test Panel Controls
  document.getElementById("btnToggleDevPanel").addEventListener("click", () => {
    const hidden = document.getElementById("devInspector").classList.toggle("hidden");
    document.getElementById("btnToggleDevPanel").textContent = hidden ? "🛠️ Hiện bảng Test PC" : "🛠️ Ẩn bảng Test PC";
  });
  document.getElementById("devQuickImpossible").addEventListener("click", () => startMatch("ai", { difficulty: 3, humanSide: 1 }));
  document.getElementById("devTestWinFw").addEventListener("click", () => window.CaroFireworks.launch("🎆 LÊN HẠNG THẦN CỜ! 🎆", "+320 Elo • +250 🪙", false));
  document.getElementById("devTestTop1Fw").addEventListener("click", () => { window.CaroFireworks.launch("👑 KỶ LỤC #1 THẾ GIỚI! 🎆", "Vô địch Bảng Xếp Hạng Toàn Cầu!", true); window.CaroVoice.speak("win"); });
  document.getElementById("devVoiceThreat").addEventListener("click", () => window.CaroVoice.speak("threat", true));
  document.getElementById("devVoiceBlock").addEventListener("click", () => window.CaroVoice.speak("block", true));
  document.getElementById("devVoiceTaunt").addEventListener("click", () => window.CaroVoice.speak("taunt", true));
  document.getElementById("devVoiceLose").addEventListener("click", () => window.CaroVoice.speak("lose", true));
  const bBlunder = document.getElementById("devVoiceBlunder");
  if (bBlunder) bBlunder.addEventListener("click", () => window.CaroVoice.speak("blunder", true));
  const bQLose = document.getElementById("devVoiceQuickLose");
  if (bQLose) bQLose.addEventListener("click", () => window.CaroVoice.speak("quick_lose", true));
  document.querySelectorAll("[data-wpreview]").forEach(b => b.addEventListener("click", () => window.CaroWeather.setPreview(Number(b.dataset.wpreview))));

  // Automated Grandmaster AI Tactical Benchmark Test!
  document.getElementById("btnRunCaroQa").addEventListener("click", async () => {
    const log = [];
    const ok = (c, m) => log.push(`${c ? "[PASS]" : "[FAIL]"} ${m}`);
    document.getElementById("qaLog").textContent = "Đang kiểm tra trí tuệ AI Thần Cờ (VCF + Alpha-Beta)...";

    // Test 1: VN Block-2-Ends Rule vs International Rule on 24x24 board
    const tn = 24;
    const bRule = new Uint8Array(tn * tn);
    bRule[12 * tn + 8] = 2; // Blocked left by O
    for (let x = 9; x <= 13; x++) bRule[12 * tn + x] = 1; // 5 X's
    bRule[12 * tn + 14] = 2; // Blocked right by O
    ok(window.CaroRules.checkWinAt(bRule, 11, 12, true, tn) === null, "VN Rule (24x24): 5 quân bị chặn 2 đầu CHƯA thắng");
    ok(window.CaroRules.checkWinAt(bRule, 11, 12, false, tn) !== null, "Intl Rule (24x24): 5 quân thắng ngay");

    // Test 2: AI Cực Khó MUST block player's open 4 immediately on 24x24
    const bBlk = new Uint8Array(tn * tn);
    bBlk[12 * tn + 10] = 1; bBlk[12 * tn + 11] = 1; bBlk[12 * tn + 12] = 1; bBlk[12 * tn + 13] = 1;
    bBlk[11 * tn + 10] = 2; bBlk[11 * tn + 11] = 2;
    const mBlk = await askAI(bBlk, tn, 2, 3, true);
    ok((mBlk.x === 9 || mBlk.x === 14) && mBlk.y === 12, `AI Cực Khó (24x24) chặn nước 4 tức thì (${mBlk.x},${mBlk.y})`);

    // Test 3: AI Cực Khó MUST spot forced 4-4 double-four winning fork on 24x24!
    const bFork = new Uint8Array(tn * tn);
    bFork[12*tn+10]=2; bFork[12*tn+11]=2; bFork[12*tn+13]=2;
    bFork[10*tn+12]=2; bFork[11*tn+12]=2; bFork[13*tn+12]=2;
    bFork[9*tn+9]=1; bFork[9*tn+10]=1; bFork[9*tn+11]=1;
    const mFork = await askAI(bFork, tn, 2, 3, false);
    ok(mFork.x === 12 && mFork.y === 12, `AI Cực Khó (24x24) đánh trúng giao điểm 4-4 chiếu bí (${mFork.x},${mFork.y}, ${mFork.reason})`);

    // Test 4: AI Cực Khó blocks player's open 3 before it becomes open 4!
    const bO3 = new Uint8Array(tn * tn);
    bO3[12*tn+11]=1; bO3[12*tn+12]=1; bO3[12*tn+13]=1;
    bO3[11*tn+11]=2; bO3[13*tn+13]=2;
    const mO3 = await askAI(bO3, tn, 2, 3, false);
    ok((mO3.x === 10 || mO3.x === 14) && mO3.y === 12, `AI Cực Khó (24x24) chặn 3 thoáng chính xác (${mO3.x},${mO3.y})`);

    // Test 5: Auto-expand board when playing near edge (24x24 -> 30x30)
    const savedN = N, savedBoard = board, savedMode = mode;
    mode = "ai"; N = 24; board = new Uint8Array(24 * 24); board[12 * 24 + 12] = 1;
    const didExpand = expandBoardIfNearEdge(1, 12);
    ok(didExpand && N === 30 && board[15 * 30 + 15] === 1, "Tự mở rộng bàn cờ khi đánh sát mép (24x24 -> 30x30 giữ nguyên quân)");
    mode = savedMode; N = savedN; board = savedBoard;
    if (currentScreen === "gameplay") resizeBoardCanvas(false);

    // Test 6: Broken Open-3 Defense (_XX_X_) — AI v2.0 MUST block!
    const bBrk3 = new Uint8Array(tn * tn);
    bBrk3[12*tn+10]=1; bBrk3[12*tn+11]=1; bBrk3[12*tn+13]=1;
    bBrk3[15*tn+15]=2; bBrk3[15*tn+16]=2;
    const mBrk3 = await askAI(bBrk3, tn, 2, 3, true);
    ok((mBrk3.x === 12 || mBrk3.x === 9 || mBrk3.x === 14) && mBrk3.y === 12, `AI v2.0 chặn 3 thoáng đứt quãng _XX_X_ (${mBrk3.x},${mBrk3.y}, ${mBrk3.reason})`);

    // Test 7: Hidden 3-3 Double-Three Sniper — AI v2.0 snipes golden intersection BEFORE player plays it!
    const bD3 = new Uint8Array(tn * tn);
    bD3[12*tn+10]=1; bD3[12*tn+11]=1; // Horizontal live-2 aiming at (12,12)
    bD3[10*tn+12]=1; bD3[11*tn+12]=1; // Vertical live-2 aiming at (12,12)
    bD3[16*tn+16]=2; bD3[16*tn+17]=2;
    const mD3 = await askAI(bD3, tn, 2, 3, true);
    ok(mD3.x === 12 && mD3.y === 12, `AI v2.0 Sniper bóp chết bẫy 3-3 ẩn tại giao điểm (${mD3.x},${mD3.y}, ${mD3.reason})`);

    // Test 8: Multi-Step Forced VCF Checkmate (ignores opponent's Open-3 and mates in 2 forcing moves!)
    const bVcf = new Uint8Array(tn * tn);
    // Clean non-diagonal 2-move forced VCF for AI (O=2):
    // Vert x=10: X(10,9), O(10,10..12) | Horiz y=13: O(12,13), O(13,13), X(14,13) | Vert x=11: X(11,12), O(11,14..16), X(11,18)
    bVcf[9*tn+10]=1; bVcf[10*tn+10]=2; bVcf[11*tn+10]=2; bVcf[12*tn+10]=2;
    bVcf[13*tn+12]=2; bVcf[13*tn+13]=2; bVcf[13*tn+14]=1;
    bVcf[12*tn+11]=1; bVcf[14*tn+11]=2; bVcf[15*tn+11]=2; bVcf[16*tn+11]=2; bVcf[18*tn+11]=1;
    // Distractor: Player X has an Open-3 far away at (5,5)-(7,5)
    bVcf[5*tn+5]=1; bVcf[5*tn+6]=1; bVcf[5*tn+7]=1;
    const mVcf = await askAI(bVcf, tn, 2, 3, false);
    ok(((mVcf.x === 10 && mVcf.y === 13) || (mVcf.x === 11 && mVcf.y === 13)) && mVcf.reason === "vcf_checkmate",
       `AI v3.0 chiếu bí VCF liên hoàn 2 bước (${mVcf.x},${mVcf.y}, ${mVcf.reason})`);

    // Test 10: Asymmetric Open-3 -> 4-3 Trap Defense!
    // Human X has Open-3 (10,12)-(12,12) PLUS vertical Live-2 (13,10),(13,11) aiming at (13,12).
    // Blocking left end (9,12) LOSES IMMEDIATELY to X(13,12) 4-3 fork! AI v3.0 MUST block right end (13,12)!
    const bTrap = new Uint8Array(tn * tn);
    bTrap[12*tn+10]=1; bTrap[12*tn+11]=1; bTrap[12*tn+12]=1; // Open-3
    bTrap[10*tn+13]=1; bTrap[11*tn+13]=1; // Hidden vertical Live-2 aiming at (13,12)
    bTrap[15*tn+15]=2; bTrap[15*tn+16]=2;
    const mTrap = await askAI(bTrap, tn, 2, 3, true);
    ok(mTrap.x === 13 && mTrap.y === 12,
       `AI v3.0 bắt bài bẫy 3 thoáng -> 4-3, chặn ĐÚNG đầu nguy hiểm (${mTrap.x},${mTrap.y}, ${mTrap.reason})`);

    // Test 11: Proactive 2-Step VCT Trap Defender (Human has Cross-2 setup threatening Open-3 -> 3-3 next turn!)
    const bVctDef = new Uint8Array(tn * tn);
    // Human X has (10,12),(11,12) AND (13,10),(13,11) AND (12,14),(12,15): if X plays (12,12) it creates Open-3 + aims at (13,12) 4-3!
    bVctDef[12*tn+10]=1; bVctDef[12*tn+11]=1;
    bVctDef[10*tn+13]=1; bVctDef[11*tn+13]=1;
    bVctDef[14*tn+12]=1; bVctDef[15*tn+12]=1;
    bVctDef[8*tn+8]=2; bVctDef[8*tn+9]=2;
    const mVctDef = await askAI(bVctDef, tn, 2, 3, false);
    ok((mVctDef.x === 12 && mVctDef.y === 12) || (mVctDef.x === 13 && mVctDef.y === 12) || (mVctDef.x === 12 && mVctDef.y === 13),
       `AI v3.0 phá bẫy VCT 2 bước từ trong trứng (${mVctDef.x},${mVctDef.y}, ${mVctDef.reason})`);

    // Test 12: Anti-"Lối Mòn" Dynamic Opening Variety (no rigid single script!)
    const bOpen = new Uint8Array(tn * tn);
    bOpen[12*tn+12] = 1;
    const seenOpenings = new Set();
    let allAdjacent = true;
    for (let k = 0; k < 10; k++) {
      const mo = await askAI(bOpen, tn, 2, 3, true);
      if (Math.abs(mo.x - 12) > 1 || Math.abs(mo.y - 12) > 1 || (mo.x === 12 && mo.y === 12)) allAdjacent = false;
      seenOpenings.add(`${mo.x},${mo.y}`);
    }
    ok(allAdjacent && seenOpenings.size >= 2, `AI v4.0 chống lối mòn: đa dạng ${seenOpenings.size} biến khai cuộc Hoa Nguyệt`);

    // Test 13: LIVE 4-GAME TOURNAMENT — Aggressive Attacker (X going FIRST with 4 classic VN human openings) vs Thần Cờ v4.0 (O going SECOND!)
    const openingSeeds = [
      { name: "Kiếm Tâm",    moves: [[12,12], [11,11]] },
      { name: "Nhảy Mã",     moves: [[12,12], [10,11]] },
      { name: "Chéo Song",   moves: [[12,12], [11,13]] },
      { name: "Cách Ô",      moves: [[12,12], [10,12]] }
    ];
    let v4Wins = 0, v4Draws = 0, v4Losses = 0, totalMs = 0, v4Moves = 0;
    const lossLogs = [];
    for (const seed of openingSeeds) {
      const gb = new Uint8Array(tn * tn);
      let turn = 1, winner = 0, hist = [];
      // Opening X move 1 -> O v4 reply -> X move 2 (if empty)
      gb[seed.moves[0][1] * tn + seed.moves[0][0]] = 1;
      hist.push(`X(${seed.moves[0][0]},${seed.moves[0][1]})`);
      const r1 = await askAI(gb, tn, 2, 3, true);
      gb[r1.y * tn + r1.x] = 2;
      hist.push(`O(${r1.x},${r1.y})`);
      if (gb[seed.moves[1][1] * tn + seed.moves[1][0]] === 0) {
        gb[seed.moves[1][1] * tn + seed.moves[1][0]] = 1;
        hist.push(`X(${seed.moves[1][0]},${seed.moves[1][1]})`);
        turn = 2;
      } else {
        turn = 1;
      }
      for (let ply = 0; ply < 64; ply++) {
        const t0 = performance.now();
        // X uses Level 2 (Expert VCF+AB4 attacker), O uses Level 3 (Thần Cờ v4.0)
        const mv = await askAI(gb, tn, turn, turn === 2 ? 3 : 2, true);
        if (turn === 2) { totalMs += (performance.now() - t0); v4Moves++; }
        if (!mv || gb[mv.y * tn + mv.x] !== 0) break;
        gb[mv.y * tn + mv.x] = turn;
        hist.push(`${turn === 1 ? "X" : "O"}(${mv.x},${mv.y}:${mv.reason})`);
        const wr = window.CaroRules.checkWinAt(gb, mv.x, mv.y, true, tn);
        if (wr) { winner = wr.winner; break; }
        turn = turn === 1 ? 2 : 1;
      }
      if (winner === 2) v4Wins++;
      else if (winner === 0) v4Draws++;
      else { v4Losses++; lossLogs.push(`${seed.name}: ${hist.slice(-8).join(" -> ")}`); }
    }
    const avgMs = v4Moves > 0 ? Math.round(totalMs / v4Moves) : 0;
    ok(v4Losses === 0, `Giải Đấu 4 Trận (AI v4.0 đi SAU cầm O vs Cao Thủ đi trước): ${v4Wins}W-${v4Draws}D-${v4Losses}L (${avgMs}ms/nước)${lossLogs.length ? " | " + lossLogs.join("; ") : ""}`);

    document.getElementById("qaLog").textContent = log.join("\n");
  });

  // 60 FPS Render Loop (Weather + Fireworks + Turn Timer)
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    window.CaroWeather.render(dt);
    window.CaroFireworks.render(dt);

    if (currentScreen === "gameplay" && !gameOver && !aiThinking) {
      const timed = (mode === "ai" && aiDifficulty === 3) || mode === "online";
      if (timed) {
        const isMyTurn = (mode === "ai" && currentTurn === humanSide) || (mode === "online" && currentTurn === window.CaroOnline.mySide);
        if (isMyTurn) {
          turnTimeLeft -= dt;
          const tEl = document.getElementById("lblTurnTimer");
          if (tEl) {
            tEl.textContent = `${Math.max(0, Math.ceil(turnTimeLeft))}s`;
            tEl.classList.toggle("urgent", turnTimeLeft <= 5.5);
          }
          if (turnTimeLeft <= 0) {
            gameOver = true;
            showToast("⏰ Hết 20 giây! Bạn bị xử thua thời gian!");
            handleMatchEnd(currentTurn === 1 ? 2 : 1);
          }
        }
      }
    }
    requestAnimationFrame(loop);
  }

  window.CaroWeather.init(document.getElementById("weatherCanvas"));
  window.CaroFireworks.init(document.getElementById("fireworksCanvas"));
  if (window.CaroRateModal) {
    window.CaroRateModal.init(showToast);
    const bSetRate = document.getElementById("btnOpenRateFromSettings");
    if (bSetRate) bSetRate.addEventListener("click", () => window.CaroRateModal.open());
    const bDevRate = document.getElementById("devTestRateModal");
    if (bDevRate) bDevRate.addEventListener("click", () => window.CaroRateModal.open());
  }
  refreshAllUI();
  window.addEventListener("resize", () => {
    window.CaroWeather.resize();
    window.CaroFireworks.resize();
    if (currentScreen === "gameplay") resizeBoardCanvas();
  });
  requestAnimationFrame(loop);
})();
