// Bilingual Caro Cute Teasing Voice Announcer (44 Real Hoài My VI + AnaNeural EN MP3s!)
window.CaroVoice = (function () {
  const LINES_VI = {
    threat: [
      "Á à, dính bẫy rồi nha! Nước đôi kìa, đỡ bằng niềm tin đi hihi!",
      "Coi chừng nha, sắp đi bụi tới nơi rồi đó!",
      "Ối giời ơi lộ sơ hở rồi, để con chiếu bí cho coi!",
      "Nước này gắt à nha, suy nghĩ kỹ kẻo toang bây giờ!"
    ],
    block: [
      "Úi giời ơi nhanh tay dữ, suýt nữa là bay màu rồi đó!",
      "Chặn hay lắm! Tưởng đâu ăn ngon rồi chớ hihi!",
      "Cứu thua ngoạn mục! Tay nghề lên trình thấy rõ nha!",
      "Ái chà, mắt tinh như cú vọ luôn, chặn chuẩn ghê!"
    ],
    attack: [
      "Woa đánh nước này khét lẹt luôn! Đỉnh quá bạn ơi!",
      "Tấn công tới công chuyện! Ép đối thủ thở không nổi luôn!",
      "Nước cờ xuất sắc! Cố lên sắp thắng rồi đó hihi!",
      "Ghê dữ thần! Đánh kiểu này ai chịu cho nổi trời!"
    ],
    win: [
      "Trời đất ơi thắng luôn kìa! Đỉnh nóc kịch trần, nhận con làm đệ tử đi!",
      "Quá đỉnh luôn! Thần cờ tái thế là đây chứ đâu hihi!",
      "Chiến thắng thuyết phục! Mười điểm không có nhưng luôn nha!"
    ],
    lose: [
      "Lêu lêu thua máy rồi! Đánh lại ván nữa gỡ danh dự đi chứ hihi!",
      "Toang thật rồi! Thôi uống miếng nước cho bình tĩnh rồi phục thù nha!",
      "Hihi ai bảo chủ quan làm chi, để Thần Cờ dạy thêm vài chiêu nhé!"
    ],
    taunt: [
      "Lêu lêu gà quá gà! Đánh kiểu này bao giờ mới thắng được hihi!",
      "Đi lẹ lên bạn ơi, nghĩ gì mà lâu như sắp giải toán đại học vậy trời!",
      "Úi giời ơi hú hồn chim én, tưởng thua tới nơi rồi chớ!",
      "Đỉnh quá đỉnh! Cho một tràng pháo tay luôn nha!",
      "Bớt gáy lại nha, lát nữa lật kèo cho mà xem hihi!",
      "Nước này mà cũng đi được hả? Cười xỉu luôn á trời ơi!"
    ]
  };

  const LINES_EN = {
    threat: [
      "Aha, walked right into my trap! Double threat incoming, hehe!",
      "Watch out! One wrong move and it's game over!",
      "Ooh, I see an opening! Checkmate vibes right here!"
    ],
    block: [
      "Whoa, clutch block! You almost got wiped out there, hehe!",
      "Nice save! Sharp eyes like a grandmaster!",
      "Awesome defense! You're not going down easy!"
    ],
    attack: [
      "Ooh spicy move! Putting on serious pressure now!",
      "Brilliant attack! Keep pushing, victory is close!",
      "Ten out of ten move! Totally unstoppable!"
    ],
    win: [
      "NO WAY! You actually won! Absolute Caro legend, hehe!",
      "Victory! Teach me your secret moves right now!",
      "Flawless win! Pop the fireworks, champ!"
    ],
    lose: [
      "Hehe, gotcha! Shake it off and hit rematch!",
      "Oopsie! Grandmaster AI strikes again! Ready for round two?"
    ],
    taunt: [
      "Hehe, too easy! Is that really your best move?!",
      "Hurry up! Are you writing a thesis over there, hehe?",
      "Whoa, close call! My heart almost stopped!",
      "Brilliant move! Mad respect, champ!",
      "Don't celebrate yet! Watch this comeback, hehe!",
      "Wait, did you really just play there?! Haha!"
    ]
  };

  const player = new Audio();
  player.preload = "auto";
  let bubbleTimer = null;
  let bags = {};
  let unlocked = false;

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

  function showBubble(text, cat, senderPrefix) {
    const el = document.getElementById("tauntBubble");
    if (!el) return;
    const ico = cat === "win" ? "👑" : (cat === "threat" ? "😈" : (cat === "lose" ? "😜" : (cat === "taunt" ? "💬" : "🎀")));
    const prefix = senderPrefix ? `<b>${senderPrefix}:</b> ` : "";
    el.innerHTML = `<span class="taunt-ico">${ico}</span><span class="taunt-txt">${prefix}${text}</span>`;
    el.className = "taunt-bubble show cat-" + cat;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => el.classList.remove("show"), 3800);
  }

  function playExact(cat, idx, langOverride, senderPrefix) {
    const settings = window.CaroState && window.CaroState.data.settings;
    if (settings && settings.voiceTaunt === false) return null;

    const lang = langOverride || (window.CaroI18n ? window.CaroI18n.getLang() : "vi");
    const bank = lang === "en" ? LINES_EN : LINES_VI;
    const arr = bank[cat] || bank.attack;
    const safeIdx = ((idx % arr.length) + arr.length) % arr.length;
    const text = arr[safeIdx];
    showBubble(text, cat, senderPrefix);

    if (!settings || settings.sfx !== false) {
      const folder = lang === "en" ? "audio/voices_en" : "audio/voices_vi";
      try {
        player.pause();
        player.muted = false;
        player.volume = 1.0;
        player.src = `${folder}/${cat}_${safeIdx}.mp3`;
        player.currentTime = 0;
        const p = player.play();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {}
    }
    return { idx: safeIdx, text, lang };
  }

  function speak(cat) {
    const lang = window.CaroI18n ? window.CaroI18n.getLang() : "vi";
    const bank = lang === "en" ? LINES_EN : LINES_VI;
    const arr = bank[cat] || bank.attack;
    const key = lang + "_" + cat;
    if (!bags[key] || bags[key].length === 0) {
      const ids = arr.map((_, i) => i);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      bags[key] = ids;
    }
    return playExact(cat, bags[key].pop(), lang);
  }

  return { speak, playExact, LINES_VI, LINES_EN };
})();
