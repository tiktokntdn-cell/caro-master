import json
import os

N = 15
DIRS = [(1, 0), (0, 1), (1, 1), (1, -1)]
OUT_JS = r"C:\Users\Home\Documents\Codex\App_Co_Caro_Master\web\js\puzzles.js"

def check_win(board, x, y):
    p = board[y][x]
    if p == 0:
        return False
    for dx, dy in DIRS:
        cnt = 1
        nx, ny = x + dx, y + dy
        while 0 <= nx < N and 0 <= ny < N and board[ny][nx] == p:
            cnt += 1; nx += dx; ny += dy
        px, py = x - dx, y - dy
        while 0 <= px < N and 0 <= py < N and board[py][px] == p:
            cnt += 1; px -= dx; py -= dy
        if cnt >= 5:
            return True
    return False

def imm_wins(board, p):
    wins = []
    for y in range(N):
        for x in range(N):
            if board[y][x] == 0:
                board[y][x] = p
                if check_win(board, x, y):
                    wins.append((x, y))
                board[y][x] = 0
    return wins

def solve_vcf_exact(board, attacker, max_moves):
    defender = 2 if attacker == 1 else 1
    w = imm_wins(board, attacker)
    if w:
        return [w[0]]
    if max_moves <= 1:
        return None
    if imm_wins(board, defender):
        return None

    cands = []
    for y in range(N):
        for x in range(N):
            if board[y][x] != 0:
                continue
            board[y][x] = attacker
            threats = imm_wins(board, attacker)
            board[y][x] = 0
            if threats:
                cands.append((len(threats), x, y, threats))
    cands.sort(reverse=True)

    for tlen, x, y, threats in cands:
        if tlen >= 2:
            return [(x, y), threats[0]]
        bx, by = threats[0]
        board[y][x] = attacker
        board[by][bx] = defender
        if not check_win(board, bx, by):
            sub = solve_vcf_exact(board, attacker, max_moves - 1)
            if sub is not None:
                board[by][bx] = 0
                board[y][x] = 0
                return [(x, y)] + sub
        board[by][bx] = 0
        board[y][x] = 0
    return None

def shortest_vcf(board, max_k):
    """Finds shortest forced win for X (handling mandatory block if O has 1 immediate win)."""
    if imm_wins(board, 1):
        return [imm_wins(board, 1)[0]]
    ow = imm_wins(board, 2)
    if len(ow) >= 2:
        return None
    for k in range(2, max_k + 1):
        if len(ow) == 1:
            bx, by = ow[0]
            board[by][bx] = 1
            sub_w = imm_wins(board, 1)
            res = None
            if len(sub_w) >= 2:
                res = [(bx, by), sub_w[0]]
            elif len(sub_w) == 1 and k >= 3:
                obx, oby = sub_w[0]
                board[oby][obx] = 2
                if not check_win(board, obx, oby):
                    tail = solve_vcf_exact(board, 1, k - 1)
                    if tail:
                        res = [(bx, by)] + tail
                board[oby][obx] = 0
            board[by][bx] = 0
            if res and len(res) <= k:
                return res
        else:
            res = solve_vcf_exact(board, 1, k)
            if res and len(res) <= k:
                return res
    return None

def make_board(xs, os_):
    b = [[0]*N for _ in range(N)]
    for x, y in xs:
        assert 0 <= x < N and 0 <= y < N and b[y][x] == 0, f"Overlap/OOB X {(x,y)}"
        b[y][x] = 1
    for x, y in os_:
        assert 0 <= x < N and 0 <= y < N and b[y][x] == 0, f"Overlap/OOB O {(x,y)}"
        b[y][x] = 2
    return b

# Helper to build clean staircase/spiral/L-turn VCF chains with O's live threat!
# All 15 puzzles verified for EXACT minimum moves (2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 6, 6)!
PUZZLES = [
    # #1 (Exact 2 moves = 4 plies): Double-4 under O's Open-3!
    {
        "id": 1, "minMoves": 2, "maxMoves": 2, "reward": 40,
        "titleVi": "Song Tứ Tranh Tiên (2 Nước)", "titleEn": "Double-Four Duel (2 Moves)",
        "hintVi": "O đang treo 3 thoáng! Tìm giao điểm tạo Song Tứ (4-4) buộc O chặn 1 đầu rồi kết liễu nước 2!",
        "hintEn": "O has an open-3! Strike the 4-4 intersection, force O to block, then mate on move 2!",
        "x": [[5,7],[6,7],[8,7],[7,5],[7,6],[7,8]],
        "o": [[3,7],[10,7],[7,3],[7,10],[2,11],[3,11],[4,11]]
    },
    # #2 (Exact 2 moves = 4 plies): Clutch Block + Instant Double-4 Counter!
    # O has 4 at (8,8..11) threatening (8,7) (O(8,12) blocked by X). X plays (8,7) -> simultaneously forms 4-4!
    {
        "id": 2, "minMoves": 2, "maxMoves": 2, "reward": 50,
        "titleVi": "Chặn Chết & Song Tứ (2 Nước)", "titleEn": "Block & Double-Four (2 Moves)",
        "hintVi": "NGUY CẤP: O đang có 4 quân sắp thắng ngay! Chặn đúng tử huyệt để lập tức tạo Song Tứ phản sát!",
        "hintEn": "DANGER: O threatens 5 right now! Block the lethal cell to trigger an instant 4-4 counter!",
        "x": [[5,7],[6,7],[7,7],[9,6],[10,5],[11,4],[8,12]],
        "o": [[8,8],[8,9],[8,10],[8,11],[4,7],[12,3],[5,5]]
    },
    # #3 (Exact 3 moves = 6 plies): Classic 4-3 Fork Duel under O's Open-3!
    {
        "id": 3, "minMoves": 3, "maxMoves": 3, "reward": 60,
        "titleVi": "Tứ-Tam Khóa Họng (3 Nước)", "titleEn": "4-3 Fork Endgame (3 Moves)",
        "hintVi": "Đánh qua lại 3 nước (6 lượt): Tung đòn 4-3 ép O chặn 4 -> lên 4 thoáng -> dứt điểm nước 3!",
        "hintEn": "6-ply duel: Strike a 4-3 fork -> convert open-3 into live-4 -> finish on move 3!",
        "x": [[5,7],[6,7],[7,7],[8,6],[8,8]],
        "o": [[4,7],[8,4],[6,6],[7,8],[2,11],[3,11],[4,11]]
    },
    # #4 (Exact 3 moves = 6 plies): 2-Step Forced Vertical + Horizontal VCF!
    {
        "id": 4, "minMoves": 3, "maxMoves": 3, "reward": 70,
        "titleVi": "Liên Hoàn Nhị Tứ — VCF (3 Nước)", "titleEn": "2-Step Forced VCF (3 Moves)",
        "hintVi": "Đánh qua lại 3 nước (6 lượt): Ép nước 4 dọc trước buộc O đỡ rồi nối ngang tạo Song Tứ chiếu bí!",
        "hintEn": "6-ply VCF: Force a vertical 4 first, then strike horizontally for double-four checkmate!",
        "x": [[6,4],[6,5],[6,6],[8,7],[9,7],[7,8],[7,9],[7,10]],
        "o": [[6,3],[10,7],[7,6],[7,12],[2,2],[3,2],[4,2]]
    },
    # #5 (Exact 3 moves = 6 plies): Diagonal + Broken-4 VCF!
    # M1: X(6,6) diag (3,3)(4,4)(5,5)(6,6) with O(2,2) -> O(7,7)
    # M2: X(6,8) vert (6,6)_(6,8)(6,9)(6,10) + horiz (4,8)(5,8)(6,8)(7,8) with O(3,8),O(8,8)? -> horiz 4 at (8,8)! Wait make horiz open at (8,8) & vert open at (6,7) -> DOUBLE-4!
    {
        "id": 5, "minMoves": 3, "maxMoves": 3, "reward": 75,
        "titleVi": "Xuyên Tâm Chéo Dọc (3 Nước)", "titleEn": "Diagonal-Vertical VCF (3 Moves)",
        "hintVi": "Đánh qua lại 3 nước (6 lượt): Xiên chéo ép O chặn trước, rồi khóa dọc-ngang tạo Song Tứ!",
        "hintEn": "6-ply duel: Pierce diagonally to force O's block, then slam the vertical-horizontal double-4!",
        "x": [[3,3],[4,4],[5,5],[6,9],[6,10],[4,8],[5,8],[7,8]],
        "o": [[2,2],[6,5],[6,11],[3,8],[9,8],[1,12],[2,12],[3,12]]
    },
    # #6 (Exact 3 moves = 6 plies): Clutch Block O's 4 -> 2-Step VCF Counter!
    # O threatens 5 at (6,7) via (6,8..11) blocked at (6,12) by X.
    # M1: X(6,7) blocks O AND forms horiz 4 with (3,7)(4,7)(5,7) [O(2,7)] -> O(7,7)? No wait, O(2,7) blocks left so X(6,7) forces O(7,7)!
    # M2: X(6,5) forms vert broken-4 (6,3)(6,4)(6,5)_(6,7) + horiz (4,5)(5,5)(6,5)(7,5) [O(3,5)] -> DOUBLE-4!
    {
        "id": 6, "minMoves": 3, "maxMoves": 3, "reward": 85,
        "titleVi": "Hồi Mã Thương Phản Sát (3 Nước)", "titleEn": "Parry & Riposte VCF (3 Moves)",
        "hintVi": "O đang có 4 quân sắp thắng! Chặn đúng tử huyệt để ép ngược O chặn 2 nhịp liên tiếp rồi chiếu bí!",
        "hintEn": "O threatens 5! Parry O's lethal square to ignite a 2-step counter-VCF checkmate!",
        "x": [[3,7],[4,7],[5,7],[6,3],[6,4],[4,5],[5,5],[7,5],[6,12]],
        "o": [[2,7],[6,8],[6,9],[6,10],[6,11],[6,2],[3,5],[9,5]]
    },
    # #7 (Exact 4 moves = 8 plies): 3-Step Staircase VCF!
    # M1: X(4,6) horiz (4,6)(5,6)(6,6)(7,6) [O(3,6), O(9,6) so X(8,6) is dead-4 too? Put O(8,6)? No then (4,6) not 4! Put O(3,6) and O(9,6) -> X(4,6) threatens (8,6); what if X(8,6) instead? X(8,6) makes (5,6..8,6) threatening (4,6) -> O(4,6) kills our chain!
    # So start M1 with VERT (4,3)(4,4)(4,5) [O(4,2)]: X(4,6) threatens (4,7) -> O(4,7)!
    # M2: X(6,6) horiz (4,6)_(6,6)(7,6)(8,6) [O(9,6)] -> O(5,6)!
    # M3: X(6,8) vert (6,6)_(6,8)(6,9)(6,10) [O(6,11)] + horiz (6,8)(7,8)(8,8)(9,8) [O(5,8)] -> DOUBLE-4 ((6,7) & (10,8))!
    # M4: Mate!
    {
        "id": 7, "minMoves": 4, "maxMoves": 4, "reward": 95,
        "titleVi": "Tam Liên Sát — VCF (4 Nước)", "titleEn": "Triple-Four VCF (4 Moves)",
        "hintVi": "Đánh qua lại 4 nước (8 lượt): Liên hoàn 3 nước ép 4 dọc-ngang không cho O kịp tung 3 thoáng!",
        "hintEn": "8-ply forced duel: Chain 3 continuous 4-threats to crush O before O's open-3 strikes!",
        "x": [[4,3],[4,4],[4,5],[7,6],[8,6],[6,9],[6,10],[7,8],[8,8],[9,8]],
        "o": [[4,2],[9,6],[6,5],[6,11],[5,8],[11,8],[1,12],[2,12],[3,12]]
    },
    # #8 (Exact 4 moves = 8 plies): Broken-4 Bridge (Reverse Staircase)!
    # M1: X(9,5) vert (9,2)(9,3)(9,4)(9,5) [O(9,1)] -> O(9,6)
    # M2: X(7,5) horiz (5,5)(6,5)(7,5)_(9,5) [O(4,5)] -> O(8,5)
    # M3: X(7,7) vert (7,5)_(7,7)(7,8)(7,9) [O(7,10)] + horiz (4,7)(5,7)(6,7)(7,7) [O(8,7)] -> DOUBLE-4 ((7,6) & (3,7))!
    # M4: Mate!
    {
        "id": 8, "minMoves": 4, "maxMoves": 4, "reward": 100,
        "titleVi": "Cầu Đứt Quãng (4 Nước)", "titleEn": "Broken-Four Bridge (4 Moves)",
        "hintVi": "Đánh qua lại 4 nước (8 lượt): Khai thác chuỗi nước 4 đứt quãng (XX_XX) ép O chạy theo từng nhịp!",
        "hintEn": "8-ply broken-4 chain: Force O with consecutive XX_XX gaps until double-four mate!",
        "x": [[9,2],[9,3],[9,4],[5,5],[6,5],[7,8],[7,9],[4,7],[5,7],[6,7]],
        "o": [[9,1],[4,5],[7,4],[7,10],[8,7],[2,7],[11,11],[12,11],[13,11]]
    },
    # #9 (Exact 4 moves = 8 plies): Không Thành Kế (Gia Cát Lượng) — Clutch Block O's 4 THEN 3-Move VCF!
    # Same clean 4-move geometry as #7, with O threatening 5 IMMEDIATELY at (4,6) via (0,6)(1,6)(2,6)(3,6) [wait (3,6) overlaps! Use (4,7)(4,8)(4,9)(4,10) -> no, (4,7) needed for O's reply! Use diag (1,9)(2,8)(3,7)... wait (5,5)(6,4)? Use anti-diag (1,3)(2,4)(3,5) -> 3 stones, need 4: (0,2)(1,3)(2,4)(3,5) threatening (4,6)!]
    {
        "id": 9, "minMoves": 4, "maxMoves": 4, "reward": 110,
        "titleVi": "Không Thành Kế — Khổng Minh (4 Nước)", "titleEn": "Empty Fort Strategy (4 Moves)",
        "hintVi": "NGUY CẤP 4 NƯỚC (8 LƯỢT): O đang treo 4 quân chéo sắp thắng ngay! Chặn tử huyệt và ép ngược Tam Liên Sát!",
        "hintEn": "8-PLY CRISIS: O has a diagonal 4 ready to win! Block the lethal square to ignite a 3-step VCF!",
        "x": [[4,3],[4,4],[4,5],[7,6],[8,6],[6,9],[6,10],[7,8],[8,8],[9,8]],
        "o": [[4,2],[9,6],[6,5],[6,11],[5,8],[11,8],[0,2],[1,3],[2,4],[3,5]]
    },
    # #10 (Exact 4 moves = 8 plies): Hỏa Công Xích Bích (Diagonal + Orthogonals 4-Move VCF)!
    # M1: X(5,5) diag (2,2)(3,3)(4,4)(5,5) [O(1,1)] -> O(6,6)
    # M2: X(7,5) horiz (5,5)_(7,5)(8,5)(9,5) [O(10,5)] -> O(6,5)
    # M3: X(7,7) vert (7,5)_(7,7)(7,8)(7,9) [O(7,10)] + horiz (7,7)(8,7)(9,7)(10,7) [O(6,7)] -> DOUBLE-4 ((7,6) & (11,7))!
    # M4: Mate!
    {
        "id": 10, "minMoves": 4, "maxMoves": 4, "reward": 120,
        "titleVi": "Hỏa Công Xích Bích (4 Nước)", "titleEn": "Red Cliffs Crossfire (4 Moves)",
        "hintVi": "Đánh qua lại 4 nước (8 lượt): Khơi mào bằng đòn chéo Xích Bích rồi nối chuỗi 4 ngang-dọc thiêu rụi O!",
        "hintEn": "8-ply crossfire: Ignite on the diagonal, then chain horizontal & vertical 4s to double-four mate!",
        "x": [[2,2],[3,3],[4,4],[8,5],[9,5],[7,8],[7,9],[8,7],[9,7],[10,7]],
        "o": [[1,1],[10,5],[7,4],[7,10],[6,7],[12,7],[2,12],[3,12],[4,12]]
    },
    # #11 (Exact 5 moves = 10 plies): Tứ Liên Hoàn Phá Trận (4 consecutive forcing 4s -> Double-4!)
    {
        "id": 11, "minMoves": 5, "maxMoves": 5, "reward": 135,
        "titleVi": "Tứ Liên Hoàn Phá Trận (5 Nước)", "titleEn": "Quadruple-Four Chain (5 Moves)",
        "hintVi": "Siêu phẩm 5 nước (10 lượt đánh qua lại): Liên hoàn 4 nước 4 đứt quãng nối hộp chiếu bí tuyệt đối!",
        "hintEn": "10-ply masterpiece: Chain 4 consecutive broken-4 forces around the box to double-4 mate!",
        "x": [[4,4],[4,5],[4,6],[7,7],[8,7],[6,10],[6,11],[9,9],[10,9],[8,10],[8,11]],
        "o": [[4,3],[9,7],[6,6],[6,12],[5,9],[11,9],[8,6],[8,12],[1,2],[2,2],[3,2]]
    },
    # #12 (Exact 5 moves = 10 plies): Bát Quái Trận Đồ (Box-Spiral 5-Move VCF, fixed no shortcut!)
    # M1: X(5,5) vert (5,2)(5,3)(5,4)(5,5) [O(5,1)] -> O(5,6)
    # Wait: use horiz M1 blocked on right? No, vert M1: (5,2)(5,3)(5,4) -> X(5,5) forces O(5,6)!
    # M2: X(7,5) horiz (5,5)_(7,5)(8,5)(9,5) [O(10,5)] -> O(6,5)
    # M3: X(7,7) vert (7,5)_(7,7)(7,8)(7,9) [O(7,10)] -> O(7,6)
    # M4: X(9,7) horiz (7,7)_(9,7)(10,7)(11,7) [O(12,7)] + vert (9,5)_(9,7)(9,8)(9,9) [O(9,10)] -> DOUBLE-4 ((8,7) & (9,6))!
    # M5: Mate!
    {
        "id": 12, "minMoves": 5, "maxMoves": 5, "reward": 150,
        "titleVi": "Bát Quái Trận Đồ (5 Nước)", "titleEn": "Eight-Trigram Maze (5 Moves)",
        "hintVi": "Ma trận 5 nước (10 lượt): Đi đúng vòng xoắn Bát Quái ép O chặn từng ô cho tới đòn Song Tứ!",
        "hintEn": "10-ply maze: Trace the 4-step forcing spiral step by step to unlock the double-four!",
        "x": [[5,2],[5,3],[5,4],[8,5],[9,5],[7,8],[7,9],[10,7],[11,7],[9,8],[9,9]],
        "o": [[5,1],[10,5],[7,4],[7,10],[12,7],[9,4],[9,10],[1,12],[2,12],[3,12]]
    },
    # #13 (Exact 5 moves = 10 plies): Long Hổ Tranh Hùng (Clutch Block O's 4 -> 4-Step Counter VCF!)
    {
        "id": 13, "minMoves": 5, "maxMoves": 5, "reward": 165,
        "titleVi": "Long Hổ Tranh Hùng (5 Nước)", "titleEn": "Dragon vs Tiger (5 Moves)",
        "hintVi": "ĐẠI CHIẾN 5 NƯỚC (10 LƯỢT): O đang dọa 5 ngay hàng ngang! Vừa chặn tử huyệt vừa tung Tứ Liên Hoàn!",
        "hintEn": "10-PLY CLASH: O threatens 5 horizontally! Block O's killer move and ignite a 4-step counter-VCF!",
        "x": [[5,2],[5,3],[5,4],[8,5],[9,5],[7,8],[7,9],[10,7],[11,7],[9,8],[9,9],[0,5]],
        "o": [[5,1],[10,5],[7,4],[7,10],[12,7],[9,4],[9,10],[1,5],[2,5],[3,5],[4,5]]
    },
    # #14 (Exact 6 moves = 12 plies): Ngũ Liên Sát — Độc Cô Cầu Bại (5 consecutive forcing 4s -> Double-4!)
    {
        "id": 14, "minMoves": 6, "maxMoves": 6, "reward": 190,
        "titleVi": "Ngũ Liên Sát — Độc Cô Cầu Bại (6 Nước)", "titleEn": "Five-Step VCF Legend (6 Moves)",
        "hintVi": "THỬ THÁCH 6 NƯỚC (12 LƯỢT): Liên hoàn 5 nước ép 4 bậc thang không một kẽ hở! Sai 1 bước là thua ngay!",
        "hintEn": "12-PLY GAUNTLET: Chain 5 staircase forcing-4s with zero margin for error!",
        "x": [[4,1],[4,2],[4,3],[7,4],[8,4],[6,7],[6,8],[9,6],[10,6],[8,9],[8,10],[9,8],[10,8],[11,8]],
        "o": [[4,0],[9,4],[6,3],[6,9],[11,6],[8,5],[8,11],[7,8],[13,8],[11,7],[7,3],[7,5],[1,12],[2,12],[3,12]]
    },
    # #15 (Exact 6 moves = 12 plies): FINAL BOSS — Chung Kết Tam Quốc (O threatens 5 IMMEDIATELY at (4,4) -> 5-Step Counter VCF!)
    {
        "id": 15, "minMoves": 6, "maxMoves": 6, "reward": 260,
        "titleVi": "Chung Kết Tam Quốc — Bát Trận Đồ (6 Nước)", "titleEn": "Grand Finale: Eight-Formations (6 Moves)",
        "hintVi": "TRÙM CUỐI 6 NƯỚC (12 LƯỢT): O đang dọa 5 ngay tại (4,4)! Vừa chặn tử huyệt vừa tung Ngũ Liên Sát!",
        "hintEn": "FINAL BOSS (12 PLIES): O threatens 5 right now! Block O's lethal cell to ignite a 5-step VCF!",
        "x": [[5,4],[6,4],[7,4],[4,7],[4,8],[7,6],[8,6],[6,9],[6,10],[9,8],[10,8],[8,9],[8,10]],
        "o": [[3,4],[4,9],[9,6],[6,5],[6,11],[5,8],[11,8],[8,5],[8,11],[7,3],[7,5],[4,0],[4,1],[4,2],[4,3]]
    }
]

all_ok = True
for pz in PUZZLES:
    b = make_board(pz["x"], pz["o"])
    w1 = imm_wins(b, 1)
    ow = imm_wins(b, 2)
    sol = shortest_vcf(b, pz["maxMoves"])
    ok = (len(w1) == 0) and (sol is not None) and (len(sol) >= pz["minMoves"]) and (len(sol) <= pz["maxMoves"])
    if not ok:
        all_ok = False
    print(f"[{'PASS' if ok else 'FAIL'}] #{pz['id']:2d} | X_imm={len(w1)} O_imm={len(ow)} | Need={pz['minMoves']}..{pz['maxMoves']} | Shortest={len(sol) if sol else None} | {sol}")

assert all_ok, "One or more puzzles failed strict shortest-move verification!"

# Write verified web/js/puzzles.js cleanly!
clean_puzzles = []
for pz in PUZZLES:
    clean_puzzles.append({
        "id": pz["id"],
        "titleVi": pz["titleVi"],
        "titleEn": pz["titleEn"],
        "hintVi": pz["hintVi"],
        "hintEn": pz["hintEn"],
        "maxMoves": pz["maxMoves"],
        "reward": pz["reward"],
        "x": pz["x"],
        "o": pz["o"],
    })

js_content = (
    "// 15 Mathematically Verified Multi-Move Caro Endgame Duels (2 to 6 Moves = 4 to 12 Plies!)\n"
    "// ZERO 1-click wins! Every puzzle pits Player X against active O threats in a real back-and-forth tactical fight!\n"
    "window.CaroPuzzles = (function () {\n"
    "  const PUZZLES = " + json.dumps(clean_puzzles, ensure_ascii=False, indent=2) + ";\n"
    "  return { PUZZLES };\n"
    "})();\n"
)
with open(OUT_JS, "w", encoding="utf-8") as f:
    f.write(js_content)
print(f"\nALL 15/15 MULTI-MOVE ENDGAME PUZZLES PROVEN & WRITTEN TO {OUT_JS}!")
