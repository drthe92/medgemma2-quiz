# Đấu với AI — Quiz nhãn khoa MedGemma 2

Static web app để bác sĩ nhãn khoa làm bài chẩn đoán hình ảnh/lâm sàng và so sánh điểm với **9 nhánh AI** trên đúng cùng bộ câu hỏi của nghiên cứu MedGemma 2 (bản thảo v1, 11/12/2026).

- **Mini test 20 câu** (~10 phút): 14 ca ảnh + 6 ca text, chọn có chủ đích để cân bằng nhóm bệnh và ưu tiên ca AI bất đồng.
- **Full test 135 câu** (~45–60 phút): 95 ca ảnh (OCT 35, giác mạc 22, đáy mắt 25, thị trường 13) + 40 ca text (30 MCQ, 10 vignette).
- Kết quả: điểm tổng/ảnh/text/OCT, biểu đồ so sánh với 9 mô hình, đối chiếu từng câu (bạn chọn gì, đáp án, mô hình nào đúng/sai, nguồn + giấy phép ảnh).
- Thống kê cộng đồng: số người làm, điểm trung bình, phân bố điểm, top 10 (chỉ tên tự nguyện).
- Không cần đăng nhập; không thu thập email/SĐT/cookie quảng cáo.

> Đây là quiz giáo dục, **không phải công cụ chẩn đoán**. Bản thảo v1 chưa qua phản biện độc lập. Không dùng để chẩn đoán hay điều trị bệnh nhân thật.

---

## Chạy local

Yêu cầu: Python 3.10+ (chỉ dùng thư viện chuẩn để build dữ liệu), một static server bất kỳ.

```bash
cd medgemma2-quiz

# 1. Sinh data.js + copy 95 ảnh vào assets/images
python3 scripts/build_data.py

# 2. Kiểm tra tính toàn vẹn dữ liệu
python3 scripts/verify_data.py

# 3. Chạy static server
python3 -m http.server 8000
# mở http://localhost:8000
```

`scripts/build_data.py` đọc:

| File | Vai trò |
|---|---|
| `data/phase2_manifest.csv` | Manifest 135 ca, ground truth, nguồn, giấy phép |
| `data/images_manifest.csv` | `case_id` → tên file ảnh |
| `data/quiz-mini20-selection.json` | 20 ca mini do Muse chọn |
| `data/image-map.csv` | Tên file web trung tính ↔ ca gốc, nguồn, giấy phép |
| `data/phase2_text_cases.json` | 30 MCQ + 10 vignette, bản Việt + Anh |
| `data/*_scored.csv` | Kết quả từng ca của 9 nhánh AI |

Ảnh gốc nằm ở `data/images/images/` (95 file, ~40 MB). Build script copy sang `assets/images/`.

> Nếu clone repo mà không có ảnh: tải dataset `ngohuuthe/medgemma2-phase2-images` (private Kaggle) hoặc đặt 95 file vào `data/images/images/` theo `images_manifest.csv`, rồi chạy lại build.

---

## Cấu trúc

```
.
├── index.html                  # trang chủ
├── quiz.html                   # làm bài (1 câu/trang)
├── result.html                 # kết quả + đối chiếu từng câu
├── stats.html                  # thống kê cộng đồng + leaderboard
├── about.html                  # phương pháp, giấy phép, giới hạn
├── firebase-config.js          # cấu hình công khai (để trống = local mode)
├── firestore.rules             # rules production
├── assets/
│   ├── css/app.css
│   ├── js/app.js               # toàn bộ logic, vanilla JS
│   ├── js/data.js              # sinh tự động, không sửa tay
│   └── images/                 # 95 ảnh (không nên commit — xem LICENSE-AUDIT.md)
├── data/                       # nguồn dữ liệu nghiên cứu
├── scripts/
│   ├── build_data.py
│   ├── verify_data.py
│   └── rebuild_stats.mjs       # tổng hợp Firestore → public/stats
├── LICENSE-AUDIT.md            # 25 ca ảnh cần rà trước khi public
└── SPEC.md
```

Không có framework, không có bước bundling. Chỉ HTML/CSS/JS thuần.

---

## Deploy GitHub Pages

Khuyến nghị repo riêng: `drthe92/medgemma2-quiz` (tách khỏi repo nghiên cứu).

1. Push code lên nhánh `main`.
2. **Không commit `assets/images/`** nếu chưa rà giấy phép. Thêm vào `.gitignore`:
   ```
   assets/images/
   data/images/
   ```
3. Host 95 ảnh ở nơi khác (Cloudflare R2, Firebase Hosting, static host của bệnh viện…). Dùng đúng tên file trung tính trong `data/image-map.csv` (`q-001.jpg`…`q-095.jpg`) — tên gốc chứa chẩn đoán nên không dùng trực tiếp trên web. File map cũng ghi nguồn + giấy phép từng ảnh.
4. Sửa `firebase-config.js`:
   ```js
   imageBase: "https://cdn.example.org/medgemma2-quiz/images/",
   ```
5. GitHub → Settings → Pages → Deploy from branch `main` / root.
6. Kiểm tra lại toàn bộ ảnh + attribution sau khi deploy.

Nếu chấp nhận public ảnh kèm repo (chỉ khi đã rà xong giấy phép), có thể commit `assets/images/` và để `imageBase: "assets/images/"` như mặc định.

---

## Firebase / Firestore (tùy chọn)

Mặc định app chạy **local mode**: kết quả và leaderboard chỉ nằm trong `localStorage` của trình duyệt. Để có thống kê cộng đồng:

### 1. Tạo project RIÊNG

Tạo Firebase project mới cho quiz. **Không dùng chung** với project EMR (`pk-matcauvong-emr`) hay app.matcauvong.com. Bật Firestore ở chế độ production.

### 2. Cấu hình client

Sửa `firebase-config.js`:

```js
window.QUIZ_CONFIG = {
  firebase: {
    apiKey: "AIza...",
    projectId: "medgemma2-quiz"
  },
  publicStatsPath: "public/stats",
  imageBase: "assets/images/"
};
```

`apiKey` của Firebase Web là khóa công khai; bảo vệ dữ liệu bằng rules, không phải bằng cách giấu key. Có thể giới hạn API key theo domain trong Google Cloud Console.

### 3. Deploy rules

```bash
firebase deploy --only firestore:rules --project medgemma2-quiz
```

Rules trong `firestore.rules`:

- `results/{id}`: chỉ cho **create**; không cho client đọc collection; update chỉ các trường `name`, `hospital`, `consent`, `updatedAt` và phải khớp `editToken`.
- `public/{doc}`: đọc công khai, chỉ Admin SDK ghi.
- Không lưu email/SĐT/IP/dữ liệu bệnh nhân.

### 4. Publish thống kê

Client không đọc toàn bộ collection. Một script Admin SDK tổng hợp rồi ghi `public/stats`:

```bash
npm install firebase-admin
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
export GCLOUD_PROJECT=medgemma2-quiz
node scripts/rebuild_stats.mjs
```

Chạy lại script này định kỳ (cron, Cloud Scheduler, thủ công) sau mỗi đợt có người làm. Script chỉ ghi một document tổng hợp, không publish tên của người không đồng ý.

### 5. Kiểm tra

- Làm một bài → kiểm tra document mới trong `results`.
- Chạy `rebuild_stats.mjs` → mở `stats.html` xem số liệu.
- Thử tick tên + đồng ý → chạy lại script → tên xuất hiện trong top 10.
- Thử bỏ tick → tên biến mất sau lần tổng hợp tiếp theo.

---

## Cách chấm điểm

- **Ca ảnh:** đúng khi chọn đúng `disease_class` của ca. Quiz hiển thị 4 lựa chọn lấy từ các nhóm bệnh cùng modality; riêng thị trường Humphrey chỉ có 3 nhóm bệnh trong manifest nên hiển thị 3 lựa chọn. Với OCT có 5 nhóm bệnh, mỗi ca hiển thị đáp án đúng + 3 nhóm nhiễu (chọn tất định theo `case_id`).
- **MCQ:** đúng khi chọn đúng chữ cái đáp án gốc; thứ tự lựa chọn giữ nguyên bản nghiên cứu.
- **Vignette:** bản gốc là câu hỏi mở, được chuyển thành 4 lựa chọn kết hợp chẩn đoán + xử trí. Điểm AI vẫn lấy từ chấm đáp án mở gốc.
- **Điểm AI:** đọc từ `*_scored.csv`, không chấm lại theo 4 lựa chọn. Vì vậy đây là so sánh trên cùng ca bệnh, không phải cùng định dạng câu hỏi.
- **Nhánh F (Gemini 4 Neon):** chạy đủ 135 ca — ảnh 86/95, text 40/40 (chạy bổ sung 40 ca text ngày 11/12/2026), tổng **126/135 (93,3%)**.

Điểm tham chiếu full test:

| Nhánh | Mô hình | Ảnh /95 | Text /40 | Tổng /135 |
|---|---|---:|---:|---:|
| A | MedGemma 2 E4B zero-shot | 29 | 38 | 67 |
| 26B | MedGemma 2 26B zero-shot | 43 | 39 | 82 |
| B | E4B + MED-RAG | 21 | 39 | 60 |
| B0 | E4B mô tả → chẩn đoán | 30 | 38 | 68 |
| C | DeepSeek + MED-RAG | 48 | 38 | 86 |
| D | DeepSeek | 41 | 40 | 81 |
| E | Gemini 4 Hydrogen High | 84 | 40 | 124 |
| F | Gemini 4 Neon High | 86 | 40 | 126 |
| G | GPT-6.3 Astra | 93 | 40 | 133 |

Mini test tái tính trên đúng 20 ca: A 8/20, 26B 12/20, B 9/20, B0 8/20, C 11/20, D 9/20, E 20/20, F 19/20, G 20/20.

---

## Kiểm thử đã chạy

- `python3 scripts/verify_data.py`: 135 ca, 95 ảnh, 40 text, 20 ca mini, đáp án và điểm AI khớp số công bố.
- Playwright (Chromium headless), desktop 1280×900 + mobile 390×844:
  - Trang chủ render bảng điểm + 8 dòng AI.
  - Làm hết mini 20 câu → nộp → trang kết quả, 9 nhóm biểu đồ, 20 câu đối chiếu, filter đúng/sai hoạt động.
  - Full result 135 câu render, 135 mục đối chiếu, nhánh F không có cột text/tổng.
  - Resume bài dở sau khi reload; thoát và quay lại vẫn còn tiến độ.
  - Lưu tên + đồng ý → cập nhật leaderboard local; thống kê local hiển thị đúng.
  - Mock Firestore REST: tạo result, PATCH tên, đọc `public/stats` và render thống kê remote.

Chạy lại test thủ công theo checklist trong `SPEC.md` trước khi mở link công khai.

---

## Giới hạn & lưu ý

- Bản thảo v1 chưa qua phản biện; mỗi nhánh AI chỉ chạy một lần.
- Ảnh công khai, chẩn đoán một bước, không có tiền sử/ảnh chuỗi thời gian — khác bối cảnh phòng khám.
- MedGemma 2 chạy 4-bit/Q4_K_M, không phải BF16; Gemini chạy qua API.
- Mini test là mẫu chọn có chủ đích, không đại diện cho 135 ca.
- **Giấy phép ảnh không đồng nhất.** Đọc `LICENSE-AUDIT.md` trước khi public. Có 25 ca CC BY-NC/ND/SA, "Unknown" hoặc "Unconfirmed" cần thay ảnh hoặc giới hạn phạm vi public.
- Leaderboard công khai có thể bị gửi điểm giả; đây là app giáo dục, không phải kỳ thi có giám sát. Nếu cần chống gian lận, thêm Cloud Function/App Check và kiểm tra server-side.
- Không dùng quiz để chẩn đoán hoặc ra quyết định điều trị.

---

## Nguồn & ghi công

- Nghiên cứu: [drthe92/medgemma2-ophthalmology-evaluation](https://github.com/drthe92/medgemma2-ophthalmology-evaluation)
- Bản thảo v1: `paper/bao-cao-medgemma-2-nhan-khoa-ban-thao-v1.md`
- Ảnh: OCTID, EyeRounds (University of Iowa), PMC, Wikimedia Commons, NEI — nguồn và giấy phép từng ca trong `data/phase2_manifest.csv` và trong phần đối chiếu của app.
- MedGemma 2: Google / Hugging Face, HAI-DEF Terms.

Quiz này là bản chuyển thể phi thương mại cho mục đích giáo dục và so sánh.
