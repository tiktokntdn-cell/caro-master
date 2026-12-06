// Full-Screen Fireworks & Celebration Banner for CARO MASTER (Victory, Rank-Up, #1 World Record!)
window.CaroFireworks = (function () {
  let canvas = null, ctx = null;
  let rockets = [], sparks = [], confetti = [], timers = [];
  let bannerTimer = null;

  const PALETTES = [
    ["#fde047", "#f59e0b", "#ffffff"],
    ["#38bdf8", "#818cf8", "#e0f2fe"],
    ["#f472b6", "#ec4899", "#fbcfe8"],
    ["#34d399", "#10b981", "#d1fae5"],
    ["#fb923c", "#ef4444", "#fef08a"]
  ];

  function init(el) {
    canvas = el;
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    resize();
  }

  function resize() {
    if (!canvas) return;
    canvas.width = canvas.clientWidth || 376;
    canvas.height = canvas.clientHeight || 796;
  }

  function spawnRocket(rx, ry, grand) {
    if (!canvas) return;
    const w = canvas.width || 376, h = canvas.height || 796;
    const tx = w * (rx !== undefined ? rx : (0.18 + Math.random() * 0.64));
    const ty = h * (ry !== undefined ? ry : (0.16 + Math.random() * 0.34));
    const sx = tx + (Math.random() - 0.5) * 65;
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const dur = 0.34 + Math.random() * 0.16;
    rockets.push({ x: sx, y: h + 10, vx: (tx - sx) / dur, vy: (ty - (h + 10)) / dur, life: dur, color: pal[0], pal, grand: !!grand, trail: [] });
  }

  function explode(x, y, pal, grand) {
    const n = grand ? 60 : 42;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.16;
      const spd = (grand ? 110 : 85) + Math.random() * (grand ? 165 : 130);
      sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, color: pal[i % pal.length], size: 2.8 + Math.random() * 2.2, life: 0.78 + Math.random() * 0.5, maxLife: 1.28 });
    }
    for (let c = 0; c < (grand ? 16 : 9); c++) {
      confetti.push({ x, y, vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 60, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 10, w: 6, h: 3.5, color: pal[c % pal.length], life: 1.7 + Math.random() * 0.8 });
    }
    if (window.CaroAudio) window.CaroAudio.playFireworkBoom(grand ? 1.2 : 0.95);
  }

  function showBanner(title, sub, isGrand) {
    const el = document.getElementById("celebrationBanner");
    if (!el) return;
    el.innerHTML = `<div class="cel-title">${title}</div><div class="cel-sub">${sub}</div>`;
    el.className = "celebration-banner show" + (isGrand ? " champion" : "");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => el.classList.remove("show"), isGrand ? 3600 : 2600);
  }

  function launch(title, sub, isGrand) {
    resize();
    timers.forEach(t => clearTimeout(t));
    timers = [];
    showBanner(title, sub, isGrand);
    if (window.CaroAudio) window.CaroAudio.playVictoryFanfare(isGrand);
    const bursts = isGrand ? 10 : 5;
    for (let i = 0; i < bursts; i++) {
      timers.push(setTimeout(() => spawnRocket(0.18 + Math.random() * 0.64, 0.14 + Math.random() * 0.32, isGrand), i * 190));
    }
  }

  function render(dt) {
    if (!ctx || !canvas) return;
    if (!rockets.length && !sparks.length && !confetti.length) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 6) r.trail.shift();
      r.x += r.vx * dt; r.y += r.vy * dt; r.life -= dt;
      ctx.save();
      ctx.strokeStyle = r.color; ctx.lineWidth = 2.5; ctx.shadowColor = r.color; ctx.shadowBlur = 10;
      ctx.beginPath();
      r.trail.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.lineTo(r.x, r.y); ctx.stroke();
      ctx.restore();
      if (r.life <= 0) { explode(r.x, r.y, r.pal, r.grand); rockets.splice(i, 1); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.965; s.vy = s.vy * 0.965 + 150 * dt; s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      const a = Math.max(0, Math.min(1, s.life / (s.maxLife * 0.65)));
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = s.color; ctx.shadowColor = s.color; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.size * (0.45 + 0.55 * a), 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 0.985; c.vy += 170 * dt; c.rot += c.vrot * dt; c.life -= dt;
      if (c.life <= 0) { confetti.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, c.life); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.color; ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h); ctx.restore();
    }
  }

  return { init, resize, launch, render };
})();
