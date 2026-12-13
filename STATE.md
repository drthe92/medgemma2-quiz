# STATE — Quiz "Đấu với AI" MedGemma 2 (cập nhật 11/12/2026 21:50 ICT)

## Đã xong
- Static web app (HTML/CSS/JS thuần, mobile-first, tiếng Việt): `index.html`,
  `quiz.html`, `result.html`, `stats.html`, `about.html`, `404.html`.
- Dữ liệu: `data/quiz-data.json` (135 ca; mini 20 ca đúng file selection;
  95/95 ảnh có mặt trong `assets/images/`), `scripts/verify_data.py` chạy OK:
  "135 ca, 95 ảnh, 40 text, 20 ca mini, đáp án và điểm AI khớp số công bố".
- Điểm AI trong app khớp số công bố: A 67, 26B 82, B 60, B0 68, C 86, D 81,
  E 124, F 126 (/135); mini: A 8, 26B 12, B 9, B0 8, C 11, D 9, E 20, F 19/20
 .
- `firebase-config.js` là placeholder trống (chưa có project thật);
  `firestore.rules` đã viết theo SPEC; `FIREBASE_SETUP.md` đã có.
- HTTP server + curl: 200 cho các trang chính và dữ liệu.

## Còn dở
- Bridge run medgemma-quiz-001 FAILED ở phút cuối (lỗi provider
  `websocket_connection_limit_reached`, không phải lỗi code) nên không có báo
  cáo cuối của OpenCode; app đã build xong và được kiểm chứng độc lập.
- Chưa deploy, chưa push GitHub (chờ user tạo repo + bật Pages).
- Firebase project mới cho quiz chưa được tạo (cần user tạo theo FIREBASE_SETUP.md).
- 1 ảnh có giấy phép "Unconfirmed — verify reuse before redistribution"
  (`fundus_glaucoma_04`, BMJ 1998 qua PMC) — xem `LICENSE-AUDIT.md`; cần quyết
  giữ hay thay ảnh trước khi quảng bá rộng.

## Việc tiếp theo
1. Push code lên repo `drthe92/medgemma2-quiz`, bật GitHub Pages.
2. User test tay 20 câu mini, duyệt rồi mới mở link công khai.
3. Tạo Firebase project riêng → điền config → chạy rebuild_stats → leaderboard chạy thật.

## Cập nhật 12/12/2026 ~00:10 ICT — Arm F đủ 135 ca (Neon 126/135)
- Neon chạy bổ sung 40 ca text tối 11/12 (MCQ 30/30, vignette 10/10 chấm tay): F nay đủ 135 ca, tổng 126/135 (93,3%), mini 19/20 (ảnh 13/14, text 6/6).
- Đổi:  mới (nguồn điểm F cho builder);  (F dùng CSV full135, desc bỏ chỉ chạy ca ảnh);  (kỳ vọng F full 86/40/126, mini 13/6/19); , , , ,  (bỏ ghi chú F chỉ chạy ảnh).
- Kiểm chứng:  +  → PASS (OK: 135 ca, 95 ảnh, 40 text, 20 ca mini, đáp án và điểm AI khớp số công bố.).
- GitHub Pages đã live từ 11/12 23:31 ICT (https://drthe92.github.io/medgemma2-quiz/).

## Cập nhật 13/12/2026 — Thêm nhánh G GPT-6.3 Astra (133/135)
- Astra chạy 12–13/12/2026 trên đủ 135 ca: ảnh 93/95, MCQ 30/30, vignette 10/10 (chấm tay), tổng 133/135 — dẫn đầu; mini 20/20. Chỉ sai fundus_amd_05, vf_glaucoma_07.
- Đổi: data/astra_arm_g_results_scored.csv mới (vignette điền scored_correct=True theo chấm tay); build_data.py thêm model G; verify_data.py kỳ vọng G full 93/40/133, mini 14/6/20; index/about/quiz/result/stats/README/SPEC đổi 8 → 9 mô hình/nhánh.
- Kiểm chứng: build_data.py + verify_data.py → PASS (OK: 135 ca, 95 ảnh, 40 text, 20 ca mini, đáp án và điểm AI khớp số công bố.).
