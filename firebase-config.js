/*
 * Cấu hình quiz.
 *
 * Để chạy local / GitHub Pages không có Firebase: giữ nguyên các chuỗi rỗng.
 * Khi có Firebase project RIÊNG cho quiz (không dùng chung project EMR):
 *   1. Tạo Firestore ở chế độ production.
 *   2. Dán apiKey + projectId bên dưới.
 *   3. Deploy firestore.rules.
 *   4. Chạy scripts/rebuild_stats.mjs (Firebase Admin) để publish public/stats.
 *
 * Không đặt service account, private key hay bất kỳ secret nào trong file này.
 * apiKey của Firebase Web là khóa công khai; bảo vệ dữ liệu bằng rules.
 */
window.QUIZ_CONFIG = {
  firebase: {
    apiKey: "",
    projectId: ""
  },

  // Tài liệu tổng hợp công khai mà client được phép đọc.
  publicStatsPath: "public/stats",

  // Thư mục ảnh. Mặc định lấy ảnh đi kèm site.
  // Khi host ảnh riêng (R2/CDN/static host khác), đổi thành URL đầy đủ,
  // ví dụ: "https://cdn.example.org/medgemma2-quiz/images/"
  imageBase: "assets/images/",

  repoUrl: "https://github.com/drthe92/medgemma2-ophthalmology-evaluation",
  paperUrl: "https://github.com/drthe92/medgemma2-ophthalmology-evaluation/blob/main/paper/bao-cao-medgemma-2-nhan-khoa-ban-thao-v1.md"
};
