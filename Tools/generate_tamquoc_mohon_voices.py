import asyncio
import os
import edge_tts
from gtts import gTTS

ROOT = r"C:\Users\Home\Documents\Codex\App_Co_Caro_Master"
AUDIO_ROOT = os.path.join(ROOT, "web", "audio")

# 4 Standard Commentators + 2 Legendary Tam Quốc Commentators (Tào Tháo & Gia Cát Lượng!)
STD_VOICES_VI = {
    "vi_hoaimy":  ("vi-VN-HoaiMyNeural",  "+4%",  "+0Hz"),
    "vi_namminh": ("vi-VN-NamMinhNeural", "+4%",  "+0Hz"),
    "vi_nhi":     ("vi-VN-HoaiMyNeural",  "+10%", "+26Hz"),
    "vi_suphu":   ("vi-VN-NamMinhNeural", "-6%",  "-16Hz"),
}
STD_VOICES_EN = {
    "en_ana":   ("en-US-AnaNeural",   "+4%", "+0Hz"),
    "en_guy":   ("en-US-GuyNeural",   "+4%", "+0Hz"),
    "en_aria":  ("en-US-AriaNeural",  "+6%", "+6Hz"),
    "en_brian": ("en-US-BrianNeural", "-4%", "-8Hz"),
}

# Savage Mỏ Hỗn additions for all 4 standard commentators (blunder + quick_lose)
MOHON_VI = {
    "blunder": [
        "Trời ơi đi nước gì mà ngáo ngơ dữ vậy trời?! Nhắm mắt bấm đại hay gì?!",
        "Á à, nước cờ đi vào lòng đất luôn! Cho máy thắng sớm đỡ mất thời gian hả?!",
        "Ủa alo não để quên ở nhà hả bạn ơi?! Đánh kiểu này gà công nghiệp còn cười cho!",
        "Nước này mà cũng dám đặt xuống bàn cờ hả? Đúng là thiên tài tự hủy!",
        "Chết cười! Mắt để làm cảnh hay sao mà không thấy máy treo bốn quân ngay trước mặt vậy?!",
        "Bái phục luôn, đánh nước cờ mở cửa mời Thần Cờ vào nhà ăn cỗ!",
        "Trời đất ơi đi nước tấu hài cực mạnh! Khán giả cười muốn rớt ghế luôn kìa!",
        "Đánh ẩu thế này thì có cho đi lại mười nước cũng vẫn toang thôi bạn ơi!"
    ],
    "quick_lose": [
        "Trời ơi mới đánh được có mấy nước đã bay màu rồi! Nhanh hơn cả pha mì gói nữa!",
        "Chưa kịp nóng máy đã nằm sàn rồi bạn ơi! Về luyện cấp Dễ thêm đi nha!",
        "Thua tốc hành kỷ lục thế giới luôn! Máy chưa kịp đổ giọt mồ hôi nào kìa!",
        "Ối giời ơi, tưởng cao thủ phương nào, hóa ra vào góp vui đúng mười giây rồi đi bụi!",
        "Thua nhanh cỡ này thì đừng khoe ai nha, quê muốn đội quần luôn á!",
        "Hú hồn, mới chớp mắt cái đã hết ván rồi! Đánh kiểu gì mà mỏng như bánh tráng vậy trời!",
        "Chúc mừng bạn vừa lập kỷ lục thua nhanh nhất lịch sử Cờ Caro! Đấu lại gỡ nhục đi nào!",
        "Lêu lêu chưa tới mười lăm nước đã đầu hàng vô điều kiện! Quá yếu đuối!"
    ]
}

MOHON_EN = {
    "blunder": [
        "Whoa, what on earth was that move?! Did you close your eyes and tap randomly?!",
        "Oof, straight into the abyss! Trying to donate a free win or what?!",
        "Hello, did you leave your brain on the charger today?! Even a rookie is laughing!",
        "You actually placed a stone there?! Truly a masterclass in self-destruction!",
        "Haha, are your eyes just for decoration?! There is a giant four right in front of you!",
        "Respect! Rolling out the red carpet for the Caro God to walk right in!",
        "Pure comedy move! The whole crowd just fell out of their chairs laughing!",
        "Playing this carelessly, even ten undos could not save this board!"
    ],
    "quick_lose": [
        "Wait, wiped out already?! That was faster than making instant noodles!",
        "Game over before warming up! Maybe go practice on Easy mode first, hehe!",
        "World record speedrun defeat! The AI did not even break a single sweat!",
        "Thought a grandmaster walked in, turns out it was a ten-second cameo!",
        "Please do not tell your friends you lost that fast, way too embarrassing!",
        "I blinked once and the match was over! Paper-thin defense right there!",
        "Congrats on setting the fastest defeat record in Caro history! Hit rematch now!",
        "Under fifteen moves and already crushed! Too soft, come back stronger!"
    ]
}

# Legendary Character Pack 1: ⚔️ TÀO THÁO (Bá Đạo Tam Quốc + Mỏ Hỗn!)
TAOTHAO_VI = {
    "start": [
        "Ha ha ha! Tào Mạnh Đức ta đây! Thà ta phụ thiên hạ, quyết không để thiên hạ phụ ta! Xuất quân!",
        "Kẻ nào dám cầm quân đấu trí với Tào Tháo ta? Hôm nay cô gia sẽ cho ngươi biết thế nào là bá đạo!",
        "Rượu đã rót nóng, bàn cờ đã bày xong! Xem ngươi trụ nổi mấy hiệp trước Tào thừa tướng!",
        "Dưới trướng ta mãnh tướng như mây, còn ngươi có bản lĩnh gì mau tung hết ra xem nào!"
    ],
    "threat": [
        "Ha ha ha! Trúng kế của Tào Tháo ta rồi! Đạo quân này chém tới, ngươi đỡ bằng cách nào?!",
        "Thế như chẻ tre! Tào gia đại quân đã vây kín bốn bề, mau quỳ xuống hàng đi!",
        "Ngươi tưởng có thể toàn mạng rút lui sao? Nước đôi chí mạng đã giăng sẵn rồi!",
        "Cẩn thận cái đầu trên cổ ngươi đấy! Một nước nữa thôi là tan tác cả cơ đồ!",
        "Cô gia chỉ mới ra ba phần công lực mà ngươi đã cuống cuồng thế kia à?! Ha ha ha!",
        "Sơ hở lộ rõ mười mươi! Ta không nương tay đâu, tiếp chiêu đi!"
    ],
    "block": [
        "Hừ! Ngươi cũng có chút mưu mẹo đấy, chặn được đòn này của Tào Tháo ta!",
        "Khá lắm! Quả nhiên là anh hùng đáng gờm, không uổng công cô gia đích thân xuất trận!",
        "Chặn hay đấy! Nhưng một bước cản phá này chưa đủ để cứu vãn đại cục đâu!",
        "Ái chà, phản ứng nhanh như Triệu Tử Long vậy! Đáng khen, đáng khen!",
        "Tạm tha cho ngươi sống thêm vài nước nữa! Xem ngươi đỡ nổi đợt tấn công sau không!",
        "Bản lĩnh không tồi! Lâu lắm rồi Tào Mạnh Đức mới gặp đối thủ cứng cựa thế này!"
    ],
    "attack": [
        "Ồ! Dám phản công lại Tào thừa tướng cơ à? Dũng khí đáng nể đấy!",
        "Nước cờ này có chút khí phách của Quan Vân Trường! Làm ta bắt đầu hứng thú rồi đấy!",
        "Tốt lắm! Đánh thế này mới xứng làm đối thủ uống rượu luận anh hùng với ta!",
        "Hừm, mũi công sắc bén đấy! Để xem ngươi có xuyên thủng nổi phòng tuyến Tào gia không!",
        "Khá khen! Một đường cờ hiểm hóc, suýt chút nữa làm cô gia giật mình!",
        "Dám tiến thẳng vào trung quân của ta à? Gan to bằng trời đấy!"
    ],
    "blunder": [
        "Ha ha ha! Đánh nước cờ ngu ngốc thế này, nếu là tướng dưới trướng ta đã lôi ra chém đầu từ lâu rồi!",
        "Trời ơi đánh gì mà ngáo ngơ như Viên Thiệu vậy?! Tự dâng thành trì cho Tào Tháo ta à?!",
        "Đầu óc ngươi để đâu thế?! Bỏ mặc nước bốn ngay trước mắt mà đi đánh tận đẩu tận đâu!",
        "Cười muốn vỡ bụng! Nước cờ đi vào lòng đất thế này mà cũng đòi luận anh hùng sao?!",
        "Đánh ẩu thế này thì có mười cái mạng cũng không đủ cho cô gia chém đâu! Ha ha ha!",
        "Thật thất vọng! Tưởng gặp kỳ tài thiên hạ, hóa ra chỉ là gã đánh cờ nhắm mắt bấm bừa!"
    ],
    "quick_lose": [
        "Ha ha ha! Chưa kịp uống cạn chén rượu nóng mà ngươi đã tan tác quân sĩ rồi sao? Quá tầm thường!",
        "Thua nhanh như Lã Bố mất Từ Châu vậy! Còn mặt mũi nào xưng anh hùng thiên hạ?!",
        "Mới mấy nước đã quỳ gối đầu hàng! Về nhà chăn vịt thêm mười năm nữa rồi quay lại gặp ta!",
        "Tào Tháo ta còn chưa kịp rút gươm mà ngươi đã tự bay màu rồi! Đúng là trò cười thiên hạ!"
    ],
    "win": [
        "Khá lắm! Đánh bại được cả Tào Tháo ta, thiên hạ anh hùng chỉ có ngươi và cô gia thôi!",
        "Ha ha ha! Thua tâm phục khẩu phục! Ngươi có muốn về làm quân sư cho Tào gia không?!",
        "Tuyệt đỉnh mưu lược! Ván này cô gia thua nhưng ván sau nhất định đoạt lại giang sơn!",
        "Bái phục! Đường cờ này quả thật thần quỷ khó lường!"
    ],
    "lose": [
        "Ha ha ha! Thiên hạ này cuối cùng vẫn nằm trong tay Tào Tháo ta! Đấu lại nếu còn gan!",
        "Thua dưới tay Tào thừa tướng cũng là vinh dự của ngươi rồi! Về luyện thêm đi nhé!",
        "Bại trận rồi sao? Đừng khóc, uống chén rượu rồi tái chiến với cô gia nào!",
        "Kẻ thức thời mới là trang tuấn kiệt! Mau nhận thua rồi đánh ván mới gỡ danh dự đi!"
    ],
    "taunt": [
        "Ha ha ha! Gà mờ thế này mà cũng dám thách đấu Tào Tháo ta sao?!",
        "Đi nhanh lên! Ngươi định nghĩ tới lúc tóc bạc trắng luôn à?!",
        "Hú hồn! Tưởng đại quân tan vỡ tới nơi rồi chứ!",
        "Khá khen! Đáng mặt anh hùng thiên hạ!",
        "Đừng vội đắc ý! Lát nữa cô gia lật ngược càn khôn cho mà xem!",
        "Đánh nước gì mà buồn cười thế kia?! Quân đâu, lôi ra ngoài cho ta!"
    ]
}

# Legendary Character Pack 2: 🪶 GIA CÁT LƯỢNG (Quân Sư Thâm Thúy + Cà Khịa Cực Thâm!)
KHONGMINH_VI = {
    "start": [
        "Bần đạo Gia Cát Lượng xin chào! Bát Trận Đồ đã bày sẵn, mời tướng quân nhập trận!",
        "Phe phẩy quạt lông xem thiên văn, hôm nay bàn cờ tất có biến lớn! Xin mời tiên thủ!",
        "Thần cơ diệu toán, liệu sự như thần! Để xem tướng quân có phá nổi trận pháp của Khổng Minh không!",
        "Gió Đông sắp nổi rồi! Mời cao thủ hạ quân, bần đạo đã tính sẵn ba nước tiếp theo!"
    ],
    "threat": [
        "Ha ha, tướng quân đã bước chân vào Bát Trận Đồ rồi! Đứng ở đó mà xem đường nào thoát được!",
        "Bần đạo đã sớm bấm quẻ biết trước nước này! Lưới trời lồng lộng, chạy đằng trời!",
        "Gió Đông đã thổi! Một mồi lửa nữa thôi là cả chiến thuyền của ngươi thành tro bụi!",
        "Thế cờ đã định! Tướng quân có thấy hai mũi tên đang chĩa thẳng vào tử huyệt không?",
        "Tướng quân trúng kế điệu hổ ly sơn rồi! Cẩn thận nước đôi chí mạng ngay trước mắt!",
        "Mưu sự tại nhân, thành sự tại Khổng Minh! Mau nghĩ cách cứu vãn đi nào!"
    ],
    "block": [
        "Ồ, tướng quân mắt sáng như sao, nhìn thấu được cả diệu kế của bần đạo!",
        "Chặn chuẩn lắm! Không hổ danh cao thủ, phá được một cánh của Bát Trận Đồ rồi!",
        "Rất tỉnh táo! Nếu chậm một nhịp thôi là trận này đã ngã ngũ rồi đấy!",
        "Khá khen cho pha phòng thủ xuất thần! Khổng Minh ta đành phải đổi kế khác vậy!",
        "Bình tĩnh như núi Thái Sơn! Quả là một nước chặn đẹp như tranh vẽ!",
        "Tướng quân có cốt cách của Tư Mã Ý đấy, thủ chặt quá không dễ gì xuyên qua!"
    ],
    "attack": [
        "Ái chà, đường cờ sắc sảo quá! Tướng quân đang mượn gió bẻ măng rất tài tình!",
        "Một nước công hiểm hóc! Quạt lông của bần đạo cũng phải phe phẩy nhanh hơn rồi đấy!",
        "Tuyệt diệu! Lấy công làm thủ, ép thế rất đẹp mắt!",
        "Không ngờ tướng quân cũng tinh thông binh pháp đến vậy! Nước cờ mười điểm!",
        "Mũi tiến công như rồng cuộn hổ ngồi! Trận đấu càng lúc càng thú vị rồi!",
        "Diệu kế! Tướng quân đang từng bước khép chặt vòng vây rồi đấy!"
    ],
    "blunder": [
        "Ôi chao, tướng quân đánh nước này quả thật khiến bần đạo cười rơi cả quạt lông! Bỏ thành trống mà chạy sao?!",
        "Bần đạo tưởng ngươi bày mưu sâu kế hiểm, hóa ra chỉ là đánh ẩu tự chui đầu vào rọ!",
        "Ái chà chà, nước cờ ngớ ngẩn thế này đến cả Trương Phi say rượu cũng không thèm đi!",
        "Bần đạo bấm quẻ trăm năm chưa từng thấy ai tự hủy ngoạn mục như tướng quân cả!",
        "Tướng quân quên mang não ra trận hay sao mà bỏ trống nước bốn ngay trước mắt vậy?!",
        "Đánh kiểu nhắm mắt đưa chân thế này thì thần tiên cũng không cứu nổi tướng quân đâu!"
    ],
    "quick_lose": [
        "Trời sinh Du sao còn sinh Lượng? Mới mươi nước đã vỡ trận thế này, tướng quân về đọc lại binh pháp đi thôi!",
        "Không Thành Kế còn chưa kịp dùng mà tướng quân đã bại trận sớm thế sao? Thật đáng tiếc, đáng tiếc!",
        "Nhanh quá! Bần đạo mới phe phẩy được ba cái quạt mà quân tướng nhà ngươi đã tan tác hết rồi!",
        "Thua tốc hành thế này mà cũng đòi phá Bát Trận Đồ sao? Thôi đấu lại ván nữa để Khổng Minh chỉ giáo!"
    ],
    "win": [
        "Thiên tài! Phá được cả Bát Trận Đồ của Gia Cát Lượng, bần đạo xin bái phục sát đất!",
        "Quá xuất sắc! Trí tuệ của tướng quân hôm nay sáng hơn cả ánh trăng đêm Xích Bích!",
        "Khổng Minh ta tính trăm nước vẫn sót một nước của ngươi! Chiến thắng hoàn toàn xứng đáng!",
        "Tuyệt mỹ! Xứng danh đệ nhất quân sư bàn cờ thiên hạ!"
    ],
    "lose": [
        "Mọi thứ đều nằm trong tính toán của Khổng Minh! Mời tướng quân uống chén trà rồi phục thù!",
        "Cờ tàn đã định, gió Đông thuộc về bần đạo! Hãy bấm đấu lại để phá giải thế cờ này!",
        "Thua một ván để ngộ ra mười kế hay! Tướng quân đừng nản chí, ta chờ ngươi ở ván sau!",
        "Bát Trận Đồ quả nhiên lợi hại phải không? Tái chiến ngay xem lần này ngươi có phá được không!"
    ],
    "taunt": [
        "Bần đạo nhìn qua đã thấy ngươi non tay quá rồi, về luyện thêm đi thôi!",
        "Tướng quân suy nghĩ lâu thế, định đợi gió Đông sang năm mới đi quân à?!",
        "Úi chà, hú hồn! Suýt nữa thì rơi mất cây quạt lông quý giá của bần đạo!",
        "Tuyệt diệu! Một nước cờ xứng đáng ghi vào sử sách!",
        "Chớ vội mừng sớm, cẩm nang diệu kế của Khổng Minh vẫn còn chưa mở đâu!",
        "Nước cờ gì mà kỳ cục thế kia? Cười xỉu cả tam quân rồi tướng quân ơi!"
    ]
}

# English versions for Warlord Cao Cao & Strategist Zhuge Liang
CAOCAO_EN = {
    "start": [
        "Hahaha! Warlord Cao Cao commands this board! Let us see if you are worthy of my time!",
        "Pour the warm wine! Let us see how many moves you survive against my imperial army!",
        "I would rather betray the world than let the world betray me! Make your opening move!",
        "Bold challenger! Show me your sharpest blade on this battlefield!"
    ],
    "threat": [
        "Hahaha! Walked straight into Cao Cao's ambush! How will you block this double threat?!",
        "My army surrounds you on all sides! Kneel and surrender now!",
        "Watch your head! One more move and your entire kingdom falls!",
        "I am only using thirty percent of my power and you are already panicking!"
    ],
    "block": [
        "Hmph! Not bad at all! You actually blocked Cao Cao's strike!",
        "Impressive reflexes! Worthy of drinking wine and talking tactics with me!",
        "A solid defense, yet it only delays your inevitable defeat!",
        "Sharp eyes! You survived this round, now prepare for the next wave!"
    ],
    "attack": [
        "Ooh, daring to counter-attack Warlord Cao Cao?! I admire your courage!",
        "A fierce strike! Now this battle is finally getting exciting!",
        "Brilliant offense! Almost made me spill my wine!",
        "Charging right into my main camp? Bold strategy, warrior!"
    ],
    "blunder": [
        "Hahaha! What a foolish blunder! If you were my general, I would have you fired on the spot!",
        "Did you close your eyes?! Handing over your entire fortress for free?!",
        "Pure comedy! Playing like that and still calling yourself a hero?!",
        "Leaving a giant four wide open right in front of your face?! Unbelievable!"
    ],
    "quick_lose": [
        "Hahaha! Crushed before my wine even cooled down! Far too weak!",
        "Fastest collapse in Three Kingdoms history! Go train for ten more years!",
        "I barely drew my sword and your army already vanished! Hit rematch if you dare!",
        "Under fifteen moves and completely wiped out! How embarrassing!"
    ],
    "win": [
        "Incredible! You actually outsmarted Cao Cao! Truly a legend under heaven!",
        "I accept defeat! Will you join my empire as chief strategist?!",
        "A stunning victory! Enjoy it, for I shall reclaim the throne next match!"
    ],
    "lose": [
        "Hahaha! The board belongs to Warlord Cao Cao! Rematch if you still have nerve!",
        "Losing to a conqueror is no shame! Come back stronger next round!",
        "Kneel before imperial tactics! Ready for another lesson?"
    ],
    "taunt": [
        "Hahaha! Too easy! Is that all you have?!",
        "Hurry up! Are you waiting for the next dynasty to play?!",
        "Whoa, close call! My armor nearly cracked!",
        "Respect! A move worthy of a true hero!",
        "Do not celebrate yet! Watch Cao Cao flip this whole battlefield!",
        "What a hilarious move! Guards, escort this comedian out!"
    ]
}

ZHUGE_EN = {
    "start": [
        "Greetings, I am Zhuge Liang. The Eight Formations Maze is set. Please make your move.",
        "Gently waving my feather fan, I have already foreseen three moves ahead. Begin!",
        "The East Wind rises today! Let us see if you can break my grand strategy!",
        "Welcome, tactician. Step into the labyrinth and test your wisdom!"
    ],
    "threat": [
        "Aha, you have stepped right into the Eight Formations! No escape from here!",
        "Just as I predicted! The East Wind blows and your fleet is in danger!",
        "A deadly pincer trap is closing in. Can you read the hidden fork?",
        "Everything goes according to my silk scroll! Think very carefully now!"
    ],
    "block": [
        "Ah, sharp vision! You saw straight through my stratagem!",
        "Well defended! Calm as Mount Tai under pressure!",
        "Splendid block! I shall have to open my second secret scroll now!",
        "Impressive! You found the single square that saves your army!"
    ],
    "attack": [
        "Magnificent strike! You are borrowing arrows with great skill!",
        "A razor-sharp attack! Even my feather fan is moving faster now!",
        "Masterful tempo! Turning defense into a lethal offensive wave!",
        "Truly worthy of the Art of War! Ten out of ten move!"
    ],
    "blunder": [
        "Oh dear, that blunder nearly made me drop my feather fan! Walking straight into the trap?!",
        "I expected deep strategy, not a self-destructing move right in front of a four!",
        "Did you forget to read the Art of War today?! Even a foot soldier spotted that threat!",
        "A hilarious misstep! Not even the Empty Fort Strategy can save that move!"
    ],
    "quick_lose": [
        "Collapsed in barely a dozen moves?! Please return and study the Art of War first!",
        "I only waved my fan three times and your entire formation already crumbled!",
        "I did not even need my secret scrolls! That defeat was lightning fast!",
        "Too hasty, young general! Hit rematch and let me teach you patience!"
    ],
    "win": [
        "Extraordinary! You broke my Eight Formations Maze! I bow in total respect!",
        "Brilliant victory! Your wisdom shines brighter than the moon at Red Cliffs!",
        "Even Zhuge Liang could not foresee that masterstroke! Well played, champion!"
    ],
    "lose": [
        "All according to calculation! Take a sip of tea and try breaking my maze again!",
        "The East Wind favored wisdom today. Hit rematch to challenge the labyrinth!",
        "Every defeat reveals ten new lessons. Ready for your comeback?"
    ],
    "taunt": [
        "Still a bit green, young general! Keep practicing!",
        "Taking so long? Waiting for next year's East Wind to place a stone?!",
        "Oh my, what a close call! Almost dropped my feather fan!",
        "Splendid move! Worthy of the history books!",
        "Do not celebrate early, my final silk scroll is still unopened!",
        "What a peculiar move! Even the whole camp is chuckling!"
    ]
}

async def gen_one(sem, out_dir, voice, rate, pitch, fallback_lang, cat, idx, text):
    path = os.path.join(out_dir, f"{cat}_{idx}.mp3")
    if os.path.exists(path) and os.path.getsize(path) > 3200:
        return path, os.path.getsize(path), False
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, voice=voice, rate=rate, pitch=pitch)
                await asyncio.wait_for(comm.save(path), timeout=10.0)
                sz = os.path.getsize(path)
                if sz > 2800:
                    return path, sz, True
            except Exception:
                await asyncio.sleep(0.35 * (attempt + 1))
        await asyncio.to_thread(lambda: gTTS(text, lang=fallback_lang).save(path))
        return path, os.path.getsize(path), True

async def main():
    sem = asyncio.Semaphore(12)
    tasks = []

    # 1. Add Mỏ Hỗn (blunder + quick_lose) to the 4 existing VI & 4 existing EN commentators
    for pack_id, (voice, rate, pitch) in STD_VOICES_VI.items():
        out_dir = os.path.join(AUDIO_ROOT, pack_id)
        os.makedirs(out_dir, exist_ok=True)
        for cat, arr in MOHON_VI.items():
            for idx, text in enumerate(arr):
                tasks.append(gen_one(sem, out_dir, voice, rate, pitch, "vi", cat, idx, text))

    for pack_id, (voice, rate, pitch) in STD_VOICES_EN.items():
        out_dir = os.path.join(AUDIO_ROOT, pack_id)
        os.makedirs(out_dir, exist_ok=True)
        for cat, arr in MOHON_EN.items():
            for idx, text in enumerate(arr):
                tasks.append(gen_one(sem, out_dir, voice, rate, pitch, "en", cat, idx, text))

    # 2. Generate Legendary Character Packs: ⚔️ Tào Tháo & 🪶 Gia Cát Lượng (VI + EN)
    legendary = [
        ("vi_taothao",   "vi-VN-NamMinhNeural",     "-8%",  "-24Hz", "vi", TAOTHAO_VI),
        ("vi_khongminh", "vi-VN-NamMinhNeural",     "-10%", "+6Hz",  "vi", KHONGMINH_VI),
        ("en_caocao",    "en-US-ChristopherNeural", "-8%",  "-16Hz", "en", CAOCAO_EN),
        ("en_zhuge",     "en-US-SteffanNeural",     "-10%", "+4Hz",  "en", ZHUGE_EN),
    ]
    for pack_id, voice, rate, pitch, fb_lang, bank in legendary:
        out_dir = os.path.join(AUDIO_ROOT, pack_id)
        os.makedirs(out_dir, exist_ok=True)
        for cat, arr in bank.items():
            for idx, text in enumerate(arr):
                tasks.append(gen_one(sem, out_dir, voice, rate, pitch, fb_lang, cat, idx, text))

    print(f"Synthesizing {len(tasks)} new Tào Tháo / Gia Cát Lượng / Mỏ Hỗn MP3 clips...", flush=True)
    res = await asyncio.gather(*tasks)
    total = sum(sz for _, sz, _ in res)
    created = sum(1 for _, _, c in res if c)
    print(f"DONE! Processed={len(res)} ({created} newly created), new batch size={total/1024/1024:.2f} MB", flush=True)

if __name__ == "__main__":
    asyncio.run(main())
