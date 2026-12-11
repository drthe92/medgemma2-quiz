# STATE — Quiz "Đấu với AI" MedGemma 2 (cập nhật 11/12/2026 21:50 ICT)

## Đã xong
- Static web app (HTML/CSS/JS thuần, mobile-first, tiếng Việt): `index.html`,
  `quiz.html`, `result.html`, `stats.html`, `about.html`, `404.html`.
- Dữ liệu: `data/quiz-data.json` (135 ca; mini 20 ca đúng file selection;
  95/95 ảnh có mặt trong `assets/images/`), `scripts/verify_data.py` chạy OK:
  "135 ca, 95 ảnh, 40 text, 20 ca mini, đáp án và điểm AI khớp số công bố".
- Điểm AI trong app khớp số công bố: A 67, 26B 82, B 60, B0 68, C 86, D 81,
  E 124, F 86 (/135); mini: A 8, 26B 12, B 9, B0 8, C 11, D 9, E 20, F 13/20
  (F chỉ tính 14 ca ảnh).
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
