# Liên kết câu hỏi giữa các đề và mở khóa sửa đề — CHG-015, 10/12/2026

## 1. Yêu cầu đã chốt

Người dùng chốt bốn điểm ("oke chốt các phương án 1-4, hoàn thiện chúng"):

1. Lấy câu từ ngân hàng sang đề mới thì giữ một **bản sao** trong đề mới. Thêm một cột để nhớ bản sao lấy từ nhóm nào. Ngân hàng, luyện theo Part, luyện nghe/đọc và nghe chép chỉ dùng **câu gốc**; chỉ có đề thi là dùng bản sao.
2. Đề gốc bị gỡ xuất bản hoặc bị xóa thì một bản sao lên thay, làm câu gốc trong ngân hàng.
3. Tiến độ học của người học tính theo câu gốc. Làm câu ở bản sao thì tiến độ ghi vào câu gốc.
4. Bản gốc và các bản sao **liên kết** với nhau: sửa bên nào thì các bên còn lại cũng được sửa theo.
5. Bỏ khóa Q05: đề đã có lượt làm, đề đang xuất bản vẫn sửa được.
   - Đề đang xuất bản chỉ lưu được nếu vẫn đủ điều kiện xuất bản.
   - Có lượt đang làm dở thì chỉ cảnh báo, không chặn.

## 2. Database: thêm 1 cột (35 bảng, 332 → 333 cột)

Thêm cột `QuestionGroup.OriginGroupId INT NULL`:

| Giá trị | Ý nghĩa |
|---|---|
| `NULL` | Nhóm gốc (hoặc nhóm không lấy từ đâu). |
| Có giá trị | Nhóm là bản sao; luôn trỏ thẳng về **nhóm gốc đầu tiên** của họ, không trỏ qua bản sao trung gian. |

Các ràng buộc đi kèm:

- `CK_QuestionGroup_Origin`: nhóm không trỏ về chính nó.
- `FK_QuestionGroup_Origin (OriginGroupId, PartNo) → QuestionGroup (GroupId, PartNo)`: nhóm gốc phải tồn tại và cùng Part.
- `IX_QuestionGroup_Origin` (có điều kiện `OriginGroupId IS NOT NULL`): tìm nhanh các bản sao của một nhóm gốc.

Script: `Docs/DATABASE/01_schema.sql`. Phần tạo mới đã có cột; phần nâng cấp tại chỗ chỉ thêm khi còn thiếu, nên chạy lại nhiều lần vẫn an toàn.

**Chưa áp dụng vào `ToeicDb_test_v1`.** Code mới đọc cột này, nên phải chạy `01_schema.sql` trước khi khởi động lại API, nếu không API sẽ lỗi khi đọc nhóm câu.

## 3. Họ nội dung và nhóm đại diện

Một **họ** gồm nhóm gốc và các bản sao của nó. Mỗi chỗ chỉ cần một nhóm mỗi họ (ngân hàng, luyện theo Part, nghe chép, kiểm tra đầu vào) sẽ lấy **nhóm đại diện** trong tập đang xét:

- Nhóm gốc, nếu nó còn trong tập (đề đang xuất bản, chưa xóa…).
- Nếu nhóm gốc không còn trong tập: bản sao có `GroupId` nhỏ nhất (chép sớm nhất) còn trong tập.

Nhóm đại diện được tính lại mỗi lần đọc, không lưu sẵn. Đề gốc xuất bản lại thì nhóm gốc tự làm đại diện trở lại. Code: `Repositories/Exams/ContentFamily.cs`.

| Chỗ dùng | Cách lấy |
|---|---|
| Ngân hàng câu hỏi của Admin | Đại diện trong phạm vi đang lọc. Lọc theo một đề thì thấy đủ nhóm của đề đó. Đang soạn đề X thì ẩn mọi họ đã có trong X. |
| Ô lọc nguồn ngân hàng | Mức đề: đếm mọi nhóm của đề. Mức bộ đề: đếm mỗi họ một lần trong bộ. Mức "tất cả": đếm mỗi họ một lần trên toàn ngân hàng. |
| Luyện theo Part, thẻ ngân hàng, tiến độ Part (học viên) | Chỉ đại diện của các đề đang xuất bản. |
| Nghe chép (không chọn đề) | Chỉ đại diện. Chọn một đề cụ thể thì lấy đủ bài của đề đó. |
| Kiểm tra đầu vào (Admin chọn câu) | Chỉ đại diện, trừ khi lọc theo một đề. |
| Đề thi | Dùng nhóm của chính đề, kể cả bản sao. |

## 4. Tiến độ học theo câu gốc

Mỗi câu được quy về **câu gốc cùng vị trí**. Vị trí của câu là số câu trừ số câu đầu của nhóm, nên một nhóm 3 câu ở đề A (câu 32–34) và bản sao ở đề B (câu 41–43) khớp từng câu với nhau.

- Làm câu ở bản sao thì tiến độ (`UserQuestionProgress`) được ghi vào câu gốc.
- Thẻ câu và tiến độ Part đọc theo câu gốc, nên bản sao đang thay nhóm gốc (khi đề gốc bị gỡ) vẫn thấy tiến độ cũ.
- Nhóm gốc bị **tách khỏi họ** (bấm "Tách liên kết" trên nhóm gốc): bản sao còn dùng được và chép sớm nhất lên làm nhóm gốc mới. Các bản sao khác trỏ sang nhóm gốc mới, và tiến độ của họ được chuyển sang câu cùng vị trí ở nhóm gốc mới.

## 5. Sửa một bên, các bên kia cập nhật theo

Khi lưu nội dung đề (`POST /api/admin/exams/import`, `PUT /api/admin/exams/{examId}/content`), mỗi nhóm vừa lưu được chép sang các nhóm cùng họ ở đề khác. Mọi việc nằm trong **cùng một giao dịch**: lỗi ở bất kỳ đâu thì không ghi dòng nào.

Nội dung được chép:

- Phân loại, độ khó.
- Đoạn văn, transcript, bản dịch. Số câu trong chữ được **đánh lại** theo vị trí ở đề đích, ví dụ "Questions 131-134" thành "Questions 135-138" và chỗ trống "____131____" thành "____135____".
- Thẻ đặc biệt.
- Câu hỏi: nội dung, độ khó, giải thích (cũng được đánh lại số câu).
- Phương án và đáp án đúng.
- Nghĩa từ vựng theo ngữ cảnh.
- Audio cắt (khớp theo thứ tự clip).

Chỉ nhóm nào thực sự đổi nội dung mới được ghi, và đề chứa nhóm đó được cập nhật `UpdatedAt`. Kết quả lưu trả thêm `linkedUpdates`: danh sách đề khác đã được cập nhật theo, kèm các câu bị đổi.

Lỗi mới khi lưu:

| Mã | Khi nào | Cách xử lý |
|---|---|---|
| `FAMILY_SIZE_MISMATCH` (trong `EXAM_CONTENT_INVALID`) | Đổi số câu của nhóm đang liên kết. | Bấm "Tách liên kết" rồi mới đổi số câu. |
| `FAMILY_DUPLICATE` (trong `EXAM_CONTENT_INVALID`) | Một đề dùng hai nhóm cùng một họ. | Bỏ bớt một nhóm. |
| `EXAM_PUBLISHED_INVALID` (409) | Thay đổi, kể cả thay đổi chép sang đề khác, làm một đề đang xuất bản phát sinh lỗi xuất bản mới. Danh sách lỗi ghi rõ đề nào. | Bổ sung phần còn thiếu, tách liên kết, hoặc đưa đề về Nháp. |
| `ORIGIN_GROUP_INVALID` (400) | Nhóm nguồn gửi lên không tồn tại hoặc khác Part. | Chọn lại nhóm trong ngân hàng. |

Lỗi xuất bản về media (`AUDIO_REQUIRED`, `IMAGE_REQUIRED`) không chặn khi lưu nội dung, vì media được tải lên sau bước lưu nội dung. Trang Admin báo ngay nếu đề đang xuất bản còn thiếu audio hoặc ảnh.

## 6. Media

| Thao tác | Ảnh hưởng tới nhóm liên kết |
|---|---|
| Tải audio, ảnh hoặc audio cắt lên một nhóm có liên kết | Tệp được chép trong R2 sang từng nhóm liên kết (audio cắt khớp theo thứ tự clip). Kết quả trả `linkedCopies` (số bản đã chép) và `linkedErrors` (lỗi từng nhóm, nếu có). Lỗi ở nhóm liên kết không hủy tệp chính. |
| Xóa một media | Xóa luôn media tương ứng (cùng loại và thứ tự, hoặc cùng clip) ở nhóm liên kết. Đề đang xuất bản không được thành thiếu điều kiện xuất bản. |
| Chép media từ nhóm ngân hàng vào nhóm mới | Chỉ ghi vào nhóm mới; không chép ngược. |

## 7. Bỏ khóa Q05: sửa đề đã xuất bản hoặc đã có lượt làm

- Bỏ mã lỗi `EXAM_MUST_BE_DRAFT` và `EXAM_CONTENT_LOCKED`. Mọi API sửa nội dung, media, mã đề, bộ đề đều không còn chặn vì đã xuất bản hay đã có lượt làm.
- **Đề đang xuất bản** sửa thẳng được, nhưng chỉ lưu khi không phát sinh lỗi xuất bản mới. Với các thao tác lẻ (sửa một nhóm, xóa một nhóm, xóa media), mọi lỗi xuất bản đều được kiểm tra trước và sau.
- **Đề đã có lượt làm**: khi lưu cả đề, hệ thống **không** khớp nhóm mới vào nhóm cũ theo vị trí. Nhóm bị thay là dòng mới, nhóm cũ được xóa mềm, nên bài làm cũ vẫn trỏ đúng câu đã làm. Đề chưa có lượt làm vẫn khớp theo vị trí như trước, giữ ID và media.
- API mới `GET /api/admin/exams/{id}/edit-info` trả `hasHistory`, `inProgressAttempts`, `submittedAttempts` và `linkedGroupCount`. Trang Admin dùng nó để hiện ghi chú, và hỏi lại trước khi lưu nếu có lượt đang làm dở.
- Điểm của bài đã nộp giữ nguyên. Trang xem lại của học viên nhận `answerChanged = true` khi đáp án đúng hiện tại khác với lúc chấm, và hiện "Đáp án đã được sửa sau khi bạn làm bài".

## 8. Thay đổi API

| API / DTO | Thay đổi |
|---|---|
| `SaveGroupRequestDto` | Thêm `originGroupId` (nhóm nguồn trong ngân hàng, để nối nhóm mới vào họ của nó) và `detachOrigin` (tách khỏi họ). Gửi cả hai thì ưu tiên tách. Không gửi gì thì giữ nguyên liên kết đang có. |
| `QuestionGroupDto` | Thêm `originGroupId`, `linkedGroups` (nhóm cùng họ ở đề khác: đề, trạng thái, câu đầu–cuối, `isOrigin`). |
| `ExamDto` (kết quả lưu nội dung) | Thêm `linkedUpdates` (chỉ có khi đề khác được cập nhật theo). |
| `GET /api/admin/exams/{id}/edit-info` | Mới: `ExamEditInfoDto`. |
| `MediaFileDto` (kết quả tải media) | Thêm `linkedCopies`, `linkedErrors`. |
| `QuestionBankSourceDto` | Thêm `originalGroupCount`, `originalQuestionCount`, `setGroupCount`, `setQuestionCount`. |
| `ReviewQuestionDto` | Thêm `answerChanged`. |
| Mã lỗi | Bỏ `EXAM_MUST_BE_DRAFT`, `EXAM_CONTENT_LOCKED`. Thêm `EXAM_PUBLISHED_INVALID` (409), `ORIGIN_GROUP_INVALID` (400) và hai mã vấn đề `FAMILY_SIZE_MISMATCH`, `FAMILY_DUPLICATE`. |

## 9. Giao diện

Trang biên soạn đề (Admin):

- Đề đang xuất bản không còn ở chế độ chỉ xem. Có ghi chú cho đề đang xuất bản, đề đã có bài nộp và đề có nhóm liên kết.
- Mỗi nhóm có thẻ xanh "Liên kết với … câu …" (rê chuột để xem đủ danh sách) và nút "Tách liên kết". Bấm nút thì thẻ đổi sang vàng "Sẽ tách liên kết khi lưu"; bấm "Giữ liên kết" để bỏ.
- Nhóm lấy từ ngân hàng tự liên kết với nhóm nguồn khi lưu.
- Trước khi lưu, nếu có lượt đang làm dở thì hỏi lại. Sau khi lưu, thông báo liệt kê các đề đã được cập nhật theo và lỗi chép media sang nhóm liên kết (nếu có).
- Ô lọc nguồn ngân hàng đếm không trùng bản sao.
- Trong danh sách đề, nút "Xem nội dung" của đề đã xuất bản đổi thành "Biên soạn".

Trang Đáp án chi tiết (học viên): hiện nhãn vàng "Đáp án đã được sửa sau khi bạn làm bài" bên cạnh nhãn Đúng/Sai.

## 10. Kiểm chứng

- Backend: `dotnet csharpier format .` không đổi file nào. Build đạt (build qua project kiểm thử, vì API đang chạy giữ file `ToeicMind.exe`).
- Chương trình kiểm thử tích hợp chạy trên database thử riêng `ToeicDb_Scratch_CHG015` (tạo từ `01 → 02 → 03`, không đụng `ToeicDb_test_v1`). Kết quả **33/33 đạt**. Các tình huống đã kiểm:
  - Tạo đề A, rồi tạo đề B chép đủ 200 câu từ A (Part 5 đảo thứ tự, Part 6 xoay vị trí). B lưu đúng nhóm gốc; số câu trong đoạn văn và chỗ trống được đánh lại; tạo B không làm đổi A.
  - Màn sửa A thấy liên kết sang B. Ngân hàng chỉ hiện 30 nhóm gốc của Part 5. Đang soạn B thì ẩn các họ đã có trong B. Lọc theo B thấy đủ 30 nhóm. Đếm nguồn đúng ở mức đề và mức bộ đề.
  - Sửa A thì B đổi theo: nội dung, đáp án đúng, giải thích đã đánh lại số, audio cắt, nghĩa từ vựng. Sửa B thì A đổi theo.
  - Ngân hàng học viên không lặp câu. Làm câu ở B thì tiến độ ghi vào câu gốc ở A. Gỡ xuất bản A thì bản sao ở B lên thay, tổng số câu không đổi và tiến độ vẫn thấy.
  - Sửa A (Nháp) làm B (đang xuất bản) thiếu bản dịch thì bị chặn, lỗi nêu rõ đề B. Đổi số câu nhóm có liên kết thì báo `FAMILY_SIZE_MISMATCH`.
  - Tách liên kết bản sao: sau khi tách, sửa A không đổi B. Tách nhóm gốc: bản sao lên làm gốc và tiến độ chuyển sang.
  - `edit-info` đúng. Đề có lượt làm thì nhóm thay là dòng mới, nhóm cũ xóa mềm. Đề chưa có lượt làm vẫn khớp theo vị trí.
  - Nghe chép không lặp bài giữa A và B; chọn đề B thì đủ bài của B.
- Admin: `npm run format`, lint (0 lỗi), 84/84 test, build đạt.
- Frontend học viên: format, lint, 100/100 test, build đạt.

## 11. Hạn chế và việc còn lại

- Chưa chạy `01_schema.sql` trên `ToeicDb_test_v1` (chờ người dùng đồng ý). Sau khi chạy phải khởi động lại API.
- Chưa thử chép media thật sang nhóm liên kết trên R2, và chưa mở trình duyệt để xem giao diện mới.
- Ở trang xem lại, nếu nội dung câu đã bị thay bằng nhóm mới (đề có lượt làm), bài cũ vẫn trỏ về câu cũ đã xóa mềm. Đây là chủ ý, để bài cũ vẫn đúng như lúc làm.
- Lỗi có từ trước, không do đợt này: khi lưu cả đề, chuyển một câu từ nhóm này sang nhóm kế bên (Part 7) có thể báo `EXAM_CONTENT_CONFLICT`. Nguyên nhân là nhóm nhận câu được lưu trước nhóm nhả câu, nên số câu bị trùng tạm thời.
