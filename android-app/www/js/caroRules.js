// Shared Dynamic-Size Caro / Gomoku Rule Engine (Supports 20x20, 24x24 default, 30x30!)
window.CaroRules = (function () {
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

  function idx(x, y, N) { return y * N + x; }
  function inBounds(x, y, N) { return x >= 0 && x < N && y >= 0 && y < N; }

  function checkWinAt(board, x, y, blockTwoEnds, N) {
    const p = board[idx(x, y, N)];
    if (!p) return null;
    const opp = p === 1 ? 2 : 1;

    for (const [dx, dy] of DIRS) {
      const line = [{ x, y }];
      let nx = x + dx, ny = y + dy;
      while (inBounds(nx, ny, N) && board[idx(nx, ny, N)] === p) {
        line.push({ x: nx, y: ny });
        nx += dx; ny += dy;
      }
      const end1Opp = inBounds(nx, ny, N) && board[idx(nx, ny, N)] === opp;

      let px = x - dx, py = y - dy;
      while (inBounds(px, py, N) && board[idx(px, py, N)] === p) {
        line.unshift({ x: px, y: py });
        px -= dx; py -= dy;
      }
      const end2Opp = inBounds(px, py, N) && board[idx(px, py, N)] === opp;

      if (line.length >= 5) {
        if (!blockTwoEnds || line.length >= 6 || !(end1Opp && end2Opp)) {
          return { winner: p, line };
        }
      }
    }
    return null;
  }

  function isBoardFull(board, N) {
    for (let i = 0; i < N * N; i++) {
      if (board[i] === 0) return false;
    }
    return true;
  }

  function analyzeMoveEvent(board, x, y, player, N) {
    const opp = player === 1 ? 2 : 1;
    let myOpenThrees = 0, myFours = 0, blockedOppRun = 0;

    for (const [dx, dy] of DIRS) {
      let cnt = 1, open = 0;
      let nx = x + dx, ny = y + dy;
      while (inBounds(nx, ny, N) && board[idx(nx, ny, N)] === player) { cnt++; nx += dx; ny += dy; }
      if (inBounds(nx, ny, N) && board[idx(nx, ny, N)] === 0) open++;

      let px = x - dx, py = y - dy;
      while (inBounds(px, py, N) && board[idx(px, py, N)] === player) { cnt++; px -= dx; py -= dy; }
      if (inBounds(px, py, N) && board[idx(px, py, N)] === 0) open++;

      if (cnt === 4 && open >= 1) myFours++;
      if (cnt === 3 && open === 2) myOpenThrees++;

      let o1 = 0, o2 = 0;
      nx = x + dx; ny = y + dy;
      while (inBounds(nx, ny, N) && board[idx(nx, ny, N)] === opp) { o1++; nx += dx; ny += dy; }
      px = x - dx; py = y - dy;
      while (inBounds(px, py, N) && board[idx(px, py, N)] === opp) { o2++; px -= dx; py -= dy; }
      if (o1 + o2 > blockedOppRun) blockedOppRun = o1 + o2;
    }

    if ((myFours >= 1 && myOpenThrees >= 1) || myOpenThrees >= 2 || myFours >= 2) return "double_threat";
    if (myFours >= 1) return "four";
    if (blockedOppRun >= 3) return "clutch_block";
    if (myOpenThrees >= 1) return "open_three";
    return "normal";
  }

  return { DIRS, idx, inBounds, checkWinAt, isBoardFull, analyzeMoveEvent };
})();
