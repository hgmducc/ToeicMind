# Gỡ API không có màn hình gọi — 03/12/2026

Phạm vi: backend `ToeicMind`, đối chiếu với `ToeicMindFE` và `ToeicMindAdmin` (thư mục `src`, `scripts`, `tests`). Làm theo yêu cầu của người dùng: xóa các API không được gọi, không được sử dụng.

## 1. Cách rà soát

- Đọc tất cả controller, lấy đủ 137 cặp method + route.
- Với mỗi route, tìm đường dẫn tương ứng trong mã FE và Admin và kiểm tra đúng method (GET/POST/PUT/DELETE).
- Kiểm tra thêm các hàm gọi API được export trong FE/Admin: không có hàm nào khai báo mà không được dùng.

Kết quả: 5 route không có lời gọi từ FE/Admin. Hai route `GET /api/vip/vnpay-return` và `GET /api/vip/vnpay-ipn` do cổng VNPay gọi từ bên ngoài nên **giữ lại**. Gỡ 3 route còn lại.

## 2. Endpoint đã gỡ

| STT | Method | Route | Ghi chú |
| --- | --- | --- | --- |
| 1 | GET | `/api/vocab/lessons` | Chia từ thành các "bài học" nhỏ. Giao diện từ vựng hiện tại không dùng |
| 2 | DELETE | `/api/vocab/{vocabId}/progress` | Xóa tiến độ một từ. Không có nút nào gọi |
| 3 | GET | `/api/vip/orders/{id}` | Xem một đơn VIP. Trang kết quả thanh toán đọc `status` và `txnRef` trên URL do `vnpay-return` chuyển về, không gọi API này |

Chưa có thống kê truy cập thật của client bên ngoài workspace; việc gỡ dựa trên mã nguồn hai client hiện có.

## 3. Mã phụ thuộc đã gỡ

- `VocabLearningController.Lessons`, `VocabLearningController.Reset`, `VipController.Order`.
- `IVocabLearningService` / `VocabLearningService`: `GetLessonsAsync`, `ResetAsync`.
- `IVocabLearningRepository` / `VocabLearningRepository`: `ResetProgressAsync`.
- `IVipService` / `VipService`: `GetOrderAsync`; `IVipRepository` / `VipRepository`: `GetOrderAsync`.
- Xóa DTO `VocabLessonListRequestDto`, `VocabLessonDto`, `VocabLessonListDto`.
- Bỏ mã lỗi `VOCAB_PROGRESS_NOT_FOUND`, `ORDER_NOT_FOUND` khỏi `ApiErrors` (không còn nơi trả về).
- Cập nhật `ToeicMind.Learning.http`, `TOEIC_Learner_API.md` (L40, L41), `API_OPTIMIZATION_2026-11-13.md`, `VIP_PAYMENT_2026-11-13.md`.

Giữ nguyên: tham số `ids` của `GET /api/vocab/study` (vẫn hợp lệ, chỉ là FE chưa dùng), hàm `Count` và `ScopeAsync` trong `VocabLearningService` (tổng quan, danh sách đề, phiên học vẫn dùng), `GetOrderByTxnRefAsync` (xác nhận thanh toán VNPay dùng). Không đổi schema, không xóa dữ liệu.

## 4. Kiểm chứng

| Kiểm tra | Kết quả |
| --- | --- |
| `dotnet build ToeicMind.csproj -p:UseAppHost=false -o <thư mục tạm>` | Đạt, 0 warning / 0 error |
| OpenAPI của bản build chạy riêng trên cổng 5096 | 134 operation (trước đó 137); không còn 3 route đã gỡ |
| Gọi trực tiếp 3 route đã gỡ | Trả 404 |
| `GET /api/vip/orders`, `GET /api/vocab/study`, `POST /api/vocab/{id}/review` không có token | Còn route, trả 401 |

Lần chạy thử dùng content root riêng, khóa JWT thử, chuỗi kết nối trỏ tới cổng không có SQL Server và tắt tác vụ tự nộp bài (`Learning:AutoSubmitIntervalSeconds = 0`), nên không đọc/ghi database thật. Tiến trình thử đã được dừng. Backend đang chạy trên máy (nếu có) cần khởi động lại để nhận thay đổi.
