// Real-Time Weather-Reactive Sky + Location Picker (Default: Nhơn Trạch, Đồng Nai + Worldwide Search)
window.CaroWeather = (function () {
  const ICONS = ["☀️", "☁️", "🌧️", "⛈️", "⚡", "🌙"];
  const CLASSES = ["weather-sunny", "weather-cloudy", "weather-rain", "weather-heavyrain", "weather-storm", "weather-night"];

  let canvas = null, ctx = null;
  let current = { condition: 0, tempC: null, cityName: "Nhơn Trạch, Đồng Nai", updatedTimeStr: "", isPreview: false, cloudPct: 0, precipMm: 0 };
  let drops = [], clouds = [], stars = [];

  function hhmm() {
    const d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function mapRealWeather(code, isDay, precipMm, cloudPct) {
    if (code >= 95) return 4;
    if (code >= 65 || code === 82 || precipMm >= 4.0) return 3;
    if (precipMm >= 0.4 || (code >= 53 && code <= 63) || (code >= 80 && code <= 81)) return 2;
    if (!isDay) return 5;
    if (code === 3 || code === 45 || code === 48 || cloudPct >= 75) return 1;
    return 0;
  }

  function init(el) {
    canvas = el;
    ctx = canvas.getContext("2d");
    resize();
    for (let i = 0; i < 80; i++) drops.push({ x: Math.random() * 420, y: Math.random() * 820, spd: 280 + Math.random() * 240, len: 10 + Math.random() * 14 });
    for (let i = 0; i < 6; i++) clouds.push({ x: Math.random() * 420, y: 40 + Math.random() * 180, r: 34 + Math.random() * 34, spd: 8 + Math.random() * 10 });
    for (let i = 0; i < 55; i++) stars.push({ x: Math.random() * 420, y: Math.random() * 440, r: 0.9 + Math.random() * 1.5, ph: Math.random() * 6.28 });

    const saved = window.CaroState.data.lastWeather;
    if (saved) current = Object.assign(current, saved);
    notifyUI();
    if (navigator.onLine) syncLive(false);
  }

  function resize() {
    if (!canvas) return;
    canvas.width = canvas.clientWidth || 376;
    canvas.height = canvas.clientHeight || 796;
  }

  async function selectLocation(lat, lon, name) {
    window.CaroState.data.savedLocation = { lat: Number(lat), lon: Number(lon), name };
    window.CaroState.save();
    current.isPreview = false;
    return await fetchMeteo(lat, lon, name);
  }

  async function fetchMeteo(lat, lon, name) {
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${Number(lat).toFixed(4)}&longitude=${Number(lon).toFixed(4)}&current=temperature_2m,weather_code,is_day,precipitation,cloud_cover&timezone=auto`;
      const r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      const cur = j.current;
      const cond = mapRealWeather(cur.weather_code, cur.is_day === 1, cur.precipitation || 0, cur.cloud_cover || 0);
      current = {
        condition: cond,
        tempC: cur.temperature_2m,
        cloudPct: cur.cloud_cover || 0,
        precipMm: cur.precipitation || 0,
        cityName: name,
        updatedTimeStr: hhmm(),
        isPreview: false
      };
      window.CaroState.data.lastWeather = Object.assign({}, current);
      window.CaroState.save();
      notifyUI();
    } catch (e) { notifyUI(); }
    return current;
  }

  async function syncLive(useGps) {
    const saved = window.CaroState.data.savedLocation;
    if (!useGps && saved && typeof saved.lat === "number") {
      return await fetchMeteo(saved.lat, saved.lon, saved.name);
    }
    if (useGps && navigator.geolocation) {
      const pos = await new Promise(res => navigator.geolocation.getCurrentPosition(p => res(p), () => res(null), { timeout: 5000 }));
      if (pos) {
        return await fetchMeteo(pos.coords.latitude, pos.coords.longitude, "GPS");
      }
    }
    return await fetchMeteo(10.7229, 106.8834, "Nhơn Trạch, Đồng Nai");
  }

  async function searchLocations(query) {
    if (!query || query.trim().length < 2) return [];
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=6&language=vi&format=json`);
    if (!r.ok) return [];
    const j = await r.json();
    return (j.results || []).map(item => ({
      name: item.admin1 && item.admin1 !== item.name ? `${item.name}, ${item.admin1}` : item.name,
      country: item.country || "",
      lat: item.latitude,
      lon: item.longitude
    }));
  }

  function setPreview(condIdx) {
    current.condition = condIdx;
    current.isPreview = true;
    notifyUI();
  }

  function notifyUI() {
    const frame = document.getElementById("phoneFrame");
    if (frame) {
      CLASSES.forEach(c => frame.classList.remove(c));
      if (window.CaroState.data.settings.weather) frame.classList.add(CLASSES[current.condition]);
    }
    const names = window.CaroI18n.t("weatherNames");
    const moods = window.CaroI18n.t("weatherMoods");
    const temp = current.tempC !== null && current.tempC !== undefined ? ` ${Math.round(current.tempC)}°C` : "";
    const shortCity = (current.cityName || "").split(",")[0];

    const wIco = document.getElementById("wIcon");
    const wMain = document.getElementById("wMain");
    const wSrc = document.getElementById("wSrc");
    const banner = document.getElementById("weatherMoodBanner");
    if (wIco) wIco.textContent = ICONS[current.condition];
    if (wMain) wMain.textContent = `${names[current.condition]}${temp}`;
    if (wSrc) wSrc.textContent = `📍 ${shortCity}${current.updatedTimeStr ? " • " + current.updatedTimeStr : ""}`;
    if (banner) banner.textContent = `📍 ${current.cityName}${temp} — ${moods[current.condition]}`;
  }

  function render(dt) {
    if (!ctx || !canvas) return;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!window.CaroState.data.settings.weather) return;
    const c = current.condition;
    const now = performance.now() * 0.001;

    if (c === 0) {
      const g = ctx.createRadialGradient(w * 0.85, h * 0.08, 6, w * 0.85, h * 0.08, 175);
      g.addColorStop(0, "rgba(254, 240, 138, 0.85)");
      g.addColorStop(0.4, "rgba(250, 204, 21, 0.25)");
      g.addColorStop(1, "rgba(250, 204, 21, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h * 0.5);
    } else if (c === 5) {
      for (const s of stars) {
        const a = 0.35 + 0.65 * Math.abs(Math.sin(now * 1.6 + s.ph));
        ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(s.x % w, s.y % (h * 0.55), s.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (c === 1 || c === 2 || c === 3 || c === 4) {
      ctx.fillStyle = c === 1 ? "rgba(226,232,240,0.16)" : "rgba(100,116,139,0.22)";
      for (const cl of clouds) {
        cl.x += cl.spd * dt;
        if (cl.x - cl.r * 2 > w) cl.x = -cl.r * 2;
        ctx.beginPath(); ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2); ctx.arc(cl.x + cl.r * 0.7, cl.y + 5, cl.r * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (c === 2 || c === 3 || c === 4) {
      ctx.strokeStyle = "rgba(186,230,253,0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const lim = c === 2 ? 40 : 80;
      for (let i = 0; i < lim; i++) {
        const d = drops[i];
        d.y += d.spd * dt; d.x -= d.spd * 0.14 * dt;
        if (d.y > h) { d.y = -15; d.x = Math.random() * (w + 60); }
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2, d.y + d.len);
      }
      ctx.stroke();
    }
  }

  return { init, resize, selectLocation, syncLive, searchLocations, setPreview, notifyUI, render };
})();
