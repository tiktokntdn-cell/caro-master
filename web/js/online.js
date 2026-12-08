// Global Cross-Country Online Lobby & 2-Player P2P Multiplayer (WebRTC via PeerJS — 0đ server!)
// Clean ZingPlay-style Global Lobby:
// 1. ⚡ Create Open Room -> claims a public slot (#01..#12) & enters "Waiting for Opponent" state (NO codes, NO links!)
// 2. 🏟️ Live Open Rooms List -> scans all public slots in parallel; tap any open room -> battle immediately!
// 3. Real-time Move Sync + Voiced Taunts + Rematch!
window.CaroOnline = (function () {
  const LOBBY_PREFIX = "caromaster-lobby-room-";
  const MAX_SLOTS = 12;

  let peer = null;
  let conn = null;
  let scannerPeer = null;
  let activeSlot = 0;
  let roomCode = "";
  let mySide = 1; // Host = 1 (X), Guest = 2 (O)
  let opponent = { name: "Global Player", country: "US", elo: 1200 };
  let callbacks = {};
  let waitingAsHost = false;

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function stopScanner() {
    try { if (scannerPeer) scannerPeer.destroy(); } catch (e) {}
    scannerPeer = null;
  }

  function cleanup() {
    waitingAsHost = false;
    activeSlot = 0;
    stopScanner();
    try { if (conn) conn.close(); } catch (e) {}
    try { if (peer) peer.destroy(); } catch (e) {}
    conn = null;
    peer = null;
    roomCode = "";
  }

  function bindGameChannel(c, myProfile, blockTwoEnds, boardSize) {
    conn = c;
    c.on("data", (msg) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "move") {
        if (callbacks.onRemoteMove) callbacks.onRemoteMove(msg.x, msg.y);
      } else if (msg.type === "taunt") {
        if (callbacks.onRemoteTaunt) callbacks.onRemoteTaunt(msg.idx, msg.lang, opponent.name);
      } else if (msg.type === "rematch") {
        if (callbacks.onRemoteRematch) callbacks.onRemoteRematch();
      }
    });
    c.on("close", () => {
      if (callbacks.onDisconnected) callbacks.onDisconnected();
    });
    c.on("error", (err) => {
      if (callbacks.onError) callbacks.onError(String(err));
    });
  }

  // ⚡ Create a public open room in the global lobby (#01..#12) & wait for any opponent to join!
  function createOpenRoom(myProfile, myElo, blockTwoEnds, boardSize, cb) {
    cleanup();
    callbacks = cb || {};
    if (typeof window.Peer === "undefined") {
      if (callbacks.onError) callbacks.onError("Cần có kết nối Internet để tạo phòng Online.");
      return;
    }
    waitingAsHost = true;
    mySide = 1;
    let trySlot = 1;

    function claimNextSlot() {
      if (!waitingAsHost) return;
      if (trySlot > MAX_SLOTS) {
        waitingAsHost = false;
        if (callbacks.onError) callbacks.onError("Sảnh hiện đang đông (12/12 phòng). Hãy chọn 1 phòng trống bên dưới để vào chiến!");
        return;
      }
      const slot = trySlot;
      const slotId = LOBBY_PREFIX + pad2(slot);
      const p = new window.Peer(slotId);
      let settled = false;

      p.on("open", () => {
        if (!waitingAsHost) { try { p.destroy(); } catch (e) {} return; }
        settled = true;
        peer = p;
        activeSlot = slot;
        roomCode = pad2(slot);
        if (callbacks.onRoomWaiting) {
          callbacks.onRoomWaiting({
            slot,
            code: roomCode,
            hostName: myProfile.name || "Kỳ Thủ",
            hostCountry: myProfile.country || "VN",
            hostElo: myElo || 1200,
            blockTwoEnds: !!blockTwoEnds,
            boardSize: boardSize || 24
          });
        }
      });

      p.on("connection", (incoming) => {
        incoming.on("data", (msg) => {
          if (!msg || typeof msg !== "object") return;
          // 1. Lobby scanner probing room metadata
          if (msg.type === "probe") {
            try {
              incoming.send({
                type: "room_info",
                slot,
                code: pad2(slot),
                hostName: myProfile.name || "Kỳ Thủ",
                hostCountry: myProfile.country || "VN",
                hostElo: myElo || 1200,
                blockTwoEnds: !!blockTwoEnds,
                boardSize: boardSize || 24,
                busy: !!(conn && conn.open)
              });
              setTimeout(() => { try { incoming.close(); } catch (e) {} }, 250);
            } catch (e) {}
            return;
          }
          // 2. Real player tapping "Vào Chiến" on this room!
          if (msg.type === "join") {
            if (conn && conn.open) {
              try {
                incoming.send({ type: "full" });
                setTimeout(() => { try { incoming.close(); } catch (e) {} }, 250);
              } catch (e) {}
              return;
            }
            waitingAsHost = false;
            opponent = {
              name: msg.name || "Global Player",
              country: msg.country || "US",
              elo: msg.elo || 1200
            };
            bindGameChannel(incoming, myProfile, blockTwoEnds, boardSize);
            try {
              incoming.send({
                type: "start",
                hostName: myProfile.name || "Kỳ Thủ",
                hostCountry: myProfile.country || "VN",
                hostElo: myElo || 1200,
                blockTwoEnds: !!blockTwoEnds,
                boardSize: boardSize || 24,
                code: pad2(slot)
              });
            } catch (e) {}
            if (callbacks.onConnected) {
              callbacks.onConnected({
                mySide: 1,
                opponent,
                blockTwoEnds: !!blockTwoEnds,
                boardSize: boardSize || 24,
                roomCode: pad2(slot)
              });
            }
          }
        });
      });

      p.on("error", (err) => {
        if (settled || !waitingAsHost) return;
        const errType = err && err.type ? err.type : "";
        if (errType === "unavailable-id") {
          settled = true;
          try { p.destroy(); } catch (e) {}
          trySlot++;
          claimNextSlot();
        } else {
          settled = true;
          waitingAsHost = false;
          try { p.destroy(); } catch (e) {}
          if (callbacks.onError) callbacks.onError(err.message || "Không thể kết nối sảnh Online.");
        }
      });
    }

    claimNextSlot();
  }

  // 🏟️ Scan all public global lobby slots (#01..#12) to discover REAL waiting players worldwide!
  function scanOpenRooms(onResult) {
    stopScanner();
    if (typeof window.Peer === "undefined") {
      if (onResult) onResult([]);
      return;
    }
    const found = [];
    const seen = new Set();
    let finished = false;
    const sp = new window.Peer();
    scannerPeer = sp;

    function done() {
      if (finished) return;
      finished = true;
      stopScanner();
      found.sort((a, b) => (a.busy === b.busy ? a.slot - b.slot : (a.busy ? 1 : -1)));
      if (onResult) onResult(found);
    }

    const masterTimer = setTimeout(done, 2300);

    sp.on("open", () => {
      for (let s = 1; s <= MAX_SLOTS; s++) {
        if (s === activeSlot) continue;
        try {
          const c = sp.connect(LOBBY_PREFIX + pad2(s), { reliable: true });
          c.on("open", () => {
            try { c.send({ type: "probe" }); } catch (e) {}
          });
          c.on("data", (msg) => {
            if (msg && msg.type === "room_info" && !seen.has(msg.slot)) {
              seen.add(msg.slot);
              found.push({
                slot: msg.slot,
                code: msg.code || pad2(msg.slot),
                hostName: msg.hostName || "Global Player",
                hostCountry: msg.hostCountry || "US",
                hostElo: msg.hostElo || 1200,
                blockTwoEnds: !!msg.blockTwoEnds,
                boardSize: msg.boardSize || 24,
                busy: !!msg.busy,
                isReal: true
              });
              try { c.close(); } catch (e) {}
            }
          });
          c.on("error", () => {});
        } catch (e) {}
      }
    });

    sp.on("error", () => {});
  }

  // ⚔️ Tap any real open room -> join & start battling immediately!
  function joinOpenRoom(slotNum, myProfile, myElo, cb) {
    cleanup();
    callbacks = cb || {};
    if (typeof window.Peer === "undefined") {
      if (callbacks.onError) callbacks.onError("Cần có kết nối Internet để vào phòng Online.");
      return;
    }
    mySide = 2;
    roomCode = pad2(slotNum);
    const targetId = LOBBY_PREFIX + roomCode;
    peer = new window.Peer();
    let started = false;

    const timeout = setTimeout(() => {
      if (!started) {
        cleanup();
        if (callbacks.onError) callbacks.onError("Phòng này không còn trống. Hãy chọn phòng khác!");
      }
    }, 5500);

    peer.on("open", () => {
      const c = peer.connect(targetId, { reliable: true });
      c.on("open", () => {
        c.send({
          type: "join",
          name: myProfile.name || "Kỳ Thủ",
          country: myProfile.country || "VN",
          elo: myElo || 1200
        });
      });
      c.on("data", (msg) => {
        if (!msg || typeof msg !== "object") return;
        if (msg.type === "full") {
          clearTimeout(timeout);
          cleanup();
          if (callbacks.onError) callbacks.onError("Phòng này vừa có người vào! Chọn phòng trống khác nhé!");
          return;
        }
        if (msg.type === "start" && !started) {
          started = true;
          clearTimeout(timeout);
          opponent = {
            name: msg.hostName || "Host",
            country: msg.hostCountry || "VN",
            elo: msg.hostElo || 1200
          };
          bindGameChannel(c, myProfile, !!msg.blockTwoEnds, msg.boardSize || 24);
          if (callbacks.onConnected) {
            callbacks.onConnected({
              mySide: 2,
              opponent,
              blockTwoEnds: !!msg.blockTwoEnds,
              boardSize: msg.boardSize || 24,
              roomCode
            });
          }
        }
      });
      c.on("error", () => {
        if (!started) {
          clearTimeout(timeout);
          cleanup();
          if (callbacks.onError) callbacks.onError("Không thể vào phòng này. Hãy bấm Làm mới chọn phòng khác!");
        }
      });
    });

    peer.on("error", () => {
      if (!started) {
        clearTimeout(timeout);
        cleanup();
        if (callbacks.onError) callbacks.onError("Lỗi kết nối phòng Online.");
      }
    });
  }

  function sendMove(x, y) {
    if (conn && conn.open) conn.send({ type: "move", x, y });
  }
  function sendTaunt(idx, lang) {
    if (conn && conn.open) conn.send({ type: "taunt", idx, lang });
  }
  function sendRematch() {
    if (conn && conn.open) conn.send({ type: "rematch" });
  }
  function isConnected() {
    return !!(conn && conn.open);
  }

  return {
    createOpenRoom, scanOpenRooms, joinOpenRoom,
    sendMove, sendTaunt, sendRematch, cleanup, stopScanner, isConnected,
    get mySide() { return mySide; },
    get opponent() { return opponent; },
    get roomCode() { return roomCode; },
    get isWaiting() { return waitingAsHost; }
  };
})();
