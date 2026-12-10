# Cấu trúc đề, chặn lưu đề thiếu, tạo đề từ ngân hàng câu hỏi — CHG-014, 10/12/2026

Theo yêu cầu người dùng: "thêm hiển thị cấu trúc bộ đề ra để chỉnh sửa, chỉnh sửa phần upload bộ đề, thông báo lỗi rõ ràng, nếu chưa đủ đề, cấu trúc câu hỏi thì không cho lưu, không cho làm gì hết. thêm mục tạo đề có cho phép lấy đề từ ngân hàng câu hỏi có sẵn trong database. với câu hỏi đi theo cụm như p3467 thì lấy cả cụm luôn."

"Cấu trúc bộ đề" được hiểu là cấu trúc của một đề (7 Part, 200 câu, cỡ nhóm từng Part), không phải bảng ExamSet. Không đổi database (vẫn 35 bảng / 332 cột).

## 1. Đổi quy tắc R01

Trước đây đề Nháp được phép thiếu câu. Từ đợt này, `POST /api/admin/exams/import` và `PUT /api/admin/exams/{examId}/content` **từ chối lưu** nếu đề chưa đủ cấu trúc. Kiểm tra nằm ở `Services/Exams/ExamStructureValidator.cs`, chạy trước khi ghi, trả 400 cùng danh sách lỗi và không ghi dòng nào.

| Part | Câu | Cỡ nhóm |
|---|---|---|
| 1 | 1–6 | 1 |
| 2 | 7–31 | 1 |
| 3 | 32–70 | 3 |
| 4 | 71–100 | 3 |
| 5 | 101–130 | 1 |
| 6 | 131–146 | 4 |
| 7 | 147–200 | 2–5 |

Mã lỗi mới:

- `PART_INCOMPLETE`: Part thiếu câu, có ghi rõ các câu còn thiếu (ví dụ "Còn thiếu câu 41–43").
- `GROUP_SIZE_INVALID`: nhóm sai số câu.
- `GROUP_NOT_CONSECUTIVE`: số câu trong nhóm không liền nhau.
- `QUESTION_NUMBER_INVALID`: số câu nằm ngoài khoảng của Part.
- `PASSAGE_REQUIRED`: Part 6/7 thiếu đoạn văn.
- `OPTIONS_INCOMPLETE`: phương án để trống, có ghi rõ nhãn nào trống.
- `CORRECT_ANSWER_REQUIRED`: chưa chọn đáp án đúng.
- `QUESTION_TEXT_REQUIRED`: Part 2–5 và Part 7 thiếu nội dung câu hỏi.

Các mục chỉ cần khi xuất bản (audio, ảnh, transcript, bản dịch, độ khó, giải thích) **không chặn lưu**. Chúng vẫn do `sp_ValidateExam` kiểm tra lúc xuất bản.

Đề Nháp đang thiếu câu sẽ không lưu được nữa cho tới khi bổ sung đủ. Có thể dùng ngân hàng câu hỏi để lấp nhanh các chỗ thiếu.

## 2. API mới

Cả ba API chỉ cho ADMIN.

| Method | Route | Chức năng |
|---|---|---|
| GET | `/api/admin/question-bank` | Tìm nhóm câu trong các đề đã có. Bắt buộc `partNo`; lọc thêm `categoryId` (gồm phân loại con), `levelNo`, `questionCount`, `examSetId`, `examId`, `excludeExamId`, `publishedOnly` (mặc định true), `search`; phân trang `page`, `pageSize` 1–500. Trả `ExamPageDto<QuestionBankGroupDto>`, mỗi dòng có thêm `examSetId`, `examSetName` |
| GET | `/api/admin/question-bank/sources?partNo=3` | Thêm cùng ngày: danh sách bộ đề/đề đang có nhóm câu, kèm `groupCount`, `questionCount`. `partNo` tùy chọn (bỏ trống = mọi Part); có `publishedOnly`, `excludeExamId`. Dùng cho ô lọc "Bộ đề" và "Đề" |
| GET | `/api/admin/question-bank/groups?ids=1&ids=2` | Lấy đầy đủ nội dung các nhóm đã chọn (1–200 ID), cùng dạng `QuestionGroupDto` như trang sửa đề |
| POST | `/api/admin/exams/{examId}/groups/{groupId}/media/copy` | Body `{ "sourceGroupId": 12 }`. Chép audio, ảnh và audio cắt của nhóm nguồn sang nhóm đích trên R2 rồi đăng ký metadata mới. Hai nhóm phải cùng Part và cùng số câu. Media cũ của nhóm đích được xóa mềm |

Lỗi mới trong `ApiErrors`:

- `SOURCE_GROUP_NOT_FOUND` (404)
- `SOURCE_GROUP_PART_MISMATCH` (400)
- `SOURCE_MEDIA_MISSING` (404): file nguồn không còn trên R2.

Khi chép media, các khóa đã chép mà chưa đăng ký DB được xóa lại khỏi R2.

Media không dùng chung với đề nguồn vì `Media.StorageKey` là UNIQUE. Hàm `IMediaStorage.CopyAsync` chép object ngay trên R2 bằng `CopyObject`, không tải file về máy chủ.

## 3. Trang Admin

- Trang Quản lý đề có thêm nút "Tạo đề từ ngân hàng" (`/upload?source=bank`), bên cạnh nút "Nhập đề từ Excel".
- Bước 1 có hai tab: "Tải từ Excel / thư mục" và "Lấy từ ngân hàng câu hỏi".
- Thẻ "Cấu trúc đề" hiển thị đủ 7 Part theo từng ô:
  - Ô nhóm câu: bấm để đến chỗ sửa. Ô có lỗi tô đỏ kèm số lỗi.
  - Ô trống: có nút "Ngân hàng" và nút "Nhóm trống" (tạo nhóm đúng cỡ).
  - Mỗi Part có nút "Lấy đủ Part N". Thẻ có thêm nút "Tự động lấy đủ từ ngân hàng" cho cả đề.
- Hộp thoại ngân hàng lọc theo từ khóa, phân loại, độ khó, cỡ cụm (Part 7) và "Chỉ đề đã xuất bản".
  - Part 3, 4, 6, 7 luôn lấy cả cụm.
  - Nhóm đã có trong đề được đánh dấu, không lấy trùng.
  - Số câu, chỗ trống `____NNN____` và dòng "Questions N-M" được đánh lại số theo vị trí mới.
  - Tự động lấy đủ ưu tiên nhóm có số câu gốc trùng vị trí trống.
- Lỗi hiện ngay tại chỗ (cập nhật cùng ngày, theo yêu cầu bỏ khung "Chưa thể lưu đề"):
  - Mỗi nhóm câu có lỗi có khung đỏ "Cần sửa trước khi lưu", ghi lỗi và cách sửa.
  - Ô nhóm có lỗi trong "Cấu trúc đề" tô đỏ kèm số lỗi; chỗ thiếu câu hiện ô "Trống".
  - Dòng Excel lỗi hiện ở bước 1, có nút "Bỏ qua các dòng này" để sửa tiếp trên trang.
  - Thanh dưới cùng ghi số lỗi và có nút "Đến lỗi tiếp theo".
  - Mục còn thiếu để xuất bản thu gọn ở cuối "Cấu trúc đề", không chặn lưu.
- Nút "Đổi câu khác" / "Đổi cụm khác" trên mỗi nhóm câu: mở ngân hàng đúng vị trí và cỡ cụm của nhóm đó, chọn nhóm khác để thay. Nếu nhóm bị thay đã lưu, khi lưu sẽ chép lại media (kể cả khi nhóm mới không có media) để không còn media cũ.
- Khi còn lỗi: tắt nút Lưu, Xem trước, Kiểm tra xuất bản và Lưu thông tin đề. Thanh dưới cùng ghi lý do.
- Đọc Excel báo rõ hơn:
  - Thiếu sheet Questions thì liệt kê các sheet đang có.
  - Liệt kê cột bắt buộc còn thiếu.
  - Ghi số dòng của dòng hỏng.
  - Cảnh báo tên file audio/ảnh không có trong thư mục đã chọn.

Lọc theo bộ đề và đề (cập nhật cùng ngày):

- Hộp thoại ngân hàng có thêm hai ô "Bộ đề" và "Đề". Danh sách chỉ gồm nguồn đang có nhóm câu của Part đó, kèm số nhóm; mỗi kết quả ghi "Bộ đề › Mã đề".
- Ở bước 1, tab "Lấy từ ngân hàng câu hỏi" có cùng hai ô (kèm số câu) để giới hạn nguồn cho "Tự động lấy đủ" và "Lấy đủ Part N". Hộp thoại mở ra cũng chọn sẵn nguồn này.
- Sửa hộp thoại bị ép về 700px (lớp `.publish-dialog` nạp sau ghi đè), nay rộng tối đa 1040px. Tiêu đề không còn ghi "câu 1–1".

Trang "Danh mục hệ thống" (cập nhật cùng ngày) được làm lại:

- Bảng cấu trúc 7 Part rộng toàn trang, có số phân loại và cờ của từng Part.
- Mức độ và Cờ đặc biệt nằm cạnh nhau.
- Phân loại câu hiện theo cây (nhóm cha, mục con), lọc theo tab Part và tìm theo tên hoặc mã (không phân biệt dấu).
- Trước đây 4 bảng nằm trong các cột hẹp nên bị cắt chữ.

## 4. Kiểm chứng

Đợt cập nhật cùng ngày (bỏ khung lỗi, đổi câu, trang Danh mục):

- Admin: 80/80 test, format, lint, build đạt.
- Chạy giao diện trên Chromium với API giả lập, dữ liệu danh mục và ngân hàng lấy thật từ `ToeicDb_test_v1` (chỉ đọc):
  - Tự động lấy đủ 200 câu (103 nhóm).
  - Đổi cụm 32–34 sang cụm khác.
  - Xóa trắng một phương án và xóa một nhóm Part 7: báo đúng 2 lỗi; nút "Đến lỗi tiếp theo" đi đúng tới nhóm 101 rồi tới Part 7.
  - Trang Danh mục hiện đủ 119 phân loại; tìm "email" ra đúng ở Part 6 và Part 7.
- Lọc bộ đề/đề:
  - Chạy chỉ-đọc trên `ToeicDb_test_v1`: API sources trả 2 bộ đề (ETS Test, YBM Test), mỗi bộ 103 nhóm/200 câu; lọc Part 3 theo bộ đề và theo đề trả đúng 13 nhóm.
  - Trên giao diện: giới hạn bộ YBM Test rồi tự động lấy đủ thì chỉ nhận nhóm của TEST3SPLIT; hộp thoại đổi câu chọn sẵn YBM Test, đổi sang ETS Test chỉ còn 6 nhóm của ETSTEST1.
  - Admin 81/81 test (thêm test cho `effectiveScope`), backend build 0 warning.

- Backend: `dotnet csharpier format .`, `dotnet build` đạt.
- Admin:
  - `npm test` 80/80 đạt (10 test mới trong `tests/examStructure.test.js`).
  - `format:check` đạt; `npm run build` đạt.
  - oxlint không có cảnh báo ở các file đã sửa.
- Chạy chỉ-đọc trên `ToeicDb_test_v1`:
  - Ngân hàng đọc được P1 = 12, P3 = 26, P6 = 8, P7 = 30 nhóm.
  - Bộ lọc phân loại có gồm phân loại con.
  - Hai đề đã xuất bản qua bộ kiểm tra cấu trúc với 0 lỗi.
  - Đề cố ý bỏ nhóm câu 41–43 báo đúng "Còn thiếu câu 41–43".

**Chưa kiểm:**

- Chưa lưu thật một đề ghép từ ngân hàng vào database.
- Chưa chép media thật trên R2.
- Chưa mở giao diện trên trình duyệt.

## 5. Hạn chế đã biết

- Ngân hàng câu hỏi của người học đọc từ mọi đề đã xuất bản. Đề ghép từ ngân hàng sau khi xuất bản sẽ làm câu bị lặp trong ngân hàng người học. Muốn tránh cần đánh dấu đề ghép, tức là phải đổi schema; chưa làm.
- Audio Part 3/4 có thể đọc số câu của đề gốc ("Questions 41 through 43"). Tự động lấy đủ ưu tiên đúng vị trí gốc để giảm việc này, nhưng không bảo đảm.
- Chép media chạy sau khi lưu nội dung, giống upload file. Nếu chép lỗi, lần lưu sau sẽ chép lại.
