// 15 Mathematically Verified Multi-Move Caro Endgame Duels (2 to 6 Moves = 4 to 12 Plies!)
// ZERO 1-click wins! Every puzzle pits Player X against active O threats in a real back-and-forth tactical fight!
window.CaroPuzzles = (function () {
  const PUZZLES = [
  {
    "id": 1,
    "titleVi": "Song Tứ Tranh Tiên (2 Nước)",
    "titleEn": "Double-Four Duel (2 Moves)",
    "hintVi": "O đang treo 3 thoáng! Tìm giao điểm tạo Song Tứ (4-4) buộc O chặn 1 đầu rồi kết liễu nước 2!",
    "hintEn": "O has an open-3! Strike the 4-4 intersection, force O to block, then score 5-in-a-row on move 2!",
    "maxMoves": 2,
    "reward": 40,
    "x": [
      [
        5,
        7
      ],
      [
        6,
        7
      ],
      [
        8,
        7
      ],
      [
        7,
        5
      ],
      [
        7,
        6
      ],
      [
        7,
        8
      ]
    ],
    "o": [
      [
        3,
        7
      ],
      [
        10,
        7
      ],
      [
        7,
        3
      ],
      [
        7,
        10
      ],
      [
        2,
        11
      ],
      [
        3,
        11
      ],
      [
        4,
        11
      ]
    ]
  },
  {
    "id": 2,
    "titleVi": "Chặn Chết & Song Tứ (2 Nước)",
    "titleEn": "Block & Double-Four (2 Moves)",
    "hintVi": "NGUY CẤP: O đang có 4 quân sắp thắng ngay! Chặn đúng tử huyệt để lập tức tạo Song Tứ phản sát!",
    "hintEn": "DANGER: O threatens 5 right now! Block the lethal cell to trigger an instant 4-4 counter!",
    "maxMoves": 2,
    "reward": 50,
    "x": [
      [
        5,
        7
      ],
      [
        6,
        7
      ],
      [
        7,
        7
      ],
      [
        9,
        6
      ],
      [
        10,
        5
      ],
      [
        11,
        4
      ],
      [
        8,
        12
      ]
    ],
    "o": [
      [
        8,
        8
      ],
      [
        8,
        9
      ],
      [
        8,
        10
      ],
      [
        8,
        11
      ],
      [
        4,
        7
      ],
      [
        12,
        3
      ],
      [
        5,
        5
      ]
    ]
  },
  {
    "id": 3,
    "titleVi": "Tứ-Tam Khóa Họng (3 Nước)",
    "titleEn": "4-3 Fork Endgame (3 Moves)",
    "hintVi": "Đánh qua lại 3 nước (6 lượt): Tung đòn 4-3 ép O chặn 4 -> lên 4 thoáng -> dứt điểm nước 3!",
    "hintEn": "6-ply duel: Strike a 4-3 fork -> convert open-3 into live-4 -> finish on move 3!",
    "maxMoves": 3,
    "reward": 60,
    "x": [
      [
        5,
        7
      ],
      [
        6,
        7
      ],
      [
        7,
        7
      ],
      [
        8,
        6
      ],
      [
        8,
        8
      ]
    ],
    "o": [
      [
        4,
        7
      ],
      [
        8,
        4
      ],
      [
        6,
        6
      ],
      [
        7,
        8
      ],
      [
        2,
        11
      ],
      [
        3,
        11
      ],
      [
        4,
        11
      ]
    ]
  },
  {
    "id": 4,
    "titleVi": "Liên Hoàn Nhị Tứ — VCF (3 Nước)",
    "titleEn": "2-Step Forced VCF (3 Moves)",
    "hintVi": "Đánh qua lại 3 nước (6 lượt): Ép nước 4 dọc trước buộc O đỡ rồi nối ngang tạo Song Tứ ăn 5 quân!",
    "hintEn": "6-ply VCF: Force a vertical 4 first, then strike horizontally for five-in-a-row win!",
    "maxMoves": 3,
    "reward": 70,
    "x": [
      [
        6,
        4
      ],
      [
        6,
        5
      ],
      [
        6,
        6
      ],
      [
        8,
        7
      ],
      [
        9,
        7
      ],
      [
        7,
        8
      ],
      [
        7,
        9
      ],
      [
        7,
        10
      ]
    ],
    "o": [
      [
        6,
        3
      ],
      [
        10,
        7
      ],
      [
        7,
        6
      ],
      [
        7,
        12
      ],
      [
        2,
        2
      ],
      [
        3,
        2
      ],
      [
        4,
        2
      ]
    ]
  },
  {
    "id": 5,
    "titleVi": "Xuyên Tâm Chéo Dọc (3 Nước)",
    "titleEn": "Diagonal-Vertical VCF (3 Moves)",
    "hintVi": "Đánh qua lại 3 nước (6 lượt): Xiên chéo ép O chặn trước, rồi khóa dọc-ngang tạo Song Tứ!",
    "hintEn": "6-ply duel: Pierce diagonally to force O's block, then slam the vertical-horizontal double-4!",
    "maxMoves": 3,
    "reward": 75,
    "x": [
      [
        3,
        3
      ],
      [
        4,
        4
      ],
      [
        5,
        5
      ],
      [
        6,
        9
      ],
      [
        6,
        10
      ],
      [
        4,
        8
      ],
      [
        5,
        8
      ],
      [
        7,
        8
      ]
    ],
    "o": [
      [
        2,
        2
      ],
      [
        6,
        5
      ],
      [
        6,
        11
      ],
      [
        3,
        8
      ],
      [
        9,
        8
      ],
      [
        1,
        12
      ],
      [
        2,
        12
      ],
      [
        3,
        12
      ]
    ]
  },
  {
    "id": 6,
    "titleVi": "Hồi Mã Thương Phản Sát (3 Nước)",
    "titleEn": "Parry & Riposte VCF (3 Moves)",
    "hintVi": "O đang có 4 quân sắp thắng! Chặn đúng tử huyệt để ép ngược O chặn 2 nhịp liên tiếp rồi ăn 5 quân!",
    "hintEn": "O threatens 5! Parry O's lethal square to ignite a 2-step counter-VCF 5-in-a-row win!",
    "maxMoves": 3,
    "reward": 85,
    "x": [
      [
        3,
        7
      ],
      [
        4,
        7
      ],
      [
        5,
        7
      ],
      [
        6,
        3
      ],
      [
        6,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        5
      ],
      [
        7,
        5
      ],
      [
        6,
        12
      ]
    ],
    "o": [
      [
        2,
        7
      ],
      [
        6,
        8
      ],
      [
        6,
        9
      ],
      [
        6,
        10
      ],
      [
        6,
        11
      ],
      [
        6,
        2
      ],
      [
        3,
        5
      ],
      [
        9,
        5
      ]
    ]
  },
  {
    "id": 7,
    "titleVi": "Tam Liên Sát — VCF (4 Nước)",
    "titleEn": "Triple-Four VCF (4 Moves)",
    "hintVi": "Đánh qua lại 4 nước (8 lượt): Liên hoàn 3 nước ép 4 dọc-ngang không cho O kịp tung 3 thoáng!",
    "hintEn": "8-ply forced duel: Chain 3 continuous 4-threats to crush O before O's open-3 strikes!",
    "maxMoves": 4,
    "reward": 95,
    "x": [
      [
        4,
        3
      ],
      [
        4,
        4
      ],
      [
        4,
        5
      ],
      [
        7,
        6
      ],
      [
        8,
        6
      ],
      [
        6,
        9
      ],
      [
        6,
        10
      ],
      [
        7,
        8
      ],
      [
        8,
        8
      ],
      [
        9,
        8
      ]
    ],
    "o": [
      [
        4,
        2
      ],
      [
        9,
        6
      ],
      [
        6,
        5
      ],
      [
        6,
        11
      ],
      [
        5,
        8
      ],
      [
        11,
        8
      ],
      [
        1,
        12
      ],
      [
        2,
        12
      ],
      [
        3,
        12
      ]
    ]
  },
  {
    "id": 8,
    "titleVi": "Cầu Đứt Quãng (4 Nước)",
    "titleEn": "Broken-Four Bridge (4 Moves)",
    "hintVi": "Đánh qua lại 4 nước (8 lượt): Khai thác chuỗi nước 4 đứt quãng (XX_XX) ép O chạy theo từng nhịp!",
    "hintEn": "8-ply broken-4 chain: Force O with consecutive XX_XX gaps until five-in-a-row win!",
    "maxMoves": 4,
    "reward": 100,
    "x": [
      [
        9,
        2
      ],
      [
        9,
        3
      ],
      [
        9,
        4
      ],
      [
        5,
        5
      ],
      [
        6,
        5
      ],
      [
        7,
        8
      ],
      [
        7,
        9
      ],
      [
        4,
        7
      ],
      [
        5,
        7
      ],
      [
        6,
        7
      ]
    ],
    "o": [
      [
        9,
        1
      ],
      [
        4,
        5
      ],
      [
        7,
        4
      ],
      [
        7,
        10
      ],
      [
        8,
        7
      ],
      [
        2,
        7
      ],
      [
        11,
        11
      ],
      [
        12,
        11
      ],
      [
        13,
        11
      ]
    ]
  },
  {
    "id": 9,
    "titleVi": "Không Thành Kế — Khổng Minh (4 Nước)",
    "titleEn": "Empty Fort Strategy (4 Moves)",
    "hintVi": "NGUY CẤP 4 NƯỚC (8 LƯỢT): O đang treo 4 quân chéo sắp thắng ngay! Chặn tử huyệt và ép ngược Tam Liên Sát!",
    "hintEn": "8-PLY CRISIS: O has a diagonal 4 ready to win! Block the lethal square to ignite a 3-step VCF!",
    "maxMoves": 4,
    "reward": 110,
    "x": [
      [
        4,
        3
      ],
      [
        4,
        4
      ],
      [
        4,
        5
      ],
      [
        7,
        6
      ],
      [
        8,
        6
      ],
      [
        6,
        9
      ],
      [
        6,
        10
      ],
      [
        7,
        8
      ],
      [
        8,
        8
      ],
      [
        9,
        8
      ]
    ],
    "o": [
      [
        4,
        2
      ],
      [
        9,
        6
      ],
      [
        6,
        5
      ],
      [
        6,
        11
      ],
      [
        5,
        8
      ],
      [
        11,
        8
      ],
      [
        0,
        2
      ],
      [
        1,
        3
      ],
      [
        2,
        4
      ],
      [
        3,
        5
      ]
    ]
  },
  {
    "id": 10,
    "titleVi": "Hỏa Công Xích Bích (4 Nước)",
    "titleEn": "Red Cliffs Crossfire (4 Moves)",
    "hintVi": "Đánh qua lại 4 nước (8 lượt): Khơi mào bằng đòn chéo Xích Bích rồi nối chuỗi 4 ngang-dọc thiêu rụi O!",
    "hintEn": "8-ply crossfire: Ignite on the diagonal, then chain horizontal & vertical 4s to five-in-a-row win!",
    "maxMoves": 4,
    "reward": 120,
    "x": [
      [
        2,
        2
      ],
      [
        3,
        3
      ],
      [
        4,
        4
      ],
      [
        8,
        5
      ],
      [
        9,
        5
      ],
      [
        7,
        8
      ],
      [
        7,
        9
      ],
      [
        8,
        7
      ],
      [
        9,
        7
      ],
      [
        10,
        7
      ]
    ],
    "o": [
      [
        1,
        1
      ],
      [
        10,
        5
      ],
      [
        7,
        4
      ],
      [
        7,
        10
      ],
      [
        6,
        7
      ],
      [
        12,
        7
      ],
      [
        2,
        12
      ],
      [
        3,
        12
      ],
      [
        4,
        12
      ]
    ]
  },
  {
    "id": 11,
    "titleVi": "Tứ Liên Hoàn Phá Trận (5 Nước)",
    "titleEn": "Quadruple-Four Chain (5 Moves)",
    "hintVi": "Siêu phẩm 5 nước (10 lượt đánh qua lại): Liên hoàn 4 nước 4 đứt quãng nối hộp nối 5 quân thắng tuyệt đối!",
    "hintEn": "10-ply masterpiece: Chain 4 consecutive broken-4 forces around the box to five-in-a-row win!",
    "maxMoves": 5,
    "reward": 135,
    "x": [
      [
        4,
        4
      ],
      [
        4,
        5
      ],
      [
        4,
        6
      ],
      [
        7,
        7
      ],
      [
        8,
        7
      ],
      [
        6,
        10
      ],
      [
        6,
        11
      ],
      [
        9,
        9
      ],
      [
        10,
        9
      ],
      [
        8,
        10
      ],
      [
        8,
        11
      ]
    ],
    "o": [
      [
        4,
        3
      ],
      [
        9,
        7
      ],
      [
        6,
        6
      ],
      [
        6,
        12
      ],
      [
        5,
        9
      ],
      [
        11,
        9
      ],
      [
        8,
        6
      ],
      [
        8,
        12
      ],
      [
        1,
        2
      ],
      [
        2,
        2
      ],
      [
        3,
        2
      ]
    ]
  },
  {
    "id": 12,
    "titleVi": "Bát Quái Trận Đồ (5 Nước)",
    "titleEn": "Eight-Trigram Maze (5 Moves)",
    "hintVi": "Ma trận 5 nước (10 lượt): Đi đúng vòng xoắn Bát Quái ép O chặn từng ô cho tới đòn Song Tứ!",
    "hintEn": "10-ply maze: Trace the 4-step forcing spiral step by step to unlock the double-four!",
    "maxMoves": 5,
    "reward": 150,
    "x": [
      [
        5,
        2
      ],
      [
        5,
        3
      ],
      [
        5,
        4
      ],
      [
        8,
        5
      ],
      [
        9,
        5
      ],
      [
        7,
        8
      ],
      [
        7,
        9
      ],
      [
        10,
        7
      ],
      [
        11,
        7
      ],
      [
        9,
        8
      ],
      [
        9,
        9
      ]
    ],
    "o": [
      [
        5,
        1
      ],
      [
        10,
        5
      ],
      [
        7,
        4
      ],
      [
        7,
        10
      ],
      [
        12,
        7
      ],
      [
        9,
        4
      ],
      [
        9,
        10
      ],
      [
        1,
        12
      ],
      [
        2,
        12
      ],
      [
        3,
        12
      ]
    ]
  },
  {
    "id": 13,
    "titleVi": "Long Hổ Tranh Hùng (5 Nước)",
    "titleEn": "Dragon vs Tiger (5 Moves)",
    "hintVi": "ĐẠI CHIẾN 5 NƯỚC (10 LƯỢT): O đang dọa 5 ngay hàng ngang! Vừa chặn tử huyệt vừa tung Tứ Liên Hoàn!",
    "hintEn": "10-PLY CLASH: O threatens 5 horizontally! Block O's killer move and ignite a 4-step counter-VCF!",
    "maxMoves": 5,
    "reward": 165,
    "x": [
      [
        5,
        2
      ],
      [
        5,
        3
      ],
      [
        5,
        4
      ],
      [
        8,
        5
      ],
      [
        9,
        5
      ],
      [
        7,
        8
      ],
      [
        7,
        9
      ],
      [
        10,
        7
      ],
      [
        11,
        7
      ],
      [
        9,
        8
      ],
      [
        9,
        9
      ],
      [
        0,
        5
      ]
    ],
    "o": [
      [
        5,
        1
      ],
      [
        10,
        5
      ],
      [
        7,
        4
      ],
      [
        7,
        10
      ],
      [
        12,
        7
      ],
      [
        9,
        4
      ],
      [
        9,
        10
      ],
      [
        1,
        5
      ],
      [
        2,
        5
      ],
      [
        3,
        5
      ],
      [
        4,
        5
      ]
    ]
  },
  {
    "id": 14,
    "titleVi": "Ngũ Liên Sát — Độc Cô Cầu Bại (6 Nước)",
    "titleEn": "Five-Step VCF Legend (6 Moves)",
    "hintVi": "THỬ THÁCH 6 NƯỚC (12 LƯỢT): Liên hoàn 5 nước ép 4 bậc thang không một kẽ hở! Sai 1 bước là thua ngay!",
    "hintEn": "12-PLY GAUNTLET: Chain 5 staircase forcing-4s with zero margin for error!",
    "maxMoves": 6,
    "reward": 190,
    "x": [
      [
        4,
        1
      ],
      [
        4,
        2
      ],
      [
        4,
        3
      ],
      [
        7,
        4
      ],
      [
        8,
        4
      ],
      [
        6,
        7
      ],
      [
        6,
        8
      ],
      [
        9,
        6
      ],
      [
        10,
        6
      ],
      [
        8,
        9
      ],
      [
        8,
        10
      ],
      [
        9,
        8
      ],
      [
        10,
        8
      ],
      [
        11,
        8
      ]
    ],
    "o": [
      [
        4,
        0
      ],
      [
        9,
        4
      ],
      [
        6,
        3
      ],
      [
        6,
        9
      ],
      [
        11,
        6
      ],
      [
        8,
        5
      ],
      [
        8,
        11
      ],
      [
        7,
        8
      ],
      [
        13,
        8
      ],
      [
        11,
        7
      ],
      [
        7,
        3
      ],
      [
        7,
        5
      ],
      [
        1,
        12
      ],
      [
        2,
        12
      ],
      [
        3,
        12
      ]
    ]
  },
  {
    "id": 15,
    "titleVi": "Chung Kết Tam Quốc — Bát Trận Đồ (6 Nước)",
    "titleEn": "Grand Finale: Eight-Formations (6 Moves)",
    "hintVi": "TRÙM CUỐI 6 NƯỚC (12 LƯỢT): O đang dọa 5 ngay tại (4,4)! Vừa chặn tử huyệt vừa tung Ngũ Liên Sát!",
    "hintEn": "FINAL BOSS (12 PLIES): O threatens 5 right now! Block O's lethal cell to ignite a 5-step VCF!",
    "maxMoves": 6,
    "reward": 260,
    "x": [
      [
        5,
        4
      ],
      [
        6,
        4
      ],
      [
        7,
        4
      ],
      [
        4,
        7
      ],
      [
        4,
        8
      ],
      [
        7,
        6
      ],
      [
        8,
        6
      ],
      [
        6,
        9
      ],
      [
        6,
        10
      ],
      [
        9,
        8
      ],
      [
        10,
        8
      ],
      [
        8,
        9
      ],
      [
        8,
        10
      ]
    ],
    "o": [
      [
        3,
        4
      ],
      [
        4,
        9
      ],
      [
        9,
        6
      ],
      [
        6,
        5
      ],
      [
        6,
        11
      ],
      [
        5,
        8
      ],
      [
        11,
        8
      ],
      [
        8,
        5
      ],
      [
        8,
        11
      ],
      [
        7,
        3
      ],
      [
        7,
        5
      ],
      [
        4,
        0
      ],
      [
        4,
        1
      ],
      [
        4,
        2
      ],
      [
        4,
        3
      ]
    ]
  }
];
  return { PUZZLES };
})();
