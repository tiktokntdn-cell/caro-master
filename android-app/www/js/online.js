// Global Cross-Country Online 2-Player Multiplayer (WebRTC P2P via PeerJS — 0đ server cost!)
// Supports:
// 1. 🌍 Global Quick Match (1-tap auto-matchmaking with ANY online player worldwide, regardless of country!)
// 2. ⚡ Instant 4-digit Private Room Code + 1-tap Share Invite Link (?join=XXXX)
// 3. Live Board Auto-Expansion Sync + Live Voiced Taunts + Rematch!
window.CaroOnline = (function () {
  const ROOM_PREFIX = "caromaster-room-";
  const LOBBY_SLOTS = [
    "caromaster-global-match-slot-1",
    "caromaster-global-match-slot-2",
    "caromaster-global-match-slot-3"
  ];

  let peer = null;
  let conn = null;
  let roomCode = "";
  let mySide = 1; // Host = 1 (X), Guest = 2 (O)
  let opponent = { name: "Global Player", country: "US" };
  let callbacks = {};
  let searchingQuick = false;

  function randomCode4() {
    return String(1000 + Math.floor(Math.random() * 9000));
  }

  function cleanup() {
    searchingQuick = false;
    try { if (conn) conn.close(); } catch (e) {}
    try { if (peer) peer.destroy(); } catch (e) {}
    conn = null;
    peer = null;
    roomCode = "";
  }

  function bindConn(c, myProfile, blockTwoEnds, boardSize) {
    conn = c;
    c.on("open", () => {
      searchingQuick = false;
      c.send({
        type: "hello",
        name: myProfile.name || "Player",
        country: myProfile.country || "VN",
        blockTwoEnds: !!blockTwoEnds,
        boardSize: boardSize || 24
      });
    });
    c.on("data", (msg) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "hello") {
        opponent = { name: msg.name || "Opponent", country: msg.country || "US" };
        // Host rule & boardSize take precedence; if we are guest use host's settings
        if (callbacks.onConnected) {
          callbacks.onConnected({
            mySide,
            opponent,
            blockTwoEnds: mySide === 2 ? !!msg.blockTwoEnds : !!blockTwoEnds,
            boardSize: mySide === 2 ? (msg.boardSize || 24) : (boardSize || 24),
            roomCode: roomCode || "GLOBAL"
          });
        }
      } else if (msg.type === "move") {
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

  // 🌍 1-Tap Global Quick Match:
  // Tries to claim global lobby slot 1..3 as host; if slot is ALREADY occupied by another waiting player worldwide,
  // immediately connects to them and starts the cross-country match in < 1 second!
  function quickMatchGlobal(myProfile, blockTwoEnds, boardSize, cb) {
    cleanup();
    callbacks = cb || {};
    if (typeof window.Peer === "undefined") {
      if (callbacks.onError) callbacks.onError("Cần có kết nối Internet để ghép trận Online.");
      return;
    }
    searchingQuick = true;
    roomCode = "GLOBAL";
    if (callbacks.onStatus) callbacks.onStatus("🌍 Đang tìm đối thủ Online trên toàn cầu...");

    let slotIdx = 0;

    function tryClaimOrJoin() {
      if (!searchingQuick) return;
      const slotId = LOBBY_SLOTS[slotIdx % LOBBY_SLOTS.length];
      const hostPeer = new window.Peer(slotId);
      let settled = false;

      hostPeer.on("open", () => {
        if (!searchingQuick) { hostPeer.destroy(); return; }
        // No one was waiting in this slot -> we wait here as Host (X) for the very next global player!
        settled = true;
        peer = hostPeer;
        mySide = 1;
        if (callbacks.onStatus) callbacks.onStatus("🌍 Đang mở sảnh toàn cầu — Chờ người chơi bất kỳ quốc gia nào vào ghép...");
      });

      hostPeer.on("connection", (incoming) => {
        // Matched with an incoming global player!
        bindConn(incoming, myProfile, blockTwoEnds, boardSize);
      });

      hostPeer.on("error", (err) => {
        if (settled || !searchingQuick) return;
        const errType = err && err.type ? err.type : "";
        if (errType === "unavailable-id") {
          // Someone worldwide is ALREADY waiting in this slot -> connect as Guest (O) immediately!
          settled = true;
          try { hostPeer.destroy(); } catch (e) {}
          mySide = 2;
          if (callbacks.onStatus) callbacks.onStatus("⚡ Đã tìm thấy đối thủ toàn cầu! Đang kết nối...");
          peer = new window.Peer();
          peer.on("open", () => {
            const c = peer.connect(slotId, { reliable: true });
            bindConn(c, myProfile, blockTwoEnds, boardSize);
            // If that host already left/timed out within 5s, retry next slot!
            setTimeout(() => {
              if (searchingQuick && (!conn || !conn.open)) {
                try { peer.destroy(); } catch (e) {}
                slotIdx++;
                tryClaimOrJoin();
              }
            }, 5000);
          });
          peer.on("error", () => {
            if (searchingQuick) { slotIdx++; tryClaimOrJoin(); }
          });
        } else {
          if (callbacks.onError) callbacks.onError(err.message || "Lỗi kết nối mạng Online.");
        }
      });
    }

    tryClaimOrJoin();
  }

  // ⚡ Short 4-digit Private Room (works across ALL countries!)
  function createRoom(myProfile, blockTwoEnds, boardSize, cb) {
    cleanup();
    callbacks = cb || {};
    if (typeof window.Peer === "undefined") {
      if (callbacks.onError) callbacks.onError("Cần có kết nối Internet để tạo phòng Online.");
      return;
    }
    mySide = 1;
    roomCode = randomCode4();
    peer = new window.Peer(ROOM_PREFIX + roomCode);
    peer.on("open", () => {
      if (callbacks.onRoomCreated) callbacks.onRoomCreated(roomCode);
    });
    peer.on("connection", (incoming) => {
      bindConn(incoming, myProfile, blockTwoEnds, boardSize);
    });
    peer.on("error", (err) => {
      if (callbacks.onError) callbacks.onError(err.message || String(err));
    });
  }

  function joinRoom(code, myProfile, cb) {
    cleanup();
    callbacks = cb || {};
    const clean = String(code || "").replace(/\D/g, "").slice(0, 6);
    if (clean.length < 4) {
      if (callbacks.onError) callbacks.onError("Vui lòng nhập mã phòng 4 chữ số!");
      return;
    }
    if (typeof window.Peer === "undefined") {
      if (callbacks.onError) callbacks.onError("Cần có kết nối Internet để vào phòng Online.");
      return;
    }
    mySide = 2;
    roomCode = clean;
    peer = new window.Peer();
    peer.on("open", () => {
      const c = peer.connect(ROOM_PREFIX + clean, { reliable: true });
      bindConn(c, myProfile, false, 24);
    });
    peer.on("error", (err) => {
      if (callbacks.onError) callbacks.onError(err.message || "Không tìm thấy phòng!");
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
    quickMatchGlobal, createRoom, joinRoom, sendMove, sendTaunt, sendRematch, cleanup, isConnected,
    get mySide() { return mySide; },
    get opponent() { return opponent; },
    get roomCode() { return roomCode; }
  };
})();
