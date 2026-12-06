// Real-Time Online 2-Player Multiplayer (Zero-Server WebRTC P2P via PeerJS)
// Supports 6-digit Room Code, 1-tap Invite Link (?join=XXXXXX), Live Moves, Voiced Taunts, & Rematch!
window.CaroOnline = (function () {
  const PREFIX = "caromaster-vn-";
  let peer = null;
  let conn = null;
  let roomCode = "";
  let mySide = 1; // Host = 1 (X), Guest = 2 (O)
  let opponent = { name: "Đối thủ", country: "VN" };
  let callbacks = {};

  function randomCode() {
    return String(100000 + Math.floor(Math.random() * 900000));
  }

  function cleanup() {
    try { if (conn) conn.close(); } catch (e) {}
    try { if (peer) peer.destroy(); } catch (e) {}
    conn = null;
    peer = null;
    roomCode = "";
  }

  function bindConn(c, myProfile, blockTwoEnds, boardSize) {
    conn = c;
    c.on("open", () => {
      c.send({
        type: "hello",
        name: myProfile.name || "Kỳ Thủ",
        country: myProfile.country || "VN",
        blockTwoEnds: !!blockTwoEnds,
        boardSize: boardSize || 24
      });
    });
    c.on("data", (msg) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "hello") {
        opponent = { name: msg.name || "Đối thủ", country: msg.country || "VN" };
        if (callbacks.onConnected) callbacks.onConnected({ mySide, opponent, blockTwoEnds: msg.blockTwoEnds, boardSize: msg.boardSize || 24, roomCode });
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

  function createRoom(myProfile, blockTwoEnds, boardSize, cb) {
    cleanup();
    callbacks = cb || {};
    if (typeof window.Peer === "undefined") {
      if (callbacks.onError) callbacks.onError("Cần có kết nối Internet để tạo phòng Online.");
      return;
    }
    mySide = 1;
    roomCode = randomCode();
    peer = new window.Peer(PREFIX + roomCode);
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
    if (clean.length !== 6) {
      if (callbacks.onError) callbacks.onError("Vui lòng nhập đủ 6 chữ số mã phòng!");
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
      const c = peer.connect(PREFIX + clean, { reliable: true });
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
    createRoom, joinRoom, sendMove, sendTaunt, sendRematch, cleanup, isConnected,
    get mySide() { return mySide; },
    get opponent() { return opponent; },
    get roomCode() { return roomCode; }
  };
})();
