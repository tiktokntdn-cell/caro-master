// Multi-Commentator Bilingual Voice Engine for CARO MASTER
// - 4 distinct neural voices per language (1 fixed commentator locked per match, rotating across matches!)
// - 58 witty non-repeating lines per language (464 real neural MP3 clips total!)
window.CaroVoice = (function () {
  const COMMENTATORS = {
    vi: [
      { id: "vi_hoaimy",  name: "BLV Hoài My",     ico: "🎀" },
      { id: "vi_namminh", name: "BLV Nam Minh",    ico: "🎙️" },
      { id: "vi_nhi",     name: "BLV Em Bé Nhí",   ico: "🧒" },
      { id: "vi_suphu",   name: "BLV Sư Phụ Cờ",   ico: "🧙‍♂️" }
    ],
    en: [
      { id: "en_ana",   name: "Host Ana",      ico: "🎀" },
      { id: "en_guy",   name: "Caster Guy",    ico: "🎙️" },
      { id: "en_aria",  name: "Host Aria",     ico: "✨" },
      { id: "en_brian", name: "Master Brian",  ico: "🧙‍♂️" }
    ]
  };

  const LINES_VI = {
    start: [
      "Ván cờ mới bắt đầu! Chuẩn bị tinh thần đối đầu Thần Cờ nào!",
      "Khai cuộc cực căng! Hôm nay ai sẽ là chủ nhân bàn cờ đây?",
      "Chào mừng cao thủ trở lại! Mời đi nước đầu tiên thật khét nhé!",
      "Chuông reo vào trận! Đừng chớp mắt kẻo dính bẫy từ sớm đó nha!",
      "Một ván đấu mới lại mở ra! Bình tĩnh, tự tin và tung tuyệt chiêu thôi!",
      "Sẵn sàng chưa cao thủ? Để xem trận này ai mới là người cười cuối cùng!"
    ],
    threat: [
      "Á à, dính bẫy rồi nha! Nước đôi kìa, đỡ bằng niềm tin đi!",
      "Coi chừng nha, sắp đi bụi tới nơi rồi đó!",
      "Ối giời ơi lộ sơ hở rồi, để Thần Cờ chiếu bí cho coi!",
      "Nước này gắt à nha, suy nghĩ kỹ kẻo toang bây giờ!",
      "Báo động đỏ! Thế cờ đang nguy kịch lắm rồi đó bạn ơi!",
      "Căng như dây đàn! Một nước sai nữa là bay màu ngay lập tức!",
      "Thế gọng kìm đã khép chặt, tìm đường thoát nhanh lên nào!",
      "Chết dở rồi, đối thủ đang kéo hàng áp sát cực gắt kìa!",
      "Ối dồi ôi, mũi tên đã rời cung rồi, né kịp không đây?",
      "Tình thế ngàn cân treo sợi tóc! Coi chừng sập bẫy nước đôi nha!"
    ],
    block: [
      "Úi giời ơi nhanh tay dữ, suýt nữa là bay màu rồi đó!",
      "Chặn hay lắm! Tưởng đâu ăn ngon rồi chớ!",
      "Cứu thua ngoạn mục! Tay nghề lên trình thấy rõ nha!",
      "Ái chà, mắt tinh như cú vọ luôn, chặn chuẩn ghê!",
      "Pha cản phá mười điểm! Đọc bài đối thủ như đọc sách vậy!",
      "Chặn đúng tử huyệt luôn! Quá tỉnh táo và bản lĩnh!",
      "Hú hồn chim én! Chậm một nhịp thôi là xong phim rồi!",
      "Phòng thủ thép! Tường đồng vách sắt thế này ai đục cho nổi!",
      "Khét lẹt! Vừa chặn kèo vừa mở đường phản công cực mượt!",
      "Đẳng cấp cao thủ là đây! Chặn phát tắt điện luôn!"
    ],
    attack: [
      "Woa đánh nước này khét lẹt luôn! Đỉnh quá bạn ơi!",
      "Tấn công tới công chuyện! Ép đối thủ thở không nổi luôn!",
      "Nước cờ xuất sắc! Cố lên sắp thắng rồi đó!",
      "Ghê dữ thần! Đánh kiểu này ai chịu cho nổi trời!",
      "Nước đi quá hiểm hóc! Bắt đầu giăng thiên la địa võng rồi kìa!",
      "Ra đòn sắc như dao cạo! Đối thủ đang toát mồ hôi hột rồi!",
      "Chủ động giành thế thượng phong! Pha kéo quân quá đẹp mắt!",
      "Tuyệt chiêu xuất hiện! Đường cờ này đúng chuẩn đại kiện tướng!",
      "Đánh quá bay! Liên tục gây áp lực khiến đối thủ rối đội hình!",
      "Nước cờ thiên tài! Một bước tiến sát tới chiến thắng!"
    ],
    win: [
      "Trời đất ơi thắng luôn kìa! Đỉnh nóc kịch trần, bái phục bái phục!",
      "Quá đỉnh luôn! Thần cờ tái thế là đây chứ đâu!",
      "Chiến thắng thuyết phục! Mười điểm không có nhưng luôn nha!",
      "Nổ pháo bông ăn mừng thôi! Trận đấu quá mãn nhãn!",
      "Hạ gục đối thủ quá gọn gàng! Xứng danh đệ nhất kỳ thủ!",
      "Tuyệt đối điện ảnh! Một chiến thắng đi vào lịch sử bàn cờ!",
      "Không thể tin nổi, thắng quá đẹp! Ai dám thách đấu tiếp nào?",
      "Vô địch thiên hạ! Phong độ hôm nay đúng là không ai cản nổi!"
    ],
    lose: [
      "Lêu lêu thua rồi nha! Đánh lại ván nữa gỡ danh dự đi chứ!",
      "Toang thật rồi! Thôi uống miếng nước cho bình tĩnh rồi phục thù nha!",
      "Ai bảo chủ quan làm chi, để Thần Cờ dạy thêm vài chiêu nhé!",
      "Thất bại là mẹ thành công! Bấm đấu lại làm ván phục hận ngay thôi!",
      "Suýt nữa thì thắng rồi, tiếc quá trời! Làm lại ván mới nha!",
      "Hôm nay Thần Cờ hơi gắt, nhưng trận sau chắc chắn bạn sẽ lật kèo!",
      "Bị bắt bài phút cuối rồi! Rút kinh nghiệm rồi vào gỡ điểm nào!",
      "Thua keo này ta bày keo khác! Cao thủ không bao giờ bỏ cuộc!"
    ],
    taunt: [
      "Lêu lêu gà quá gà! Đánh kiểu này bao giờ mới thắng được!",
      "Đi lẹ lên bạn ơi, nghĩ gì mà lâu như sắp giải toán đại học vậy trời!",
      "Úi giời ơi hú hồn chim én, tưởng thua tới nơi rồi chớ!",
      "Đỉnh quá đỉnh! Cho một tràng pháo tay luôn nha!",
      "Bớt gáy lại nha, lát nữa lật kèo cho mà xem!",
      "Nước này mà cũng đi được hả? Cười xỉu luôn á trời ơi!"
    ]
  };

  const LINES_EN = {
    start: [
      "New match begins! Time to test your skills against the Caro God!",
      "Opening move! Let's see who rules the board today!",
      "Welcome back, challenger! Show us your sharpest strategy!",
      "Game on! Stay sharp and watch out for hidden traps!",
      "Fresh board, fresh battle! Ready to make history?",
      "Let the mind games begin! May the best tactician win!"
    ],
    threat: [
      "Aha, walked right into the trap! Double threat incoming!",
      "Watch out! One wrong move and it is game over!",
      "Ooh, massive opening spotted! Checkmate vibes right here!",
      "Red alert! Your board is in serious danger right now!",
      "Spicy pressure! Better calculate carefully before you drop!",
      "The pincer trap is closing in! Can you find the escape?",
      "Uh oh, things just got real tense on the board!",
      "Danger zone! One slip here and the match is done!",
      "Relentless threat! Every square counts right now!",
      "Whoa, lethal setup incoming! Think fast, champ!"
    ],
    block: [
      "Whoa, clutch block! You almost got wiped out there!",
      "Nice save! Sharp eyes like a true grandmaster!",
      "Awesome defense! You are not going down easy!",
      "What a lifesaver! Blocked right on the critical square!",
      "Iron wall defense! Nothing is getting through that!",
      "Phew, heart-stopping save! Just in the nick of time!",
      "Brilliant read! Shut that trap down before it even started!",
      "Solid counter-block! Turning defense into offense!",
      "Ten out of ten block! Calm under total pressure!",
      "Denied! That threat just vanished into thin air!"
    ],
    attack: [
      "Ooh spicy move! Putting on serious pressure now!",
      "Brilliant attack! Keep pushing, victory is close!",
      "Ten out of ten move! Totally unstoppable!",
      "Razor sharp strike! Taking full control of the board!",
      "Masterclass offense! Weaving a deadly net right there!",
      "What a combo setup! The opponent is sweating bullets!",
      "Bold move! Seizing the initiative like a pro!",
      "Genius tactic! One step closer to checkmate!",
      "Unleashing pure fire! That line looks dangerous!",
      "Grandmaster vision! Relentless attacking tempo!"
    ],
    win: [
      "No way! You actually won! Absolute Caro legend!",
      "Victory! Teach me your secret moves right now!",
      "Flawless win! Pop the fireworks, champion!",
      "What a masterpiece! Pure tactical domination!",
      "Checkmate in style! Nobody can stop you today!",
      "Bow down to the new Caro sovereign! Incredible game!",
      "Stunning victory! That final blow was pure cinema!",
      "Unbelievable win! You just conquered the board!"
    ],
    lose: [
      "Hehe, gotcha! Shake it off and hit rematch!",
      "Oopsie! Grandmaster AI strikes again! Ready for round two?",
      "Tough break! Grab a breath and come back stronger!",
      "So close yet so far! Time for an instant revenge match!",
      "Caught in the endgame trap! Rematch to reclaim your honor!",
      "The Caro God showed no mercy! Dare to try again?",
      "Almost had it! Adjust your opening and strike back!",
      "Defeat is just training! Jump back in and take the crown!"
    ],
    taunt: [
      "Hehe, too easy! Is that really your best move?!",
      "Hurry up! Are you writing a thesis over there?",
      "Whoa, close call! My heart almost stopped!",
      "Brilliant move! Mad respect, champ!",
      "Don't celebrate yet! Watch this comeback!",
      "Wait, did you really just play there?! Haha!"
    ]
  };

  const player = new Audio();
  player.preload = "auto";
  let bubbleTimer = null;
  let bags = {};
  let voiceBags = { vi: [], en: [] };
  let activeVoiceIdx = { vi: 0, en: 0 }; // Locked 1 single commentator voice per match!
  let unlocked = false;
  let lastSpeakAt = 0;

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function nextVoiceIdxFor(lang) {
    const list = COMMENTATORS[lang];
    const prev = activeVoiceIdx[lang];
    if (!voiceBags[lang] || voiceBags[lang].length === 0) {
      const fresh = shuffle(list.map((_, i) => i));
      // Guarantee back-to-back matches NEVER repeat the same commentator voice!
      if (fresh.length > 1 && fresh[fresh.length - 1] === prev) {
        [fresh[0], fresh[fresh.length - 1]] = [fresh[fresh.length - 1], fresh[0]];
      }
      voiceBags[lang] = fresh;
    }
    activeVoiceIdx[lang] = voiceBags[lang].pop();
    return activeVoiceIdx[lang];
  }

  // Called ONCE at the start of every new match: picks 1 new commentator voice and locks it for the whole match!
  function selectVoiceForMatch() {
    nextVoiceIdxFor("vi");
    nextVoiceIdxFor("en");
    return getCurrentVoice();
  }

  function getCurrentVoice(langOverride) {
    const lang = langOverride || (window.CaroI18n ? window.CaroI18n.getLang() : "vi");
    const list = COMMENTATORS[lang] || COMMENTATORS.vi;
    return list[activeVoiceIdx[lang] % list.length];
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    try {
      player.muted = true;
      const p = player.play();
      if (p && p.then) p.then(() => { player.pause(); player.muted = false; }).catch(() => { player.muted = false; });
      else player.muted = false;
    } catch (e) { player.muted = false; }
  }
  window.addEventListener("pointerdown", unlock, { once: true, passive: true });
  window.addEventListener("keydown", unlock, { once: true, passive: true });

  function showBubble(text, cat, senderPrefix, voiceMeta) {
    const el = document.getElementById("tauntBubble");
    if (!el) return;
    const ico = cat === "win" ? "👑" : (cat === "threat" ? "😈" : (cat === "lose" ? "😜" : (voiceMeta ? voiceMeta.ico : "🎙️")));
    const label = senderPrefix || (voiceMeta ? voiceMeta.name : "");
    const prefix = label ? `<b>${label}:</b> ` : "";
    el.innerHTML = `<span class="taunt-ico">${ico}</span><span class="taunt-txt">${prefix}${text}</span>`;
    el.className = "taunt-bubble show cat-" + cat;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => el.classList.remove("show"), 4200);
  }

  function playExact(cat, idx, langOverride, senderPrefix) {
    const settings = window.CaroState && window.CaroState.data.settings;
    if (settings && settings.voiceTaunt === false) return null;

    const lang = langOverride || (window.CaroI18n ? window.CaroI18n.getLang() : "vi");
    const bank = lang === "en" ? LINES_EN : LINES_VI;
    const arr = bank[cat] || bank.attack;
    const safeIdx = ((idx % arr.length) + arr.length) % arr.length;
    const text = arr[safeIdx];
    const voiceMeta = getCurrentVoice(lang);
    showBubble(text, cat, senderPrefix, voiceMeta);

    if (!settings || settings.sfx !== false) {
      try {
        player.pause();
        player.muted = false;
        player.volume = 1.0;
        player.src = `audio/${voiceMeta.id}/${cat}_${safeIdx}.mp3`;
        player.currentTime = 0;
        const p = player.play();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {}
    }
    return { idx: safeIdx, text, lang, voice: voiceMeta.id, voiceName: voiceMeta.name };
  }

  function speak(cat, force) {
    const now = performance.now();
    const isPriority = force || cat === "win" || cat === "lose" || cat === "start" || cat === "taunt";
    if (!isPriority && (now - lastSpeakAt) < 2400) return null;
    lastSpeakAt = now;

    const lang = window.CaroI18n ? window.CaroI18n.getLang() : "vi";
    const bank = lang === "en" ? LINES_EN : LINES_VI;
    const arr = bank[cat] || bank.attack;
    const key = lang + "_" + cat;
    if (!bags[key] || bags[key].length === 0) {
      bags[key] = shuffle(arr.map((_, i) => i));
    }
    return playExact(cat, bags[key].pop(), lang);
  }

  return { speak, playExact, selectVoiceForMatch, getCurrentVoice, COMMENTATORS, LINES_VI, LINES_EN };
})();
