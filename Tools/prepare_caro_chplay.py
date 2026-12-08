import os
import shutil
from PIL import Image, ImageDraw, ImageFont

ROOT = r"C:\Users\Home\Documents\Codex\App_Co_Caro_Master"
WEB = os.path.join(ROOT, "web")
APP_DIR = os.path.join(ROOT, "android-app")
WWW = os.path.join(APP_DIR, "www")
RES_ICONS = os.path.join(APP_DIR, "res-icons")
ASSETS = os.path.join(ROOT, "Release", "Assets")
DOCS = os.path.join(ROOT, "docs")

os.makedirs(ASSETS, exist_ok=True)
os.makedirs(APP_DIR, exist_ok=True)

def load_font(size):
    for p in (r"C:\Windows\Fonts\segoeuib.ttf", r"C:\Windows\Fonts\arialbd.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def generate_store_graphics():
    # 1. Master 1024x1024 App Icon (Crisp dark navy + notebook grid glow + 3D Cyan X & Ruby O)
    sz = 1024
    img = Image.new("RGBA", (sz, sz), (10, 16, 38, 255))
    d = ImageDraw.Draw(img)
    # Gradient backdrop
    for y in range(sz):
        t = y / sz
        r = int(15 * (1 - t) + 6 * t)
        g = int(28 * (1 - t) + 12 * t)
        b = int(68 * (1 - t) + 28 * t)
        d.line([(0, y), (sz, y)], fill=(r, g, b, 255))

    # Subtle glowing Caro grid inside rounded card
    d.rounded_rectangle([88, 88, sz - 88, sz - 88], radius=165, fill=(248, 246, 238, 255), outline=(56, 189, 248, 255), width=18)
    for k in range(1, 6):
        p = 88 + int((sz - 176) * k / 6)
        d.line([(p, 108), (p, sz - 108)], fill=(147, 197, 253, 180), width=6)
        d.line([(108, p), (sz - 108, p)], fill=(147, 197, 253, 180), width=6)

    # Bold 3D Blue X (top-left) & Bold Red O (bottom-right) + Golden Crown badge
    # X
    d.line([(235, 245), (465, 475)], fill=(29, 78, 216, 255), width=64)
    d.line([(465, 245), (235, 475)], fill=(29, 78, 216, 255), width=64)
    d.line([(235, 235), (465, 465)], fill=(56, 189, 248, 255), width=36)
    d.line([(465, 235), (235, 465)], fill=(56, 189, 248, 255), width=36)
    # O
    d.ellipse([545, 535, 805, 795], outline=(225, 29, 72, 255), width=58)
    d.ellipse([555, 545, 795, 785], outline=(251, 113, 133, 255), width=24)

    # Bottom title ribbon
    d.rounded_rectangle([140, 815, sz - 140, 935], radius=48, fill=(15, 23, 42, 242), outline=(250, 204, 21, 255), width=8)
    f_title = load_font(74)
    txt = "CARO MASTER"
    bb = d.textbbox((0, 0), txt, font=f_title)
    d.text(((sz - (bb[2] - bb[0])) // 2, 832), txt, font=f_title, fill=(254, 240, 138, 255))

    icon1024 = os.path.join(ASSETS, "AppIcon_1024x1024.png")
    icon512 = os.path.join(ASSETS, "AppIcon_512.png")
    img.save(icon1024)
    img.resize((512, 512), Image.Resampling.LANCZOS).save(icon512)

    # Android mipmap densities
    if os.path.exists(RES_ICONS):
        shutil.rmtree(RES_ICONS)
    for folder, px in [("mipmap-mdpi", 48), ("mipmap-hdpi", 72), ("mipmap-xhdpi", 96), ("mipmap-xxhdpi", 144), ("mipmap-xxxhdpi", 192)]:
        od = os.path.join(RES_ICONS, folder)
        os.makedirs(od, exist_ok=True)
        sq = img.resize((px, px), Image.Resampling.LANCZOS)
        sq.save(os.path.join(od, "ic_launcher.png"))
        sq.save(os.path.join(od, "ic_launcher_foreground.png"))
        mask = Image.new("L", (px, px), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, px - 1, px - 1), fill=255)
        rnd = Image.new("RGBA", (px, px), (0, 0, 0, 0))
        rnd.paste(sq, (0, 0), mask)
        rnd.save(os.path.join(od, "ic_launcher_round.png"))

    # 2. Google Play Feature Graphic 1024x500
    fg = Image.new("RGBA", (1024, 500), (10, 18, 42, 255))
    fd = ImageDraw.Draw(fg)
    for y in range(500):
        t = y / 500
        fd.line([(0, y), (1024, y)], fill=(int(18*(1-t)+8*t), int(34*(1-t)+12*t), int(84*(1-t)+30*t), 255))
    mini = img.resize((330, 330), Image.Resampling.LANCZOS)
    fg.paste(mini, (68, 85), mini)
    fd.text((440, 115), "CARO MASTER", font=load_font(76), fill=(254, 240, 138, 255))
    fd.text((442, 212), "AI CUC KHO (THAN CO) & ONLINE 2P", font=load_font(30), fill=(56, 189, 248, 255))
    fd.text((442, 268), "24x24 / 30x30 • Luat VN & Quoc Te", font=load_font(26), fill=(226, 232, 240, 255))
    fd.text((442, 314), "15 The Co Tan Cuoc • Giong Noi Vui Nhon", font=load_font(26), fill=(251, 191, 36, 255))
    fg.save(os.path.join(ASSETS, "FeatureGraphic_1024x500_GooglePlay.png"))
    print("Generated Caro Master AppIcon (1024 & 512), FeatureGraphic (1024x500), and all 5 Android mipmap sets.")

ANDROID_CSS = """html, body {
  position: fixed !important; inset: 0 !important; width: 100% !important; height: 100% !important;
  margin: 0 !important; padding: 0 !important; overflow: hidden !important; display: block !important; background: #070b1a !important;
}
.dev-inspector, .floating-pc-toggle, .hw-btn, .mobile-status-bar, .home-indicator-wrap { display: none !important; }
.workspace-stage, .smartphone-shell, .phone-bezel, .phone-frame {
  position: fixed !important; inset: 0 !important; width: 100% !important; height: 100% !important;
  margin: 0 !important; padding: 0 !important; border: none !important; border-radius: 0 !important; box-shadow: none !important;
}
.screen { padding-top: max(8px, env(safe-area-inset-top, 8px)) !important; padding-bottom: env(safe-area-inset-bottom, 4px) !important; }
"""

def prepare_android_and_docs():
    if os.path.exists(WWW):
        shutil.rmtree(WWW)
    shutil.copytree(WEB, WWW)
    with open(os.path.join(WWW, "android-store.css"), "w", encoding="utf-8") as f:
        f.write(ANDROID_CSS)
    idx_p = os.path.join(WWW, "index.html")
    with open(idx_p, "r", encoding="utf-8") as f:
        html = f.read()
    html = html.replace("</head>", '  <link rel="stylesheet" href="android-store.css" />\n</head>')
    with open(idx_p, "w", encoding="utf-8") as f:
        f.write(html)

    # Also build GitHub Pages /docs (Mobile PWA + privacy.html + iOS/Android test share pages)
    if os.path.exists(DOCS):
        shutil.rmtree(DOCS)
    shutil.copytree(WEB, DOCS)
    shutil.copy(os.path.join(ASSETS, "AppIcon_512.png"), os.path.join(DOCS, "icon-512.png"))

    # Inject iOS/Android Fullscreen PWA metadata into docs/index.html
    docs_idx = os.path.join(DOCS, "index.html")
    with open(docs_idx, "r", encoding="utf-8") as f:
        dhtml = f.read()
    pwa_tags = """  <link rel="manifest" href="./manifest.json" />
  <link rel="apple-touch-icon" href="./icon-512.png" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Caro Master" />
  <meta name="theme-color" content="#0b1126" />
</head>"""
    dhtml = dhtml.replace("</head>", pwa_tags)
    with open(docs_idx, "w", encoding="utf-8") as f:
        f.write(dhtml)

    manifest_json = """{
  "name": "CARO MASTER — Cờ Caro Thần Đạo",
  "short_name": "Caro Master",
  "start_url": "./index.html",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#070b1a",
  "theme_color": "#0b1126",
  "icons": [
    { "src": "./icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
"""
    with open(os.path.join(DOCS, "manifest.json"), "w", encoding="utf-8") as f:
        f.write(manifest_json)

    apk_url = "https://github.com/tiktokntdn-cell/caro-master/releases/download/v1.0.0-test/CARO-MASTER-v1.0.0-AndroidTest.apk"
    common_css = """*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;min-height:100vh;background:radial-gradient(circle at top,#1e293b 0%,#070b1a 72%);color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:20px}
.card{width:100%;max-width:410px;background:rgba(15,23,42,0.92);border:1.5px solid rgba(56,189,248,0.35);border-radius:26px;padding:24px 20px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.6)}
.icon{width:104px;height:104px;border-radius:24px;box-shadow:0 12px 30px rgba(56,189,248,0.35);margin-bottom:12px}
.badge{display:inline-block;padding:5px 12px;border-radius:99px;font-size:11.5px;font-weight:800;margin-bottom:10px}
.badge-ios{background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.5);color:#7dd3fc}
.badge-and{background:rgba(16,185,129,0.2);border:1px solid rgba(16,185,129,0.5);color:#6ee7b7}
h1{font-size:24px;font-weight:800;letter-spacing:0.4px;margin-bottom:6px;background:linear-gradient(135deg,#fde047,#38bdf8);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.sub{font-size:13px;color:#cbd5e1;line-height:1.5;margin-bottom:18px}
.btn{display:block;width:100%;padding:14px 16px;border-radius:15px;font-size:15px;font-weight:800;text-decoration:none;margin-bottom:10px;transition:transform .15s}
.btn:active{transform:scale(0.97)}
.btn-primary{background:linear-gradient(135deg,#0ea5e9,#6366f1);color:#fff;box-shadow:0 10px 26px rgba(14,165,233,0.4)}
.btn-green{background:linear-gradient(135deg,#10b981,#059669);color:#fff;box-shadow:0 10px 26px rgba(16,185,129,0.38)}
.btn-sec{background:rgba(255,255,255,0.09);border:1px solid rgba(255,255,255,0.2);color:#e2e8f0;font-size:13.5px}
.steps{text-align:left;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:14px;margin-top:12px;font-size:12.5px;color:#cbd5e1;line-height:1.6}
.steps b{color:#fef08a}
.foot{margin-top:14px;font-size:11px;color:#94a3b8}"""

    ios_html = f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover" />
  <title>CARO MASTER — Bản Test iPhone / iPad (iOS)</title>
  <link rel="apple-touch-icon" href="./icon-512.png" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="Caro Master" />
  <style>{common_css}</style>
</head>
<body>
  <div class="card">
    <img class="icon" src="./icon-512.png" alt="CARO MASTER" />
    <div><span class="badge badge-ios">🍎 BẢN TEST iPHONE / iPAD (iOS)</span></div>
    <h1>CARO MASTER</h1>
    <p class="sub">Cờ Caro Thần Đạo • AI Thần Cờ v4.3 • 6 BLV (có Tào Tháo &amp; Gia Cát Lượng + Mỏ Hỗn) • 15 Thế Cờ Tàn Cuộc 2–6 nước</p>
    <a class="btn btn-primary" href="./index.html">▶ MỞ GAME CHƠI NGAY</a>
    <div class="steps">
      <b>📲 Cách cài icon ra Màn Hình Chính iPhone (chơi toàn màn hình như App Store):</b><br/>
      1. Bấm nút <b>MỞ GAME CHƠI NGAY</b> ở trên bằng trình duyệt <b>Safari</b>.<br/>
      2. Bấm biểu tượng <b>Chia sẻ (⬆️)</b> ở thanh dưới màn hình.<br/>
      3. Cuộn xuống chọn <b>"Thêm vào MH chính" (Add to Home Screen)</b> → bấm <b>Thêm</b> là xong!
    </div>
    <p class="foot">v1.0.0-test • Chơi miễn phí, hỗ trợ đấu Online tạo phòng mã 4 số</p>
  </div>
</body>
</html>"""

    android_html = f"""<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover" />
  <title>CARO MASTER — Tải Bản Test Android (.APK)</title>
  <link rel="icon" href="./icon-512.png" />
  <style>{common_css}</style>
</head>
<body>
  <div class="card">
    <img class="icon" src="./icon-512.png" alt="CARO MASTER" />
    <div><span class="badge badge-and">🤖 BẢN TEST ANDROID (.APK CHÍNH THỨC)</span></div>
    <h1>CARO MASTER</h1>
    <p class="sub">Cờ Caro Thần Đạo • AI Thần Cờ v4.3 • 6 BLV (có Tào Tháo &amp; Gia Cát Lượng + Mỏ Hỗn) • 15 Thế Cờ Tàn Cuộc 2–6 nước</p>
    <a class="btn btn-green" href="{apk_url}">⬇️ TẢI FILE CÀI ANDROID (.APK MỚI NHẤT)</a>
    <a class="btn btn-sec" href="./index.html">🌐 Hoặc Chơi Ngay Trên Web (Không Cần Cài)</a>
    <div class="steps">
      <b>⚡ Cách cài file .APK trong 10 giây:</b><br/>
      1. Bấm nút <b>TẢI FILE CÀI ANDROID (.APK)</b> ở trên.<br/>
      2. Tải xong bấm <b>Mở file</b> → nếu máy hỏi thì bật <b>"Cho phép cài đặt ứng dụng từ nguồn này"</b> → bấm <b>Cài đặt</b>.<br/>
      3. Mở app <b>CARO MASTER</b> chiến ngay với AI Thần Cờ hoặc tạo phòng Online mã 4 số!
    </div>
    <p class="foot">v1.0.0-test • Đã ký chứng chỉ bảo mật • Không yêu cầu đăng nhập</p>
  </div>
</body>
</html>"""

    with open(os.path.join(DOCS, "install-ios.html"), "w", encoding="utf-8") as f:
        f.write(ios_html)
    with open(os.path.join(DOCS, "install-android.html"), "w", encoding="utf-8") as f:
        f.write(android_html)

    privacy_html = """<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacy Policy — CARO MASTER</title>
<style>body{font-family:system-ui,sans-serif;max-width:740px;margin:32px auto;padding:0 18px;line-height:1.65;color:#1e293b}h1{color:#0f172a}</style></head>
<body>
<h1>Chính Sách Quyền Riêng Tư — CARO MASTER</h1>
<p><b>Cập nhật lần cuối:</b> 06/12/2026 • <b>Ứng dụng:</b> CARO MASTER (<code>com.tiktokntdn.caromaster</code>)</p>
<h2>1. Dữ liệu chúng tôi thu thập</h2>
<p>CARO MASTER hoạt động ưu tiên ngoại tuyến (offline) và <b>không yêu cầu đăng ký tài khoản</b>, không thu thập họ tên thật, số điện thoại hay danh bạ. Điểm Elo, lịch sử thắng thua, biệt danh hiển thị và cài đặt chỉ được lưu cục bộ trên thiết bị của bạn.</p>
<h2>2. Thời tiết &amp; Chơi trực tuyến P2P</h2>
<ul>
<li><b>Thời tiết thực tế:</b> Khi bạn chọn khu vực thời tiết, ứng dụng gửi tọa độ khu vực đó tới Open-Meteo API để hiển thị thời tiết nền. Không có thông tin định danh cá nhân nào được gửi.</li>
<li><b>Chế độ Đấu Online 2 Người:</b> Kết nối ngang hàng WebRTC P2P qua mã phòng 6 số chỉ truyền nước đi cờ và biểu cảm chọc ghẹo trong phiên đấu, không lưu trữ lịch sử trò chuyện trên máy chủ.</li>
</ul>
<h2>3. Quyền riêng tư trẻ em &amp; Liên hệ</h2>
<p>Ứng dụng không thu thập dữ liệu cá nhân của trẻ em dưới 13 tuổi. Mọi thắc mắc vui lòng liên hệ nhà phát triển qua trang ứng dụng trên Google Play.</p>
</body></html>"""
    with open(os.path.join(DOCS, "privacy.html"), "w", encoding="utf-8") as f:
        f.write(privacy_html)

    # package.json & capacitor.config.json
    with open(os.path.join(APP_DIR, "package.json"), "w", encoding="utf-8") as f:
        f.write("""{
  "name": "caro-master-android",
  "version": "1.0.0",
  "description": "CARO MASTER — Grandmaster Caro & Online 2P (Google Play Release)",
  "private": true,
  "dependencies": {
    "@capacitor/android": "^6.2.0",
    "@capacitor/core": "^6.2.0"
  },
  "devDependencies": {
    "@capacitor/cli": "^6.2.0"
  }
}
""")
    with open(os.path.join(APP_DIR, "capacitor.config.json"), "w", encoding="utf-8") as f:
        f.write("""{
  "appId": "com.tiktokntdn.caromaster",
  "appName": "CARO MASTER",
  "webDir": "www",
  "server": { "androidScheme": "https" },
  "android": { "backgroundColor": "#070b1a", "allowMixedContent": false, "webContentsDebuggingEnabled": false }
}
""")
    print("Prepared android-app/ (Capacitor) and docs/ (PWA + privacy.html) cleanly.")

if __name__ == "__main__":
    generate_store_graphics()
    prepare_android_and_docs()
