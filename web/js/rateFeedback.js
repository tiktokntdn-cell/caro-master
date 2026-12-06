// Interactive 5-Star Rating & User Feedback Module (Bilingual 🇻🇳 VI / 🇬🇧 EN — Google Play Ready!)
// - Smart auto-prompt after player's 2nd win or 3rd match (never spammy!)
// - 5 animated stars + quick feedback chips + custom comment box + CH Play store rating button + +50 coin thank-you gift
window.CaroRateModal = (function () {
  const PLAY_PKG = "com.tiktokntdn.caromaster";
  const STORE_URL = `https://play.google.com/store/apps/details?id=${PLAY_PKG}`;
  const KEY = "caro_master_rating_v1";

  let selectedStars = 0;
  let selectedTags = new Set();

  const MOODS_VI = [
    "Chạm vào ngôi sao để đánh giá nhé!",
    "😢 Rất chưa hài lòng — Góp ý để tụi mình sửa ngay!",
    "😕 Hơi chưa ổn — Bạn muốn cải thiện điểm nào?",
    "🙂 Khá ổn — Cho tụi mình thêm ý tưởng hay nhé!",
    "😄 Rất thích! — Chỉ thiếu xíu nữa là 5 sao!",
    "🤩 Quá đỉnh! — Cảm ơn bạn đã ủng hộ 5 sao!"
  ];
  const MOODS_EN = [
    "Tap a star to rate CARO MASTER!",
    "😢 Sorry to hear that — Tell us how to fix it!",
    "😕 Needs work — What should we improve?",
    "🙂 Pretty good — Any feature ideas for us?",
    "😄 Loving it! — Almost a full 5 stars!",
    "🤩 Awesome! — Thank you for your 5-star love!"
  ];

  function loadState() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; }
  }
  function saveState(obj) {
    try { localStorage.setItem(KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function isEn() {
    return window.CaroI18n && window.CaroI18n.getLang() === "en";
  }

  function renderStars() {
    const en = isEn();
    const stars = document.querySelectorAll("#rateStarRow .rate-star");
    stars.forEach((btn, idx) => {
      const active = idx < selectedStars;
      btn.classList.toggle("lit", active);
      btn.textContent = active ? "★" : "☆";
    });
    const moodEl = document.getElementById("rateMoodText");
    if (moodEl) moodEl.textContent = (en ? MOODS_EN : MOODS_VI)[selectedStars];

    const submitBtn = document.getElementById("btnSubmitRating");
    if (submitBtn) {
      submitBtn.disabled = selectedStars === 0;
      if (selectedStars >= 4) {
        submitBtn.textContent = en ? "⭐ Submit & Rate on Google Play (+50 🪙)" : "⭐ Gửi & Đánh giá CH Play (+50 🪙)";
      } else {
        submitBtn.textContent = en ? "📩 Send Feedback to Developer (+50 🪙)" : "📩 Gửi Góp Ý Cho Nhà Phát Triển (+50 🪙)";
      }
    }
  }

  function open() {
    const modal = document.getElementById("rateModal");
    if (!modal) return;
    selectedStars = 5; // Pre-highlight warm 5 stars, player can freely tap 1..5!
    selectedTags.clear();
    const en = isEn();
    document.getElementById("rateModalTitle").textContent = en ? "⭐ Rate CARO MASTER" : "⭐ Đánh Giá CARO MASTER";
    document.getElementById("rateModalSub").textContent = en
      ? "Enjoying the game? Rate 1–5 stars & share your feedback!"
      : "Anh/bạn thấy game thế nào? Chấm sao & gửi góp ý giúp game ngày càng hay hơn nhé!";
    const ta = document.getElementById("rateCommentInput");
    if (ta) {
      ta.value = "";
      ta.placeholder = en ? "Write your feedback or feature ideas here..." : "Viết góp ý hoặc ý tưởng tính năng mới tại đây...";
    }
    document.getElementById("btnRateLater").textContent = en ? "Maybe Later" : "Để Sau";

    document.querySelectorAll("#rateTagRow .rate-tag").forEach(chip => chip.classList.remove("active"));
    renderStars();
    modal.classList.remove("hidden");
  }

  function close() {
    const modal = document.getElementById("rateModal");
    if (modal) modal.classList.add("hidden");
  }

  function maybeAutoPrompt(totalWins, totalMatches) {
    const st = loadState();
    if (st.submitted || st.neverAsk) return;
    if (st.snoozeUntil && totalMatches < st.snoozeUntil) return;
    if (totalWins >= 2 || totalMatches >= 3) {
      setTimeout(open, 1400);
    }
  }

  function init(onToast) {
    const modal = document.getElementById("rateModal");
    if (!modal) return;

    document.querySelectorAll("#rateStarRow .rate-star").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedStars = Number(btn.dataset.star);
        renderStars();
      });
    });

    document.querySelectorAll("#rateTagRow .rate-tag").forEach(chip => {
      chip.addEventListener("click", () => {
        const val = chip.dataset.tag;
        if (selectedTags.has(val)) { selectedTags.delete(val); chip.classList.remove("active"); }
        else { selectedTags.add(val); chip.classList.add("active"); }
      });
    });

    document.getElementById("btnRateLater").addEventListener("click", () => {
      const st = loadState();
      const d = window.CaroState.data;
      st.snoozeUntil = (d.wins + d.losses + d.draws) + 5;
      saveState(st);
      close();
    });

    document.getElementById("btnSubmitRating").addEventListener("click", () => {
      if (selectedStars === 0) return;
      const comment = (document.getElementById("rateCommentInput").value || "").trim();
      const st = loadState();
      const firstTime = !st.submitted;

      const history = Array.isArray(st.history) ? st.history : [];
      history.push({
        stars: selectedStars,
        tags: Array.from(selectedTags),
        comment,
        at: new Date().toISOString()
      });
      st.submitted = true;
      st.lastStars = selectedStars;
      st.history = history;
      saveState(st);

      if (firstTime && window.CaroState) {
        window.CaroState.data.coins += 50;
        window.CaroState.save();
        if (typeof window.__refreshCaroUI === "function") window.__refreshCaroUI();
      }

      close();
      const en = isEn();
      if (selectedStars >= 4) {
        if (window.CaroFireworks) {
          window.CaroFireworks.launch(
            en ? "💖 THANK YOU FOR 5 STARS! 🎆" : "💖 CẢM ƠN ĐÁNH GIÁ 5 SAO! 🎆",
            firstTime ? "+50 🪙" : (en ? "You're awesome!" : "Chúc bạn chơi cờ thật vui!"),
            false
          );
        }
        if (onToast) onToast(en ? "⭐ Thank you! Opening Google Play Store..." : "⭐ Cảm ơn bạn! Đã ghi nhận đánh giá (+50 🪙)!");
        // Open Google Play Store rating page on Android/mobile when published
        if (/Android/i.test(navigator.userAgent)) {
          window.open(STORE_URL, "_blank", "noopener");
        }
      } else {
        if (onToast) onToast(en ? "📩 Feedback saved! Thank you for helping us improve (+50 🪙)!" : "📩 Đã gửi góp ý! Cảm ơn bạn đã giúp game tốt hơn (+50 🪙)!");
      }
    });
  }

  return { init, open, close, maybeAutoPrompt, STORE_URL };
})();
