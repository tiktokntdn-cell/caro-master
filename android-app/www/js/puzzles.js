// 15 Handcrafted Tactical Caro / Gomoku Puzzles ("Thế Cờ Tàn Cuộc")
// Player always plays X (1) and moves FIRST to deliver a forced checkmate / double-threat win!
window.CaroPuzzles = (function () {
  const PUZZLES = [
    {
      id: 1,
      titleVi: "Nước 5 Dứt Điểm", titleEn: "Instant Five",
      hintVi: "Tìm hàng 4 quân X và điền nốt ô quyết định!", hintEn: "Complete the 4-in-a-row to win instantly!",
      maxMoves: 1, reward: 30,
      x: [[5,7],[6,7],[7,7],[8,7]],
      o: [[5,6],[6,6],[7,6],[8,8]]
    },
    {
      id: 2,
      titleVi: "Đòn Xiên Chéo Hở", titleEn: "Broken Diagonal 4",
      hintVi: "Chú ý khe hở giữa đường chéo X!", hintEn: "Fill the gap in the diagonal X line!",
      maxMoves: 1, reward: 30,
      x: [[5,5],[6,6],[8,8],[9,9]],
      o: [[5,6],[6,5],[8,7],[7,9]]
    },
    {
      id: 3,
      titleVi: "Song Kiếm Hợp Bích (3-3)", titleEn: "Double Open Three",
      hintVi: "Đặt 1 quân tạo ĐỒNG THỜI 2 hàng 3 thoáng không đỡ nổi!", hintEn: "Place 1 stone to create TWO open threes at once!",
      maxMoves: 3, reward: 50,
      x: [[6,7],[8,7],[7,6],[7,8]],
      o: [[4,7],[10,7],[7,4],[7,10],[5,5]]
    },
    {
      id: 4,
      titleVi: "Nước Đôi Tứ-Tam (4-3)", titleEn: "Classic 4-3 Fork",
      hintVi: "Một nước vừa tạo 4 ép chặn vừa mở 3 thoáng!", hintEn: "Create a 4-threat and an open-3 in one move!",
      maxMoves: 3, reward: 60,
      x: [[5,7],[6,7],[7,7],[8,6],[8,8]],
      o: [[4,7],[8,5],[6,6],[7,8],[9,9]]
    },
    {
      id: 5,
      titleVi: "Chặn Chết & Phản Công", titleEn: "Defend & Strike",
      hintVi: "Quân O đang dọa 4! Hãy tìm nước vừa chặn vừa mở 4 cho mình!", hintEn: "O threatens 4! Block while forming your own 4!",
      maxMoves: 2, reward: 65,
      x: [[5,7],[6,7],[7,7],[8,6]],
      o: [[8,7],[8,8],[8,9],[8,10],[4,7]]
    },
    {
      id: 6,
      titleVi: "Hoa Nguyệt Ép Góc", titleEn: "Moonlight Trap",
      hintVi: "Nối hai cánh chéo tạo thế 4-3 ngay trung tâm!", hintEn: "Connect both diagonals into a deadly 4-3 fork!",
      maxMoves: 3, reward: 70,
      x: [[6,6],[7,7],[8,8],[9,7],[9,6]],
      o: [[5,5],[9,5],[6,8],[7,6],[8,9]]
    },
    {
      id: 7,
      titleVi: "Bẫy Tứ Chéo Đôi (4-4)", titleEn: "Double Four Checkmate",
      hintVi: "Tìm giao điểm tạo 2 đường 4 cùng lúc — O không thể chặn cả 2!", hintEn: "Find the intersection creating TWO 4-threats at once!",
      maxMoves: 2, reward: 80,
      x: [[5,7],[6,7],[8,7],[7,5],[7,6],[7,8]],
      o: [[4,7],[9,7],[7,4],[7,9],[6,6],[8,8]]
    },
    {
      id: 8,
      titleVi: "Xuyên Tâm Liên Hoàn", titleEn: "Piercing Chain",
      hintVi: "Đánh 4 liên tiếp ép O chặn rồi kết liễu bằng đường chéo!", hintEn: "Force O with a 4-threat, then strike diagonally!",
      maxMoves: 3, reward: 85,
      x: [[5,8],[6,8],[7,8],[8,7],[9,6],[6,6]],
      o: [[4,8],[9,8],[7,7],[8,6],[5,7],[10,5]]
    },
    {
      id: 9,
      titleVi: "Phá Vây Chặn Hai Đầu", titleEn: "Break the Blockade",
      hintVi: "Tạo hàng 4 hở hai đầu để chắc chắn thắng!", hintEn: "Build an open-4 that cannot be stopped!",
      maxMoves: 2, reward: 85,
      x: [[6,7],[7,7],[8,7],[7,6],[8,5]],
      o: [[5,7],[6,6],[9,8],[7,8],[5,6]]
    },
    {
      id: 10,
      titleVi: "Thế Cờ Phổ Nguyệt", titleEn: "Grandmaster Fork",
      hintVi: "Tìm ô vàng ở cột 8 nối dọc + chéo tạo thế không lối thoát!", hintEn: "Find the golden square on column 8!",
      maxMoves: 3, reward: 95,
      x: [[6,6],[7,7],[8,5],[8,6],[8,8]],
      o: [[5,5],[8,4],[8,9],[6,7],[7,8]]
    },
    {
      id: 11,
      titleVi: "Chiếu Bí Tốc Hành", titleEn: "Lightning VCF",
      hintVi: "Liên hoàn 2 nước đánh 4 ép chặt không cho O kịp thở!", hintEn: "Play two consecutive forcing 4s to win!",
      maxMoves: 3, reward: 100,
      x: [[5,6],[6,6],[7,6],[8,5],[8,7],[9,8]],
      o: [[4,6],[9,6],[8,4],[7,7],[6,8],[10,9]]
    },
    {
      id: 12,
      titleVi: "Bát Quái Trận Đồ", titleEn: "Eight-Way Trap",
      hintVi: "Đặt quân tại giao điểm (7,7) hoặc (8,7) để mở đa hướng!", hintEn: "Strike the central nexus for multi-line threats!",
      maxMoves: 3, reward: 110,
      x: [[6,7],[9,7],[7,6],[7,8],[8,6],[8,8]],
      o: [[5,7],[10,7],[7,5],[7,9],[8,5],[8,9]]
    },
    {
      id: 13,
      titleVi: "Ngũ Hổ Tấn Công", titleEn: "Five Tigers Assault",
      hintVi: "Dùng hàng ngang dẫn mồi, chốt hạ bằng đường chéo!", hintEn: "Bait horizontally, finish on the diagonal!",
      maxMoves: 3, reward: 120,
      x: [[4,7],[5,7],[6,7],[7,6],[8,5],[6,5]],
      o: [[3,7],[8,7],[7,7],[9,4],[5,6],[6,8]]
    },
    {
      id: 14,
      titleVi: "Độc Cô Cầu Bại", titleEn: "Unbeatable Solo",
      hintVi: "Tạo nước 4-3 kép ở góc trên phải bàn cờ!", hintEn: "Build a lethal 4-3 fork in the upper right!",
      maxMoves: 3, reward: 130,
      x: [[7,5],[8,5],[9,5],[10,6],[10,7],[8,7]],
      o: [[6,5],[11,5],[10,8],[9,6],[7,6],[8,8]]
    },
    {
      id: 15,
      titleVi: "Thần Cờ Chung Kết", titleEn: "Grandmaster Finale",
      hintVi: "Thử thách cuối: Tìm giao điểm vàng tạo Song Tứ 4-4 tuyệt đối!", hintEn: "Final Boss: Find the absolute 4-4 double-four point!",
      maxMoves: 2, reward: 200,
      x: [[5,5],[6,6],[8,8],[9,5],[8,6],[6,8]],
      o: [[4,4],[9,9],[10,4],[5,9],[7,5],[7,9]]
    }
  ];

  return { PUZZLES };
})();
