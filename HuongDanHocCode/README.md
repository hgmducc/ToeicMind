# Hướng dẫn học code ToeicMind

Bộ trang HTML tương tác để hiểu toàn bộ dự án ToeicMind: kiến trúc, thuật toán, CSS, luồng chạy, API nào gọi gì và trả gì. Có danh sách kiểm tiến độ, quiz, mô phỏng và thẻ ghi nhớ.

## Cách mở

Mở `index.html` bằng trình duyệt (Chrome, Edge hoặc Firefox). Không cần cài gì, không cần chạy máy chủ, không gửi dữ liệu ra ngoài.

Trang chủ có:

- vòng tiến độ toàn khóa và nút “Bắt đầu học” / “Học tiếp” (mở bài chưa xong đầu tiên);
- kế hoạch 5 buổi, mỗi buổi khoảng 2 giờ;
- danh sách kiểm của cả 14 bài.

Để link “mở trong VS Code” chạy đúng, kiểm tra ô **Thư mục dự án** ở cuối trang chủ. Mặc định trang tự nhận thư mục cha của `HuongDanHocCode` (khi mở bằng `file://`); mở qua Live Server thì dùng `root` trong `assets/course.js` (hiện là `C:/Users/Admin/OneDrive/PROJECT_TOEIC/ToeicMind`).

## Chỉ có 1–2 ngày: `00-doc-code-cap-toc.html`

Trang này không dạy khái niệm. Nó dẫn đọc thẳng code thật theo 12 trạm, mỗi trạm là một luồng: màn hình → hàm gọi API → Controller → Service → Repository → bảng. Có tất cả 92 điểm đọc trong 62 file, mỗi điểm là một link mở đúng dòng trong VS Code.

- **2 ngày (khoảng 10,5 giờ):** ngày 1 đọc khung backend/frontend, đăng nhập, làm bài thi, CSDL. Ngày 2 đọc lộ trình, từ vựng, nghe chép, VIP, Admin, rồi tổng ôn.
- **1 ngày (khoảng 6 giờ):** bấm “Chỉ có 1 ngày”. Trang chỉ hiện các bước có ★ và bỏ các trạm không bắt buộc.
- Có thêm: các phần bỏ qua được (khoảng 52.700 dòng), 5 khuôn mẫu lặp lại, 10 phím tắt VS Code, bản đồ 1 trang của 12 luồng và quiz “Đoán file” 14 câu.
- Tiến độ, chế độ và ghi chú dùng chung bộ lưu với 14 bài (`toeicmind-hoc-code-v1`).

## 14 bài

| Bài | Nội dung | Phần tương tác chính |
|---|---|---|
| 01 | Tổng quan 3 ứng dụng, thư mục, vòng đời 1 request | sơ đồ kiến trúc bấm được, sơ đồ request từng bước |
| 02 | Backend: Program.cs, middleware, Controller → Service → Repository, mã lỗi | mô phỏng vòng đời DI, tra mã lỗi |
| 03 | Cơ sở dữ liệu: 35 bảng, 333 cột, 64 khóa ngoại | bản đồ bảng, mô phỏng ràng buộc |
| 04 | Đăng nhập, JWT, refresh token, OTP, Google, XSS | phòng lab JWT (ký, sửa, kiểm), mô phỏng OTP |
| 05 | Frontend React: khởi động, định tuyến, gọi API, hook | thử `safeReturnPath`, `withQuery`, đua request |
| 06 | CSS: token, quy ước, bố cục, responsive, tiếp cận | thử token màu và độ tương phản, khung chia kéo được |
| 07 | Làm bài thi: lượt làm, tải đề, đồng hồ, chấm điểm | mô phỏng cache/ETag, tính giờ, quy đổi điểm |
| 08 | Ngân hàng câu hỏi, kiểm tra đầu vào, lộ trình, chuỗi ngày | mô phỏng chọn câu, gợi ý lộ trình, lịch chuỗi ngày |
| 09 | Từ vựng: chọn từ, 7 dạng câu hỏi, chấm từ, SM-2 | mô phỏng SM-2 với nút chấm và lịch ôn |
| 10 | Nghe chép và ngữ pháp | phòng lab LCS (bảng quy hoạch động), ẩn từ theo seed |
| 11 | VIP và VNPay | phòng lab chữ ký HMAC-SHA512, cuộc đua IPN/Return |
| 12 | Web Admin: nhập đề, kiểm tra, media, xuất bản, quản lý | bản đồ màn hình → API, khớp khóa tự nhiên, đặt tên media |
| 13 | Bản đồ 139 API | tra cứu, bộ khớp route, trò chơi “Đoán API” |
| 14 | Ôn tập | thẻ ghi nhớ SM-2 (46 hỏi đáp, 28 con số, 30 thuật ngữ), thi thử 20 câu, kể lại 9 luồng |

## Danh sách kiểm

Mỗi bài có một danh sách kiểm ở cột bên phải. Có 3 loại mục:

- 📖 **Đọc hiểu:** bấm “Đánh dấu: đã hiểu phần này” ở cuối mỗi phần.
- 🛠 **Tự làm:** mở code, chạy thử, rồi tự tích.
- 📝 **Kiểm tra:** tự tích khi đạt từ 80%.
  - Bài 13 cần đạt 8/10 câu trong trò chơi.
  - Bài 14 cần nhớ đủ số thẻ yêu cầu.

## Tiến độ lưu ở đâu

Tiến độ lưu trong `localStorage` của trình duyệt, khóa `toeicmind-hoc-code-v1`. Dữ liệu lưu gồm:

- dấu tích;
- điểm quiz;
- ghi chú;
- lịch thẻ nhớ;
- điểm trò chơi;
- các ngày đã học.

Đổi trình duyệt hoặc xóa dữ liệu duyệt web thì mất tiến độ. Dùng nút **Xuất tiến độ** / **Nhập tiến độ** ở trang chủ để sao lưu hoặc chuyển sang máy khác.

## Cấu trúc thư mục

```
HuongDanHocCode/
├─ index.html              trang chủ: lộ trình, kế hoạch 5 buổi, danh sách kiểm toàn khóa
├─ 00-doc-code-cap-toc.html  lộ trình đọc code cấp tốc 1–2 ngày (12 trạm)
├─ 01-…html → 14-…html     14 bài học
├─ assets/
│  ├─ style.css            giao diện chung
│  ├─ course.js            danh mục bài, mục kiểm, câu quiz, thẻ “Con số cần nhớ”
│  ├─ app.js               tiến độ, quiz, sơ đồ từng bước, tô màu code, link VS Code,
│  │                       bản chép SM-2, chuỗi ngày, SHA-256/512, HMAC
│  ├─ cap-toc.js           dữ liệu 12 trạm, bản đồ luồng, quiz “Đoán file” (viết tay)
│  └─ data/                dữ liệu TỰ SINH từ code (đừng sửa tay)
│     ├─ api.js            139 API: route, quyền, controller, hàm FE gọi, màn hình dùng
│     ├─ errors.js         mã lỗi → HTTP status (từ ApiErrors.cs)
│     ├─ db.js             35 bảng, cột, khóa ngoại (từ CSDL_ToeicMind_BangVaCot.xlsx)
│     ├─ score.js          bảng quy đổi điểm (từ 03_seed.sql)
│     └─ qa.js             46 câu hỏi đáp và 30 thuật ngữ
└─ tools/                  script sinh lại assets/data; check-cap-toc.mjs kiểm số dòng trang cấp tốc
```

## Cập nhật dữ liệu khi code thay đổi

Cần Node.js và Python có gói `openpyxl`. Chạy từ thư mục gốc dự án:

```bash
node HuongDanHocCode/tools/extract-api.mjs "C:/Users/Admin/OneDrive/PROJECT_TOEIC/ToeicMind" HuongDanHocCode/tools/endpoints.json
py HuongDanHocCode/tools/build_data.py "C:/Users/Admin/OneDrive/PROJECT_TOEIC/ToeicMind" HuongDanHocCode/assets/data HuongDanHocCode/tools
```

`extract-api.mjs` đọc các file trong `ToeicMind/Controllers`. Nó tìm hàm FE/Admin gọi tới từng route, và màn hình nào **import** hàm đó.

`build_data.py` gộp kết quả với:

- `ApiErrors.cs`;
- `03_seed.sql`;
- 2 file Excel ở thư mục gốc (bảng–cột CSDL, kế hoạch đọc hiểu code).

Nội dung bài học (chữ, số dòng code trong link) viết tay, đã đối chiếu với code ngày 09/12/2026. Sửa code thì kiểm lại các link “mở trong VS Code” của phần liên quan.

Số dòng trong trang cấp tốc kiểm được tự động. Mỗi bước có lưu một đoạn chữ phải xuất hiện ở đúng dòng đó:

```bash
node HuongDanHocCode/tools/check-cap-toc.mjs
```

Nếu một link bị lệch, script in ra dòng mới có đoạn chữ đó. Khi đó sửa số dòng trong `assets/cap-toc.js`. Lần kiểm gần nhất (11/12/2026): cả 143 link đều khớp.

## Ghi chú khi đối chiếu code

- **11 API `/api/admin/listening-items/…`:** không còn màn hình nào gọi, kể từ commit `91b813b` (08/12/2026). Backend vẫn chạy và gọi được qua Swagger.
- **`createAdminExam` (`POST /api/admin/exams`):** có trong `examService.js` nhưng không màn hình nào dùng. Màn “Thêm đề” dùng `POST /api/admin/exams/import`.
- **ETag của API tải đề:** máy chủ có trả ETag và hỗ trợ 304. Tuy nhiên `apiClient` của web người học gửi `cache: 'no-store'`, nên trình duyệt không dùng lại ETag. Cache thực sự có tác dụng là cache bộ nhớ phía máy chủ (30 phút).
