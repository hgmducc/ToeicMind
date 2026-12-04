# Nguồn SQL chuẩn và nâng cấp database hiện có

Theo yêu cầu người dùng ngày 30/10/2026, nguồn chuẩn là thư mục **`C:\Users\Admin\OneDrive\PROJECT_TOEIC\ToeicMindBE\DATABASE`**, cùng cấp với thư mục backend `ToeicMind`. Backend không duy trì một bộ CREATE TABLE rút gọn trong `ToeicMind/sql` nữa.

**Cập nhật 13/11/2026 — P01-01 / CHG-006:** bộ bốn file được cung cấp trong workspace hiện tại nằm ở `Docs/DATABASE`. Theo yêu cầu người dùng, toàn bộ migration VIP được gộp trực tiếp vào [DATABASE/01_schema.sql](DATABASE/01_schema.sql), phần D; đã xóa file migration VIP rời. Dùng bộ hiện có này để triển khai; đường dẫn `../DATABASE` bên dưới là bố cục triển khai cũ. Không tạo thêm bộ SQL thứ hai.

**Cập nhật 17/11/2026 — CHG-007 (cá nhân hóa, kiểm tra đầu vào):** thêm **phần E** vào `01_schema.sql` trước COMMIT: bảng `LearnerProfile`, `PlacementTest` (+ unique lọc một bài đang dùng), `PlacementTestGroup`, `PlacementAttempt`; nới `CK_Attempt_Scope`/`CK_Attempt_ExamScope` để nhận `PLACEMENT` và thêm `CK_Attempt_PlacementExam`. Chỉ thêm đối tượng còn thiếu, chỉ thay CHECK khi định nghĩa cũ chưa có `PLACEMENT`; không xóa dữ liệu. Đã chạy `01 → 02 → 03` rồi `01` lần nữa trên bản sao `ToeicDb_test_v1` (database tạm, đã xóa): thành công, 9 lượt làm bài cũ giữ nguyên. Chưa chạy trên database ứng dụng. Chi tiết: [PERSONALIZATION_2026-11-17.md](PERSONALIZATION_2026-11-17.md).

**Cập nhật 23/11/2026 — CHG-009 (phân loại từ vựng bằng thẻ lật):** thêm cột `UserVocabProgress.PendingChecks TINYINT NOT NULL DEFAULT 0` (số lượt kiểm tra lại còn lại của từ xếp Dễ, 0–2) vào A7.2 và phần ALTER có guard `COL_LENGTH`. Database đã có phải chạy lại `01_schema.sql` trước khi chạy backend mới, nếu không API từ vựng trả `VOCAB_SCHEMA_MISSING`/lỗi cột. Chưa chạy trên database ứng dụng.

**Cập nhật 25/11/2026 — CHG-010 (bộ từ riêng):** thêm bảng `UserVocabSet` (A7.1b, FK `Users` ON DELETE CASCADE, unique `(UserId, Name)`), cột `UserVocabulary.UserVocabSetId INT NULL` (ALTER có guard) và FK `FK_UserVocabulary_Set` (không cascade vì `Users` đã cascade tới cả hai bảng; API xóa từ trong bộ trước khi xóa bộ). Thay `UX_UserVocabulary_Vocab`/`UX_UserVocabulary_Custom` (unique theo người dùng) bằng `UX_UserVocabulary_SetVocab`/`UX_UserVocabulary_SetCustom` (unique theo người dùng + bộ) để một từ nằm được ở nhiều bộ. Từ đã lưu trước đó giữ `UserVocabSetId = NULL` (không tự chuyển dữ liệu), API hiện thành nhóm "Từ đã lưu trước đây". Kiểm chứng 25/11/2026 trên SQL Server `localhost\SQLEXPRESS`, database tạm (đã xóa): chạy `01` bản trước thay đổi → `01` mới → `01` lần nữa đều thành công; cùng từ ở 2 bộ + nhóm cũ được, trùng trong một bộ bị chặn (2601), trùng tên bộ bị chặn (2601), xóa bộ còn từ bị FK chặn (547), xóa người dùng xóa cả bộ và từ. Chưa chạy trên database ứng dụng.

**Cập nhật 04/12/2026 — CHG-011 (bỏ 5 bảng không dùng, 43 → 38 bảng):** người dùng chốt bỏ `PartOfSpeech`, `VocabTopic`, `VocabularyRelation`, `VocabularyGroup`, `VocabularyGroupItem`. Lý do: backend không đọc/ghi các bảng này (không có trong `AppDbContext`), các bảng đều trống (riêng `PartOfSpeech` chỉ có 7 dòng seed).

- `01_schema.sql`: bỏ CREATE TABLE của 5 bảng, bỏ cột `Vocabulary.VocabTopicId` và `UserVocabulary.SourceVocabGroupId`, bỏ các FK `FK_Vocabulary_Pos`, `FK_Vocabulary_Topic`, `FK_VocabularyRelation_Vocab`, `FK_VocabularyGroup_Topic`, `FK_VGI_Group`, `FK_VGI_Vocab`, `FK_UserVocabulary_SrcGroup` và các index `UX_VocabularyRelation_Item`, `UX_VocabularyGroup_Name`, `IX_Vocabulary_TopicCefr`. Loại từ giờ kiểm tra bằng `CK_Vocabulary_Pos` (7 mã `n, v, adj, adv, prep, phr, phr.v`, khớp regex của `SaveVocabularyRequestDto`). `CK_UserVocabulary_OneSource` còn hai nguồn: câu hỏi hoặc clip.
- `01_schema.sql`, **phần H**: nâng cấp database đã có. Phần này kiểm tra dữ liệu trước; nếu 4 bảng còn dòng, `PartOfSpeech`/`Vocabulary.PosCode` có mã ngoài 7 mã, hoặc hai cột sắp bỏ còn giá trị thì dừng với lỗi **51004**, rollback toàn bộ, không bỏ gì. Không còn dữ liệu thì bỏ FK, index, CHECK cũ, hai cột, rồi bỏ 5 bảng và thêm lại CHECK theo định nghĩa mới. Đây là ngoại lệ duy nhất của quy tắc "không DROP bảng có sẵn".
- `02_views_procs_triggers.sql`: bỏ `TR_VocabularyRelation_BlockDelete`, `TR_VocabularyGroup_BlockDelete` (còn 11 trigger chặn xóa).
- `03_seed.sql`: bỏ khối seed `PartOfSpeech` và dòng kiểm tra số dòng của bảng này.
- Backend: bỏ thuộc tính `Vocabulary.VocabTopicId` và `UserVocabulary.SourceVocabGroupId` trong model. Phải chạy `01` mới trước khi chạy backend mới, và ngược lại backend cũ sẽ lỗi cột khi gặp database đã bỏ cột.

Kiểm chứng 04/12/2026 trên `localhost\SQLEXPRESS`:

| Kiểm tra | Kết quả |
|---|---|
| Tạo mới: database trống → `01 → 02 → 03`, chạy lại lần 2 | Đạt. 38 bảng, 11 trigger, seed khớp kỳ vọng |
| Nâng cấp bản sao `ToeicDb_test_v1`, có 1 dòng thử trong `VocabTopic` | Dừng với 51004, vẫn 43 bảng, không còn transaction mở |
| Nâng cấp bản sao khi đã trống → `01 → 02 → 03`, chạy lại lần 2 | Đạt. 38 bảng; số dòng và checksum dữ liệu 38 bảng giữ lại giống hệt bản gốc |
| `dotnet build` | Đạt, 0 warning / 0 error |
| Chạy backend trên bản sao đã nâng cấp: đăng ký, đăng nhập, `GET /api/vocab/overview`, `/vocab/words`, `/vocab/study`, tạo bộ từ, lưu từ, đọc bộ từ | Đạt (200/201), log không có lỗi SQL |
| **Áp dụng vào database ứng dụng `ToeicDb_test_v1`** | Đạt. 38 bảng; checksum dữ liệu 38 bảng giống hệt trước khi áp dụng |

Có backup trước khi áp dụng; sau khi kiểm chứng, theo yêu cầu người dùng đã xóa mọi file backup (`ToeicDb_test_v1_TruocBo5Bang_20261204.bak` và `G:\ToeicDb_Test_v1.bak` ngày 20/11) để chỉ còn một database 38 bảng. Cùng ngày xóa 35 bảng ToeicMind rỗng bị tạo nhầm trong `master` ngày 09/11/2026 (chạy `01_schema.sql` khi đang chọn `master`). Hai database tạm dùng để kiểm thử đã xóa. `TOEIC_DatabaseDesign_v1.3.md` và `TOEIC_UseCase_Spec_v1.3.md` là bản đặc tả gốc nên chưa sửa theo CHG-011.

## Các file được sửa

CHG-003/CHG-005 cũng đã hợp nhất đầy đủ vào `01_schema.sql`: bảng `UserVocabProgress` ở A7.2, cột `StudyDay.VocabReviewCount` ở baseline và phần ALTER có guard, hai FK ở phần B, các index ở C2/C3. Đã bổ sung 10 index còn thiếu so với script hiệu năng: khác cột INCLUDE, bộ lọc hoặc thứ tự khóa nên không được coi là tương đương chỉ vì trùng cột đầu. Riêng index theo `QuestionGroupTag.GroupId` đã được PK clustered `(GroupId, SpecialTagId)` bao phủ đủ, không tạo thêm bản trùng. Index cũ giữ nguyên; chỉ tạo index còn thiếu theo tên, không DROP hoặc rebuild index dữ liệu hiện có.

| File gốc | Nội dung bổ sung/thay đổi |
|---|---|
| `00_create_database.sql` | Giữ nguyên. Database đã có thì không chạy file này. |
| `01_schema.sql` | Giữ toàn bộ baseline; CREATE bảng/FK/index có kiểm tra tồn tại. Thêm phần ALTER tại chỗ cho auth Google/OTP, bộ đề/mã đề, OptionExplanations, ContextMeaningVi và transcript/bản dịch theo cấu trúc mới. Giữ cột legacy và dữ liệu cũ; media metadata legacy cho NULL để API v1.3 không phải ghi dữ liệu giả. |
| `01_schema.sql`, phần D (CHG-006) | Thêm `Users.VipExpiresAt`, bốn cột quyền `ExamSet.*Access`, `Exam.AccessLevel`, `VipPlan`, `PaymentOrder` và index. Ba gói VIP mặc định giữ trong cùng file theo yêu cầu gộp vào một file, chỉ thêm khi bảng trống; không ghi đè giá/thời hạn/quyền VIP hoặc đơn thanh toán đã có. Toàn bộ nằm trong transaction của schema. |
| `02_views_procs_triggers.sql` | Giữ các view/trigger gốc; bổ sung tổng hợp bộ đề, kiểm tra lịch sử và kiểm tra/xuất bản theo nghiệp vụ mới bằng CREATE OR ALTER. Chuẩn hóa trigger chặn DELETE theo mã lỗi 50010 của script gốc. |
| `03_seed.sql` | Giữ nguyên các giá trị seed (7 Part, 4 Level, 119 loại, 15 chủ điểm, 202 dòng điểm, 9 hướng dẫn). Chỉ bổ sung SET option cho filtered index và ghi quy tắc loại từ đã duyệt; các khối vẫn chỉ seed khi bảng trống, không ghi đè nội dung Admin sửa. |

`01` có transaction và preflight: nếu đề cũ có dữ liệu nhưng thiếu ExamSetId/ExamCode, dừng với 51003 để cung cấp mapping; không tự gán bộ, không sinh lại ID hoặc xóa đề cũ. Index tên đề toàn cục được thay bằng unique trong bộ theo quyết định đã chốt. Giữ filtered index GroupOrder đang có trong script gốc; không áp thêm quy tắc unfiltered từ bộ schema rút gọn trước đây.

Không có DROP DATABASE hoặc TRUNCATE trong `01`–`03`; không xóa cột legacy. DROP TABLE/COLUMN chỉ có ở phần H (CHG-011) cho 5 bảng không dùng và 2 cột trỏ sang chúng, có kiểm tra rỗng trước. Các thao tác DROP INDEX/CHECK khác chỉ thay ràng buộc cũ cần sửa, không xóa hàng dữ liệu.

## Database đã có

Không dựng lại ToeicDb. Khi áp dụng phiên bản đã chỉnh, dùng tài khoản triển khai, chạy theo thứ tự **01 → 02 → 03**, dừng ngay khi có lỗi:

```powershell
sqlcmd -S localhost -E -C -d ToeicDb -f 65001 -b -i ..\DATABASE\01_schema.sql
sqlcmd -S localhost -E -C -d ToeicDb -f 65001 -b -i ..\DATABASE\02_views_procs_triggers.sql
sqlcmd -S localhost -E -C -d ToeicDb -f 65001 -b -i ..\DATABASE\03_seed.sql
```

Mỗi lệnh phải thành công trước khi chạy lệnh tiếp theo. Không chạy `00`. API không tự gọi EnsureCreated/Migrate hoặc DDL lúc khởi động.

Với bố cục workspace hiện tại, thay `..\DATABASE\` bằng `.\Docs\DATABASE\` trong các lệnh trên. Các script ghi `USE ToeicDb`; nếu triển khai database tên khác phải điều chỉnh đúng dòng `USE`, vì `-d` không ngăn script chuyển database. Phải áp dụng `01_schema.sql` trước backend CHG-006, kể cả database đã từng chạy migration VIP rời.

Kiểm chứng việc gộp CHG-006: **63 kiểm tra đạt** trên SQL Server `localhost\SQLEXPRESS`, dùng ba database tạm cho tạo mới, nâng cấp schema cũ và database đã chạy migration VIP cũ. Cột, CHECK, FK, unique/index và toàn bộ giá trị gói mặc định khớp migration cũ; chạy lại giữ mọi giá trị của user/bộ đề/đề/gói/đơn đã chỉnh. Bộ `01 → 02 → 03` chạy lại thành công. Ba database tạm đã xóa; chưa triển khai phần gộp này vào database ứng dụng. Script kiểm chứng và bản sao trước thay đổi nằm trong `artifacts/chg006-sql-merge/`.

Kiểm chứng việc gộp CHG-003/CHG-005: **67 kiểm tra đạt** trên SQL Server `localhost\SQLEXPRESS`, dùng ba database tạm cho schema đã chạy hai script cũ, schema thiếu bảng/cột CHG-005 và tạo mới. Định nghĩa cột/DEFAULT/CHECK/FK và metadata index khớp kết quả hai script cũ; chạy lặp `01 → 02 → 03` giữ dữ liệu ôn từ, bộ đếm ngày học và gói VIP, không tạo trùng index. Đã xóa hai file SQL rời và cập nhật thông báo `VOCAB_SCHEMA_MISSING`. Bản sao phục hồi và script kiểm chứng ở `artifacts/chg003-chg005-sql-merge/`; ba database tạm đã xóa, chưa cập nhật database ứng dụng.

## Backend và kiểm thử

Đã xóa 6 file SQL tách riêng trước đây trong `ToeicMind/sql` (001–006), gồm cả baseline auth. Bộ bốn file hiện được cung cấp tại `Docs/DATABASE`; CHG-003, CHG-005 và CHG-006 đều nằm trong `01_schema.sql`, không duy trì migration/index rời thứ hai.

Kiểm tra lịch sử ngày 30/10/2026: parser T-SQL Microsoft xác nhận 4 file không lỗi cú pháp; không có DDL xóa bảng/database trong 01–03 và các literal seed không thay đổi. Việc gộp CHG-006 ngày 13/11/2026 được kiểm chứng riêng ở mục trên; chưa áp dụng phần gộp này vào database ứng dụng.

Khi sao lưu/chia sẻ/commit dự án, giữ đủ bộ bốn file `DATABASE` đang dùng và ghi rõ vị trí triển khai. Bố cục cũ đặt `../DATABASE` ngoài backend; workspace hiện tại cung cấp bộ này trong `Docs/DATABASE`.
