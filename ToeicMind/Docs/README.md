# Mục lục tài liệu ToeicMind

Thư mục này giữ tài liệu đang dùng, bằng chứng triển khai và bộ bốn script SQL được cung cấp tại `DATABASE/`. Bố cục triển khai cũ dùng `../DATABASE`; xem `TOEIC_Database_Scripts.md` để chọn đúng đường dẫn và database đích.

## Tài liệu chuẩn

- `TOEIC_Development_Plan_v1.0.md`: điểm vào và nhật ký công việc.
- `TOEIC_UseCase_Spec_v1.3.md`: đặc tả nghiệp vụ hiện hành.
- `TOEIC_DatabaseDesign_v1.3.md`: thiết kế dữ liệu hiện hành.
- `TOEIC_Code_Style.md`: quy ước code của dự án.
- `TOEIC_Database_Scripts.md`: cách dùng nguồn SQL chuẩn và nâng cấp database hiện có.
- `TOEIC_API_Documentation.md`: hợp đồng API tổng hợp hiện hành.

## Tài liệu triển khai theo phạm vi

- `TOEIC_Auth_Implementation.md`: xác thực và phân quyền.
- `TOEIC_Exam_API_Implementation.md`: bộ đề và đề thi.
- `TOEIC_Exam_Content_API.md`: nội dung đề, hướng dẫn và media.
- `TOEIC_Exam_Import_API.md`: nhập nội dung Admin.
- `TOEIC_Learner_API.md`: API người học và thống kê Admin.
- `TOEIC_Performance_Exam_Loading.md`: thiết kế tối ưu tải đề.
- `PERSONALIZATION_2026-11-17.md`: kiểm tra đầu vào, mục tiêu và lộ trình gợi ý bài học (CHG-007).
- `EXAM_STRUCTURE_BANK_2026-12-10.md`: cấu trúc đề, chặn lưu đề thiếu, tạo đề từ ngân hàng câu hỏi (CHG-014).
- `CONTENT_FAMILY_2026-12-10.md`: liên kết câu hỏi giữa các đề (bản gốc/bản sao), tiến độ theo câu gốc, mở khóa sửa đề đã xuất bản/đã có lượt làm (CHG-015).

## Bằng chứng thay đổi còn được tham chiếu

- `API_CLEANUP_2026-11-13.md`: bằng chứng gỡ API cũ.
- `API_OPTIMIZATION_2026-11-13.md`: thay đổi tiếp sau đợt dọn API; không thay thế bằng chứng kiểm tra của báo cáo trước.
- `API_CLEANUP_2026-12-03.md`: gỡ 3 API không có màn hình gọi (bài học từ vựng, xóa tiến độ một từ, xem một đơn VIP).

## Phân tích nghiệp vụ

- `BA_REVIEW_2026-11-25.md`: rà soát BA toàn dự án; khoảng trống so với đặc tả, rủi ro, đề xuất chức năng mới và lộ trình (đề xuất, chưa phải quyết định).
- `BA_SPEC_LEARNING_LOOP_2026-11-25.md`: đặc tả đề xuất UC-40 Sổ tay câu sai và gắn cờ, UC-41 Phân tích sau thi thử, UC-42/43 Nhắc học và cài đặt thông báo, cùng 10 cải thiện nhanh I-01 đến I-10.

## Script SQL

Mọi thay đổi đã được hợp nhất vào [DATABASE/01_schema.sql](DATABASE/01_schema.sql):

- CHG-005: bảng `UserVocabProgress` (A7.2), cột `StudyDay.VocabReviewCount`, FK và index ôn từ.
- CHG-003: index tải đề/API học tập (C2/C3), giữ đủ cột INCLUDE và thứ tự khóa của các index còn cần thiết.
- CHG-006: VIP/VNPay (phần D), gồm cả ba gói mặc định.
- CHG-007: cá nhân hóa và kiểm tra đầu vào (phần E): `LearnerProfile`, `PlacementTest`, `PlacementTestGroup`, `PlacementAttempt`, `Attempt.Scope = PLACEMENT`.
- CHG-011: bỏ 5 bảng không dùng (phần H), còn 38 bảng.
- CHG-012: gộp 3 bảng quan hệ 1–1 (phần I): `PlacementAttempt` → `Attempt.PlacementTestId`, `LearnerProfile` → 4 cột mục tiêu trong `Users`, `GrammarTopic` → `QuestionCategory.GrammarSortOrder` + `GrammarArticle.CategoryId`. Còn 35 bảng. Chi tiết: [TOEIC_Database_Scripts.md](TOEIC_Database_Scripts.md).
- CHG-013: bỏ 12 cột không dùng (phần J), vẫn 35 bảng, còn 332 cột: `PartSetting.AudioPlayLimit`, `Exam.IsPublic`, `Media.MimeType/FileSizeBytes`, `Question.QuestionTextVi`, `QuestionOption.OptionNoteVi`, `GrammarArticle.SortOrder`, `ListeningItem.ExternalKey/SourceKind`, `ListeningClip.ExternalId`, `AttemptAnswer.DisplayedAt`, `UserVocabulary.SourceClipId`. Chi tiết: [TOEIC_Database_Scripts.md](TOEIC_Database_Scripts.md).
- CHG-015: thêm cột `QuestionGroup.OriginGroupId` (nhóm gốc của bản sao), `CK_QuestionGroup_Origin`, `FK_QuestionGroup_Origin`, `IX_QuestionGroup_Origin`; 35 bảng, 333 cột.

Ba file migration/index rời đã được xóa sau kiểm chứng SQL Server; bản sao phục hồi từng nằm trong `artifacts/chg006-sql-merge/` và `artifacts/chg003-chg005-sql-merge/` (đã xóa ngày 04/12/2026 khi dọn dự án, không còn bản khác). Khi triển khai dùng đủ bộ bốn file trong `DATABASE`, database đã có chạy `01 → 02 → 03` và bỏ `00`.

## Quy tắc bảo trì

- Bảo trì một bộ `00_create_database.sql`–`03_seed.sql`; cập nhật trực tiếp bộ `DATABASE` đang được dùng, không tạo thêm bản baseline hoặc migration trùng.
- Tài liệu bị thay thế phải ghi rõ bản thay thế và cập nhật mọi liên kết trước khi xóa.
- Báo cáo kiểm chứng chỉ giữ riêng khi chứa bằng chứng không có trong kế hoạch hoặc tài liệu API tổng hợp.
- Không lưu output build, file sao lưu, dữ liệu nhập hoặc dữ liệu kiểm thử trong `Docs`.
