# Đặc tả chi tiết: Sổ tay câu sai và gắn cờ, Phân tích sau thi thử, Nhắc học, Cải thiện nhanh

| Thuộc tính | Nội dung |
|---|---|
| Ngày | 25/11/2026 |
| Trạng thái | **ĐỀ XUẤT — chờ chủ dự án duyệt.** Chưa phải quyết định; chưa sửa mã hay database |
| Nguồn | [BA_REVIEW_2026-11-25.md](BA_REVIEW_2026-11-25.md) mục F-02, F-05, F-07, 6.2; [TOEIC_UseCase_Spec_v1.3.md](TOEIC_UseCase_Spec_v1.3.md) (nội dung v1.4) |
| Yêu cầu chức năng | FR-L12 (gắn cờ), FR-L13 (luyện lại câu gắn cờ), FR-L24/25 (nhắc học, streak), FR mới: phân tích sau thi thử |
| Use Case mới | **UC-40** Gắn cờ và Sổ tay câu sai · **UC-41** Phân tích sau thi thử · **UC-42** Nhắc học · **UC-43** Cài đặt thông báo |
| Quy tắc mới | BR-50 đến BR-69 (đánh số riêng để không trùng BR-01 đến BR-47 của đặc tả chính) |

Mục 0 ghi hiện trạng đã kiểm tra trong mã. Mọi đề xuất bên dưới dựa trên hiện trạng này.

---

## 0. Hiện trạng liên quan (đã kiểm tra trong mã ngày 25/11/2026)

| # | Sự thật | Vị trí | Ảnh hưởng tới đặc tả |
|---|---|---|---|
| H-01 | `UserQuestionProgress (UserId, QuestionId, LastIsCorrect, LastAnsweredAt)` lưu kết quả **lần gần nhất** của mỗi câu | `Models/Learning/UserQuestionProgress.cs` | Nguồn "câu sai" của Sổ tay; không có lịch sử nhiều lần |
| H-02 | Luyện tập ghi tiến độ khi hiện đáp án; **Luyện thi cũng ghi tiến độ khi nộp** (trái DEC-007, xem ISSUE-035) | `Services/Learning/AttemptService.cs`, đoạn chốt bài | Sổ tay sẽ có câu sai của Luyện thi; cần chốt ISSUE-035 |
| H-03 | Thẻ ngân hàng chọn câu `NEW` = chưa có dòng tiến độ, `WRONG` = `LastIsCorrect = 0` | `ProgressRepository.PickBankGroupsAsync` | Sổ tay dùng lại cơ chế chọn nhóm |
| H-04 | `AttemptService.StartBankAsync(userId, groupIds)` tạo lượt `PRACTICE/BANK` từ danh sách nhóm; lô mặc định 20 câu (`Learning:BankBatchQuestions`, 5–100) | `LearnerService.StartBankAttemptAsync` | Sổ tay tạo lượt luyện lại bằng hàm này |
| H-05 | `AttemptAnswer.AnsweredAt` được ghi mỗi lần lưu đáp án; **`DisplayedAt` không bao giờ được ghi; CHG-013 (05/12/2026) đã bỏ cột này** | `AttemptRepository` | Phân tích thời gian cần bổ sung ghi `DisplayedAt` (UC-41, bước chuẩn bị) |
| H-06 | Kết quả bài có điểm quy đổi, số câu đúng theo Part, đáp án từng câu; **không** có thống kê theo dạng câu, Level, thời gian | `AttemptResultDto`, `PartResultDto` | UC-41 thêm API phân tích riêng |
| H-07 | Ngày học theo UTC+7 (`Learning:UtcOffsetHours`); streak tính từ `StudyDay`; dashboard có `CurrentStreak`, `LongestStreak`, `StudiedToday` | `StudyClock`, `LearnerService.Streaks` | Điều kiện nhắc "giữ streak" |
| H-08 | `LearnerProfile` có `TargetScore`, `ExamDate`, `DailyMinutes`; `Users.VipExpiresAt`; `UserVocabProgress.NextReviewAt` | Models | Điều kiện nhắc ngày thi, VIP, từ đến hạn |
| H-09 | Email chỉ dùng để gửi OTP, qua SMTP (cấu hình mẫu là Gmail). Đã có mẫu worker nền `AttemptAutoSubmitWorker` | `Services/Email`, `Services/Learning` | UC-42 dùng lại mẫu worker; cần dịch vụ email đủ hạn mức |
| H-10 | Ngưỡng cá nhân hóa là hằng số: 60/80%, 3/5 câu, 20 câu ước tính, 75%/10 câu lên Level, 14 ngày thi thử, 60 ngày làm lại kiểm tra đầu vào, 30 phút/ngày | `PersonalizationService` | I-01 |
| H-11 | Màn Luyện thi là trang toàn màn hình (ẩn thanh điều hướng và menu Đăng xuất), có cảnh báo `beforeunload` khi đóng/tải lại tab; đọc trạng thái bài mỗi 30 giây (dừng khi đang xem hướng dẫn) | `learnerRoutes.js` (`FOCUS_ROUTES`), `ExamRunner.jsx` | UC-38 phần B dùng lời gọi này làm tín hiệu "đang làm" |
| H-12 | Audio lỗi khi thi: tự lấy lại URL ký một lần, sau đó hiện "Không phát được âm thanh. Bấm Câu tiếp"; **câu vẫn tính điểm** | `ExamRunner.jsx` | I-07 |
| H-13 | Trang "Báo lỗi của tôi" đã hiện `adminNote` | `ReportsPage.jsx` | F-03 chỉ còn thông báo khi trạng thái đổi (UC-42, loại `REPORT_UPDATED`) |
| H-14 | Bộ từ cá nhân đã nhận từ ngoài từ điển (`CustomWord`, `CustomMeaning`, `CustomExample`) và đã có bộ từ riêng `UserVocabSet` (CHG-010, chưa commit) | `UserVocabularyService` | I-10 thu hẹp còn nhập/xuất danh sách |
| H-15 | `Exam.IsPublic` từng có trong model nhưng chưa dùng; CHG-013 đã bỏ cột | `Models/Exams/Exam.cs` | Không thuộc tài liệu này (F-06) |

---

## 1. UC-40: Gắn cờ câu hỏi và Sổ tay câu sai

### 1.1. Mục tiêu và giá trị

Gom mọi câu người học làm sai hoặc tự đánh dấu, ở mọi chế độ, vào một nơi để ôn lại có chủ đích trước ngày thi. Hiện tại câu sai chỉ ôn được theo từng thẻ ngân hàng. Câu sai trong đề thi, và câu "đúng nhưng đoán mò", không có chỗ ôn lại.

| Chỉ số thành công | Mục tiêu sau 4 tuần |
|---|---|
| Tỷ lệ người học hoạt động mở Sổ tay ít nhất một lần/tuần | ≥ 30% |
| Tỷ lệ câu sai trong Sổ tay được làm đúng ở lần ôn sau | ≥ 50% |
| Số lượt "Luyện lại từ Sổ tay" / người học hoạt động / tuần | ≥ 1 |

### 1.2. Khái niệm

| Thuật ngữ | Định nghĩa |
|---|---|
| Câu sai | Câu có `UserQuestionProgress.LastIsCorrect = 0` (DEC-006: lần trả lời gần nhất sai) |
| Câu gắn cờ | Câu người học tự đánh dấu; lưu ở bảng `QuestionFlag`, độc lập với đúng/sai |
| Đã sửa được | Câu từng sai trong 30 ngày gần đây (có `AttemptAnswer.IsCorrect = 0`) và lần gần nhất đúng. Tính từ dữ liệu có sẵn, không thêm cột |
| Ghi chú | Văn bản người học tự viết cho câu gắn cờ (≤ 500 ký tự) |
| Lượt luyện lại | Lượt `PRACTICE/BANK` tạo từ các câu trong Sổ tay, chấm ngay như ngân hàng |

### 1.3. Đặc tả Use Case

| Mục | Nội dung |
|---|---|
| Actor | Người học |
| Goal | Gắn cờ câu hỏi; xem, lọc, ôn lại câu sai và câu gắn cờ |
| Preconditions | Đã đăng nhập |
| Trigger | Nhấn biểu tượng cờ ở một câu; hoặc mở mục "Sổ tay" |
| Priority | SHOULD (đề xuất nâng thành MUST cho bản thương mại) |

**Main Flow A: Gắn cờ**
1. Người học đang xem một câu ở: Luyện tập, ngân hàng, xem lại bài (mọi chế độ sau khi nộp, gồm Luyện thi và kiểm tra đầu vào), hoặc trong Sổ tay.
2. Người học nhấn "Gắn cờ" (hoặc phím `F` khi đang luyện).
3. Hệ thống lưu cờ cho cặp (người học, câu). Nút chuyển sang "Đã gắn cờ".
4. Người học có thể nhập ghi chú ngay trong ô bật lên (không bắt buộc).

**Main Flow B: Xem Sổ tay**
1. Người học mở "Sổ tay". Hệ thống hiển thị ba tab kèm số đếm: **Câu sai**, **Đã gắn cờ**, **Đã sửa được (30 ngày)**.
2. Mỗi tab có bộ lọc: Part, kỹ năng, chủ điểm (cây phân loại), Level, đề/bộ đề, khoảng thời gian, ô tìm theo nội dung câu.
3. Mỗi dòng hiển thị: Part và số câu, nguồn (tên đề hoặc "Ngân hàng"), chủ điểm, Level, kết quả và thời điểm làm gần nhất, trích nội dung (Part 5: câu hỏi; Part 3/4/6/7: tên nhóm và câu), biểu tượng cờ, ghi chú.
4. Sắp xếp mặc định: tab Câu sai theo `LastAnsweredAt` mới nhất; tab Đã gắn cờ theo thời điểm gắn cờ mới nhất.
5. Người học mở một câu: hệ thống hiển thị như màn xem lại (nội dung, đáp án đúng, giải thích, transcript, bản dịch, từ vựng), kèm lựa chọn gần nhất của người học nếu có.

**Main Flow C: Luyện lại**
1. Người học chọn "Luyện lại" cho toàn bộ kết quả lọc, hoặc tích chọn từng câu.
2. Hệ thống chọn câu theo thứ tự ưu tiên: câu vừa sai vừa gắn cờ → câu sai → câu gắn cờ; trong cùng mức thì câu cũ hơn (`LastAnsweredAt` nhỏ hơn) trước.
3. Hệ thống đổi câu thành nhóm câu (BR-19: nhóm Part 3/4/6/7 đi nguyên nhóm) và lấy nhóm tới khi đủ lô (mặc định 20 câu, dùng `Learning:BankBatchQuestions`).
4. Hệ thống tạo lượt `PRACTICE/BANK` bằng cơ chế ngân hàng hiện có (H-04). Lượt diễn ra như UC-06 bước 5–6.
5. Kết quả cập nhật `UserQuestionProgress` cho mọi câu trong lượt. Câu làm đúng rời tab "Câu sai" và vào "Đã sửa được"; cờ giữ nguyên (trừ A3).

**Alternative Flow**
- A1: Bỏ cờ ở bất kỳ nơi nào có nút cờ; ghi chú bị xóa cùng cờ (có hộp xác nhận nếu có ghi chú).
- A2: Sửa ghi chú trong Sổ tay.
- A3: Người học bật tùy chọn "Tự bỏ cờ khi làm đúng 2 lần liên tiếp trong Sổ tay". Hệ thống đếm trên các lượt luyện lại từ Sổ tay (cột `CorrectInRow` của `QuestionFlag`).
- A4: Từ trang kết quả bài, nút "Thêm các câu sai vào Sổ tay" không cần thiết vì câu sai đã tự vào. Thay vào đó là nút "Gắn cờ các câu đã đoán" mở danh sách câu đúng để gắn cờ nhanh.
- A5: Lộ trình (UC-31 hiện có) thêm gợi ý loại `NOTEBOOK` khi tab Câu sai có ≥ 10 câu, hoặc còn ≤ 14 ngày tới ngày thi và có ≥ 1 câu sai. Ưu tiên 80; ước tính 20 câu × giây/câu × 1,5.

**Exception Flow**
- E1: Sổ tay trống: hiển thị hướng dẫn và nút tới ngân hàng câu hỏi.
- E2: Câu thuộc bộ đề VIP khi người học không còn VIP: câu vẫn hiện trong danh sách với nhãn khóa (giữ quy tắc "VIP hết hạn giữ lịch sử"). Mở chi tiết hoặc luyện lại thì bỏ qua câu khóa và báo "Bỏ qua N câu VIP". Mọi câu được chọn đều khóa thì trả `402 VIP_REQUIRED` (hộp thoại nâng cấp hiện có).
- E3: Câu hoặc đề đã bị xóa mềm, hoặc đề bị đưa về Nháp: câu vẫn hiện (chỉ đọc) với nhãn "Nội dung đã gỡ", không vào lượt luyện mới (quy tắc kế hoạch phát triển mục 4).
- E4: Đạt giới hạn cờ (BR-54): báo "Bạn đã gắn cờ tối đa N câu, hãy bỏ cờ bớt".
- E5: Gắn cờ lặp (bấm hai lần, hai tab): kết quả như một lần (idempotent).
- E6: Đang trong Luyện thi chưa nộp: không có nút cờ (ASM-06, xem câu hỏi mở Q-S01).

**Postconditions:** cờ và ghi chú được lưu; lượt luyện lại cập nhật tiến độ.

### 1.4. Quy tắc nghiệp vụ

| ID | Quy tắc |
|---|---|
| BR-50 | Mỗi người học có tối đa một cờ cho một câu hỏi; gắn lại là cập nhật, không tạo trùng |
| BR-51 | Cờ và ghi chú là dữ liệu cá nhân: xóa thật khi bỏ cờ hoặc khi tài khoản bị xóa (DEC-010) |
| BR-52 | "Câu sai" của Sổ tay đọc từ `UserQuestionProgress`, không lưu bản sao. Phạm vi nguồn (có gồm Luyện thi không) theo quyết định ISSUE-035 |
| BR-53 | Lượt luyện lại từ Sổ tay là `PRACTICE/BANK`: chấm ngay, ghi tiến độ, không quy đổi điểm, giữ trọn nhóm (BR-05, BR-19, BR-26) |
| BR-54 | Giới hạn 2.000 cờ/người học; ghi chú ≤ 500 ký tự, văn bản thuần (không HTML) |
| BR-55 | Câu thuộc đề Nháp, đã xóa mềm, hoặc nội dung VIP mà người học không có quyền thì không vào lượt luyện mới |

### 1.5. Dữ liệu

Bảng mới (đặt vào phần G của `01_schema.sql`, hoặc migration đánh số nếu R-02 được duyệt):

```sql
CREATE TABLE dbo.QuestionFlag (
    UserId        INT            NOT NULL,
    QuestionId    INT            NOT NULL,
    Note          NVARCHAR(500)  NULL,
    CorrectInRow  TINYINT        NOT NULL CONSTRAINT DF_QuestionFlag_CorrectInRow DEFAULT (0),
    CreatedAt     DATETIME2      NOT NULL CONSTRAINT DF_QuestionFlag_CreatedAt DEFAULT (SYSUTCDATETIME()),
    UpdatedAt     DATETIME2      NOT NULL CONSTRAINT DF_QuestionFlag_UpdatedAt DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_QuestionFlag PRIMARY KEY (UserId, QuestionId),
    CONSTRAINT FK_QuestionFlag_User FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE,
    CONSTRAINT FK_QuestionFlag_Question FOREIGN KEY (QuestionId) REFERENCES dbo.Question(QuestionId)
);
CREATE INDEX IX_QuestionFlag_User_Created ON dbo.QuestionFlag (UserId, CreatedAt DESC);
```

- Không đổi `Attempt`. Lượt luyện lại dùng `Scope = BANK`, nên lịch sử hiện "Học theo ngân hàng". Nếu muốn lịch sử ghi "Ôn Sổ tay" thì thêm `Scope = NOTEBOOK` vào `CK_Attempt_Scope` (câu hỏi mở Q-S02).
- Khi đọc danh sách, `UserQuestionProgress` cần index `(UserId, LastIsCorrect, LastAnsweredAt)`. Kiểm tra index hiện có trước khi thêm.
- API mới trả `503 NOTEBOOK_SCHEMA_MISSING` khi database chưa chạy phần G, theo cách các đợt trước đã làm.

### 1.6. API đề xuất

| Method | Route | Quyền | Mô tả |
|---|---|---|---|
| PUT | `/api/me/flags/{questionId}` | Đăng nhập | Body `{ note?: string }`. Gắn hoặc cập nhật cờ. 200 `QuestionFlagDto` |
| DELETE | `/api/me/flags/{questionId}` | Đăng nhập | Bỏ cờ. 204; không có cờ vẫn trả 204 |
| GET | `/api/me/notebook` | Đăng nhập | Query `tab=WRONG\|FLAGGED\|FIXED`, `partNo`, `skill`, `categoryId`, `levelNo`, `examId`, `examSetId`, `from`, `to`, `search`, `page`, `pageSize` (≤ 50). Trả `NotebookPageDto` |
| GET | `/api/me/notebook/summary` | Đăng nhập | Số câu mỗi tab, theo Part; dùng cho huy hiệu menu và lộ trình |
| POST | `/api/me/notebook/attempts` | Đăng nhập | Body `{ tab, filters, questionIds?: int[] (≤ 100), limit?: int }`. 201 `AttemptDto` (kèm `content`). Lỗi `409 NOTEBOOK_EMPTY`, `402 VIP_REQUIRED` |
| PUT | `/api/me/notebook/settings` | Đăng nhập | `{ autoUnflag: bool }` (A3). Có thể gộp vào cài đặt UC-43 |

Thêm trường `isFlagged` (và `flagNote`) vào câu hỏi trong: nội dung lượt Luyện tập/ngân hàng, `includeReview` của kết quả. Không thêm vào nội dung Luyện thi đang làm.

`NotebookItemDto`: `questionId`, `groupId`, `partNo`, `questionNo`, `examId?`, `examTitle?`, `examSetName?`, `categoryId`, `categoryName`, `levelNo`, `excerpt` (≤ 200 ký tự, đã bỏ HTML), `lastIsCorrect`, `lastAnsweredAt`, `lastSelectedLabel?`, `correctLabel?`, `isFlagged`, `note?`, `flaggedAt?`, `isLocked`, `isRemoved`.

Mã lỗi mới: `FLAG_LIMIT_REACHED` (409), `FLAG_NOTE_TOO_LONG` (400), `NOTEBOOK_EMPTY` (409), `NOTEBOOK_SCHEMA_MISSING` (503). `QUESTION_NOT_FOUND` (404) dùng lại.

### 1.7. Giao diện

- **Nút cờ** (icon bookmark) cạnh nút "Báo lỗi" ở `QuestionCard`/`AnswerDetails`. Dùng `aria-pressed`; nhãn "Gắn cờ"/"Bỏ cờ"; vùng bấm ≥ 44px. Toast "Đã gắn cờ · Thêm ghi chú".
- **Menu:** thêm "Sổ tay" vào thanh điều hướng giữa "Đề thi" và "Từ vựng", huy hiệu số câu sai (tối đa hiện "99+"). Route `/notebook`, `/notebook/:tab`.
- **Trang Sổ tay:** thanh tab + bộ lọc dạng chip; danh sách dạng thẻ (mobile) hoặc bảng (desktop); thanh hành động dính đáy khi có câu được chọn: "Luyện lại (n)", "Bỏ cờ". Trạng thái rỗng có hướng dẫn.
- **Trang kết quả và xem lại:** thêm liên kết "Xem N câu sai trong Sổ tay" (lọc theo đề vừa làm).
- **Trang chủ/Lộ trình:** thẻ gợi ý `NOTEBOOK` (A5).

### 1.8. Tiêu chí chấp nhận

| # | Given | When | Then |
|---|---|---|---|
| AC-40-1 | Người học ở màn xem lại một bài Luyện tập | Nhấn "Gắn cờ" ở câu 12 | Câu 12 có trong tab Đã gắn cờ; tải lại trang vẫn thấy trạng thái đã gắn |
| AC-40-2 | Câu 12 đã có cờ | Gửi PUT cờ lần nữa từ tab khác | Chỉ có một cờ; ghi chú là giá trị mới nhất |
| AC-40-3 | Người học sai câu 147 (Part 7, nhóm 147–149) trong Luyện tập | Chọn "Luyện lại" chỉ câu 147 | Lượt mới có đủ đoạn văn và câu 147–149 |
| AC-40-4 | Câu 147 đang sai | Làm đúng trong lượt luyện lại | Câu rời tab Câu sai, xuất hiện ở tab Đã sửa được |
| AC-40-5 | Câu thuộc bộ đề VIP, người học hết VIP | Mở Sổ tay | Câu hiện với nhãn khóa; luyện lại chỉ gồm câu khóa thì nhận hộp thoại nâng cấp |
| AC-40-6 | Câu thuộc đề đã bị xóa mềm | Mở Sổ tay, chọn luyện lại toàn bộ | Câu hiện nhãn "Nội dung đã gỡ"; không có trong lượt mới; thông báo số câu bị bỏ qua |
| AC-40-7 | Người học đang làm Luyện thi | Xem màn làm bài | Không có nút cờ |
| AC-40-8 | Người học A | Gọi `GET /api/me/notebook` | Chỉ thấy dữ liệu của A (không nhận `userId` từ request) |
| AC-40-9 | Ghi chú 501 ký tự | Lưu | 400 `FLAG_NOTE_TOO_LONG`; ghi chú chứa `<script>` được lưu và hiển thị dạng văn bản |
| AC-40-10 | 25 câu sai đủ điều kiện | Luyện lại không chọn câu | Lượt có ≤ 20 câu (lô mặc định), có thể vượt nhẹ khi nhóm cuối là nhóm nhiều câu, giống ngân hàng |

### 1.9. Phụ thuộc và ước lượng

- **Chặn:** quyết định ISSUE-035 (Luyện thi có ghi tiến độ hay không) vì nó quyết định tab Câu sai có chứa câu thi hay không.
- **Ước lượng thô:** M. Backend 4–5 ngày (bảng, 6 API, truy vấn lọc, test), FE 4–5 ngày (nút cờ, trang Sổ tay, tích hợp lộ trình).

---

## 2. UC-41: Phân tích sau thi thử

### 2.1. Mục tiêu và phạm vi

Biến kết quả bài thi thành chẩn đoán có hành động: người học biết **mất điểm ở đâu, vì sao, làm gì tiếp**, và còn cách mục tiêu bao xa.

| Loại lượt | Mức phân tích |
|---|---|
| Luyện thi `FULL`, `LISTENING`, `READING` | Đầy đủ (mục 2.3) |
| Luyện thi `PART` (nhiều Part), kiểm tra đầu vào `PLACEMENT` | Đầy đủ trừ M10 (dự báo chỉ dùng dữ liệu phù hợp) |
| Luyện tập theo đề | Rút gọn: M4, M5, M6, M9 (không có thời gian vì không có đồng hồ bắt buộc) |
| Ngân hàng, Sổ tay | Không có (đã có phản hồi ngay từng câu) |
| Lượt `ABANDONED`, `ERROR`, đang làm | Không có |

### 2.2. Bước chuẩn bị bắt buộc: ghi thời điểm hiển thị câu

Hiện `DisplayedAt` không được ghi (H-05), nên không đo được thời gian làm từng câu.

> CHG-013 (05/12/2026) đã bỏ cột `AttemptAnswer.DisplayedAt` vì chưa dùng. Khi làm bước này cần thêm lại cột (`DATETIME2 NULL`, ALTER có guard trong `01_schema.sql`) cùng API ghi.

- **Thêm API** `POST /api/attempts/{id}/views` body `{ groupId }`. Máy chủ ghi `DisplayedAt = SYSUTCDATETIME()` cho các câu của nhóm **chỉ khi đang NULL** (gửi lại không ghi đè). Chỉ nhận khi lượt `IN_PROGRESS` và nhóm thuộc lượt. Không nhận giờ từ client.
- FE gọi khi một nhóm Reading (Part 5–7) xuất hiện trên màn hình của Luyện thi và kiểm tra đầu vào. Listening do audio dẫn nhịp nên không cần ghi.
- **Cách tính khi thiếu dữ liệu** (bài làm trước khi có API này): với Reading thi theo thứ tự không quay lại, thời gian một câu ≈ `AnsweredAt` của câu đó − `AnsweredAt` của câu đã trả lời trước nó. Câu đầu Part 5 tính từ lúc kết thúc hướng dẫn Reading. Kết quả gắn nhãn "ước tính".
- **Nên triển khai riêng và sớm** vì dữ liệu chỉ bắt đầu tích lũy từ lúc có API.

### 2.3. Các chỉ số

| Mã | Chỉ số | Cách tính | Hiển thị khi |
|---|---|---|---|
| M1 | Điểm | `ListeningScaled`, `ReadingScaled`, `TotalScaled`. Bài không đủ 100 câu/kỹ năng: **điểm ước tính** = tỷ lệ đúng × 100 tra `ScoreConversion` (cùng cách của kiểm tra đầu vào), gắn nhãn "ước tính" | Luôn có |
| M2 | Khoảng cách tới mục tiêu | `TargetScore − TotalScaled`; mục tiêu kỹ năng = nửa mục tiêu tổng làm tròn lên bội số 5 (theo `PersonalizationService`) | Có `TargetScore` |
| M3 | So với lần trước | Chênh lệch điểm với lượt `SUBMITTED` gần nhất **cùng phạm vi** (cùng `Scope`, cùng tập Part) | Có lượt trước |
| M4 | Theo Part | Đúng/tổng, %; so với trung bình 5 lượt trước của người học ở Part đó | Luôn có |
| M5 | Theo dạng câu | Gom theo phân loại **lá** (`QuestionCategory`): đúng/tổng. Chỉ hiện dạng có ≥ 2 câu. Sắp theo số câu sai giảm dần | Luôn có |
| M6 | Theo Level | Tỷ lệ đúng ở Level 1–4. Nếu Level 1–2 sai ≥ 20%, đánh dấu "mất điểm ở câu dễ" | ≥ 5 câu mỗi Level |
| M7 | Thời gian Reading | Tổng thời gian dùng / ngân sách (75 phút với bài đủ Reading, hoặc giờ đã đặt); trung bình giây/câu theo Part so với chuẩn `PartSetting` (mặc định 45 giây); danh sách câu dùng > 2× chuẩn | Có `DisplayedAt` hoặc ước tính (mục 2.2) |
| M8 | Bỏ trống | Số câu chưa trả lời theo Part. Lượt **tự nộp** và câu bỏ trống nằm cuối bài thì ghi "Không kịp giờ: N câu cuối" | Có câu bỏ trống |
| M9 | Mẫu lỗi | (a) Nhóm Part 3/4/6/7 sai ≥ 2/3 câu: "hiểu sai cả đoạn"; (b) đổi đáp án: không có dữ liệu, bỏ qua; (c) sai liên tiếp ≥ 5 câu cùng Part | Có mẫu |
| M10 | Dự báo điểm | Lấy tối đa 5 điểm kỹ năng gần nhất trong 60 ngày từ bài đủ 100 câu và kiểm tra đầu vào; trung bình có trọng số (mới nhất ×2). Khoảng = trung bình ± max(25, độ lệch chuẩn), làm tròn bội số 5, giới hạn 5–495 mỗi kỹ năng | ≥ 2 điểm cho kỹ năng |
| M11 | Xu hướng | Điểm 10 lượt gần nhất cùng loại (đường) kèm đường mục tiêu | ≥ 2 lượt |

**Nhận định mức đạt mục tiêu** (văn bản, không phải xác suất): "Đã đạt" (cận dưới dự báo ≥ mục tiêu), "Gần đạt" (mục tiêu nằm trong khoảng dự báo), "Cần cố gắng" (cận trên < mục tiêu). Có ngày thi thì kèm số ngày còn lại.

### 2.4. Nhận định và hành động

Hệ thống sinh tối đa 5 nhận định, xếp theo số điểm có thể lấy lại (số câu sai liên quan). **Mỗi nhận định phải có ít nhất một hành động mở được bài thật** (giống quy tắc gợi ý của CHG-007).

| Điều kiện | Nội dung mẫu | Hành động |
|---|---|---|
| Dạng câu lá sai ≥ 3 và tỷ lệ < 60% | "Sai 4/5 câu **Từ loại · Trạng từ**" | Đọc bài ngữ pháp (nếu dạng thuộc 15 chủ điểm có bài) · Luyện thẻ `cat-{id}` (`WRONG` nếu đã sai ≥ 3 câu ở ngân hàng, ngược lại `NEW`) |
| M8 "Không kịp giờ" | "Bỏ trống 12 câu cuối Part 7 vì hết giờ" | Luyện thẻ Part 7 có bấm giờ (Luyện thi theo Part, giờ đề xuất) |
| M7 Part 5 trung bình > 30 giây/câu | "Part 5 mất trung bình 41 giây/câu (nên ≤ 30 giây)" | Luyện ngân hàng Part 5 |
| M6 câu dễ | "Sai 6 câu Level 1–2, khả năng do vội" | Mở Sổ tay lọc Level 1–2 của bài này |
| M9 (a) | "Sai cả nhóm câu 153–155 (đoạn văn email)" | Xem lại nhóm · Gắn cờ nhóm |
| Listening Part yếu nhất < 60% | "Part 3 đạt 52%" | Nghe chép bộ clip Part 3 ở Level nên luyện |

### 2.5. Đặc tả Use Case

| Mục | Nội dung |
|---|---|
| Actor | Người học |
| Preconditions | Lượt thuộc người học, `SUBMITTED`, thuộc loại ở mục 2.1 |
| Trigger | Sau khi nộp (tab "Phân tích" trên trang kết quả); hoặc mở từ Lịch sử |
| Priority | SHOULD |

**Main Flow:** (1) Hệ thống tính chỉ số theo mục 2.3 từ dữ liệu của lượt và lịch sử người học; (2) hiển thị khối tóm tắt: điểm, khoảng cách mục tiêu, so với lần trước, dự báo; (3) khối chẩn đoán: Part, dạng câu, Level, thời gian, bỏ trống; (4) danh sách nhận định và nút hành động; (5) người học mở một hành động: hệ thống chuyển tới bài tương ứng.

**Alternative Flow:** A1 lọc chẩn đoán theo kỹ năng; A2 từ dạng câu mở danh sách câu sai của dạng đó trong bài; A3 chia sẻ ảnh tóm tắt điểm (Could, để sau).

**Exception Flow:** E1 lượt chưa nộp hoặc bỏ dở: 409 `ATTEMPT_NOT_SUBMITTED`; E2 không phải chủ sở hữu: 404 (giữ cách hiện tại); E3 câu đã bị xóa mềm sau khi làm: vẫn tính (giữ lịch sử); E4 dữ liệu không đủ cho một chỉ số: ẩn chỉ số đó kèm lý do, không báo lỗi.

### 2.6. Quy tắc nghiệp vụ

| ID | Quy tắc |
|---|---|
| BR-56 | Phân tích chỉ có sau khi nộp; không lộ đúng/sai trong lúc thi (giữ BR-09/R04) |
| BR-57 | Thời gian chỉ tính từ mốc do máy chủ ghi (`DisplayedAt`, `AnsweredAt`); số liệu suy ra gắn nhãn "ước tính" |
| BR-58 | Điểm ước tính của bài không đủ kỹ năng **không** thay điểm chính thức, không vào "điểm cao nhất" và thống kê Admin (giống kiểm tra đầu vào) |
| BR-59 | Mỗi nhận định có ít nhất một hành động mở được nội dung người học có quyền truy cập; nội dung VIP bị khóa thì hiện kèm nhãn VIP |
| BR-60 | Kết quả phân tích của một lượt không đổi sau khi tính (trừ M3, M10, M11 phụ thuộc lịch sử); được phép lưu đệm theo `AttemptId` |

### 2.7. API đề xuất

| Method | Route | Mô tả |
|---|---|---|
| POST | `/api/attempts/{id}/views` | Ghi `DisplayedAt` (mục 2.2). 204 |
| GET | `/api/attempts/{id}/analysis` | `AttemptAnalysisDto` |
| GET | `/api/me/score-forecast` | M10 + M11 cho trang chủ/lộ trình, không cần mở một lượt cụ thể |

`AttemptAnalysisDto` (rút gọn):

```text
attemptId, scope, isEstimated
score { listening, reading, total, estimated: bool }
target { total, listening, reading, gap } | null
previous { attemptId, total, delta } | null
forecast { listening: {low, high}, reading: {low, high}, total: {low, high}, verdict, daysToExam } | null
parts[]      { partNo, correct, total, percent, avgPercentLast5 }
categories[] { categoryId, name, partNo, correct, total, percent, grammarTopicId? }
levels[]     { levelNo, correct, total, percent }
timing       { usedSeconds, budgetSeconds, estimated: bool, parts[] { partNo, avgSeconds, benchmarkSeconds }, slowQuestions[] } | null
blanks       { total, byPart[], ranOutOfTime: bool, trailingCount }
insights[]   { code, title, detail, impactQuestions, actions[] { kind, label, link, locked } }
trend[]      { attemptId, submittedAt, total }
```

### 2.8. Giao diện

- Trang kết quả có hai tab: **Kết quả** (hiện có) và **Phân tích**. Tab Phân tích mở mặc định cho Luyện thi đủ kỹ năng.
- Khối đầu: điểm lớn, nhãn "Lần trước +35", thanh mục tiêu (vị trí hiện tại / mục tiêu), khoảng dự báo dạng dải.
- Biểu đồ: cột ngang theo Part; bảng dạng câu có thanh tỷ lệ; mọi biểu đồ có bảng số liệu thay thế cho trình đọc màn hình (theo P2-2 của UI audit).
- Nhận định dạng thẻ, nút hành động chính màu thương hiệu.

### 2.9. Tiêu chí chấp nhận

| # | Given | When | Then |
|---|---|---|---|
| AC-41-1 | Lượt Full Test đã nộp, có `TargetScore = 750` | Mở Phân tích | Thấy điểm, khoảng cách tới 750, điểm theo Part, ≥ 1 nhận định có hành động mở được |
| AC-41-2 | Lượt đang làm | Gọi API phân tích | 409 `ATTEMPT_NOT_SUBMITTED` |
| AC-41-3 | Lượt tự nộp, 12 câu cuối Part 7 bỏ trống | Mở Phân tích | Có nhận định "Không kịp giờ: 12 câu cuối" |
| AC-41-4 | Lượt Reading có `DisplayedAt` | Mở Phân tích | Thời gian theo Part không có nhãn "ước tính"; tổng thời gian ≤ ngân sách + thời gian chờ tự nộp |
| AC-41-5 | Gửi `views` hai lần cho cùng nhóm | Kiểm tra DB | `DisplayedAt` giữ giá trị lần đầu |
| AC-41-6 | Người học có 1 điểm Listening trong 60 ngày | Mở dự báo | Không hiện dự báo Listening, có dòng "Cần thêm ít nhất 1 bài Listening đủ 100 câu" |
| AC-41-7 | Lượt thi theo Part 5–6 (46 câu) | Mở Phân tích | Điểm có nhãn "ước tính"; không ảnh hưởng điểm cao nhất ở dashboard |
| AC-41-8 | Nhận định gợi ý thẻ thuộc bộ đề VIP, người học không có VIP | Nhấn hành động | Hộp thoại nâng cấp như hiện tại |

### 2.10. Phụ thuộc và ước lượng

- Không chặn bởi quyết định nào; API `views` nên làm trước (S, 1–2 ngày).
- Ước lượng thô: M. Backend 5 ngày, FE 5 ngày.

---

## 3. UC-42: Nhắc học và UC-43: Cài đặt thông báo

### 3.1. Mục tiêu

Kéo người học quay lại đúng lúc: khi có từ đến hạn ôn, sắp mất streak, gần ngày thi, VIP sắp hết hạn. Đồng thời không gây phiền và tuân thủ quy định về thư điện tử quảng cáo và dữ liệu cá nhân.

| Chỉ số | Mục tiêu |
|---|---|
| Tỷ lệ mở email nhắc | ≥ 30% |
| Tỷ lệ quay lại học trong 24 giờ sau email nhắc | ≥ 15% |
| Tỷ lệ hủy đăng ký mỗi loại | ≤ 2%/tháng |
| Tỷ lệ gia hạn VIP trong 7 ngày quanh ngày hết hạn | Theo dõi, so với trước khi có nhắc |

### 3.2. Kênh

| Giai đoạn | Kênh | Ghi chú |
|---|---|---|
| 1 | **Thông báo trong ứng dụng** (chuông trên thanh tiêu đề) | Không tốn chi phí, không cần đồng ý riêng |
| 1 | **Email** | Cần dịch vụ gửi email có hạn mức đủ lớn. Tài khoản Gmail thông thường giới hạn khoảng vài trăm thư/ngày và dễ bị đánh dấu spam, nên không dùng cho production |
| 2 | Web Push | Cần PWA và service worker (F-17) |

### 3.3. Danh mục thông báo

Giờ tính theo UTC+7 (`Learning:UtcOffsetHours`). "Mặc định" là trạng thái khi người học chưa chỉnh cài đặt.

| Mã | Phân loại | Điều kiện | Thời điểm | Giới hạn | Mặc định email / trong app | Liên kết |
|---|---|---|---|---|---|---|
| `VOCAB_DUE` | Nhắc học | ≥ 10 từ có `NextReviewAt ≤ now` và hôm nay chưa ôn từ (`StudyDay.VocabReviewCount = 0`) | 19:00 | 1/ngày | Tắt / Bật | `/vocab/play?mode=REVIEW` |
| `STREAK_AT_RISK` | Nhắc học | `CurrentStreak ≥ 3` và chưa học hôm nay | 20:30 | 1/ngày | Tắt / Bật | Bài đầu tiên của "Hôm nay nên học" |
| `EXAM_COUNTDOWN` | Nhắc học | Có `ExamDate`; còn 30, 14, 7, 1 ngày | 08:00 | Theo mốc | Bật / Bật | `/plan` (kèm dự báo M10 nếu có) |
| `EXAM_DAY` | Nhắc học | Đúng ngày thi | 06:30 | 1 lần | Bật / Bật | Không có; nội dung chúc thi và lưu ý |
| `WEEKLY_REPORT` | Báo cáo | Có hoạt động trong 28 ngày gần nhất | Thứ Hai 08:00 | 1/tuần | Bật / Bật | `/plan` |
| `VIP_EXPIRING` | Giao dịch | `VipExpiresAt` còn 7 ngày hoặc 1 ngày; kiểm tra lại giá trị lúc gửi (đã gia hạn thì bỏ) | 09:00 | Theo mốc | Bật / Bật | `/vip` |
| `VIP_EXPIRED` | Giao dịch | Hết hạn 1 ngày, chưa gia hạn | 09:00 | 1 lần mỗi kỳ hạn | Bật / Bật | `/vip` |
| `PAYMENT_SUCCEEDED` | Giao dịch | Đơn chuyển `PAID` | Ngay | 1/đơn | Bật (không tắt được) / Bật | `/vip` |
| `REPORT_UPDATED` | Hệ thống | Báo cáo của người học đổi sang `RESOLVED` hoặc `REJECTED` | Ngay | 1/lần đổi | Tắt / Bật | `/reports` |
| `INACTIVE_7D` | Tiếp thị | 7 ngày không học, đã từng học ≥ 3 ngày | 19:00 | 1 lần/30 ngày | **Chỉ gửi khi đã đồng ý nhận tin tiếp thị** / Tắt | Trang chủ |

`WEEKLY_REPORT` gồm: số phút ước tính, số câu đã làm và tỷ lệ đúng, số từ đã ôn, streak, thay đổi dự báo điểm (nếu có), 1–3 việc nên làm tuần tới (lấy từ lộ trình).

### 3.4. Quy tắc nghiệp vụ

| ID | Quy tắc |
|---|---|
| BR-61 | Mỗi người học nhận tối đa **1 email nhắc học/ngày** (loại Nhắc học, Báo cáo, Tiếp thị). Nhiều loại đến hạn cùng ngày thì gửi loại ưu tiên cao nhất: `EXAM_DAY` > `EXAM_COUNTDOWN` > `STREAK_AT_RISK` > `VOCAB_DUE` > `WEEKLY_REPORT` > `INACTIVE_7D`. Thư giao dịch không tính vào giới hạn |
| BR-62 | Không gửi email trong khung 22:00–06:00 |
| BR-63 | Mỗi thông báo có khóa chống trùng `(UserId, Type, DedupeKey)`, ví dụ `VOCAB_DUE:2026-11-25`, `VIP_EXPIRING:{VipExpiresAt}:D7`. Worker chạy lại hoặc nhiều instance không gửi trùng |
| BR-63a | Không gửi cho tài khoản bị khóa, tài khoản chờ xóa, hoặc email đã bị trả về (bounce) 3 lần |
| BR-64 | Mọi email trừ thư giao dịch có liên kết **hủy đăng ký một chạm** cho đúng loại đó, không cần đăng nhập; liên kết ký HMAC, không lộ `userId` |
| BR-65 | Thư tiếp thị (`INACTIVE_7D` và các chiến dịch sau này) chỉ gửi khi người học đã chủ động đồng ý; lưu thời điểm đồng ý. Cần xác nhận pháp lý theo quy định về thư điện tử quảng cáo và Nghị định 13/2023 |
| BR-66 | Nội dung thông báo không chứa đáp án, mật khẩu, token hay dữ liệu thanh toán ngoài mã đơn và số tiền |
| BR-67 | Thông báo trong ứng dụng giữ 90 ngày, sau đó xóa thật |

### 3.5. Đặc tả Use Case

**UC-42: Nhắc học** (Actor: Hệ thống; người nhận: Người học)

1. Worker nền chạy mỗi 5 phút, xác định các loại thông báo có khung giờ đến hạn theo giờ địa phương.
2. Với mỗi loại, worker tìm người học đủ điều kiện theo lô (mặc định 200), loại người đã tắt loại đó (UC-43) hoặc đã có khóa chống trùng.
3. Worker áp dụng BR-61, BR-62, BR-63a để chọn thông báo cho từng người.
4. Worker tạo bản ghi `Notification` (trong ứng dụng) và `NotificationDelivery` (email, trạng thái `PENDING`) trong một giao dịch, giữ khóa chống trùng.
5. Worker gửi email; cập nhật `SENT` hoặc `FAILED` kèm lỗi rút gọn. Lỗi tạm thời thử lại tối đa 3 lần với khoảng chờ tăng dần.
6. Người học mở email hoặc chuông, nhấn liên kết và đến đúng trang.

Exception: E1 dịch vụ email lỗi kéo dài: chỉ còn thông báo trong ứng dụng, ghi log cảnh báo; E2 bounce: tăng bộ đếm, đạt 3 thì ngừng gửi email cho người đó và hiện nhắc cập nhật email trong trang Tài khoản; E3 worker dừng giữa chừng: lần chạy sau tiếp tục nhờ khóa chống trùng.

**UC-43: Cài đặt thông báo** (Actor: Người học)

1. Người học mở Tài khoản → "Thông báo".
2. Hệ thống hiển thị bảng các loại (trừ thư giao dịch bắt buộc) với hai công tắc: Email, Trong ứng dụng. Thêm ô "Nhận tin khuyến mãi và gợi ý học" (đồng ý tiếp thị) và giờ nhắc học ưa thích (18:00–21:30, bước 30 phút; mặc định theo bảng 3.3).
3. Người học đổi và lưu; hệ thống áp dụng từ lần quét kế tiếp.

Alternative: A1 hủy từ liên kết email: tắt đúng loại đó và hiện trang xác nhận kèm nút "Bật lại"; A2 lần đầu ở `/welcome`: một ô "Nhắc tôi ôn tập qua email" (bật thì bật `VOCAB_DUE`, `STREAK_AT_RISK` qua email).

### 3.6. Dữ liệu

```sql
CREATE TABLE dbo.UserNotificationSetting (
    UserId        INT          NOT NULL,
    Type          VARCHAR(40)  NOT NULL,
    EmailEnabled  BIT          NOT NULL,
    InAppEnabled  BIT          NOT NULL,
    UpdatedAt     DATETIME2    NOT NULL DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_UserNotificationSetting PRIMARY KEY (UserId, Type),
    CONSTRAINT FK_UNS_User FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE
);
-- Không có dòng = dùng mặc định trong bảng 3.3.

CREATE TABLE dbo.Notification (
    NotificationId  BIGINT IDENTITY PRIMARY KEY,
    UserId          INT            NOT NULL,
    Type            VARCHAR(40)    NOT NULL,
    DedupeKey       VARCHAR(100)   NOT NULL,
    Title           NVARCHAR(200)  NOT NULL,
    Body            NVARCHAR(1000) NOT NULL,
    Link            VARCHAR(300)   NULL,
    IsRead          BIT            NOT NULL DEFAULT (0),
    CreatedAt       DATETIME2      NOT NULL DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT FK_Notification_User FOREIGN KEY (UserId) REFERENCES dbo.Users(UserId) ON DELETE CASCADE,
    CONSTRAINT UX_Notification_Dedupe UNIQUE (UserId, Type, DedupeKey)
);
CREATE INDEX IX_Notification_User_Unread ON dbo.Notification (UserId, IsRead, CreatedAt DESC);

CREATE TABLE dbo.NotificationDelivery (
    DeliveryId      BIGINT IDENTITY PRIMARY KEY,
    NotificationId  BIGINT        NOT NULL,
    Channel         VARCHAR(10)   NOT NULL CHECK (Channel IN ('EMAIL')),
    Status          VARCHAR(10)   NOT NULL CHECK (Status IN ('PENDING','SENT','FAILED','SKIPPED')),
    Attempts        TINYINT       NOT NULL DEFAULT (0),
    LastError       NVARCHAR(300) NULL,
    SentAt          DATETIME2     NULL,
    CONSTRAINT FK_ND_Notification FOREIGN KEY (NotificationId) REFERENCES dbo.Notification(NotificationId) ON DELETE CASCADE
);
CREATE INDEX IX_ND_Pending ON dbo.NotificationDelivery (Status, DeliveryId) WHERE Status = 'PENDING';
```

Bổ sung cột cho `Users`: `MarketingConsentAt DATETIME2 NULL`, `EmailBounceCount TINYINT NOT NULL DEFAULT 0`, `ReminderHour TINYINT NULL` (giờ ưa thích, đơn vị nửa giờ hoặc phút từ 0h, chốt khi thiết kế).

### 3.7. API đề xuất

| Method | Route | Quyền | Mô tả |
|---|---|---|---|
| GET | `/api/me/notification-settings` | Đăng nhập | Danh sách loại, trạng thái hiệu lực (đã gộp mặc định), đồng ý tiếp thị, giờ nhắc |
| PUT | `/api/me/notification-settings` | Đăng nhập | Body `{ items: [{ type, emailEnabled, inAppEnabled }], marketingConsent, reminderHour }`. Loại giao dịch bắt buộc bỏ qua thay đổi |
| GET | `/api/me/notifications` | Đăng nhập | `unreadOnly`, `page`, `pageSize`; trả kèm `unreadCount` |
| POST | `/api/me/notifications/{id}/read` | Đăng nhập | 204 |
| POST | `/api/me/notifications/read-all` | Đăng nhập | 204 |
| GET | `/api/notifications/unsubscribe` | Công khai (token ký) | `token` chứa `userId`, `type`, hạn 90 ngày; tắt email loại đó; chuyển hướng tới trang xác nhận FE |
| GET | `/api/admin/notifications/stats` | ADMIN | Số gửi/lỗi/hủy theo loại và ngày (Should) |

Cấu hình (`Notifications:*`): `Enabled`, `IntervalSeconds` (300), `BatchSize` (200), `QuietStartHour` (22), `QuietEndHour` (6), `MaxRetries` (3), `UnsubscribeSecret`, `FrontendBaseUrl`, `Email:Provider`.

### 3.8. Giao diện

- Chuông thông báo trên thanh tiêu đề FE, huy hiệu số chưa đọc; bảng thả xuống 10 thông báo mới nhất; "Đánh dấu đã đọc tất cả"; trang `/notifications` đầy đủ.
- Trang Tài khoản thêm mục "Thông báo" (UC-43).
- Trang `/notifications/unsubscribed?type=...` công khai, không cần đăng nhập.
- Mẫu email: tiêu đề ngắn có số liệu ("Bạn có 24 từ cần ôn hôm nay"), một nút hành động, chân thư có liên kết cài đặt và hủy đăng ký; có bản văn bản thuần.

### 3.9. Tiêu chí chấp nhận

| # | Given | When | Then |
|---|---|---|---|
| AC-42-1 | Streak 5, chưa học hôm nay, `STREAK_AT_RISK` bật | 20:30 | Có một thông báo trong ứng dụng; không gửi lại khi worker chạy lần nữa |
| AC-42-2 | Cùng ngày đủ điều kiện `VOCAB_DUE` và `EXAM_COUNTDOWN` (D-7), cả hai bật email | Worker chạy | Chỉ gửi email `EXAM_COUNTDOWN`; `VOCAB_DUE` vẫn có trong ứng dụng |
| AC-42-3 | VIP hết hạn sau 7 ngày, người học gia hạn trước 09:00 | 09:00 | Không gửi `VIP_EXPIRING` cho hạn cũ |
| AC-42-4 | Người học nhấn "Hủy đăng ký" trong email `WEEKLY_REPORT` | Mở liên kết | Loại `WEEKLY_REPORT` tắt email; các loại khác giữ nguyên |
| AC-42-5 | Tài khoản bị khóa | Worker chạy | Không tạo thông báo |
| AC-42-6 | Chưa đồng ý tiếp thị | 7 ngày không học | Không gửi email `INACTIVE_7D` |
| AC-42-7 | Hai instance backend cùng chạy worker | Cùng chu kỳ | Mỗi người nhận tối đa một bản (unique `UX_Notification_Dedupe`) |
| AC-42-8 | Admin đổi báo cáo sang `RESOLVED` | Ngay | Người báo có thông báo trong ứng dụng kèm ghi chú Admin |

### 3.10. Phụ thuộc và ước lượng

- **Chặn email:** chọn dịch vụ gửi email giao dịch, cấu hình SPF/DKIM/DMARC cho tên miền gửi; nội dung điều khoản về thư tiếp thị (L-01).
- Không chặn thông báo trong ứng dụng: có thể làm trước.
- Ước lượng thô: M–L. Backend 7–8 ngày (bảng, worker, 7 API, mẫu email, test), FE 4 ngày.

---

## 4. Cải thiện nhanh (mục 6.2 của bản rà soát)

Mỗi mục ghi: hiện trạng đã kiểm tra, đề xuất, thay đổi cần làm, tiêu chí chấp nhận, độ lớn (S ≤ 3 ngày, M 1–2 tuần).

### I-01. Cấu hình ngưỡng lộ trình và tỷ lệ mục tiêu Nghe/Đọc

- **Hiện trạng:** ngưỡng là hằng số (H-10); mục tiêu kỹ năng luôn chia 50/50.
- **Đề xuất:**
  - Chuyển các hằng số sang section `Personalization` trong cấu hình, giữ giá trị hiện tại làm mặc định. Kiểm tra giá trị khi khởi động (ví dụ `WeakPercent < StrongPercent`), sai thì dừng khởi động.
  - Thêm `LearnerProfile.ListeningSharePercent` (30–70, mặc định 50). Mục tiêu Nghe = mục tiêu tổng × tỷ lệ, làm tròn lên bội số 5, tối đa 495; Đọc = phần còn lại, tối đa 495.
  - UI: thanh trượt "Phân bổ mục tiêu" trong hộp mục tiêu, hiện ngay hai con số.
- **AC:** đổi tỷ lệ 60/40 với mục tiêu 800 thì mục tiêu Nghe 480, Đọc 320, kỹ năng ưu tiên tính lại ngay; không có cấu hình thì hành vi y như hiện tại.
- **Độ lớn:** S.

### I-02. Ưu tiên bài học ngữ pháp trong gợi ý chủ điểm yếu

- **Hiện trạng:** gợi ý `WEAK_TOPIC` mở thẻ luyện câu; nay đã có đủ 15 bài ngữ pháp.
- **Đề xuất:** khi chủ điểm yếu là phân loại Part 5 thuộc một `GrammarTopic` có bài và tỷ lệ đúng < 50% → hành động chính "Học lại bài [chủ điểm]" (`/read/grammar/topics/{id}`), hành động phụ "Luyện ngay" (thẻ `cat-{id}`). Tỷ lệ 50–60% giữ như hiện tại. Không cần theo dõi "đã đọc bài".
- **Thay đổi:** `RecommendationDto` thêm `secondaryAction { label, link }` (tùy chọn, tương thích ngược).
- **AC:** người học sai 4/6 câu "Thì" → gợi ý mở bài "Thì" và có nút phụ luyện thẻ; chủ điểm chưa có bài → giữ hành vi cũ.
- **Độ lớn:** S.

### I-03. Trang kết quả: so với mục tiêu và lần trước

- **Hiện trạng:** trang kết quả có điểm, Part, bảng đáp án; không có so sánh.
- **Đề xuất:** dòng tóm tắt dưới điểm: "Mục tiêu 750 · còn thiếu 85 điểm" và "So với lần trước cùng loại: +35". Đây là bản tối thiểu của M2/M3 (UC-41), làm được trước UC-41.
- **Thay đổi:** `AttemptResultDto` thêm `targetScore?`, `previousTotal?`, `previousAttemptId?` (chỉ khi lượt có điểm).
- **AC:** lượt đầu tiên không có dòng so sánh; lượt Part không có điểm quy đổi thì không hiện.
- **Độ lớn:** S.

### I-04. Bộ clip sưu tầm: quyền VIP và nhập hàng loạt

- **Hiện trạng:** bộ clip sưu tầm luôn miễn phí; tạo từng clip bằng tay.
- **Đề xuất quyền:** thêm `ListeningItem.AccessLevel` (`FREE`/`VIP`, mặc định `FREE`). `AccessService` áp dụng như Nghe của bộ đề: danh sách công khai có nhãn khóa; chi tiết và ghi tiến độ trả 402. Admin chọn ở màn chi tiết bộ clip.
- **Đề xuất nhập:** tải lên một file `.zip` gồm `clips.csv` và các file audio. Cột CSV: `item_key, part_no, category_code, level_no, source_note, seq_no, clip_role, transcript_en, translation_vi, speaker, audio_file`. Quy trình hai bước như nhập đề: kiểm tra (không ghi) → xác nhận → ghi trong một giao dịch, tải audio sau và cho thử lại. `item_key` lưu vào `ListeningItem.ExternalKey` (cột đã có) để nhập lại thì cập nhật.
- **AC:** đặt bộ clip VIP → người học không VIP thấy nhãn khóa, mở bộ thì nhận 402; file có 1 dòng sai vai trò clip thì không lưu dòng nào, báo đúng số dòng.
- **Độ lớn:** S (quyền) + M (nhập).

### I-05. Trang chủ Admin: việc cần làm

- **Hiện trạng:** dashboard có số liệu, chưa có cảnh báo hành động.
- **Đề xuất:** khối "Cần xử lý", mỗi dòng có số lượng và liên kết:

| Cảnh báo | Điều kiện | Liên kết |
|---|---|---|
| Chưa có bài kiểm tra đầu vào đang dùng | Không có `PlacementTest.IsActive = 1` | `/placement-tests` |
| Báo lỗi tồn đọng | Báo cáo `NEW` quá 3 ngày | `/reports?status=NEW` |
| Chủ điểm ngữ pháp chưa có bài | < 15 bài | `/grammar` |
| Đơn thanh toán treo | `PENDING` quá hạn giữ đơn mà chưa chuyển `EXPIRED`/`FAILED` | `/vip` |
| Đề nháp lâu ngày | `DRAFT` không sửa quá 14 ngày | `/exams?status=DRAFT` |
| Câu nghi sai đáp án | Câu có ≥ 30 lượt trả lời, tỷ lệ đúng < 15% và một phương án sai được chọn > 50% | Màn sửa đề |
| Audio lỗi khi thi | Nhóm có ≥ 3 lỗi phát trong 7 ngày (cần I-07) | Màn sửa đề |

- **Thay đổi:** `AdminDashboardDto` thêm `alerts[] { code, count, link }`.
- **AC:** không còn mục nào thì hiện "Không có việc tồn đọng"; mỗi liên kết mở đúng bộ lọc.
- **Độ lớn:** S–M.

### I-06. Thoát bài thi và lượt Luyện tập dở — **đã chốt, chuyển thành UC-38**

Chủ dự án chốt ngày 25/11/2026 (DEC-036). Phương án "Tạm rời / Bỏ bài" trong bản trước của mục này **bị thay thế**:

- **Luyện thi và kiểm tra đầu vào:** thoát bài (nút Thoát, nút Quay lại, đóng tab, mất tín hiệu quá 90 giây) là nộp và chấm điểm ngay; hết giờ thì tự nộp, có điểm.
- **Luyện tập:** mỗi bài chỉ một lượt dở; mở lại bài thì chọn "Làm tiếp" hoặc "Làm lại từ đầu", để Lịch sử không còn nhiều dòng "Đang làm".

Đặc tả đầy đủ (khóa bài, luồng, dữ liệu, API, 9 tiêu chí chấp nhận): **UC-38** trong [TOEIC_UseCase_Spec_v1.3.md](TOEIC_UseCase_Spec_v1.3.md), cùng BR-46 và BR-47. **Độ lớn:** M (backend 4–5 ngày, FE 3–4 ngày).

### I-07. Lỗi phát audio khi thi

- **Hiện trạng:** thử lại một lần bằng URL ký mới, sau đó cho qua câu; câu vẫn tính điểm (H-12). Trái UC-04 E3 và bất lợi cho người học.
- **Đề xuất:**
  1. Sau lần tự thử lại thất bại, hiện nút "Thử phát lại" (tối đa 2 lần, đồng hồ vẫn chạy theo DEC-002), kèm nút "Bỏ qua nhóm này".
  2. Nhóm vẫn không phát được thì FE gọi `POST /api/attempts/{id}/media-failures { groupId }`. Máy chủ ghi lại (bảng `AttemptMediaFailure (AttemptId, GroupId, FailedAt)`, khóa `(AttemptId, GroupId)`).
  3. Khi chốt bài: câu thuộc nhóm lỗi **không tính đúng/sai, không ghi tiến độ**. Phần Listening có nhóm lỗi thì **không quy đổi điểm Listening** (`ListeningScaled = NULL`); kết quả ghi "Phần Nghe không hợp lệ do lỗi âm thanh (N nhóm)" và nút "Làm lại phần Nghe" (tạo Luyện thi `LISTENING` cùng đề).
  4. Admin: thống kê nhóm lỗi audio (I-05).
- **Quy tắc mới đề xuất (BR-68):** câu không phát được audio do lỗi hệ thống không bị tính sai và không làm sai lệch điểm quy đổi.
- **Chống lạm dụng:** tối đa 3 nhóm lỗi mỗi lượt; vượt ngưỡng thì lượt chuyển `ERROR` (UC-04 E4) và cho làm lại. Admin xem được tỷ lệ báo lỗi theo người dùng.
- **AC:** giả lập lỗi tải audio nhóm 32–34 → kết quả không có điểm Listening, câu 32–34 hiện "Không tính do lỗi âm thanh"; tiến độ ba câu không đổi.
- **Độ lớn:** M.

### I-08. Accessibility còn lại

- **Hiện trạng:** theo UI audit 18/11: FE đã đưa focus vào nội dung sau chuyển trang; Admin chưa. Menu người dùng chưa điều khiển bàn phím đầy đủ; slider waveform chưa kiểm; điều hướng mobile FE là hàng cuộn ngang khó khám phá.
- **Đề xuất:** (a) Admin: focus `main` sau chuyển trang; (b) menu người dùng: Arrow/Home/End, trả focus khi đóng; (c) slider: Arrow ±5 giây, Home/End; (d) mobile FE: thanh dưới 5 mục chính (Trang chủ, Lộ trình, Đề thi, Từ vựng, Thêm) với mục "Thêm" mở các mục còn lại, mục đang chọn luôn nằm trong vùng nhìn.
- **AC:** đi hết luồng làm bài, Sổ tay, từ vựng chỉ bằng bàn phím; quét WCAG 0 lỗi ở 375px và 1280px trên backend thật.
- **Độ lớn:** M.

### I-09. Xác minh email trước khi mua VIP

- **Hiện trạng:** không xác minh email (ASM-01); email sai thì không nhận được OTP, biên nhận, nhắc gia hạn.
- **Đề xuất:**
  - Thêm `Users.EmailVerifiedAt DATETIME2 NULL`. Đăng nhập Google với `EmailVerified = true` thì ghi ngay. Tài khoản đã từng mua VIP thì coi như đã xác minh (cập nhật một lần khi chạy script).
  - API `POST /api/auth/verify-email/send` (cooldown và hạn như OTP quên mật khẩu) và `POST /api/auth/verify-email/confirm { code }`. Dùng chung bảng OTP và thêm cột `Purpose` (`RESET_PASSWORD`/`VERIFY_EMAIL`).
  - `POST /api/vip/orders` khi chưa xác minh thì trả `403 EMAIL_NOT_VERIFIED`; FE mở hộp nhập mã.
  - Học miễn phí không bị chặn; trang Tài khoản hiện trạng thái và nút xác minh.
- **AC:** tài khoản chưa xác minh tạo đơn thì nhận hộp xác minh, xác minh xong tạo đơn thành công; tài khoản Google có email đã xác minh không bị hỏi.
- **Độ lớn:** S–M.

### I-10. Bộ từ cá nhân: nhập và xuất danh sách

- **Hiện trạng:** đã thêm được từ ngoài từ điển và đã có bộ từ riêng (H-14, đang chưa commit).
- **Đề xuất:**
  - **Nhập nhanh:** dán văn bản, mỗi dòng `từ | nghĩa | ví dụ (tùy chọn)` hoặc chỉ `từ`. Hệ thống khớp từ điển theo từ gốc: khớp một nghĩa thì liên kết từ hệ thống; khớp nhiều loại từ thì cho chọn; không khớp thì lưu từ tự thêm (bắt buộc có nghĩa). Tối đa 200 dòng/lần; xem trước trước khi lưu.
  - **Xuất:** CSV của một bộ (từ, loại từ, phiên âm, nghĩa, ví dụ, trạng thái ôn).
  - Chia sẻ bộ từ cho người khác: để sau (Could).
- **AC:** dán 50 dòng gồm 40 từ có trong từ điển, 10 từ không có (đủ nghĩa) → xem trước đúng phân loại, lưu 50 từ, không trùng từ đã có trong bộ (BR-14).
- **Độ lớn:** S–M.

---

## 5. Thứ tự triển khai đề xuất

| Bước | Hạng mục | Lý do |
|---|---|---|
| 1 | UC-38 (DEC-036, đã chốt); chốt ISSUE-035; API ghi `DisplayedAt` (UC-41, mục 2.2); I-03 | UC-38 đã chốt và sửa lỗi lịch sử tích lũy; dữ liệu thời gian cần tích lũy sớm |
| 2 | UC-40 Sổ tay và gắn cờ; I-02 | Giá trị học tập cao, dùng lại cơ chế ngân hàng |
| 3 | UC-41 Phân tích sau thi thử; I-01 | Dựa trên dữ liệu bước 1 |
| 4 | UC-43 + phần trong ứng dụng của UC-42; I-05 | Không cần dịch vụ email |
| 5 | Email của UC-42 (sau khi có dịch vụ email, điều khoản); I-09 | Phụ thuộc bên ngoài và pháp lý |
| 6 | I-07, I-04, I-10, I-08 | Theo năng lực còn lại |

---

## 6. Câu hỏi để sau

Chủ dự án hoãn các câu hỏi dưới đây ngày 25/11/2026 vì chưa cần chốt ở thời điểm này. Khi bắt đầu làm tính năng tương ứng, nhóm phát triển tạm dùng cột "Đề xuất" làm mặc định, rồi xác nhận lại với chủ dự án trước khi phát hành.

| ID | Câu hỏi | Đề xuất (mặc định tạm thời) |
|---|---|---|
| Q-S01 | Cho gắn cờ **trong lúc** Luyện thi không (ASM-06 hiện cấm thao tác phụ)? | Không. Chỉ gắn cờ khi xem lại sau nộp; giữ trải nghiệm thi thật |
| Q-S02 | Lượt luyện lại từ Sổ tay dùng `Scope = BANK` hay thêm `NOTEBOOK`? | Thêm `NOTEBOOK` nếu muốn lịch sử và thống kê tách bạch; chi phí là đổi CHECK |
| Q-S03 | Phân tích sau thi thử miễn phí hay VIP? | Miễn phí: M1–M5, M8 và 3 nhận định đầu. VIP: M6, M7, M9–M11 và toàn bộ nhận định |
| Q-S04 | Dịch vụ gửi email nào, tên miền gửi nào? | Chọn dịch vụ email giao dịch có máy chủ hoặc điều khoản phù hợp với Việt Nam; tên miền riêng có SPF/DKIM/DMARC |
| Q-S05 | Có gửi `INACTIVE_7D` (tiếp thị) không? | Có, chỉ với người đã đồng ý; nội dung không quảng cáo giá, chỉ gợi ý bài học |
| Q-S06 | I-07: phần Nghe có nhóm lỗi audio thì bỏ điểm Listening hay quy đổi trên số câu còn lại? | Bỏ điểm Listening (không suy diễn điểm khi thiếu câu), cho làm lại |


Câu hỏi còn **chặn** việc triển khai (không hoãn): **ISSUE-035** — Luyện thi có ghi `UserQuestionProgress` không; chặn UC-40. Xem [đặc tả chính](TOEIC_UseCase_Spec_v1.3.md) mục 3.3.
