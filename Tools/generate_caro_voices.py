import asyncio
import os
import shutil
import edge_tts
from gtts import gTTS

ROOT = r"C:\Users\Home\Documents\Codex\App_Co_Caro_Master"
AUDIO_ROOT = os.path.join(ROOT, "web", "audio")

# 4 Distinct Commentator Personas per language (1 fixed voice per match, rotating across matches!)
VOICES_VI = {
    "vi_hoaimy":  ("vi-VN-HoaiMyNeural",  "+4%",  "+0Hz"),   # BLV Nữ Hoài My
    "vi_namminh": ("vi-VN-NamMinhNeural", "+4%",  "+0Hz"),   # BLV Nam Minh
    "vi_nhi":     ("vi-VN-HoaiMyNeural",  "+10%", "+26Hz"),  # BLV Em Bé Nhí
    "vi_suphu":   ("vi-VN-NamMinhNeural", "-6%",  "-16Hz"),  # BLV Sư Phụ Cờ
}

VOICES_EN = {
    "en_ana":   ("en-US-AnaNeural",   "+4%", "+0Hz"),   # Commentator Ana
    "en_guy":   ("en-US-GuyNeural",   "+4%", "+0Hz"),   # Commentator Guy
    "en_aria":  ("en-US-AriaNeural",  "+6%", "+6Hz"),   # Commentator Aria
    "en_brian": ("en-US-BrianNeural", "-4%", "-8Hz"),   # Grandmaster Brian
}

LINES_VI = {
    "start": [
        "Ván cờ mới bắt đầu! Chuẩn bị tinh thần đối đầu Thần Cờ nào!",
        "Khai cuộc cực căng! Hôm nay ai sẽ là chủ nhân bàn cờ đây?",
        "Chào mừng cao thủ trở lại! Mời đi nước đầu tiên thật khét nhé!",
        "Chuông reo vào trận! Đừng chớp mắt kẻo dính bẫy từ sớm đó nha!",
        "Một ván đấu mới lại mở ra! Bình tĩnh, tự tin và tung tuyệt chiêu thôi!",
        "Sẵn sàng chưa cao thủ? Để xem trận này ai mới là người cười cuối cùng!"
    ],
    "threat": [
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
    "block": [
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
    "attack": [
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
    "win": [
        "Trời đất ơi thắng luôn kìa! Đỉnh nóc kịch trần, bái phục bái phục!",
        "Quá đỉnh luôn! Thần cờ tái thế là đây chứ đâu!",
        "Chiến thắng thuyết phục! Mười điểm không có nhưng luôn nha!",
        "Nổ pháo bông ăn mừng thôi! Trận đấu quá mãn nhãn!",
        "Hạ gục đối thủ quá gọn gàng! Xứng danh đệ nhất kỳ thủ!",
        "Tuyệt đối điện ảnh! Một chiến thắng đi vào lịch sử bàn cờ!",
        "Không thể tin nổi, thắng quá đẹp! Ai dám thách đấu tiếp nào?",
        "Vô địch thiên hạ! Phong độ hôm nay đúng là không ai cản nổi!"
    ],
    "lose": [
        "Lêu lêu thua rồi nha! Đánh lại ván nữa gỡ danh dự đi chứ!",
        "Toang thật rồi! Thôi uống miếng nước cho bình tĩnh rồi phục thù nha!",
        "Ai bảo chủ quan làm chi, để Thần Cờ dạy thêm vài chiêu nhé!",
        "Thất bại là mẹ thành công! Bấm đấu lại làm ván phục hận ngay thôi!",
        "Suýt nữa thì thắng rồi, tiếc quá trời! Làm lại ván mới nha!",
        "Hôm nay Thần Cờ hơi gắt, nhưng trận sau chắc chắn bạn sẽ lật kèo!",
        "Bị bắt bài phút cuối rồi! Rút kinh nghiệm rồi vào gỡ điểm nào!",
        "Thua keo này ta bày keo khác! Cao thủ không bao giờ bỏ cuộc!"
    ],
    "taunt": [
        "Lêu lêu gà quá gà! Đánh kiểu này bao giờ mới thắng được!",
        "Đi lẹ lên bạn ơi, nghĩ gì mà lâu như sắp giải toán đại học vậy trời!",
        "Úi giời ơi hú hồn chim én, tưởng thua tới nơi rồi chớ!",
        "Đỉnh quá đỉnh! Cho một tràng pháo tay luôn nha!",
        "Bớt gáy lại nha, lát nữa lật kèo cho mà xem!",
        "Nước này mà cũng đi được hả? Cười xỉu luôn á trời ơi!"
    ]
}

LINES_EN = {
    "start": [
        "New match begins! Time to test your skills against the Caro God!",
        "Opening move! Let's see who rules the board today!",
        "Welcome back, challenger! Show us your sharpest strategy!",
        "Game on! Stay sharp and watch out for hidden traps!",
        "Fresh board, fresh battle! Ready to make history?",
        "Let the mind games begin! May the best tactician win!"
    ],
    "threat": [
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
    "block": [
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
    "attack": [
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
    "win": [
        "No way! You actually won! Absolute Caro legend!",
        "Victory! Teach me your secret moves right now!",
        "Flawless win! Pop the fireworks, champion!",
        "What a masterpiece! Pure tactical domination!",
        "Checkmate in style! Nobody can stop you today!",
        "Bow down to the new Caro sovereign! Incredible game!",
        "Stunning victory! That final blow was pure cinema!",
        "Unbelievable win! You just conquered the board!"
    ],
    "lose": [
        "Hehe, gotcha! Shake it off and hit rematch!",
        "Oopsie! Grandmaster AI strikes again! Ready for round two?",
        "Tough break! Grab a breath and come back stronger!",
        "So close yet so far! Time for an instant revenge match!",
        "Caught in the endgame trap! Rematch to reclaim your honor!",
        "The Caro God showed no mercy! Dare to try again?",
        "Almost had it! Adjust your opening and strike back!",
        "Defeat is just training! Jump back in and take the crown!"
    ],
    "taunt": [
        "Hehe, too easy! Is that really your best move?!",
        "Hurry up! Are you writing a thesis over there?",
        "Whoa, close call! My heart almost stopped!",
        "Brilliant move! Mad respect, champ!",
        "Don't celebrate yet! Watch this comeback!",
        "Wait, did you really just play there?! Haha!"
    ]
}

async def gen_one(sem, out_dir, voice, rate, pitch, fallback_lang, cat, idx, text):
    path = os.path.join(out_dir, f"{cat}_{idx}.mp3")
    if os.path.exists(path) and os.path.getsize(path) > 3500:
        return path, os.path.getsize(path), False
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, voice=voice, rate=rate, pitch=pitch)
                await asyncio.wait_for(comm.save(path), timeout=10.0)
                sz = os.path.getsize(path)
                if sz > 3000:
                    return path, sz, True
            except Exception:
                await asyncio.sleep(0.35 * (attempt + 1))
        await asyncio.to_thread(lambda: gTTS(text, lang=fallback_lang).save(path))
        return path, os.path.getsize(path), True

async def main():
    # Clean legacy folders so APK doesn't carry unused duplicate MP3s
    for old in ("voices_vi", "voices_en"):
        old_p = os.path.join(AUDIO_ROOT, old)
        if os.path.exists(old_p):
            shutil.rmtree(old_p)

    sem = asyncio.Semaphore(12)
    tasks = []

    for pack_id, (voice, rate, pitch) in VOICES_VI.items():
        out_dir = os.path.join(AUDIO_ROOT, pack_id)
        os.makedirs(out_dir, exist_ok=True)
        for cat, arr in LINES_VI.items():
            for idx, text in enumerate(arr):
                tasks.append(gen_one(sem, out_dir, voice, rate, pitch, "vi", cat, idx, text))

    for pack_id, (voice, rate, pitch) in VOICES_EN.items():
        out_dir = os.path.join(AUDIO_ROOT, pack_id)
        os.makedirs(out_dir, exist_ok=True)
        for cat, arr in LINES_EN.items():
            for idx, text in enumerate(arr):
                tasks.append(gen_one(sem, out_dir, voice, rate, pitch, "en", cat, idx, text))

    print(f"Generating {len(tasks)} neural MP3 voice clips across 8 commentator packs (4 VI + 4 EN)...", flush=True)
    res = await asyncio.gather(*tasks)
    total = sum(sz for _, sz, _ in res)
    created = sum(1 for _, _, c in res if c)
    print(f"DONE! Total={len(res)} clips ({created} newly generated), total size={total/1024/1024:.2f} MB", flush=True)

if __name__ == "__main__":
    asyncio.run(main())
