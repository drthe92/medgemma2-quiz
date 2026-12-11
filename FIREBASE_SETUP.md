# Firebase setup cho quiz "Đấu với AI" — MedGemma 2

> Chỉ làm bước này khi muốn bật leaderboard + thống kê chung. Chưa có Firebase,
> app vẫn chơi đầy đủ, kết quả chỉ lưu trên máy người chơi (localStorage).

## 1. Tạo project mới (bắt buộc tách riêng)
- Vào [Firebase Console](https://console.firebase.google.com/) → Add project.
- Tên gợi ý: `medgemma2-quiz`.
- **KHÔNG dùng chung project `pk-matcauvong-emr` (EMR phòng khám) hay project
  app.matcauvong.com.** Quiz chỉ cần Spark (miễn phí, $0).
- Không bật Google Analytics (không cần).

## 2. Bật Firestore
- Build → Firestore Database → Create database → **Production mode** → chọn
  region gần nhất (`asia-southeast1` Singapore).
- Deploy rules trong file `firestore.rules` của repo (qua Firebase CLI
  `firebase deploy --only firestore:rules` hoặc dán tay trong Console → Rules).
- Rules cho phép: client chỉ **tạo** 1 bản ghi kết quả trong `/results`
  (mode mini = 20 câu, full = 135 câu; tên ≤ 40 ký tự, bệnh viện ≤ 60 ký tự);
  **không đọc** toàn bộ `/results`; `/public/{doc}` đọc công khai, chỉ Admin SDK ghi.
- Không lưu email, SĐT, IP hay dữ liệu bệnh nhân.

## 3. Điền config vào app
- Project settings → Your apps → Web app → copy `apiKey` và `projectId`.
- Dán vào `firebase-config.js` (2 chuỗi đang để trống). `apiKey` của Firebase Web
  là khóa công khai — dữ liệu được bảo vệ bằng rules, không bằng việc giấu key.
- **Không** đặt service account hay private key vào repo.

## 4. Publish thống kê chung
- Chạy `scripts/rebuild_stats.mjs` (Firebase Admin, chạy trên máy chủ nhà,
  cần service account lưu ngoài repo) để tổng hợp `/results` thành tài liệu
  công khai trong `/public/stats` mà trang Thống kê đọc.
- Chạy lại định kỳ (hoặc khi muốn cập nhật số liệu).

## 5. Kiểm chứng
- Mở quiz, làm 1 bài mini, nộp bài → kiểm tra trong Firestore Console có 1
  document mới trong `/results` với đúng số câu đã làm.
- Trang Thống kê phải hiện số người làm ≥ 1 sau khi chạy rebuild_stats.
