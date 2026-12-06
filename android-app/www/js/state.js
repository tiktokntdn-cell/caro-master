// Offline persistence, Elo/Rank Progression, 4 Board Themes, Global Leaderboard & Country Flags for CARO MASTER
window.CaroState = (function () {
  const STORAGE_KEY = "caro_master_save_v1";

  const RANKS = [
    { minElo: 0,    nameVi: "Tập Sự",         nameEn: "Novice",       icon: "🌱" },
    { minElo: 1100, nameVi: "Tân Thủ",        nameEn: "Apprentice",   icon: "⭐" },
    { minElo: 1300, nameVi: "Cao Thủ",        nameEn: "Expert",       icon: "🔥" },
    { minElo: 1600, nameVi: "Kỳ Vương",       nameEn: "Master",       icon: "⚔️" },
    { minElo: 1950, nameVi: "Độc Cô Cầu Bại", nameEn: "Grandmaster",  icon: "💎" },
    { minElo: 2300, nameVi: "Thần Cờ",        nameEn: "Caro God",     icon: "👑" }
  ];

  const THEMES = [
    { id: "notebook", nameVi: "Giấy Vở Ô Ly",  nameEn: "School Notebook", descVi: "Giấy vở học sinh kẻ ô xanh cực hoài niệm Việt Nam!", descEn: "Nostalgic grid notebook paper with crisp ink X & O!", cost: 0, grad: "linear-gradient(135deg,#f8fafc,#93c5fd)" },
    { id: "wood",     nameVi: "Gỗ Cổ Điển",    nameEn: "Classic Wood",    descVi: "Bàn gỗ vàng ấm sang trọng chuẩn thi đấu Gomoku.",      descEn: "Warm golden kaya wood board for pro Gomoku.",         cost: 0, grad: "linear-gradient(135deg,#eab308,#b45309)" },
    { id: "jade",     nameVi: "Đá Ngọc Bích",  nameEn: "Imperial Jade",   descVi: "Bàn ngọc bích hoàng gia & quân cờ men sứ lấp lánh.",   descEn: "Imperial emerald jade board with porcelain stones.",  cost: 150, grad: "linear-gradient(135deg,#10b981,#0f766e)" },
    { id: "neon",     nameVi: "Neon 3D Vũ Trụ", nameEn: "Cosmic Neon 3D", descVi: "Phong cách ánh sáng Neon rực rỡ đầy năng lượng.",      descEn: "Glowing cyber neon grid with luminous X & O.",        cost: 250, grad: "linear-gradient(135deg,#38bdf8,#a855f7)" }
  ];

  const COUNTRIES = [
    { code: "VN", flag: "🇻🇳", nameVi: "Việt Nam", nameEn: "Vietnam" },
    { code: "US", flag: "🇺🇸", nameVi: "Mỹ", nameEn: "USA" },
    { code: "JP", flag: "🇯🇵", nameVi: "Nhật Bản", nameEn: "Japan" },
    { code: "KR", flag: "🇰🇷", nameVi: "Hàn Quốc", nameEn: "South Korea" },
    { code: "SG", flag: "🇸🇬", nameVi: "Singapore", nameEn: "Singapore" },
    { code: "TH", flag: "🇹🇭", nameVi: "Thái Lan", nameEn: "Thailand" },
    { code: "TW", flag: "🇹🇼", nameVi: "Đài Loan", nameEn: "Taiwan" },
    { code: "GB", flag: "🇬🇧", nameVi: "Anh", nameEn: "UK" },
    { code: "FR", flag: "🇫🇷", nameVi: "Pháp", nameEn: "France" },
    { code: "DE", flag: "🇩🇪", nameVi: "Đức", nameEn: "Germany" },
    { code: "AU", flag: "🇦🇺", nameVi: "Úc", nameEn: "Australia" },
    { code: "CA", flag: "🇨🇦", nameVi: "Canada", nameEn: "Canada" }
  ];

  const GLOBAL_BENCHMARKS = [
    { name: "KyVuong_VN",    country: "VN", elo: 2380, wins: 64 },
    { name: "RenjuGod_JP",   country: "JP", elo: 2150, wins: 52 },
    { name: "MinHo_KR",      country: "KR", elo: 1920, wins: 41 },
    { name: "AlexGomoku",    country: "US", elo: 1680, wins: 31 },
    { name: "QuocBao_DN",    country: "VN", elo: 1460, wins: 22 },
    { name: "ChloeSG",       country: "SG", elo: 1290, wins: 15 },
    { name: "Somchai_TH",    country: "TH", elo: 1160, wins: 9 }
  ];

  function detectDefaultLang() {
    try {
      return (navigator.language || "vi").toLowerCase().startsWith("vi") ? "vi" : "en";
    } catch (e) { return "vi"; }
  }

  function defaultData() {
    const lang = detectDefaultLang();
    return {
      elo: 1000,
      wins: 0,
      losses: 0,
      draws: 0,
      impossibleWins: 0,
      onlineWins: 0,
      solvedPuzzles: [],
      coins: 120,
      unlockedThemes: ["notebook", "wood"],
      playerProfile: {
        name: lang === "vi" ? "Kỳ Thủ VN" : "Caro Player",
        country: lang === "vi" ? "VN" : "US"
      },
      settings: {
        lang: lang,
        boardSize: 24, // Spacious 24x24 default (576 squares! Also selectable 20x20 / 24x24 / 30x30)
        blockTwoEnds: lang === "vi", // Default: VN rule when Vietnamese, International when English!
        confirmMove: false,
        sfx: true,
        music: true,
        weather: true,
        voiceTaunt: true,
        aiDifficulty: 3, // 4 levels: 0=Dễ, 1=Trung Bình, 2=Khó, 3=🔥 CỰC KHÓ (Thần Cờ)
        activeTheme: "notebook"
      },
      lastWeather: null,
      savedLocation: { lat: 10.7229, lon: 106.8834, name: "Nhơn Trạch, Đồng Nai" }
    };
  }

  let data = defaultData();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        data = Object.assign(defaultData(), parsed);
        data.settings = Object.assign(defaultData().settings, parsed.settings || {});
        if (data.settings.aiDifficulty > 3) data.settings.aiDifficulty = 3;
        data.playerProfile = Object.assign(defaultData().playerProfile, parsed.playerProfile || {});
      }
    } catch (e) { data = defaultData(); }
    return data;
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
  }

  function reset() {
    data = defaultData();
    save();
  }

  function getRank(elo) {
    let cur = RANKS[0];
    for (const r of RANKS) {
      if (elo >= r.minElo) cur = r;
    }
    return cur;
  }

  function getCountryMeta(code) {
    return COUNTRIES.find(c => c.code === code) || COUNTRIES[0];
  }

  function getTopGlobalElo() {
    return GLOBAL_BENCHMARKS[0].elo;
  }

  function getLeaderboard() {
    const prof = data.playerProfile || { name: "Kỳ Thủ", country: "VN" };
    const list = GLOBAL_BENCHMARKS.map(e => Object.assign({}, e, { isSelf: false }));
    list.push({
      name: (prof.name && prof.name.trim()) ? prof.name.trim() : "Kỳ Thủ",
      country: prof.country || "VN",
      elo: data.elo,
      wins: data.wins,
      isSelf: true
    });
    list.sort((a, b) => (b.elo - a.elo) || (a.isSelf ? -1 : 1));
    return list.map((e, i) => Object.assign({}, e, { rank: i + 1 }));
  }

  function recordMatchResult(outcome, aiDiff, isOnline) {
    const prevRank = getRank(data.elo);
    const prevTop1 = getTopGlobalElo();
    const wasTop1 = data.elo > prevTop1;

    let eloDelta = 0;
    let coinsEarned = 0;
    if (outcome === "win") {
      data.wins++;
      if (isOnline) {
        data.onlineWins++;
        eloDelta = 120;
        coinsEarned = 80;
      } else {
        const diffRewards = [40, 80, 150, 320];
        const coinRewards = [30, 55, 100, 250];
        eloDelta = diffRewards[aiDiff] || 80;
        coinsEarned = coinRewards[aiDiff] || 40;
        if (aiDiff === 3) data.impossibleWins++;
      }
    } else if (outcome === "lose") {
      data.losses++;
      eloDelta = isOnline ? -35 : -(aiDiff >= 3 ? 15 : 25);
      coinsEarned = 10;
    } else {
      data.draws++;
      eloDelta = 20;
      coinsEarned = 20;
    }

    data.elo = Math.max(800, data.elo + eloDelta);
    data.coins += coinsEarned;
    save();

    const newRank = getRank(data.elo);
    return {
      eloDelta,
      coinsEarned,
      rankedUp: newRank.minElo > prevRank.minElo,
      newRank,
      beatWorldRank1: !wasTop1 && data.elo > prevTop1
    };
  }

  load();

  return {
    RANKS, THEMES, COUNTRIES, GLOBAL_BENCHMARKS,
    get data() { return data; },
    save, reset, getRank, getCountryMeta, getTopGlobalElo, getLeaderboard, recordMatchResult
  };
})();
