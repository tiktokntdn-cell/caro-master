// Bilingual Localization (🇻🇳 Tiếng Việt & 🇬🇧 English) for CARO MASTER
window.CaroI18n = (function () {
  const DICT = {
    vi: {
      langLabel: "🇻🇳 VI",
      heroSub: "CỜ CARO THẦN ĐẠO • AI CỰC KHÓ & ONLINE",
      btnPlayAi: "🔥 ĐẤU VỚI AI (CỰC KHÓ)",
      btnPlayOnline: "🌐 ĐẤU ONLINE 2 NGƯỜI",
      btnPlayLocal: "👥 2 Người Chung Máy",
      btnPuzzles: "🧩 Thế Cờ Tàn Cuộc",
      btnLeaderboard: "🌍 Xếp Hạng Toàn Cầu",
      btnThemes: "🎨 Bàn Cờ",
      btnSettings: "⚙️ Cài Đặt",
      aiSetupTitle: "ĐẤU VỚI AI",
      diffNames: ["Dễ (Tập Sự)", "Trung Bình (Tân Thủ)", "Khó (Cao Thủ)", "Rất Khó (Đại Kiện Tướng)", "🔥 CỰC KHÓ (Thần Cờ)"],
      diffDescs: [
        "Nhẹ nhàng làm quen luật cờ caro.",
        "Biết chặn 3 thoáng, tạo hàng tấn công cơ bản.",
        "Nhìn trước 3-4 nước, biết giăng bẫy nước đôi 3-3.",
        "Alpha-Beta sâu + VCF tìm chuỗi 4 liên hoàn.",
        "AI THẦN CỜ (Web Worker): Sách khai cuộc + VCF sâu 12 nước + Alpha-Beta 6 lớp • TẮT Đi lại • 20s/nước!"
      ],
      ruleLabel: "Luật chơi:",
      ruleVN: "🇻🇳 Chặn 2 đầu (VN)",
      ruleIntl: "🌍 Quốc tế (5 quân)",
      sideLabel: "Bạn cầm quân:",
      sideX: "❌ Đi trước (X)",
      sideO: "⭕ Đi sau (O)",
      startAiBtn: "▶ BẮT ĐẦU TRẬN ĐẤU",
      onlineTitle: "ĐẤU ONLINE 2 NGƯỜI",
      onlineSub: "Tạo phòng gửi mã 6 số cho bạn bè (Zalo/Messenger) đấu trực tiếp & chọc ghẹo bằng giọng nói!",
      btnCreateRoom: "⚡ Tạo Phòng Mới",
      btnJoinRoom: "🚀 Vào Phòng",
      roomPlaceholder: "Nhập mã phòng 6 số...",
      puzzlesTitle: "THẾ CỜ TÀN CUỘC (15 VÁN)",
      lbTitle: "BẢNG XẾP HẠNG TOÀN CẦU",
      themesTitle: "CHỦ ĐỀ BÀN CỜ",
      settingsTitle: "CÀI ĐẶT",
      turnYou: "Lượt của BẠN",
      turnAi: "AI đang tính...",
      turnP1: "Lượt Người 1 (X)",
      turnP2: "Lượt Người 2 (O)",
      turnOpp: "Đang chờ đối thủ...",
      tauntBarTitle: "😜 Chọc ghẹo:",
      taunts: ["😂 Gà quá!", "⏳ Lẹ đi!", "😱 Hú hồn!", "👏 Đỉnh quá!", "😏 Bớt gáy!", "🤡 Cười xỉu!"],
      btnUndo: "↩ Đi lại",
      btnHint: "💡 Gợi ý",
      btnConfirm: "✓ Xác nhận",
      btnRestart: "↻ Ván mới",
      winTitle: "🎉 CHIẾN THẮNG!",
      loseTitle: "😜 THUA RỒI!",
      drawTitle: "🤝 HÒA CỜ!",
      weatherNames: ["Trời Nắng", "Nhiều Mây", "Trời Mưa", "Mưa Lớn", "Giông Bão", "Đêm Sao"],
      weatherMoods: [
        "☀️ Trời nắng đẹp — Làm ván Caro đấu trí thôi!",
        "☁️ Trời dịu mát — Tập trung đánh bại AI Thần Cờ!",
        "🌧️ Ngoài trời đang mưa — Ngồi nhà đánh Caro quá chill!",
        "⛈️ Mưa to gió lớn — Tránh mưa giải thế cờ tàn cuộc!",
        "⚡ Giông bão sấm sét — Tung nước đôi 4-3 như tia chớp!",
        "🌙 Đêm tĩnh lặng — Cày Elo lên Thần Cờ nào!"
      ],
      langSwitched: "🇻🇳 Đã chuyển sang Tiếng Việt + Luật Chặn 2 Đầu!"
    },
    en: {
      langLabel: "🇬🇧 EN",
      heroSub: "GRANDMASTER GOMOKU • IMPOSSIBLE AI & ONLINE",
      btnPlayAi: "🔥 PLAY VS AI (IMPOSSIBLE)",
      btnPlayOnline: "🌐 ONLINE MULTIPLAYER",
      btnPlayLocal: "👥 2P Pass & Play",
      btnPuzzles: "🧩 Caro Puzzles",
      btnLeaderboard: "🌍 Global Ranking",
      btnThemes: "🎨 Boards",
      btnSettings: "⚙️ Settings",
      aiSetupTitle: "PLAY VS AI",
      diffNames: ["Easy (Novice)", "Medium (Apprentice)", "Hard (Expert)", "Master (VCF)", "🔥 IMPOSSIBLE (Caro God)"],
      diffDescs: [
        "Relaxed AI to learn basic 5-in-a-row tactics.",
        "Blocks open-3s and builds clean attacks.",
        "Looks 3-4 plies ahead, spots 3-3 double threats.",
        "Deep Alpha-Beta + VCF continuous-four solver.",
        "GRANDMASTER AI (Web Worker): Opening Book + 12-ply VCF + 6-ply Alpha-Beta • NO Undo • 20s/turn!"
      ],
      ruleLabel: "Rule Set:",
      ruleVN: "🇻🇳 Block-2-Ends (VN)",
      ruleIntl: "🌍 International (5+)",
      sideLabel: "Play As:",
      sideX: "❌ First (X)",
      sideO: "⭕ Second (O)",
      startAiBtn: "▶ START MATCH",
      onlineTitle: "ONLINE 2P MULTIPLAYER",
      onlineSub: "Create a 6-digit room code & invite a friend to play live with hilarious voiced taunts!",
      btnCreateRoom: "⚡ Create Room",
      btnJoinRoom: "🚀 Join Room",
      roomPlaceholder: "Enter 6-digit room code...",
      puzzlesTitle: "CARO PUZZLES (15 STAGES)",
      lbTitle: "GLOBAL LEADERBOARD",
      themesTitle: "BOARD THEMES",
      settingsTitle: "SETTINGS",
      turnYou: "YOUR Turn",
      turnAi: "AI thinking...",
      turnP1: "Player 1 (X)",
      turnP2: "Player 2 (O)",
      turnOpp: "Opponent's Turn...",
      tauntBarTitle: "😜 Taunt:",
      taunts: ["😂 Too easy!", "⏳ Hurry!", "😱 Whew!", "👏 Nice!", "😏 Watch out!", "🤡 Haha!"],
      btnUndo: "↩ Undo",
      btnHint: "💡 Hint",
      btnConfirm: "✓ Place",
      btnRestart: "↻ Rematch",
      winTitle: "🎉 VICTORY!",
      loseTitle: "😜 DEFEATED!",
      drawTitle: "🤝 DRAW!",
      weatherNames: ["Sunny", "Cloudy", "Rain", "Heavy Rain", "Storm", "Starry Night"],
      weatherMoods: [
        "☀️ Sunny skies — Sharp mind for Gomoku!",
        "☁️ Cool cloudy vibe — Beat the Impossible AI!",
        "🌧️ Rainy outside — Cozy Caro match indoors!",
        "⛈️ Heavy rain — Solve tactical Caro puzzles!",
        "⚡ Thunderstorm — Strike with 4-3 forks!",
        "🌙 Calm starry night — Climb to #1 Global!"
      ],
      langSwitched: "🇬🇧 Switched to English + Cute English Voice!"
    }
  };

  function getLang() {
    const s = window.CaroState && window.CaroState.data.settings.lang;
    return s === "en" ? "en" : "vi";
  }

  function t(key) {
    const l = getLang();
    return (DICT[l] && DICT[l][key] !== undefined) ? DICT[l][key] : DICT.vi[key];
  }

  function setLang(lang) {
    const clean = lang === "en" ? "en" : "vi";
    window.CaroState.data.settings.lang = clean;
    window.CaroState.data.settings.blockTwoEnds = (clean === "vi");
    window.CaroState.save();
    if (typeof window.__refreshCaroUI === "function") window.__refreshCaroUI();
    if (window.CaroWeather) window.CaroWeather.notifyUI();
    if (window.CaroVoice) window.CaroVoice.speak("attack", true);
    return clean;
  }

  function toggleLang() {
    return setLang(getLang() === "vi" ? "en" : "vi");
  }

  return { getLang, t, setLang, toggleLang, DICT };
})();
