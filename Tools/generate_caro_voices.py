import asyncio
import os
import edge_tts
from gtts import gTTS

ROOT = r"C:\Users\Home\Documents\Codex\App_Co_Caro_Master"
OUT_VI = os.path.join(ROOT, "web", "audio", "voices_vi")
OUT_EN = os.path.join(ROOT, "web", "audio", "voices_en")

LINES_VI = {
    "threat": [
        "Á à, dính bẫy rồi nha! Nước đôi kìa, đỡ bằng niềm tin đi hihi!",
        "Coi chừng nha, sắp đi bụi tới nơi rồi đó!",
        "Ối giời ơi lộ sơ hở rồi, để con chiếu bí cho coi!",
        "Nước này gắt à nha, suy nghĩ kỹ kẻo toang bây giờ!"
    ],
    "block": [
        "Úi giời ơi nhanh tay dữ, suýt nữa là bay màu rồi đó!",
        "Chặn hay lắm! Tưởng đâu ăn ngon rồi chớ hihi!",
        "Cứu thua ngoạn mục! Tay nghề lên trình thấy rõ nha!",
        "Ái chà, mắt tinh như cú vọ luôn, chặn chuẩn ghê!"
    ],
    "attack": [
        "Woa đánh nước này khét lẹt luôn! Đỉnh quá bạn ơi!",
        "Tấn công tới công chuyện! Ép đối thủ thở không nổi luôn!",
        "Nước cờ xuất sắc! Cố lên sắp thắng rồi đó hihi!",
        "Ghê dữ thần! Đánh kiểu này ai chịu cho nổi trời!"
    ],
    "win": [
        "Trời đất ơi thắng luôn kìa! Đỉnh nóc kịch trần, nhận con làm đệ tử đi!",
        "Quá đỉnh luôn! Thần cờ tái thế là đây chứ đâu hihi!",
        "Chiến thắng thuyết phục! Mười điểm không có nhưng luôn nha!"
    ],
    "lose": [
        "Lêu lêu thua máy rồi! Đánh lại ván nữa gỡ danh dự đi chứ hihi!",
        "Toang thật rồi! Thôi uống miếng nước cho bình tĩnh rồi phục thù nha!",
        "Hihi ai bảo chủ quan làm chi, để Thần Cờ dạy thêm vài chiêu nhé!"
    ],
    # 6 nút chọc ghẹo trực tiếp khi đấu Online & đấu AI!
    "taunt": [
        "Lêu lêu gà quá gà! Đánh kiểu này bao giờ mới thắng được hihi!",
        "Đi lẹ lên bạn ơi, nghĩ gì mà lâu như sắp giải toán đại học vậy trời!",
        "Úi giời ơi hú hồn chim én, tưởng thua tới nơi rồi chớ!",
        "Đỉnh quá đỉnh! Cho một tràng pháo tay luôn nha!",
        "Bớt gáy lại nha, lát nữa lật kèo cho mà xem hihi!",
        "Nước này mà cũng đi được hả? Cười xỉu luôn á trời ơi!"
    ]
}

LINES_EN = {
    "threat": [
        "Aha, walked right into my trap! Double threat incoming, hehe!",
        "Watch out! One wrong move and it's game over!",
        "Ooh, I see an opening! Checkmate vibes right here!"
    ],
    "block": [
        "Whoa, clutch block! You almost got wiped out there, hehe!",
        "Nice save! Sharp eyes like a grandmaster!",
        "Awesome defense! You're not going down easy!"
    ],
    "attack": [
        "Ooh spicy move! Putting on serious pressure now!",
        "Brilliant attack! Keep pushing, victory is close!",
        "Ten out of ten move! Totally unstoppable!"
    ],
    "win": [
        "NO WAY! You actually won! Absolute Caro legend, hehe!",
        "Victory! Teach me your secret moves right now!",
        "Flawless win! Pop the fireworks, champ!"
    ],
    "lose": [
        "Hehe, gotcha! Shake it off and hit rematch!",
        "Oopsie! Grandmaster AI strikes again! Ready for round two?"
    ],
    "taunt": [
        "Hehe, too easy! Is that really your best move?!",
        "Hurry up! Are you writing a thesis over there, hehe?",
        "Whoa, close call! My heart almost stopped!",
        "Brilliant move! Mad respect, champ!",
        "Don't celebrate yet! Watch this comeback, hehe!",
        "Wait, did you really just play there?! Haha!"
    ]
}

async def gen_one(sem, out_dir: str, voice: str, fallback_lang: str, cat: str, idx: int, text: str):
    path = os.path.join(out_dir, f"{cat}_{idx}.mp3")
    if os.path.exists(path) and os.path.getsize(path) > 4000:
        return path, os.path.getsize(path)
    async with sem:
        for _ in range(2):
            try:
                comm = edge_tts.Communicate(text, voice=voice)
                await asyncio.wait_for(comm.save(path), timeout=6.0)
                sz = os.path.getsize(path)
                if sz > 3500:
                    return path, sz
            except Exception:
                await asyncio.sleep(0.25)
        await asyncio.to_thread(lambda: gTTS(text, lang=fallback_lang).save(path))
        return path, os.path.getsize(path)

async def main():
    os.makedirs(OUT_VI, exist_ok=True)
    os.makedirs(OUT_EN, exist_ok=True)
    sem = asyncio.Semaphore(5)
    tasks = []
    for cat, arr in LINES_VI.items():
        for idx, text in enumerate(arr):
            tasks.append(gen_one(sem, OUT_VI, "vi-VN-HoaiMyNeural", "vi", cat, idx, text))
    for cat, arr in LINES_EN.items():
        for idx, text in enumerate(arr):
            tasks.append(gen_one(sem, OUT_EN, "en-US-AnaNeural", "en", cat, idx, text))
    res = await asyncio.gather(*tasks)
    total = sum(sz for _, sz in res)
    print(f"Generated {len(res)} Caro VI+EN MP3 clips, total = {total/1024:.1f} KB", flush=True)

if __name__ == "__main__":
    asyncio.run(main())
