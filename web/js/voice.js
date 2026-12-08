// 6-Commentator Multi-Voice Bilingual Engine for CARO MASTER
// - 6 distinct voices per language (including ⚔️ Tào Tháo & 🪶 Gia Cát Lượng!)
// - Strictly 1 fixed commentator locked per match, auto-rotating without repeat across matches
// - Savage "Mỏ Hỗn" roasts triggered automatically on player blunders (đánh ẩu / bỏ chặn) & quick losses (thua sớm <= 16 nước)!
window.CaroVoice = (function () {
  const COMMENTATORS = {
    vi: [
      { id: "vi_hoaimy",    audioDir: "vi_hoaimy",    group: "A", name: "BLV Hoài My",     ico: "🎀", rate: 1.00, preservesPitch: true,  eq: "bright", echo: 0 },
      { id: "vi_namminh",   audioDir: "vi_namminh",   group: "B", name: "BLV Nam Minh",    ico: "🎙️", rate: 1.00, preservesPitch: true,  eq: "radio",  echo: 0 },
      { id: "vi_nhi",       audioDir: "vi_hoaimy",    group: "A", name: "BLV Em Bé Nhí",   ico: "🧒", rate: 1.29, preservesPitch: false, eq: "kid",    echo: 0 },
      { id: "vi_suphu",     audioDir: "vi_namminh",   group: "B", name: "BLV Sư Phụ Cờ",   ico: "🧙‍♂️", rate: 0.73, preservesPitch: false, eq: "elder",  echo: 0.12 },
      { id: "vi_taothao",   audioDir: "vi_taothao",   group: "B", name: "Tào Tháo",        ico: "⚔️", rate: 0.81, preservesPitch: false, eq: "warlord",echo: 0.24, custom: true },
      { id: "vi_khongminh", audioDir: "vi_khongminh", group: "A", name: "Gia Cát Lượng",   ico: "🪶", rate: 1.13, preservesPitch: false, eq: "sage",   echo: 0.28, custom: true }
    ],
    en: [
      { id: "en_ana",    audioDir: "en_ana",    group: "A", name: "Host Ana",         ico: "🎀", rate: 1.00, preservesPitch: true,  eq: "bright", echo: 0 },
      { id: "en_guy",    audioDir: "en_guy",    group: "B", name: "Caster Guy",       ico: "🎙️", rate: 1.00, preservesPitch: true,  eq: "radio",  echo: 0 },
      { id: "en_aria",   audioDir: "en_aria",   group: "A", name: "Host Aria",        ico: "✨", rate: 1.12, preservesPitch: false, eq: "kid",    echo: 0 },
      { id: "en_brian",  audioDir: "en_brian",  group: "B", name: "Master Brian",     ico: "🧙‍♂️", rate: 0.82, preservesPitch: false, eq: "elder",  echo: 0.12 },
      { id: "en_caocao", audioDir: "en_caocao", group: "B", name: "Warlord Cao Cao",  ico: "⚔️", rate: 0.85, preservesPitch: false, eq: "warlord",echo: 0.22, custom: true },
      { id: "en_zhuge",  audioDir: "en_zhuge",  group: "A", name: "Zhuge Liang",      ico: "🪶", rate: 1.06, preservesPitch: false, eq: "sage",   echo: 0.25, custom: true }
    ]
  };

  const LINES_VI = {
    start: [
      "Ván cờ mới bắt đầu! Chuẩn bị tinh thần đối đầu Thần Cờ nào!",
      "Khai cuộc cực căng! Hôm nay ai sẽ là chủ nhân bàn cờ đây?",
      "Chào mừng cao thủ trở lại! Mời đi nước đầu tiên thật khét nhé!",
      "Chuông reo vào trận! Đừng chớp mắt kẻo dính bẫy từ sớm đó nha!",
      "Một ván đấu mới lại mở ra! Bình tĩnh, tự tin và tung tuyệt chiêu thôi!",
      "Sẵn sàng chưa cao thủ? Để xem trận này ai mới là người cười cuối cùng!"
    ],
    threat: [
      "Á à, dính bẫy rồi nha! Nước đôi kìa, đỡ bằng niềm tin đi!",
      "Coi chừng nha, sắp đi bụi tới nơi rồi đó!",
      "Ối giời ơi lộ sơ hở rồi, để Thần Cờ nối năm quân cho coi!",
      "Nước này gắt à nha, suy nghĩ kỹ kẻo toang bây giờ!",
      "Báo động đỏ! Thế cờ đang nguy kịch lắm rồi đó bạn ơi!",
      "Căng như dây đàn! Một nước sai nữa là bay màu ngay lập tức!",
      "Thế gọng kìm đã khép chặt, tìm đường thoát nhanh lên nào!",
      "Chết dở rồi, đối thủ đang kéo hàng áp sát cực gắt kìa!",
      "Ối dồi ôi, mũi tên đã rời cung rồi, né kịp không đây?",
      "Tình thế ngàn cân treo sợi tóc! Coi chừng sập bẫy nước đôi nha!"
    ],
    block: [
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
    attack: [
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
    blunder: [
      "Trời ơi đi nước gì mà ngáo ngơ dữ vậy trời?! Nhắm mắt bấm đại hay gì?!",
      "Á à, nước cờ đi vào lòng đất luôn! Cho máy thắng sớm đỡ mất thời gian hả?!",
      "Ủa alo não để quên ở nhà hả bạn ơi?! Đánh kiểu này gà công nghiệp còn cười cho!",
      "Nước này mà cũng dám đặt xuống bàn cờ hả? Đúng là thiên tài tự hủy!",
      "Chết cười! Mắt để làm cảnh hay sao mà không thấy máy treo bốn quân ngay trước mặt vậy?!",
      "Bái phục luôn, đánh nước cờ mở cửa mời Thần Cờ vào nhà ăn cỗ!",
      "Trời đất ơi đi nước tấu hài cực mạnh! Khán giả cười muốn rớt ghế luôn kìa!",
      "Đánh ẩu thế này thì có cho đi lại mười nước cũng vẫn toang thôi bạn ơi!"
    ],
    quick_lose: [
      "Trời ơi mới đánh được có mấy nước đã bay màu rồi! Nhanh hơn cả pha mì gói nữa!",
      "Chưa kịp nóng máy đã nằm sàn rồi bạn ơi! Về luyện cấp Dễ thêm đi nha!",
      "Thua tốc hành kỷ lục thế giới luôn! Máy chưa kịp đổ giọt mồ hôi nào kìa!",
      "Ối giời ơi, tưởng cao thủ phương nào, hóa ra vào góp vui đúng mười giây rồi đi bụi!",
      "Thua nhanh cỡ này thì đừng khoe ai nha, quê muốn đội quần luôn á!",
      "Hú hồn, mới chớp mắt cái đã hết ván rồi! Đánh kiểu gì mà mỏng như bánh tráng vậy trời!",
      "Chúc mừng bạn vừa lập kỷ lục thua nhanh nhất lịch sử Cờ Caro! Đấu lại gỡ nhục đi nào!",
      "Lêu lêu chưa tới mười lăm nước đã đầu hàng vô điều kiện! Quá yếu đuối!"
    ],
    win: [
      "Trời đất ơi thắng luôn kìa! Đỉnh nóc kịch trần, bái phục bái phục!",
      "Quá đỉnh luôn! Thần cờ tái thế là đây chứ đâu!",
      "Chiến thắng thuyết phục! Mười điểm không có nhưng luôn nha!",
      "Nổ pháo bông ăn mừng thôi! Trận đấu quá mãn nhãn!",
      "Hạ gục đối thủ quá gọn gàng! Xứng danh đệ nhất kỳ thủ!",
      "Tuyệt đối điện ảnh! Một chiến thắng đi vào lịch sử bàn cờ!",
      "Không thể tin nổi, thắng quá đẹp! Ai dám thách đấu tiếp nào?",
      "Vô địch thiên hạ! Phong độ hôm nay đúng là không ai cản nổi!"
    ],
    lose: [
      "Lêu lêu thua rồi nha! Đánh lại ván nữa gỡ danh dự đi chứ!",
      "Toang thật rồi! Thôi uống miếng nước cho bình tĩnh rồi phục thù nha!",
      "Ai bảo chủ quan làm chi, để Thần Cờ dạy thêm vài chiêu nhé!",
      "Thất bại là mẹ thành công! Bấm đấu lại làm ván phục hận ngay thôi!",
      "Suýt nữa thì thắng rồi, tiếc quá trời! Làm lại ván mới nha!",
      "Hôm nay Thần Cờ hơi gắt, nhưng trận sau chắc chắn bạn sẽ lật kèo!",
      "Bị bắt bài phút cuối rồi! Rút kinh nghiệm rồi vào gỡ điểm nào!",
      "Thua keo này ta bày keo khác! Cao thủ không bao giờ bỏ cuộc!"
    ],
    taunt: [
      "Lêu lêu gà quá gà! Đánh kiểu này bao giờ mới thắng được!",
      "Đi lẹ lên bạn ơi, nghĩ gì mà lâu như sắp giải toán đại học vậy trời!",
      "Úi giời ơi hú hồn chim én, tưởng thua tới nơi rồi chớ!",
      "Đỉnh quá đỉnh! Cho một tràng pháo tay luôn nha!",
      "Bớt gáy lại nha, lát nữa lật kèo cho mà xem!",
      "Nước này mà cũng đi được hả? Cười xỉu luôn á trời ơi!"
    ]
  };

  const LINES_EN = {
    start: [
      "New match begins! Time to test your skills against the Caro God!",
      "Opening move! Let's see who rules the board today!",
      "Welcome back, challenger! Show us your sharpest strategy!",
      "Game on! Stay sharp and watch out for hidden traps!",
      "Fresh board, fresh battle! Ready to make history?",
      "Let the mind games begin! May the best tactician win!"
    ],
    threat: [
      "Aha, walked right into the trap! Double threat incoming!",
      "Watch out! One wrong move and it is game over!",
      "Ooh, massive opening spotted! Five in a row incoming!",
      "Red alert! Your board is in serious danger right now!",
      "Spicy pressure! Better calculate carefully before you drop!",
      "The pincer trap is closing in! Can you find the escape?",
      "Uh oh, things just got real tense on the board!",
      "Danger zone! One slip here and the match is done!",
      "Relentless threat! Every square counts right now!",
      "Whoa, lethal setup incoming! Think fast, champ!"
    ],
    block: [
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
    attack: [
      "Ooh spicy move! Putting on serious pressure now!",
      "Brilliant attack! Keep pushing, victory is close!",
      "Ten out of ten move! Totally unstoppable!",
      "Razor sharp strike! Taking full control of the board!",
      "Masterclass offense! Weaving a deadly net right there!",
      "What a combo setup! The opponent is sweating bullets!",
      "Bold move! Seizing the initiative like a pro!",
      "Genius tactic! One step closer to five in a row!",
      "Unleashing pure fire! That line looks dangerous!",
      "Grandmaster vision! Relentless attacking tempo!"
    ],
    blunder: [
      "Whoa, what on earth was that move?! Did you close your eyes and tap randomly?!",
      "Oof, straight into the abyss! Trying to donate a free win or what?!",
      "Hello, did you leave your brain on the charger today?! Even a rookie is laughing!",
      "You actually placed a stone there?! Truly a masterclass in self-destruction!",
      "Haha, are your eyes just for decoration?! There is a giant four right in front of you!",
      "Respect! Rolling out the red carpet for the Caro God to walk right in!",
      "Pure comedy move! The whole crowd just fell out of their chairs laughing!",
      "Playing this carelessly, even ten undos could not save this board!"
    ],
    quick_lose: [
      "Wait, wiped out already?! That was faster than making instant noodles!",
      "Game over before warming up! Maybe go practice on Easy mode first, hehe!",
      "World record speedrun defeat! The AI did not even break a single sweat!",
      "Thought a grandmaster walked in, turns out it was a ten-second cameo!",
      "Please do not tell your friends you lost that fast, way too embarrassing!",
      "I blinked once and the match was over! Paper-thin defense right there!",
      "Congrats on setting the fastest defeat record in Caro history! Hit rematch now!",
      "Under fifteen moves and already crushed! Too soft, come back stronger!"
    ],
    win: [
      "No way! You actually won! Absolute Caro legend!",
      "Victory! Teach me your secret moves right now!",
      "Flawless win! Pop the fireworks, champion!",
      "What a masterpiece! Pure tactical domination!",
      "Five in a row in style! Nobody can stop you today!",
      "Bow down to the new Caro sovereign! Incredible game!",
      "Stunning victory! That final blow was pure cinema!",
      "Unbelievable win! You just conquered the board!"
    ],
    lose: [
      "Hehe, gotcha! Shake it off and hit rematch!",
      "Oopsie! Grandmaster AI strikes again! Ready for round two?",
      "Tough break! Grab a breath and come back stronger!",
      "So close yet so far! Time for an instant revenge match!",
      "Caught in the endgame trap! Rematch to reclaim your honor!",
      "The Caro God showed no mercy! Dare to try again?",
      "Almost had it! Adjust your opening and strike back!",
      "Defeat is just training! Jump back in and take the crown!"
    ],
    taunt: [
      "Hehe, too easy! Is that really your best move?!",
      "Hurry up! Are you writing a thesis over there?",
      "Whoa, close call! My heart almost stopped!",
      "Brilliant move! Mad respect, champ!",
      "Don't celebrate yet! Watch this comeback!",
      "Wait, did you really just play there?! Haha!"
    ]
  };

  // Custom authentic character banks for ⚔️ Tào Tháo & 🪶 Gia Cát Lượng (VI + EN)
  const CUSTOM_BANKS = {
    vi_taothao: {
      start: [
        "Ha ha ha! Tào Mạnh Đức ta đây! Thà ta phụ thiên hạ, quyết không để thiên hạ phụ ta! Xuất quân!",
        "Kẻ nào dám cầm quân đấu trí với Tào Tháo ta? Hôm nay cô gia sẽ cho ngươi biết thế nào là bá đạo!",
        "Rượu đã rót nóng, bàn cờ đã bày xong! Xem ngươi trụ nổi mấy hiệp trước Tào thừa tướng!",
        "Dưới trướng ta mãnh tướng như mây, còn ngươi có bản lĩnh gì mau tung hết ra xem nào!"
      ],
      threat: [
        "Ha ha ha! Trúng kế của Tào Tháo ta rồi! Đạo quân này chém tới, ngươi đỡ bằng cách nào?!",
        "Thế như chẻ tre! Tào gia đại quân đã vây kín bốn bề, mau quỳ xuống hàng đi!",
        "Ngươi tưởng có thể toàn mạng rút lui sao? Nước đôi chí mạng đã giăng sẵn rồi!",
        "Cẩn thận cái đầu trên cổ ngươi đấy! Một nước nữa thôi là tan tác cả cơ đồ!",
        "Cô gia chỉ mới ra ba phần công lực mà ngươi đã cuống cuồng thế kia à?! Ha ha ha!",
        "Sơ hở lộ rõ mười mươi! Ta không nương tay đâu, tiếp chiêu đi!"
      ],
      block: [
        "Hừ! Ngươi cũng có chút mưu mẹo đấy, chặn được đòn này của Tào Tháo ta!",
        "Khá lắm! Quả nhiên là anh hùng đáng gờm, không uổng công cô gia đích thân xuất trận!",
        "Chặn hay đấy! Nhưng một bước cản phá này chưa đủ để cứu vãn đại cục đâu!",
        "Ái chà, phản ứng nhanh như Triệu Tử Long vậy! Đáng khen, đáng khen!",
        "Tạm tha cho ngươi sống thêm vài nước nữa! Xem ngươi đỡ nổi đợt tấn công sau không!",
        "Bản lĩnh không tồi! Lâu lắm rồi Tào Mạnh Đức mới gặp đối thủ cứng cựa thế này!"
      ],
      attack: [
        "Ồ! Dám phản công lại Tào thừa tướng cơ à? Dũng khí đáng nể đấy!",
        "Nước cờ này có chút khí phách của Quan Vân Trường! Làm ta bắt đầu hứng thú rồi đấy!",
        "Tốt lắm! Đánh thế này mới xứng làm đối thủ uống rượu luận anh hùng với ta!",
        "Hừm, mũi công sắc bén đấy! Để xem ngươi có xuyên thủng nổi phòng tuyến Tào gia không!",
        "Khá khen! Một đường cờ hiểm hóc, suýt chút nữa làm cô gia giật mình!",
        "Dám tiến thẳng vào trung quân của ta à? Gan to bằng trời đấy!"
      ],
      blunder: [
        "Ha ha ha! Đánh nước cờ ngu ngốc thế này, nếu là tướng dưới trướng ta đã lôi ra chém đầu từ lâu rồi!",
        "Trời ơi đánh gì mà ngáo ngơ như Viên Thiệu vậy?! Tự dâng thành trì cho Tào Tháo ta à?!",
        "Đầu óc ngươi để đâu thế?! Bỏ mặc nước bốn ngay trước mắt mà đi đánh tận đẩu tận đâu!",
        "Cười muốn vỡ bụng! Nước cờ đi vào lòng đất thế này mà cũng đòi luận anh hùng sao?!",
        "Đánh ẩu thế này thì có mười cái mạng cũng không đủ cho cô gia chém đâu! Ha ha ha!",
        "Thật thất vọng! Tưởng gặp kỳ tài thiên hạ, hóa ra chỉ là gã đánh cờ nhắm mắt bấm bừa!"
      ],
      quick_lose: [
        "Ha ha ha! Chưa kịp uống cạn chén rượu nóng mà ngươi đã tan tác quân sĩ rồi sao? Quá tầm thường!",
        "Thua nhanh như Lã Bố mất Từ Châu vậy! Còn mặt mũi nào xưng anh hùng thiên hạ?!",
        "Mới mấy nước đã quỳ gối đầu hàng! Về nhà chăn vịt thêm mười năm nữa rồi quay lại gặp ta!",
        "Tào Tháo ta còn chưa kịp rút gươm mà ngươi đã tự bay màu rồi! Đúng là trò cười thiên hạ!"
      ],
      win: [
        "Khá lắm! Đánh bại được cả Tào Tháo ta, thiên hạ anh hùng chỉ có ngươi và cô gia thôi!",
        "Ha ha ha! Thua tâm phục khẩu phục! Ngươi có muốn về làm quân sư cho Tào gia không?!",
        "Tuyệt đỉnh mưu lược! Ván này cô gia thua nhưng ván sau nhất định đoạt lại giang sơn!",
        "Bái phục! Đường cờ này quả thật thần quỷ khó lường!"
      ],
      lose: [
        "Ha ha ha! Thiên hạ này cuối cùng vẫn nằm trong tay Tào Tháo ta! Đấu lại nếu còn gan!",
        "Thua dưới tay Tào thừa tướng cũng là vinh dự của ngươi rồi! Về luyện thêm đi nhé!",
        "Bại trận rồi sao? Đừng khóc, uống chén rượu rồi tái chiến với cô gia nào!",
        "Kẻ thức thời mới là trang tuấn kiệt! Mau nhận thua rồi đánh ván mới gỡ danh dự đi!"
      ],
      taunt: [
        "Ha ha ha! Gà mờ thế này mà cũng dám thách đấu Tào Tháo ta sao?!",
        "Đi nhanh lên! Ngươi định nghĩ tới lúc tóc bạc trắng luôn à?!",
        "Hú hồn! Tưởng đại quân tan vỡ tới nơi rồi chứ!",
        "Khá khen! Đáng mặt anh hùng thiên hạ!",
        "Đừng vội đắc ý! Lát nữa cô gia lật ngược càn khôn cho mà xem!",
        "Đánh nước gì mà buồn cười thế kia?! Quân đâu, lôi ra ngoài cho ta!"
      ]
    },
    vi_khongminh: {
      start: [
        "Bần đạo Gia Cát Lượng xin chào! Bát Trận Đồ đã bày sẵn, mời tướng quân nhập trận!",
        "Phe phẩy quạt lông xem thiên văn, hôm nay bàn cờ tất có biến lớn! Xin mời tiên thủ!",
        "Thần cơ diệu toán, liệu sự như thần! Để xem tướng quân có phá nổi trận pháp của Khổng Minh không!",
        "Gió Đông sắp nổi rồi! Mời cao thủ hạ quân, bần đạo đã tính sẵn ba nước tiếp theo!"
      ],
      threat: [
        "Ha ha, tướng quân đã bước chân vào Bát Trận Đồ rồi! Đứng ở đó mà xem đường nào thoát được!",
        "Bần đạo đã sớm bấm quẻ biết trước nước này! Lưới trời lồng lộng, chạy đằng trời!",
        "Gió Đông đã thổi! Một mồi lửa nữa thôi là cả chiến thuyền của ngươi thành tro bụi!",
        "Thế cờ đã định! Tướng quân có thấy hai mũi tên đang chĩa thẳng vào tử huyệt không?",
        "Tướng quân trúng kế điệu hổ ly sơn rồi! Cẩn thận nước đôi chí mạng ngay trước mắt!",
        "Mưu sự tại nhân, thành sự tại Khổng Minh! Mau nghĩ cách cứu vãn đi nào!"
      ],
      block: [
        "Ồ, tướng quân mắt sáng như sao, nhìn thấu được cả diệu kế của bần đạo!",
        "Chặn chuẩn lắm! Không hổ danh cao thủ, phá được một cánh của Bát Trận Đồ rồi!",
        "Rất tỉnh táo! Nếu chậm một nhịp thôi là trận này đã ngã ngũ rồi đấy!",
        "Khá khen cho pha phòng thủ xuất thần! Khổng Minh ta đành phải đổi kế khác vậy!",
        "Bình tĩnh như núi Thái Sơn! Quả là một nước chặn đẹp như tranh vẽ!",
        "Tướng quân có cốt cách của Tư Mã Ý đấy, thủ chặt quá không dễ gì xuyên qua!"
      ],
      attack: [
        "Ái chà, đường cờ sắc sảo quá! Tướng quân đang mượn gió bẻ măng rất tài tình!",
        "Một nước công hiểm hóc! Quạt lông của bần đạo cũng phải phe phẩy nhanh hơn rồi đấy!",
        "Tuyệt diệu! Lấy công làm thủ, ép thế rất đẹp mắt!",
        "Không ngờ tướng quân cũng tinh thông binh pháp đến vậy! Nước cờ mười điểm!",
        "Mũi tiến công như rồng cuộn hổ ngồi! Trận đấu càng lúc càng thú vị rồi!",
        "Diệu kế! Tướng quân đang từng bước khép chặt vòng vây rồi đấy!"
      ],
      blunder: [
        "Ôi chao, tướng quân đánh nước này quả thật khiến bần đạo cười rơi cả quạt lông! Bỏ thành trống mà chạy sao?!",
        "Bần đạo tưởng ngươi bày mưu sâu kế hiểm, hóa ra chỉ là đánh ẩu tự chui đầu vào rọ!",
        "Ái chà chà, nước cờ ngớ ngẩn thế này đến cả Trương Phi say rượu cũng không thèm đi!",
        "Bần đạo bấm quẻ trăm năm chưa từng thấy ai tự hủy ngoạn mục như tướng quân cả!",
        "Tướng quân quên mang não ra trận hay sao mà bỏ trống nước bốn ngay trước mắt vậy?!",
        "Đánh kiểu nhắm mắt đưa chân thế này thì thần tiên cũng không cứu nổi tướng quân đâu!"
      ],
      quick_lose: [
        "Trời sinh Du sao còn sinh Lượng? Mới mươi nước đã vỡ trận thế này, tướng quân về đọc lại binh pháp đi thôi!",
        "Không Thành Kế còn chưa kịp dùng mà tướng quân đã bại trận sớm thế sao? Thật đáng tiếc, đáng tiếc!",
        "Nhanh quá! Bần đạo mới phe phẩy được ba cái quạt mà quân tướng nhà ngươi đã tan tác hết rồi!",
        "Thua tốc hành thế này mà cũng đòi phá Bát Trận Đồ sao? Thôi đấu lại ván nữa để Khổng Minh chỉ giáo!"
      ],
      win: [
        "Thiên tài! Phá được cả Bát Trận Đồ của Gia Cát Lượng, bần đạo xin bái phục sát đất!",
        "Quá xuất sắc! Trí tuệ của tướng quân hôm nay sáng hơn cả ánh trăng đêm Xích Bích!",
        "Khổng Minh ta tính trăm nước vẫn sót một nước của ngươi! Chiến thắng hoàn toàn xứng đáng!",
        "Tuyệt mỹ! Xứng danh đệ nhất quân sư bàn cờ thiên hạ!"
      ],
      lose: [
        "Mọi thứ đều nằm trong tính toán của Khổng Minh! Mời tướng quân uống chén trà rồi phục thù!",
        "Cờ tàn đã định, gió Đông thuộc về bần đạo! Hãy bấm đấu lại để phá giải thế cờ này!",
        "Thua một ván để ngộ ra mười kế hay! Tướng quân đừng nản chí, ta chờ ngươi ở ván sau!",
        "Bát Trận Đồ quả nhiên lợi hại phải không? Tái chiến ngay xem lần này ngươi có phá được không!"
      ],
      taunt: [
        "Bần đạo nhìn qua đã thấy ngươi non tay quá rồi, về luyện thêm đi thôi!",
        "Tướng quân suy nghĩ lâu thế, định đợi gió Đông sang năm mới đi quân à?!",
        "Úi chà, hú hồn! Suýt nữa thì rơi mất cây quạt lông quý giá của bần đạo!",
        "Tuyệt diệu! Một nước cờ xứng đáng ghi vào sử sách!",
        "Chớ vội mừng sớm, cẩm nang diệu kế của Khổng Minh vẫn còn chưa mở đâu!",
        "Nước cờ gì mà kỳ cục thế kia? Cười xỉu cả tam quân rồi tướng quân ơi!"
      ]
    },
    en_caocao: {
      start: [
        "Hahaha! Warlord Cao Cao commands this board! Let us see if you are worthy of my time!",
        "Pour the warm wine! Let us see how many moves you survive against my imperial army!",
        "I would rather betray the world than let the world betray me! Make your opening move!",
        "Bold challenger! Show me your sharpest blade on this battlefield!"
      ],
      threat: [
        "Hahaha! Walked straight into Cao Cao's ambush! How will you block this double threat?!",
        "My army surrounds you on all sides! Kneel and surrender now!",
        "Watch your head! One more move and your entire kingdom falls!",
        "I am only using thirty percent of my power and you are already panicking!"
      ],
      block: [
        "Hmph! Not bad at all! You actually blocked Cao Cao's strike!",
        "Impressive reflexes! Worthy of drinking wine and talking tactics with me!",
        "A solid defense, yet it only delays your inevitable defeat!",
        "Sharp eyes! You survived this round, now prepare for the next wave!"
      ],
      attack: [
        "Ooh, daring to counter-attack Warlord Cao Cao?! I admire your courage!",
        "A fierce strike! Now this battle is finally getting exciting!",
        "Brilliant offense! Almost made me spill my wine!",
        "Charging right into my main camp? Bold strategy, warrior!"
      ],
      blunder: [
        "Hahaha! What a foolish blunder! If you were my general, I would have you fired on the spot!",
        "Did you close your eyes?! Handing over your entire fortress for free?!",
        "Pure comedy! Playing like that and still calling yourself a hero?!",
        "Leaving a giant four wide open right in front of your face?! Unbelievable!"
      ],
      quick_lose: [
        "Hahaha! Crushed before my wine even cooled down! Far too weak!",
        "Fastest collapse in Three Kingdoms history! Go train for ten more years!",
        "I barely drew my sword and your army already vanished! Hit rematch if you dare!",
        "Under fifteen moves and completely wiped out! How embarrassing!"
      ],
      win: [
        "Incredible! You actually outsmarted Cao Cao! Truly a legend under heaven!",
        "I accept defeat! Will you join my empire as chief strategist?!",
        "A stunning victory! Enjoy it, for I shall reclaim the throne next match!"
      ],
      lose: [
        "Hahaha! The board belongs to Warlord Cao Cao! Rematch if you still have nerve!",
        "Losing to a conqueror is no shame! Come back stronger next round!",
        "Kneel before imperial tactics! Ready for another lesson?"
      ],
      taunt: [
        "Hahaha! Too easy! Is that all you have?!",
        "Hurry up! Are you waiting for the next dynasty to play?!",
        "Whoa, close call! My armor nearly cracked!",
        "Respect! A move worthy of a true hero!",
        "Do not celebrate yet! Watch Cao Cao flip this whole battlefield!",
        "What a hilarious move! Guards, escort this comedian out!"
      ]
    },
    en_zhuge: {
      start: [
        "Greetings, I am Zhuge Liang. The Eight Formations Maze is set. Please make your move.",
        "Gently waving my feather fan, I have already foreseen three moves ahead. Begin!",
        "The East Wind rises today! Let us see if you can break my grand strategy!",
        "Welcome, tactician. Step into the labyrinth and test your wisdom!"
      ],
      threat: [
        "Aha, you have stepped right into the Eight Formations! No escape from here!",
        "Just as I predicted! The East Wind blows and your fleet is in danger!",
        "A deadly pincer trap is closing in. Can you read the hidden fork?",
        "Everything goes according to my silk scroll! Think very carefully now!"
      ],
      block: [
        "Ah, sharp vision! You saw straight through my stratagem!",
        "Well defended! Calm as Mount Tai under pressure!",
        "Splendid block! I shall have to open my second secret scroll now!",
        "Impressive! You found the single square that saves your army!"
      ],
      attack: [
        "Magnificent strike! You are borrowing arrows with great skill!",
        "A razor-sharp attack! Even my feather fan is moving faster now!",
        "Masterful tempo! Turning defense into a lethal offensive wave!",
        "Truly worthy of the Art of War! Ten out of ten move!"
      ],
      blunder: [
        "Oh dear, that blunder nearly made me drop my feather fan! Walking straight into the trap?!",
        "I expected deep strategy, not a self-destructing move right in front of a four!",
        "Did you forget to read the Art of War today?! Even a foot soldier spotted that threat!",
        "A hilarious misstep! Not even the Empty Fort Strategy can save that move!"
      ],
      quick_lose: [
        "Collapsed in barely a dozen moves?! Please return and study the Art of War first!",
        "I only waved my fan three times and your entire formation already crumbled!",
        "I did not even need my secret scrolls! That defeat was lightning fast!",
        "Too hasty, young general! Hit rematch and let me teach you patience!"
      ],
      win: [
        "Extraordinary! You broke my Eight Formations Maze! I bow in total respect!",
        "Brilliant victory! Your wisdom shines brighter than the moon at Red Cliffs!",
        "Even Zhuge Liang could not foresee that masterstroke! Well played, champion!"
      ],
      lose: [
        "All according to calculation! Take a sip of tea and try breaking my maze again!",
        "The East Wind favored wisdom today. Hit rematch to challenge the labyrinth!",
        "Every defeat reveals ten new lessons. Ready for your comeback?"
      ],
      taunt: [
        "Still a bit green, young general! Keep practicing!",
        "Taking so long? Waiting for next year's East Wind to place a stone?!",
        "Oh my, what a close call! Almost dropped my feather fan!",
        "Splendid move! Worthy of the history books!",
        "Do not celebrate early, my final silk scroll is still unopened!",
        "What a peculiar move! Even the whole camp is chuckling!"
      ]
    }
  };

  const player = new Audio();
  player.preload = "auto";
  let voiceCtx = null;
  let activeSource = null;
  let playSeq = 0;
  const bufferCache = new Map();
  let bubbleTimer = null;
  let bags = {};
  let voiceBags = { vi: [], en: [] };
  let activeVoiceIdx = { vi: -1, en: -1 };
  let unlocked = false;
  let lastSpeakAt = 0;
  let activePlayerRate = 1.0;
  let activePlayerPreserve = true;

  function applyHtmlAudioRate() {
    try {
      player.defaultPlaybackRate = activePlayerRate;
      if ("preservesPitch" in player) player.preservesPitch = activePlayerPreserve;
      if ("mozPreservesPitch" in player) player.mozPreservesPitch = activePlayerPreserve;
      if ("webkitPreservesPitch" in player) player.webkitPreservesPitch = activePlayerPreserve;
      player.playbackRate = activePlayerRate;
    } catch (e) {}
  }
  player.addEventListener("loadedmetadata", applyHtmlAudioRate);
  player.addEventListener("playing", applyHtmlAudioRate);

  function ensureVoiceCtx() {
    if (!voiceCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) voiceCtx = new AC();
    }
    if (voiceCtx && voiceCtx.state === "suspended") {
      voiceCtx.resume().catch(() => {});
    }
    return voiceCtx;
  }

  function stopAudio() {
    playSeq++;
    try { player.pause(); } catch (e) {}
    if (activeSource) {
      try { activeSource.stop(); } catch (e) {}
      try { activeSource.disconnect(); } catch (e) {}
      activeSource = null;
    }
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Strictly alternates High/Female (Group A) <-> Deep/Male (Group B) across EVERY consecutive match!
  // Zero chance of hearing 2 similar voices back-to-back when starting a new match!
  function buildAlternatingBag(lang, prevIdx) {
    const list = COMMENTATORS[lang];
    const groupA = shuffle(list.map((v, i) => ({ v, i })).filter(x => x.v.group === "A").map(x => x.i));
    const groupB = shuffle(list.map((v, i) => ({ v, i })).filter(x => x.v.group === "B").map(x => x.i));
    const prevGroup = (prevIdx >= 0 && list[prevIdx]) ? list[prevIdx].group : null;
    const startWithA = prevGroup ? (prevGroup === "B") : (Math.random() < 0.5);
    const ordered = [];
    const maxLen = Math.max(groupA.length, groupB.length);
    for (let k = 0; k < maxLen; k++) {
      if (startWithA) {
        if (k < groupA.length) ordered.push(groupA[k]);
        if (k < groupB.length) ordered.push(groupB[k]);
      } else {
        if (k < groupB.length) ordered.push(groupB[k]);
        if (k < groupA.length) ordered.push(groupA[k]);
      }
    }
    // pop() consumes from the END, so reverse so ordered[0] plays FIRST!
    return ordered.reverse();
  }

  function nextVoiceIdxFor(lang) {
    if (!voiceBags[lang] || voiceBags[lang].length === 0) {
      voiceBags[lang] = buildAlternatingBag(lang, activeVoiceIdx[lang]);
    }
    activeVoiceIdx[lang] = voiceBags[lang].pop();
    return activeVoiceIdx[lang];
  }

  // Called ONCE at the start of every new match -> stops old audio & locks 1 brand-new distinct commentator!
  function selectVoiceForMatch() {
    stopAudio();
    nextVoiceIdxFor("vi");
    nextVoiceIdxFor("en");
    return getCurrentVoice();
  }

  function getCurrentVoice(langOverride) {
    const lang = langOverride || (window.CaroI18n ? window.CaroI18n.getLang() : "vi");
    const list = COMMENTATORS[lang] || COMMENTATORS.vi;
    const idx = activeVoiceIdx[lang] >= 0 ? activeVoiceIdx[lang] : 0;
    return list[idx % list.length];
  }

  function getBankForVoice(voiceMeta, lang) {
    if (voiceMeta && voiceMeta.custom && CUSTOM_BANKS[voiceMeta.id]) {
      return CUSTOM_BANKS[voiceMeta.id];
    }
    return lang === "en" ? LINES_EN : LINES_VI;
  }

  function unlock() {
    ensureVoiceCtx();
    if (unlocked) return;
    unlocked = true;
    try {
      player.muted = true;
      const p = player.play();
      if (p && p.then) p.then(() => { player.pause(); player.muted = false; }).catch(() => { player.muted = false; });
      else player.muted = false;
    } catch (e) { player.muted = false; }
  }
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });

  function showBubble(text, cat, senderPrefix, voiceMeta) {
    const el = document.getElementById("tauntBubble");
    if (!el) return;
    const ico = cat === "win" ? "👑" : (cat === "blunder" || cat === "quick_lose" ? "🤬" : (cat === "threat" ? "😈" : (cat === "lose" ? "😜" : (voiceMeta ? voiceMeta.ico : "🎙️"))));
    const label = senderPrefix || (voiceMeta ? voiceMeta.name : "");
    const prefix = label ? `<b>${label}:</b> ` : "";
    el.innerHTML = `<span class="taunt-ico">${ico}</span><span class="taunt-txt">${prefix}${text}</span>`;
    el.className = "taunt-bubble show cat-" + (cat === "blunder" || cat === "quick_lose" ? "lose" : cat);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => el.classList.remove("show"), 4600);
  }

  function playHtmlAudioFallback(url, voiceMeta) {
    try {
      activePlayerRate = voiceMeta.rate || 1.0;
      activePlayerPreserve = voiceMeta.preservesPitch !== false;
      player.pause();
      player.muted = false;
      player.volume = 1.0;
      player.defaultPlaybackRate = activePlayerRate;
      player.src = url;
      applyHtmlAudioRate();
      player.currentTime = 0;
      const p = player.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }

  // Real-time Web Audio Voice Sculptor: exact hardware pitch shift + persona EQ + ancient hall echo!
  // Zero HTML5 playbackRate reset bugs on Chrome, Safari iOS, or Android WebView!
  async function playSculptedAudio(url, voiceMeta) {
    stopAudio();
    const mySeq = playSeq;
    const ctx = ensureVoiceCtx();
    if (!ctx || typeof fetch !== "function") {
      playHtmlAudioFallback(url, voiceMeta);
      return;
    }
    try {
      if (ctx.state === "suspended") await ctx.resume();
      if (mySeq !== playSeq) return;

      let audioBuf = bufferCache.get(url);
      if (!audioBuf) {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        const ab = await resp.arrayBuffer();
        if (mySeq !== playSeq) return;
        audioBuf = await ctx.decodeAudioData(ab);
        if (bufferCache.size > 36) {
          const firstKey = bufferCache.keys().next().value;
          bufferCache.delete(firstKey);
        }
        bufferCache.set(url, audioBuf);
      }
      if (mySeq !== playSeq) return;

      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.playbackRate.value = voiceMeta.rate || 1.0;

      // Persona EQ chain for unmistakably distinct character voices!
      let lastNode = src;
      const eq = voiceMeta.eq || "flat";
      if (eq === "warlord") {
        const bass = ctx.createBiquadFilter();
        bass.type = "lowshelf"; bass.frequency.value = 200; bass.gain.value = 7.5;
        lastNode.connect(bass); lastNode = bass;
      } else if (eq === "elder") {
        const bass = ctx.createBiquadFilter();
        bass.type = "lowshelf"; bass.frequency.value = 180; bass.gain.value = 5.5;
        const warm = ctx.createBiquadFilter();
        warm.type = "lowpass"; warm.frequency.value = 2600;
        lastNode.connect(bass); bass.connect(warm); lastNode = warm;
      } else if (eq === "kid") {
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass"; hp.frequency.value = 230;
        const treble = ctx.createBiquadFilter();
        treble.type = "highshelf"; treble.frequency.value = 3200; treble.gain.value = 4.0;
        lastNode.connect(hp); hp.connect(treble); lastNode = treble;
      } else if (eq === "sage") {
        const mid = ctx.createBiquadFilter();
        mid.type = "peaking"; mid.frequency.value = 1500; mid.Q.value = 1.0; mid.gain.value = 3.5;
        lastNode.connect(mid); lastNode = mid;
      } else if (eq === "bright") {
        const tr = ctx.createBiquadFilter();
        tr.type = "highshelf"; tr.frequency.value = 3200; tr.gain.value = 2.8;
        lastNode.connect(tr); lastNode = tr;
      } else if (eq === "radio") {
        const mid = ctx.createBiquadFilter();
        mid.type = "peaking"; mid.frequency.value = 1900; mid.Q.value = 1.2; mid.gain.value = 3.5;
        lastNode.connect(mid); lastNode = mid;
      }

      const master = ctx.createGain();
      master.gain.value = 1.05;
      lastNode.connect(master);
      master.connect(ctx.destination);

      // Subtle palace / temple hall echo for Tam Quốc personas (Tào Tháo, Gia Cát Lượng, Sư Phụ)
      if (voiceMeta.echo && voiceMeta.echo > 0) {
        const delay = ctx.createDelay(0.2);
        delay.delayTime.value = eq === "sage" ? 0.088 : 0.062;
        const wet = ctx.createGain();
        wet.gain.value = voiceMeta.echo;
        const fb = ctx.createGain();
        fb.gain.value = 0.22;
        lastNode.connect(delay);
        delay.connect(fb);
        fb.connect(delay);
        delay.connect(wet);
        wet.connect(ctx.destination);
      }

      activeSource = src;
      src.onended = () => { if (activeSource === src) activeSource = null; };
      src.start(0);
    } catch (e) {
      if (mySeq === playSeq) playHtmlAudioFallback(url, voiceMeta);
    }
  }

  function playExact(cat, idx, langOverride, senderPrefix) {
    const settings = window.CaroState && window.CaroState.data.settings;
    if (settings && settings.voiceTaunt === false) return null;

    const lang = langOverride || (window.CaroI18n ? window.CaroI18n.getLang() : "vi");
    const voiceMeta = getCurrentVoice(lang);
    const bank = getBankForVoice(voiceMeta, lang);
    const arr = bank[cat] || bank.attack;
    const safeIdx = ((idx % arr.length) + arr.length) % arr.length;
    const text = arr[safeIdx];
    showBubble(text, cat, senderPrefix, voiceMeta);

    if (!settings || settings.sfx !== false) {
      const folder = voiceMeta.audioDir || voiceMeta.id;
      const url = `audio/${folder}/${cat}_${safeIdx}.mp3?v=59`;
      playSculptedAudio(url, voiceMeta);
    }
    return { idx: safeIdx, text, lang, voice: voiceMeta.id, voiceName: voiceMeta.name, rate: voiceMeta.rate };
  }

  function speak(cat, force) {
    const now = performance.now();
    const isPriority = force || cat === "win" || cat === "lose" || cat === "quick_lose" || cat === "blunder" || cat === "start" || cat === "taunt";
    if (!isPriority && (now - lastSpeakAt) < 2300) return null;
    lastSpeakAt = now;

    const lang = window.CaroI18n ? window.CaroI18n.getLang() : "vi";
    const voiceMeta = getCurrentVoice(lang);
    const bank = getBankForVoice(voiceMeta, lang);
    const arr = bank[cat] || bank.attack;
    const key = voiceMeta.id + "_" + cat;
    if (!bags[key] || bags[key].length === 0) {
      bags[key] = shuffle(arr.map((_, i) => i));
    }
    return playExact(cat, bags[key].pop(), lang);
  }

  return { speak, playExact, selectVoiceForMatch, getCurrentVoice, stopAudio, COMMENTATORS, LINES_VI, LINES_EN, CUSTOM_BANKS };
})();
