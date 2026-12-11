# Quiz "Đấu với AI" — MedGemma 2 nhãn khoa (web app tự host)

## Mục tiêu
Web app để bác sĩ nhãn khoa làm bài thi chẩn đoán hình ảnh/lâm sàng và so sánh điểm của mình với 8 phương án AI đã chạy trong nghiên cứu MedGemma 2 (bản thảo v1), trên đúng cùng bộ câu hỏi.

## Quyết định đã chốt (user 11/12/2026)
1. Hai chế độ: **Mini test 20 câu** (~10 phút) + **Full test 135 câu**.
2. **Muse chọn 20 câu mini** — đã chọn, xem `quiz-mini20-selection.json` (14 ảnh: OCT 5, giác mạc 3, đáy mắt 4, thị trường 2; + 6 text: 4 MCQ, 2 vignette). Tiêu chí: cân bằng nhóm bệnh + ưu tiên ca các model AI bất đồng (2–6/8 model đúng) để có tính phân biệt.
3. **Tên người chơi tự nguyện**: mặc định ẩn danh; ô nhập tên/bệnh viện tùy chọn, chỉ hiện leaderboard khi người chơi đồng ý.
4. **Hosting: GitHub Pages (static) + Firestore riêng (Spark free) cho kết quả/thống kê.**
   - Lý do: repo `drthe92/medgemma2-ophthalmology-evaluation` đã public, GitHub Pages miễn phí, không cần server. Firestore chỉ lưu kết quả thi → leaderboard + thống kê tổng.
   - **BẮT BUỘC tách riêng**: dùng Firebase project MỚI cho quiz, KHÔNG dùng chung project `pk-matcauvong-emr` (EMR phòng khám) hay project app.matcauvong.com. Chỉ lưu: điểm, từng câu đúng/sai, tên tự nguyện, thời gian làm bài. Không thu thập email/SĐT.
   - Ảnh: 95 ảnh đã public trên Kaggle; đưa ảnh lên host kèm ghi nguồn + giấy phép từng ảnh theo `phase2_manifest.csv` (CC0/CC-BY/public domain). KHÔNG đẩy ảnh vào repo GitHub (quyết định cũ: mixed licences).

## Dữ liệu (đã có sẵn trong repo/workspace)
- Manifest: `phase2/phase2_manifest.csv` (case_id, modality, disease_class, ground_truth, source, citation, license).
- Ảnh gốc: Kaggle dataset `ngohuuthe/medgemma2-phase2-images` (public, SHA-256 95/95 đã kiểm chứng) hoặc `phase2/images/`.
- Câu hỏi + đáp án MCQ/vignette: trích từ source chạy Phase 2 trong repo (`phase2/phase2_cases.py`, `phase2/mcq_vignettes_draft.md`, notebooks). Mỗi ca ảnh: 4 lựa chọn = các disease_class của modality đó.
- Kết quả AI từng ca của 8 arms (để so sánh trên đúng cùng bộ câu): các file `*_scored.csv` — E4B `phase2/results/medgemma2_e4b_colab_frozen_results_scored.csv`, 26B `phase2-26b/results/v9/..._v9_results_scored.csv`, B/B0/C/D/E/F trong `phase2-medrag/results/`. Arm F chỉ có 95 ca ảnh (không chạy text) — khi so sánh full test 135 câu, F chỉ so trên 95 ca ảnh, ghi rõ.
- Mini-20 đã chọn: `quiz-mini20-selection.json` (kèm số model đúng từng ca).

## Tính năng
1. Trang chủ: giới thiệu ngắn (nghiên cứu gì, 135 ca, 8 model), 2 nút: Mini test (20 câu) / Full test (135 câu).
2. Làm bài: 1 câu/trang, mobile-first. Câu ảnh: hiện ảnh + 4 lựa chọn chẩn đoán. Câu text: hiện stem + 4 lựa chọn. Có nút Quay lại sửa câu trước, thanh tiến độ, đồng hồ bấm giờ (chỉ để tham khảo).
3. Nộp bài → trang kết quả:
   - Điểm của bạn (x/20 hoặc x/135) + %; so sánh trực quan với 8 model AI trên đúng cùng bộ câu (biểu đồ cột giống ảnh Facebook đã làm: 2 cột ảnh/text + tổng ở đỉnh).
   - Từng câu: đáp án bạn chọn vs đáp án đúng + model nào đúng/sai câu đó.
   - Điểm OCT riêng (nhóm khó nhất) nếu có.
4. Thống kê chung (từ Firestore): số người đã làm, điểm trung bình bác sĩ vs AI, leaderboard top 10 (chỉ tên tự nguyện), phân bố điểm.
5. Disclaimer rõ: bản thảo v1 chưa qua phản biện; quiz phục vụ giáo dục/so sánh, không dùng để chẩn đoán bệnh nhân thật.

## Yêu cầu kỹ thuật
- Static site (HTML/CSS/JS thuần, không framework nặng), deploy GitHub Pages từ repo quiz riêng hoặc thư mục trong repo hiện có (quyết trong lúc làm, ưu tiên repo riêng `drthe92/medgemma2-quiz` để khỏi lẫn repo nghiên cứu).
- Firestore rules: chỉ cho ghi kết quả thi (create), không cho đọc toàn bộ collection từ client ngoài aggregate đã publish; không lưu PII ngoài tên tự nguyện.
- Không thu thập cookie/tracking quảng cáo. Tiếng Việt toàn bộ.
- Test: Muse test tay 20 câu mini trước, user test thử rồi mới mở link công khai.
