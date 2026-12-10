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

**Cập nhật 05/12/2026 — CHG-012 (gộp 3 bảng quan hệ 1–1, 38 → 35 bảng):** người dùng chốt gộp các bảng có khóa chính trùng khóa của một bảng khác vào bảng đó. Quan hệ 1–1 thì một bảng là đủ; các bảng liên kết nhiều–nhiều thật (`QuestionGroupTag`, `PlacementTestGroup`, `VocabularyContext`, các bảng tiến độ `User*`) giữ nguyên.

| Bảng bỏ | Dữ liệu chuyển sang | Ràng buộc mới |
|---|---|---|
| `PlacementAttempt` (AttemptId → PlacementTestId) | `Attempt.PlacementTestId INT NULL` | `FK_Attempt_PlacementTest`, `CK_Attempt_PlacementTest` (lượt `PLACEMENT` bắt buộc có bài, lượt khác không có), `IX_Attempt_PlacementTest` (lọc khác NULL) |
| `LearnerProfile` (UserId → mục tiêu) | `Users.TargetScore`, `ExamDate`, `DailyMinutes`, `ProfileUpdatedAt` (NULL = chưa đặt mục tiêu; lấy từ `LearnerProfile.UpdatedAt`) | `CK_Users_TargetScore` (10–990, bội số 5), `CK_Users_DailyMinutes` (5–600), `CK_Users_Profile` (chưa đặt mục tiêu thì 3 cột kia phải trống) |
| `GrammarTopic` (CategoryId → thứ tự, Summary) | `QuestionCategory.GrammarSortOrder TINYINT NULL` (khác NULL = chủ điểm ngữ pháp); `GrammarArticle.CategoryId` thay `GrammarTopicId` | `CK_QuestionCategory_Grammar` (chỉ Part 5, > 0), `FK_GrammarArticle_Category`, `UX_GrammarArticle_Category` (một bài chưa xóa mỗi chủ điểm, thay `UX_GrammarArticle_Topic`) |

- `01_schema.sql`: phần A có các cột mới trong CREATE TABLE và ALTER có guard cho database đã có; bỏ CREATE của 3 bảng, `FK_GrammarTopic_Category`, `FK_GrammarArticle_Topic`, `UX_GrammarArticle_Topic`. **Phần I** (một batch): kiểm tra transaction còn mở, chuyển dữ liệu bằng SQL động, kiểm tra trước khi bỏ (`GrammarTopic.Summary` có nội dung, lượt `PLACEMENT` không rõ bài, bài ngữ pháp không rõ chủ điểm → dừng với **51005**, rollback toàn bộ), bỏ FK/index/cột cũ, đặt `GrammarArticle.CategoryId` NOT NULL, bỏ 3 bảng, rồi thêm ràng buộc mới. `LearnerProfile.CreatedAt` không chuyển (không chức năng nào dùng); `GrammarTopic.Summary` trống ở cả 15 dòng nên bỏ.
- `03_seed.sql`: khối 6 đánh số `GrammarSortOrder` cho 15 loại ngữ pháp Part 5 thay cho INSERT `GrammarTopic`; chỉ chạy khi chưa loại nào có số.
- `02_views_procs_triggers.sql`: không đổi (không view/proc/trigger nào dùng 3 bảng).
- Backend: bỏ model/DbSet `GrammarTopic`, `LearnerProfile`, `PlacementAttempt`; thêm thuộc tính mới vào `Users`, `QuestionCategory`, `Attempt`, `GrammarArticle`. Mục tiêu đọc/ghi trên `Users` (`LearnerProfileRepository`), tên bài kiểm tra lấy theo `Attempt.PlacementTestId`, chủ điểm ngữ pháp lấy từ `QuestionCategory`. **API đổi**: mã chủ điểm ngữ pháp là `categoryId` (`GET /api/grammar/topics/{categoryId}/article`; Admin gửi/lọc `categoryId` thay `grammarTopicId`); bỏ trường `grammarTopicId`, `summary` khỏi phản hồi chủ điểm. FE người học và Admin đã sửa theo. Phải chạy `01` mới trước backend mới: backend mới gặp database cũ sẽ lỗi cột ngay ở bảng `Users`.

Kiểm chứng 05/12/2026 trên `localhost\SQLEXPRESS`:

| Kiểm tra | Kết quả |
|---|---|
| Tạo mới: database trống → `01 → 02 → 03`, chạy lại lần 2 | Đạt. 35 bảng, 11 trigger, đủ 9 ràng buộc/index mới, seed 15 chủ điểm |
| Nâng cấp bản sao có 1 dòng thử `GrammarTopic.Summary` | Dừng với 51005, vẫn 38 bảng, không có cột mới, không còn transaction mở |
| Nâng cấp bản sao (phục hồi từ backup) → `01 → 02 → 03`, chạy lại lần 2 | Đạt. 35 bảng; số dòng và checksum 35 bảng (các cột cũ) giống hệt bản gốc; chuyển đúng 1/1 lượt đầu vào, 2/2 mục tiêu, 15/15 chủ điểm, 7/7 bài ngữ pháp |
| Ràng buộc mới trên bản sao | 6/6 chặn đúng (lượt PLACEMENT thiếu bài, lượt thường có bài, mục tiêu khi chưa đặt, chủ điểm ngoài Part 5, FK bài → phân loại, xóa bài đầu vào đã có lượt) |
| `dotnet build`; FE người học `lint/test/build` (96 test); Admin `lint/test/build` (67 test) | Đạt, backend 0 warning / 0 error |
| Chạy backend trên bản sao: mục tiêu (chưa đặt, lưu, lưu rỗng, sai bội số 5), lộ trình, 15 chủ điểm + bài theo `categoryId`, làm/nộp bài đầu vào, lịch sử, Admin sửa/lọc/chặn trùng bài ngữ pháp, đếm lượt bài đầu vào | 29/29 đạt, log không có lỗi SQL |
| **Áp dụng vào database ứng dụng `ToeicDb_test_v1`** | Đạt. 35 bảng, 11 trigger, 64 FK; số dòng và checksum 35 bảng giống hệt backup trước khi áp dụng; dữ liệu 3 bảng cũ chuyển đủ |

Backup trước khi áp dụng: `C:\Program Files\Microsoft SQL Server\MSSQL17.SQLEXPRESS\MSSQL\Backup\ToeicDb_test_v1_truoc_CHG-012_2026-12-05.bak`. Ba database tạm dùng để kiểm thử đã xóa. Như CHG-011, `TOEIC_DatabaseDesign_v1.3.md` và `TOEIC_UseCase_Spec_v1.3.md` là bản đặc tả gốc nên chưa sửa theo CHG-012.

**Cập nhật 05/12/2026 — CHG-013 (bỏ 12 cột không dùng, vẫn 35 bảng, 344 → 332 cột):** người dùng yêu cầu bỏ các cột đang trống, chưa dùng đến cho gọn. Đã rà từng cột: backend, FE người học và Admin không đọc/ghi; trên `ToeicDb_test_v1` cột trống (NULL) hoặc chỉ có giá trị mặc định; không view, proc, trigger hay thống kê nào dùng.

| Cột bỏ | Dữ liệu trước khi bỏ | Ràng buộc bỏ theo | Ghi chú |
|---|---|---|---|
| `PartSetting.AudioPlayLimit` | Part 1–4 = 1, Part 5–7 NULL (chỉ là seed) | `CK_PartSetting_AudioLimit` | Chưa chức năng nào giới hạn số lần nghe |
| `Exam.IsPublic` | 0 ở mọi đề | `DF_Exam_IsPublic` | Đề hiện cho người học theo `Status = PUBLISHED` và quyền FREE/VIP |
| `Media.MimeType`, `Media.FileSizeBytes` | NULL | `CK_Media_Size` | Cột legacy; API chỉ lưu `StorageKey`, loại tệp kiểm tra lúc tải lên |
| `Question.QuestionTextVi`, `QuestionOption.OptionNoteVi` | NULL | — | Lời giải nằm ở `Explanation`/`OptionExplanations` |
| `GrammarArticle.SortOrder` | 1 ở mọi bài | `DF_GrammarArticle_SortOrder` | Mỗi chủ điểm một bài; thứ tự theo `QuestionCategory.GrammarSortOrder` |
| `ListeningItem.ExternalKey`, `ListeningClip.ExternalId` | NULL | `UX_ListeningItem_ExternalKey`, `UX_ListeningClip_ExternalId` | Khóa nguồn nhập ngoài, chưa có chức năng nhập |
| `ListeningItem.SourceKind` (cột tính) | — | — | `DictationService` tự suy ra `EXAM`/`STANDALONE` từ `GroupId` |
| `AttemptAnswer.DisplayedAt` | NULL | — | Chưa từng ghi; UC-41 (đề xuất) cần thì thêm lại cột cùng API ghi |
| `UserVocabulary.SourceClipId` | NULL | `FK_UserVocabulary_SrcClip`, `CK_UserVocabulary_OneSource` | Chỉ dùng `SourceQuestionId` |

- `01_schema.sql`: bỏ 12 cột khỏi CREATE TABLE, bỏ các lệnh tạo FK/UX trên và lệnh `ALTER COLUMN` cũ của `Media.MimeType/FileSizeBytes`; phần H không thêm lại `CK_UserVocabulary_OneSource`. **Phần J** (một batch): kiểm tra transaction còn mở; kiểm tra dữ liệu (cột còn giá trị khác NULL, `IsPublic <> 0` hoặc `SortOrder <> 1` thì dừng với lỗi **51006**, rollback toàn bộ, không bỏ gì; `AudioPlayLimit` là cấu hình seed nên không kiểm tra); rồi với mỗi cột còn có, tự tìm và bỏ khóa ngoại, CHECK, DEFAULT, index, thống kê do người tạo có dùng cột, sau đó bỏ cột. Database tạo mới không có các cột này nên phần J không làm gì.
- `01_schema.sql`, phần cập nhật tại chỗ: thêm `CK_UserVocabProgress_Checks` (0–2) cho database đã thêm cột `PendingChecks` bằng lệnh ADD ở CHG-009 (trước đây database ứng dụng thiếu CHECK này, database tạo mới thì có).
- `03_seed.sql`: INSERT `PartSetting` bỏ cột `AudioPlayLimit`.
- `02_views_procs_triggers.sql`: không đổi.
- Backend: bỏ thuộc tính tương ứng trong `PartSetting`, `Exam`, `AttemptAnswer`, `UserVocabulary`, `ListeningItem`, `GrammarArticle`; `ExamRepository.Headers` bỏ `IsPublic`. API không đổi (các cột này chưa từng có trong DTO). Phải chạy `01` mới trước khi chạy backend mới; backend cũ sẽ lỗi cột trên database đã nâng cấp.

Kiểm chứng 05/12/2026 trên `localhost\SQLEXPRESS`:

| Kiểm tra | Kết quả |
|---|---|
| Tạo mới: database trống → `01 → 02 → 03`, chạy lại lần 2 | Đạt. 35 bảng, 332 cột, 11 trigger |
| Nâng cấp bản sao có dữ liệu thử (`Exam.IsPublic = 1`, `GrammarArticle.SortOrder = 2`) | Dừng với 51006, báo đúng 2 cột; vẫn 344 cột, FK cũ còn, không còn transaction mở |
| Nâng cấp bản sao (phục hồi từ backup) → `01 → 02 → 03`, chạy lại lần 2 | Đạt. Cấu trúc giống hệt database tạo mới (cột, kiểu, NULL, ràng buộc, index; riêng index cũ `IX_QuestionGroupTag_GroupId` được giữ như ghi chú ở C2); số dòng và checksum 35 bảng giống hệt bản gốc; IDENTITY 26/26 bảng giữ nguyên |
| `dotnet build`; FE người học và Admin `lint/test/build` | Đạt, backend 0 warning / 0 error |
| Chạy backend trên bản sao: danh sách/chi tiết đề, nội dung Part 1 và 5, làm/lưu đáp án/nộp/xem kết quả, dashboard, nghe chép (đọc, lưu tiến độ), lưu từ kèm câu nguồn, gửi `sourceClipId` bị từ chối 400, Admin xem đề/nhóm/ô media/kiểm tra xuất bản, tạo bộ clip sưu tầm và clip, tạo/sửa/xóa mềm bài ngữ pháp, phần hướng dẫn | 37/37 đạt, không response nào còn trường đã bỏ |
| **Áp dụng vào database ứng dụng `ToeicDb_test_v1`** | Đạt. 35 bảng, 332 cột, 63 FK, 93 CHECK, 16 UNIQUE + 23 unique index (22 có điều kiện), 11 trigger; số dòng và checksum 35 bảng giống hệt backup trước khi áp dụng |

Backup trước khi áp dụng: `C:\Program Files\Microsoft SQL Server\MSSQL17.SQLEXPRESS\MSSQL\Backup\ToeicDb_test_v1_truoc_CHG-013_2026-12-05.bak`. Các database tạm dùng để kiểm thử đã xóa. Như CHG-011/012, `TOEIC_DatabaseDesign_v1.3.md` và `TOEIC_UseCase_Spec_v1.3.md` là bản đặc tả gốc nên chưa sửa theo CHG-013.

**Cập nhật 10/12/2026 — CHG-015 (liên kết bản gốc/bản sao của nhóm câu, 35 bảng, 332 → 333 cột):** người dùng chốt: lấy nhóm từ ngân hàng sang đề mới thì giữ bản sao và nhớ nhóm gốc; ngân hàng và tiến độ chỉ dùng bản gốc; sửa một bên thì các bên kia cập nhật theo. Các thay đổi trong database:

- Thêm cột `QuestionGroup.OriginGroupId INT NULL` (NULL = nhóm gốc).
- `CK_QuestionGroup_Origin`: không trỏ về chính nó.
- `FK_QuestionGroup_Origin (OriginGroupId, PartNo) → QuestionGroup (GroupId, PartNo)`: nhóm gốc phải cùng Part.
- `IX_QuestionGroup_Origin`, có điều kiện `OriginGroupId IS NOT NULL`.

Nghiệp vụ và API: [CONTENT_FAMILY_2026-12-10.md](CONTENT_FAMILY_2026-12-10.md).

- `01_schema.sql`: CREATE TABLE `QuestionGroup` có cột và CHECK mới; phần cập nhật tại chỗ thêm cột/CHECK/FK/index khi còn thiếu (chạy lại không lỗi). Database nâng cấp có cột này ở cuối bảng.
- `02_views_procs_triggers.sql`, `03_seed.sql`: không đổi.
- Backend đọc cột này ngay (ngân hàng, tiến độ, lưu đề), nên **phải chạy `01` mới trước khi chạy backend mới**.

Kiểm chứng 10/12/2026 trên `localhost\SQLEXPRESS`:

| Kiểm tra | Kết quả |
|---|---|
| Tạo mới: database trống → `01 → 02 → 03` | Đạt. 35 bảng, 333 cột, 64 FK, 94 CHECK, 11 trigger |
| Nâng cấp: database dựng bằng `01` cũ (bản commit gần nhất, 332 cột) → `01 → 02 → 03` mới, chạy 2 lần | Đạt. 35 bảng, 333 cột, 64 FK, 94 CHECK, 11 trigger, giống bản tạo mới; FK được tin cậy (`is_not_trusted = 0`) |
| Backend chạy trên database tạo mới (33 kiểm tra tích hợp của CHG-015) | Đạt 33/33 |
| **Áp dụng vào `ToeicDb_test_v1`** | **Chưa làm**, chờ người dùng đồng ý |

Database thử dùng cho bước nâng cấp đã xóa. Như CHG-011/012/013, `TOEIC_DatabaseDesign_v1.3.md` là bản đặc tả gốc nên chưa sửa theo CHG-015; quyết định nghiệp vụ ghi ở DEC-038 của `TOEIC_UseCase_Spec_v1.3.md`.

## Các file được sửa

CHG-003/CHG-005 cũng đã hợp nhất đầy đủ vào `01_schema.sql`: bảng `UserVocabProgress` ở A7.2, cột `StudyDay.VocabReviewCount` ở baseline và phần ALTER có guard, hai FK ở phần B, các index ở C2/C3. Đã bổ sung 10 index còn thiếu so với script hiệu năng: khác cột INCLUDE, bộ lọc hoặc thứ tự khóa nên không được coi là tương đương chỉ vì trùng cột đầu. Riêng index theo `QuestionGroupTag.GroupId` đã được PK clustered `(GroupId, SpecialTagId)` bao phủ đủ, không tạo thêm bản trùng. Index cũ giữ nguyên; chỉ tạo index còn thiếu theo tên, không DROP hoặc rebuild index dữ liệu hiện có.

| File gốc | Nội dung bổ sung/thay đổi |
|---|---|
| `00_create_database.sql` | Giữ nguyên. Database đã có thì không chạy file này. |
| `01_schema.sql` | Giữ toàn bộ baseline; CREATE bảng/FK/index có kiểm tra tồn tại. Thêm phần ALTER tại chỗ cho auth Google/OTP, bộ đề/mã đề, OptionExplanations, ContextMeaningVi và transcript/bản dịch theo cấu trúc mới. Giữ cột legacy và dữ liệu cũ; media metadata legacy cho NULL để API v1.3 không phải ghi dữ liệu giả. |
| `01_schema.sql`, phần D (CHG-006) | Thêm `Users.VipExpiresAt`, bốn cột quyền `ExamSet.*Access`, `Exam.AccessLevel`, `VipPlan`, `PaymentOrder` và index. Ba gói VIP mặc định giữ trong cùng file theo yêu cầu gộp vào một file, chỉ thêm khi bảng trống; không ghi đè giá/thời hạn/quyền VIP hoặc đơn thanh toán đã có. Toàn bộ nằm trong transaction của schema. |
| `02_views_procs_triggers.sql` | Giữ các view/trigger gốc; bổ sung tổng hợp bộ đề, kiểm tra lịch sử và kiểm tra/xuất bản theo nghiệp vụ mới bằng CREATE OR ALTER. Chuẩn hóa trigger chặn DELETE theo mã lỗi 50010 của script gốc. |
| `03_seed.sql` | Giữ nguyên các giá trị seed (7 Part, 4 Level, 119 loại, 15 chủ điểm — từ CHG-012 là `QuestionCategory.GrammarSortOrder`, 202 dòng điểm, 9 hướng dẫn). Chỉ bổ sung SET option cho filtered index và ghi quy tắc loại từ đã duyệt; các khối vẫn chỉ seed khi bảng trống, không ghi đè nội dung Admin sửa. |

`01` có transaction và preflight: nếu đề cũ có dữ liệu nhưng thiếu ExamSetId/ExamCode, dừng với 51003 để cung cấp mapping; không tự gán bộ, không sinh lại ID hoặc xóa đề cũ. Index tên đề toàn cục được thay bằng unique trong bộ theo quyết định đã chốt. Giữ filtered index GroupOrder đang có trong script gốc; không áp thêm quy tắc unfiltered từ bộ schema rút gọn trước đây.

Không có DROP DATABASE hoặc TRUNCATE trong `01`–`03`; không xóa cột legacy. DROP TABLE/COLUMN chỉ có ở phần H (CHG-011) cho 5 bảng không dùng và 2 cột trỏ sang chúng, có kiểm tra rỗng trước; và ở phần I (CHG-012) cho 3 bảng quan hệ 1–1 cùng cột `GrammarArticle.GrammarTopicId`, sau khi đã chuyển và kiểm tra dữ liệu. Các thao tác DROP INDEX/CHECK khác chỉ thay ràng buộc cũ cần sửa, không xóa hàng dữ liệu.

## Database đã có

Không dựng lại ToeicDb. Khi áp dụng phiên bản đã chỉnh, dùng tài khoản triển khai, chạy theo thứ tự **01 → 02 → 03**, dừng ngay khi có lỗi:

```powershell
sqlcmd -S localhost -E -C -d ToeicDb -f 65001 -b -i ..\DATABASE\01_schema.sql
sqlcmd -S localhost -E -C -d ToeicDb -f 65001 -b -i ..\DATABASE\02_views_procs_triggers.sql
sqlcmd -S localhost -E -C -d ToeicDb -f 65001 -b -i ..\DATABASE\03_seed.sql
```

Mỗi lệnh phải thành công trước khi chạy lệnh tiếp theo. Không chạy `00`. API không tự gọi EnsureCreated/Migrate hoặc DDL lúc khởi động.

Với bố cục workspace hiện tại, thay `..\DATABASE\` bằng `.\Docs\DATABASE\` trong các lệnh trên. Các script ghi `USE ToeicDb`; nếu triển khai database tên khác phải điều chỉnh đúng dòng `USE`, vì `-d` không ngăn script chuyển database. Phải áp dụng `01_schema.sql` trước backend CHG-006, kể cả database đã từng chạy migration VIP rời.

Kiểm chứng việc gộp CHG-006: **63 kiểm tra đạt** trên SQL Server `localhost\SQLEXPRESS`, dùng ba database tạm cho tạo mới, nâng cấp schema cũ và database đã chạy migration VIP cũ. Cột, CHECK, FK, unique/index và toàn bộ giá trị gói mặc định khớp migration cũ; chạy lại giữ mọi giá trị của user/bộ đề/đề/gói/đơn đã chỉnh. Bộ `01 → 02 → 03` chạy lại thành công. Ba database tạm đã xóa; chưa triển khai phần gộp này vào database ứng dụng. Script kiểm chứng và bản sao trước thay đổi từng nằm trong `artifacts/chg006-sql-merge/` (đã xóa ngày 04/12/2026 khi dọn dự án, không còn bản khác).

Kiểm chứng việc gộp CHG-003/CHG-005: **67 kiểm tra đạt** trên SQL Server `localhost\SQLEXPRESS`, dùng ba database tạm cho schema đã chạy hai script cũ, schema thiếu bảng/cột CHG-005 và tạo mới. Định nghĩa cột/DEFAULT/CHECK/FK và metadata index khớp kết quả hai script cũ; chạy lặp `01 → 02 → 03` giữ dữ liệu ôn từ, bộ đếm ngày học và gói VIP, không tạo trùng index. Đã xóa hai file SQL rời và cập nhật thông báo `VOCAB_SCHEMA_MISSING`. Bản sao phục hồi và script kiểm chứng từng ở `artifacts/chg003-chg005-sql-merge/` (đã xóa ngày 04/12/2026 khi dọn dự án, không còn bản khác); ba database tạm đã xóa, chưa cập nhật database ứng dụng.

## Backend và kiểm thử

Đã xóa 6 file SQL tách riêng trước đây trong `ToeicMind/sql` (001–006), gồm cả baseline auth. Bộ bốn file hiện được cung cấp tại `Docs/DATABASE`; CHG-003, CHG-005 và CHG-006 đều nằm trong `01_schema.sql`, không duy trì migration/index rời thứ hai.

Kiểm tra lịch sử ngày 30/10/2026: parser T-SQL Microsoft xác nhận 4 file không lỗi cú pháp; không có DDL xóa bảng/database trong 01–03 và các literal seed không thay đổi. Việc gộp CHG-006 ngày 13/11/2026 được kiểm chứng riêng ở mục trên; chưa áp dụng phần gộp này vào database ứng dụng.

Khi sao lưu/chia sẻ/commit dự án, giữ đủ bộ bốn file `DATABASE` đang dùng và ghi rõ vị trí triển khai. Bố cục cũ đặt `../DATABASE` ngoài backend; workspace hiện tại cung cấp bộ này trong `Docs/DATABASE`.
