// Lightweight Procedural Audio Engine for CARO MASTER:
// Crisp wooden/stone clack SFX, threat alert chime, soothing 0-KB Melody BGM, and Booming Firework Fanfare!
window.CaroAudio = (function () {
  let ctx = null;
  let musicTimer = null;
  let musicStep = 0;

  // Soothing pentatonic zen-arcade melody (perfect for deep Caro concentration!)
  const MELODY = [
    [523.25, 261.63], [659.25, 0], [783.99, 329.63], [880.00, 0],
    [783.99, 293.66], [659.25, 0], [587.33, 392.00], [523.25, 0],
    [587.33, 220.00], [659.25, 0], [783.99, 261.63], [1046.5, 0],
    [880.00, 349.23], [783.99, 0], [659.25, 392.00], [523.25, 0]
  ];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function sfxOk() {
    return window.CaroState && window.CaroState.data.settings.sfx;
  }

  function playTone(f1, f2, dur, type, vol, delay) {
    if (!sfxOk()) return;
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(f1, t0);
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Crisp realistic wooden/slate Gomoku stone clack ("CẠCH!")
  function playStonePlace(isPlayerX) {
    if (!sfxOk()) return;
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime;
    const base = isPlayerX ? 620 : 510;
    playTone(base, base * 0.35, 0.055, "triangle", 0.24, 0);
    playTone(base * 2.1, base * 0.8, 0.028, "sine", 0.12, 0);

    // Short percussive wood transient
    const len = Math.floor(c.sampleRate * 0.035);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = isPlayerX ? 1450 : 1150;
    const gain = c.createGain();
    gain.gain.value = 0.22;
    src.connect(flt);
    flt.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  function playThreatAlert() {
    playTone(587.33, 880, 0.14, "triangle", 0.14, 0);
    playTone(880, 1174.66, 0.18, "triangle", 0.14, 0.11);
  }

  function playFireworkBoom(scale) {
    if (!sfxOk()) return;
    const c = ensureCtx();
    if (!c) return;
    const s = Math.min(1.4, scale || 1.0);
    const t0 = c.currentTime;
    playTone(135, 34, 0.34, "sine", 0.35 * s, 0);
    playTone(90, 28, 0.42, "triangle", 0.22 * s, 0.02);

    const len = Math.floor(c.sampleRate * 0.35);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.setValueAtTime(1600, t0);
    flt.frequency.exponentialRampToValueAtTime(180, t0 + 0.33);
    const g = c.createGain();
    g.gain.setValueAtTime(0.3 * s, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(t0);
  }

  function playVictoryFanfare(isGrand) {
    const seq = isGrand
      ? [[523.25,0],[659.25,0.10],[783.99,0.20],[1046.5,0.30],[880,0.52],[1046.5,0.68],[1318.5,0.84],[1567.98,1.04]]
      : [[523.25,0],[659.25,0.09],[783.99,0.18],[1046.5,0.28],[1318.5,0.46]];
    seq.forEach(([f, d]) => {
      playTone(f, f * 1.005, 0.22, "sawtooth", 0.09, d);
      playTone(f * 0.5, f * 0.5, 0.22, "triangle", 0.12, d);
    });
    [0, 0.2, 0.4, 0.6].forEach(d => playTone(120, 42, 0.14, "sine", 0.22, d));
  }

  function playLoseTone() {
    [440, 392, 349.23, 293.66].forEach((f, i) => playTone(f, f, 0.22, "triangle", 0.11, i * 0.12));
  }

  function startMusicLoop() {
    if (musicTimer) return;
    musicTimer = setInterval(() => {
      if (!window.CaroState || !window.CaroState.data.settings.music || !ctx || ctx.state !== "running") return;
      const [lead, bass] = MELODY[musicStep % MELODY.length];
      musicStep++;
      const t0 = ctx.currentTime;
      if (lead > 0) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(lead, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.028, t0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + 0.4);
      }
      if (bass > 0) {
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.type = "triangle";
        o2.frequency.setValueAtTime(bass, t0);
        g2.gain.setValueAtTime(0.0001, t0);
        g2.gain.linearRampToValueAtTime(0.022, t0 + 0.04);
        g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
        o2.connect(g2); g2.connect(ctx.destination);
        o2.start(t0); o2.stop(t0 + 0.58);
      }
    }, 360);
  }

  function toggleMusic(on) {
    if (on) { ensureCtx(); startMusicLoop(); }
  }

  window.addEventListener("pointerdown", () => {
    ensureCtx();
    if (window.CaroState && window.CaroState.data.settings.music) startMusicLoop();
  }, { once: true, passive: true });

  return { ensureCtx, playStonePlace, playThreatAlert, playFireworkBoom, playVictoryFanfare, playLoseTone, toggleMusic };
})();
