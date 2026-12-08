// 100% Complete Bilingual Localization (🇻🇳 Tiếng Việt & 🇬🇧 English) for CARO MASTER
// Uses declarative data-i18n & data-i18n-ph attributes so switching language translates EVERY screen, button, setting & modal!
window.CaroI18n = (function () {
  const DICT = {
    vi: {
      langLabel: "🇻🇳 VI",
      heroSub: "CỜ CARO THẦN ĐẠO • 4 CẤP ĐỘ AI & ONLINE",
      statWinsLbl: "THẮNG",
      statImpLbl: "THẮNG CỰC KHÓ",
      statPuzLbl: "THẾ CỜ",
      btnPlayAi: "🔥 ĐẤU VỚI AI (4 CẤP ĐỘ)",
      btnPlayOnline: "🌐 ĐẤU ONLINE TOÀN CẦU",
      btnPlayLocal: "2 Người Chung Máy",
      subLocal: "Chơi chung 1 máy",
      btnPuzzles: "Thế Cờ Tàn Cuộc",
      subPuzzles: "Ngẫu nhiên • Không giới hạn lượt",
      btnLeaderboard: "Xếp Hạng Toàn Cầu",
      subLeaderboard: "Quốc gia & Elo",
      btnThemes: "Bàn Cờ",
      btnSettingsStrip: "⚙️ Cài Đặt • Luật Chơi • Giọng Nói • Thời Tiết",

      aiSetupTitle: "ĐẤU VỚI AI",
      lblSelectDiff: "Chọn Cấp Độ AI (4 Mức — Từ Dễ đến Thần Cờ):",
      d0Title: "🌱 1. Dễ", d0Sub: "Tập Sự",
      d1Title: "⭐ 2. Trung Bình", d1Sub: "Tân Thủ",
      d2Title: "⚔️ 3. Khó", d2Sub: "Cao Thủ (VCF)",
      d3Title: "🔥 4. CỰC KHÓ", d3Sub: "THẦN CỜ v5.0 (LMR Depth 10 + VCT)",
      diffDescs: [
        "Nhẹ nhàng làm quen luật cờ caro, AI đánh thư giãn.",
        "Biết chặn 3 thoáng, chặn 4 và chủ động kéo hàng tấn công.",
        "Cao Thủ: Alpha-Beta sâu 4 nước + VCF tìm chuỗi 4 liên hoàn & bẫy nước đôi 3-3 / 4-3.",
        "AI THẦN CỜ v5.0 ĐẠI KIỆN TƯỚNG: LMR Depth 8–10 + VCT 6 lớp + VCF 28 lớp + Hub 2-Gap + Blunder Guard • TẮT Đi lại • 20s/nước!"
      ],
      lblBoardSize: "Kích thước bàn cờ (tự mở rộng tới 40×40):",
      sz20: "20×20", sz24: "24×24 (Chuẩn rộng)", sz30: "30×30 (Siêu rộng)",
      ruleLabel: "Luật chơi:",
      ruleVN: "🇻🇳 Chặn 2 đầu (VN)",
      ruleIntl: "🌍 Quốc tế (5 quân)",
      sideLabel: "Bạn cầm quân:",
      sideX: "❌ Đi trước (X)",
      sideO: "⭕ Đi sau (O)",
      startAiBtn: "▶ BẮT ĐẦU TRẬN ĐẤU",

      onlineTitle: "ĐẤU ONLINE TOÀN CẦU",
      onlineBadge: "🌍 Không phân biệt quốc gia • Chỉ cần có mạng là đấu ngay!",
      onlineSub: "Ghép ngẫu nhiên 1 chạm với người chơi khắp thế giới, hoặc tạo phòng mã 4 số cực gọn mời bạn bè!",
      btnGlobalMatch: "🌍 GHÉP TRẬN TOÀN CẦU (1 CHẠM)",
      globalSearchingLbl: "🌍 ĐANG TÌM ĐỐI THỦ TOÀN CẦU",
      btnCancelGlobal: "Hủy tìm trận",
      btnCreateRoom: "⚡ Tạo Phòng Riêng (Mã 4 số)",
      roomCodeLbl: "MÃ PHÒNG CỦA BẠN (TOÀN CẦU)",
      roomWaitHint: "Gửi mã 4 số hoặc link mời cho bạn bè ở bất kỳ nước nào!",
      btnCopyCode: "📋 Copy Mã",
      btnShareLink: "🔗 Chia sẻ Link",
      lblJoinRoom: "Hoặc nhập mã phòng 4 số bạn bè gửi:",
      roomPlaceholder: "Nhập mã 4 số (vd: 4829)...",
      btnJoinGo: "🚀 Vào",

      puzzlesTitle: "THẾ CỜ TÀN CUỘC (15 VÁN)",
      lbTitle: "BẢNG XẾP HẠNG TOÀN CẦU",
      namePlaceholder: "Tên của bạn...",
      btnSave: "Lưu",
      themesTitle: "CHỦ ĐỀ BÀN CỜ",

      settingsTitle: "CÀI ĐẶT",
      setLangTitle: "🌐 Ngôn ngữ / Language",
      setLangDesc: "Đổi toàn bộ giao diện + giọng thoại Việt / Anh",
      setRuleTitle: "🇻🇳 Luật chặn 2 đầu (Caro VN)",
      setRuleDesc: "Tắt để dùng Luật Quốc tế (5 quân thắng luôn)",
      setConfirmTitle: "🎯 Xác nhận trước khi đặt quân",
      setConfirmDesc: "Chạm 1 lần xem trước, tránh bấm nhầm",
      setVoiceTitle: "🎀 Giọng Nữ / Em Bé Cà Khịa",
      setVoiceDesc: "Bình luận + chọc ghẹo vui khi đánh cờ",
      setSfxTitle: "🔊 Âm thanh quân cờ (SFX)",
      setSfxDesc: "Tiếng đặt quân cạch cạch & pháo bông",
      setMusicTitle: "🎵 Nhạc nền Melody",
      setMusicDesc: "Nhạc nền thiền nhẹ nhàng giúp tập trung",
      setWeatherTitle: "☀️ Thời tiết thực tế",
      setWeatherDesc: "Nắng, mây, mưa, đêm theo khu vực",
      btnPickLocSet: "📍 Chọn khu vực thời tiết (Nhơn Trạch...)",
      btnRateSet: "⭐ Đánh giá 5 sao & Viết góp ý (+50 🪙)",
      btnResetData: "🗑 Đặt lại dữ liệu",

      turnYou: "Lượt của BẠN",
      turnAi: "AI đang tính...",
      turnP1: "Lượt Người 1 (✕)",
      turnP2: "Lượt Người 2 (◯)",
      turnOpp: "Đang chờ đối thủ...",
      taunts: ["😂 Gà quá!", "⏳ Lẹ đi!", "😱 Hú hồn!", "👏 Đỉnh quá!", "😏 Bớt gáy!", "🤡 Cười xỉu!"],
      btnUndo: "↩ Đi lại",
      btnHint: "💡 Gợi ý",
      btnConfirm: "✓ Đặt quân",
      btnRestart: "↻ Ván mới",

      winTitle: "🎉 CHIẾN THẮNG!",
      loseTitle: "😜 THUA RỒI!",
      drawTitle: "🤝 HÒA CỜ!",
      btnResRematch: "↻ Đấu Lại Ngay",
      btnResNextPuz: "🎲 Thế Cờ Ngẫu Nhiên Mới",
      btnResView: "👀 Xem Lại Bàn Cờ",
      btnResMenu: "🏠 Màn Hình Chính",

      locTitle: "📍 Chọn Khu Vực Thời Tiết",
      locNote: "Chọn nhanh hoặc nhập bất kỳ địa danh nào để đồng bộ thời tiết thực:",
      locPlaceholder: "Nhơn Trạch, Biên Hòa, Tokyo...",
      btnClose: "Đóng ✕",

      rateTag1: "🔥 AI Cực Đã",
      rateTag2: "🎀 Giọng Hài",
      rateTag3: "✨ Giao Diện Đẹp",
      rateTag4: "💡 Góp Ý Mới",

      weatherNames: ["Trời Nắng", "Nhiều Mây", "Trời Mưa", "Mưa Lớn", "Giông Bão", "Đêm Sao"],
      weatherMoods: [
        "☀️ Trời nắng đẹp — Làm ván Caro đấu trí thôi!",
        "☁️ Trời dịu mát — Tập trung đánh bại AI Thần Cờ!",
        "🌧️ Ngoài trời đang mưa — Ngồi nhà đánh Caro quá chill!",
        "⛈️ Mưa to gió lớn — Tránh mưa giải thế cờ tàn cuộc!",
        "⚡ Giông bão sấm sét — Tung nước đôi 4-3 như tia chớp!",
        "🌙 Đêm tĩnh lặng — Cày Elo lên Thần Cờ nào!"
      ],
      langSwitched: "🇻🇳 Đã chuyển toàn bộ sang Tiếng Việt!"
    },
    en: {
      langLabel: "🇬🇧 EN",
      heroSub: "GRANDMASTER GOMOKU • 4 AI LEVELS & ONLINE",
      statWinsLbl: "WINS",
      statImpLbl: "IMPOSSIBLE",
      statPuzLbl: "PUZZLES",
      btnPlayAi: "🔥 PLAY VS AI (4 LEVELS)",
      btnPlayOnline: "🌐 GLOBAL ONLINE MATCH",
      btnPlayLocal: "2P Pass & Play",
      subLocal: "Same device 2P",
      btnPuzzles: "Random Endgame",
      subPuzzles: "Surprise board • Unlimited moves",
      btnLeaderboard: "Global Ranking",
      subLeaderboard: "Countries & Elo",
      btnThemes: "Boards",
      btnSettingsStrip: "⚙️ Settings • Rules • Voice • Weather",

      aiSetupTitle: "PLAY VS AI",
      lblSelectDiff: "Choose AI Difficulty (4 Levels — Easy to Caro God):",
      d0Title: "🌱 1. Easy", d0Sub: "Novice",
      d1Title: "⭐ 2. Medium", d1Sub: "Apprentice",
      d2Title: "⚔️ 3. Hard", d2Sub: "Expert (VCF)",
      d3Title: "🔥 4. IMPOSSIBLE", d3Sub: "CARO GOD v5.0 (Depth 10 + Deep VCT)",
      diffDescs: [
        "Relaxed AI to learn basic 5-in-a-row tactics.",
        "Blocks open-3s and builds clean attacks.",
        "Expert AI: 4-ply Alpha-Beta + VCF continuous-four solver & 4-3 forks.",
        "GRANDMASTER AI v5.0: LMR Depth 8–10 + 6-Ply Deep VCT + 28-Ply VCF + 2-Gap Hub + Blunder Guard • NO Undo • 20s/turn!"
      ],
      lblBoardSize: "Board Size (Auto-expands up to 40×40):",
      sz20: "20×20", sz24: "24×24 (Wide)", sz30: "30×30 (Ultra Wide)",
      ruleLabel: "Rule Set:",
      ruleVN: "🇻🇳 Block-2-Ends (VN)",
      ruleIntl: "🌍 International (5+)",
      sideLabel: "Play As:",
      sideX: "❌ First (X)",
      sideO: "⭕ Second (O)",
      startAiBtn: "▶ START MATCH",

      onlineTitle: "GLOBAL ONLINE MATCH",
      onlineBadge: "🌍 Cross-Country Play • Match with anyone online worldwide!",
      onlineSub: "1-tap Global Quick Match with players worldwide, or create a 4-digit private room for friends!",
      btnGlobalMatch: "🌍 GLOBAL QUICK MATCH (1-TAP)",
      globalSearchingLbl: "🌍 FINDING GLOBAL OPPONENT",
      btnCancelGlobal: "Cancel Search",
      btnCreateRoom: "⚡ Create Private Room (4-Digit)",
      roomCodeLbl: "YOUR ROOM CODE (WORLDWIDE)",
      roomWaitHint: "Share this 4-digit code or invite link with friends in any country!",
      btnCopyCode: "📋 Copy Code",
      btnShareLink: "🔗 Share Link",
      lblJoinRoom: "Or enter a friend's 4-digit room code:",
      roomPlaceholder: "Enter 4-digit code (e.g. 4829)...",
      btnJoinGo: "🚀 Join",

      puzzlesTitle: "CARO PUZZLES (15 STAGES)",
      lbTitle: "GLOBAL LEADERBOARD",
      namePlaceholder: "Your nickname...",
      btnSave: "Save",
      themesTitle: "BOARD THEMES",

      settingsTitle: "SETTINGS",
      setLangTitle: "🌐 Language / Ngôn ngữ",
      setLangDesc: "Switch entire UI & voice lines (English / Tiếng Việt)",
      setRuleTitle: "🇻🇳 Block-2-Ends Rule (VN Caro)",
      setRuleDesc: "Turn off for International Gomoku (any 5+ wins)",
      setConfirmTitle: "🎯 Confirm Move Before Placing",
      setConfirmDesc: "Tap once to preview, prevents accidental taps",
      setVoiceTitle: "🎀 Cute Fun Voice Commentary",
      setVoiceDesc: "Cheerful teasing & reactions during matches",
      setSfxTitle: "🔊 Stone & Fireworks SFX",
      setSfxDesc: "Crisp board stone clacks & victory booms",
      setMusicTitle: "🎵 Melody BGM",
      setMusicDesc: "Lightweight soothing concentration melody",
      setWeatherTitle: "☀️ Live Weather Backdrop",
      setWeatherDesc: "Sunny, cloudy, rainy & starry night sky",
      btnPickLocSet: "📍 Choose Weather Location (City Search...)",
      btnRateSet: "⭐ Rate 5 Stars & Write Feedback (+50 🪙)",
      btnResetData: "🗑 Reset Local Data",

      turnYou: "YOUR Turn",
      turnAi: "AI thinking...",
      turnP1: "Player 1 (✕)",
      turnP2: "Player 2 (◯)",
      turnOpp: "Opponent's Turn...",
      taunts: ["😂 Too easy!", "⏳ Hurry!", "😱 Whew!", "👏 Nice!", "😏 Watch out!", "🤡 Haha!"],
      btnUndo: "↩ Undo",
      btnHint: "💡 Hint",
      btnConfirm: "✓ Place",
      btnRestart: "↻ Rematch",

      winTitle: "🎉 VICTORY!",
      loseTitle: "😜 DEFEATED!",
      drawTitle: "🤝 DRAW!",
      btnResRematch: "↻ Rematch Now",
      btnResNextPuz: "🎲 New Random Endgame",
      btnResView: "👀 View Board",
      btnResMenu: "🏠 Main Menu",

      locTitle: "📍 Choose Weather Location",
      locNote: "Pick a quick preset or search any city worldwide to sync live weather:",
      locPlaceholder: "New York, Tokyo, Nhon Trach...",
      btnClose: "Close ✕",

      rateTag1: "🔥 Epic AI",
      rateTag2: "🎀 Fun Voices",
      rateTag3: "✨ Clean UI",
      rateTag4: "💡 New Idea",

      weatherNames: ["Sunny", "Cloudy", "Rain", "Heavy Rain", "Storm", "Starry Night"],
      weatherMoods: [
        "☀️ Sunny skies — Sharp mind for Gomoku!",
        "☁️ Cool cloudy vibe — Beat the Impossible AI!",
        "🌧️ Rainy outside — Cozy Caro match indoors!",
        "⛈️ Heavy rain — Solve tactical Caro puzzles!",
        "⚡ Thunderstorm — Strike with 4-3 forks!",
        "🌙 Calm starry night — Climb to #1 Global!"
      ],
      langSwitched: "🇬🇧 Switched entire game to English!"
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

  function applyDOM() {
    const lang = getLang();
    document.documentElement.lang = lang;

    document.querySelectorAll("[data-i18n]").forEach(el => {
      const val = t(el.dataset.i18n);
      if (typeof val === "string") el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(el => {
      const val = t(el.dataset.i18nPh);
      if (typeof val === "string") el.placeholder = val;
    });
  }

  function setLang(lang) {
    const clean = lang === "en" ? "en" : "vi";
    const d = window.CaroState.data;
    d.settings.lang = clean;
    d.settings.blockTwoEnds = (clean === "vi");

    // Also localize untouched default player name/flag cleanly!
    if (d.playerProfile) {
      if (clean === "vi" && d.playerProfile.name === "Caro Player") {
        d.playerProfile.name = "Kỳ Thủ VN";
        if (d.playerProfile.country === "US") d.playerProfile.country = "VN";
      } else if (clean === "en" && d.playerProfile.name === "Kỳ Thủ VN") {
        d.playerProfile.name = "Caro Player";
      }
    }
    window.CaroState.save();
    applyDOM();
    if (typeof window.__refreshCaroUI === "function") window.__refreshCaroUI();
    if (window.CaroWeather) window.CaroWeather.notifyUI();
    if (window.CaroVoice) window.CaroVoice.speak("attack", true);
    return clean;
  }

  function toggleLang() {
    return setLang(getLang() === "vi" ? "en" : "vi");
  }

  return { getLang, t, applyDOM, setLang, toggleLang, DICT };
})();
