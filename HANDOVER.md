# CARO MASTER — Project Handover (For New Conversation)

## Quick Project Info
- **Project Path:** `C:\Users\Home\Documents\Codex\App_Co_Caro_Master`
- **Local Preview URL:** `http://127.0.0.1:8892/` (run `python "C:\Users\Home\Documents\Codex\App_Co_Caro_Master\server.py" 8892` if not already running)
- **Companion Game (separate project):** BLOCK CLASSIC (`C:\Users\Home\.gemini\antigravity\scratch\BlockClassic`, backups stored at `C:\Users\Home\Documents\Codex\BlockClassic_BACKUPS`)

## Architecture & Completed Features
- `web/index.html`, `web/styles.css`, `web/js/app.js` — Titanium iPhone Pro side-by-side preview on PC + fullscreen native mobile layout on phone.
- `web/js/caroRules.js` — 15×15 Caro/Gomoku engine supporting **Vietnamese Block-2-Ends rule** (default for VI) & **International 5-in-a-row rule** (default for EN), plus tactical move analyzer (`double_threat`, `four`, `clutch_block`, `open_three`).
- `web/js/aiWorker.js` — Dedicated Web Worker **Grandmaster AI (5 levels up to 🔥 CỰC KHÓ — Thần Cờ)**: Opening Book (Hoa Nguyệt / Phổ Nguyệt) + VCF Solver (12 plies) + Iterative Deepening Alpha-Beta (6 plies) + Zobrist Transposition Table. On Level 5 (Cực Khó): Undo & Hint disabled, 20s/move countdown timer.
- `web/js/online.js` — Real-time Online 2-Player Multiplayer via **PeerJS WebRTC P2P** (6-digit room code + `?join=XXXXXX` invite link + live moves + live voiced taunts + rematch).
- `web/js/puzzles.js` — 15 handcrafted Caro tactical puzzles (`Thế Cờ Tàn Cuộc`).
- `web/js/voice.js` + `Tools/generate_caro_voices.py` — 44 pre-rendered bilingual MP3 voice clips (`web/audio/voices_vi/` using Hoài My Neural + `web/audio/voices_en/` using AnaNeural) + 6 live taunt chips beneath the board.
- `web/js/audio.js` — Procedural stone clack SFX, soothing Melody BGM, and booming firework fanfare.
- `web/js/fireworks.js` — Full-screen celebratory fireworks for Victory, Rank-Up, and #1 Global Leaderboard.
- `web/js/weather.js` — Live Open-Meteo weather-reactive sky + Location Picker (default `Nhơn Trạch, Đồng Nai`).
- `web/js/state.js` & `web/js/i18n.js` — Offline Elo/Rank progression, 4 board themes (`notebook`, `wood`, `jade`, `neon`), Global Leaderboard with country flags, and 🇻🇳 VI / 🇬🇧 EN switcher.

## Next Steps Ready When User Approves
- Playtest feedback & UI/AI fine-tuning (if any).
- Package **CARO MASTER** as Mobile PWA (GitHub Pages) + Signed Android **`.aab`** & **`.apk`** for CH Play via Capacitor + GitHub Actions (same flow as BLOCK CLASSIC).
