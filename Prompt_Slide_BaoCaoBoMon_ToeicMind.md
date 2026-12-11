# PROMPT — Dựng bộ slide giới thiệu đề tài ToeicMind để báo cáo bộ môn

> Dán toàn bộ nội dung bên dưới vào Claude Code, mở tại thư mục `G:\ToeicMind`.

---

## 1. Nhiệm vụ

Dựng **một file PowerPoint (.pptx) hoàn chỉnh, khoảng 10 slide**, để sinh viên giới thiệu ngắn gọn đề tài khóa luận
**"Xây dựng website học và luyện thi TOEIC" (sản phẩm ToeicMind)** trước giảng viên bộ môn, Khoa CNTT, Học viện
Nông nghiệp Việt Nam. Thời lượng nói khoảng **10 phút** (≈ 1 phút/slide).

Làm từ đầu đến cuối, không dừng lại hỏi trừ khi thiếu thông tin thật sự (khi đó đặt giả định hợp lý, ghi vào
ghi chú `Assumed (confirm before presenting):` và báo lại ở cuối).

## 2. Người xem và giọng văn

- Người xem: giảng viên bộ môn CNTT. Họ hiểu kỹ thuật nhưng chưa biết sản phẩm → cần thấy nhanh: vấn đề gì, làm
  được gì, kiến trúc ra sao, kết quả đến đâu, còn thiếu gì.
- Viết **tiếng Việt có dấu, đơn giản, câu ngắn, ít thuật ngữ**; không văn phong học thuật nặng.
- **Không dùng đại từ "em"**; dùng "đề tài", "hệ thống", "ToeicMind".
- Tiêu đề slide là **một câu khẳng định** (nêu ý chính), không phải nhãn chủ đề.
  Ví dụ: "Người tự ôn TOEIC thiếu một nơi vừa rẻ vừa có giải thích tiếng Việt" thay cho "Lý do chọn đề tài".
- Không nhắc view, stored procedure, function, trigger của CSDL. Không nêu tên tác giả nghiên cứu hay số liệu
  nghiên cứu nước ngoài (báo cáo đã bỏ các nội dung này).

## 3. Nguồn dữ liệu (chỉ dùng những gì có ở đây — KHÔNG bịa số liệu)

- Báo cáo chính thức: `BaoCao_KLTN_ToeicMind_HoangMinhDuc.docx` (và bản `.pdf`). **Chỉ đọc, không sửa.**
- Ảnh chụp giao diện và sơ đồ: nằm trong `word/media/` của file .docx (46 ảnh). Ghép ảnh với chú thích bằng cách
  đọc `word/document.xml` + `word/_rels/document.xml.rels` theo thứ tự xuất hiện. Các hình hữu ích:
  - Hình 3.1 Use case tổng quát · Hình 3.14 Kiến trúc tổng thể · Hình 3.15 Các lớp của máy chủ API
  - Hình 4.2 Trang chủ người học · 4.3 Lộ trình · 4.8 Luyện thi có đồng hồ · 4.9 Kết quả bài làm ·
    4.10 Xem lại đáp án và giải thích · 4.12 Ngân hàng câu hỏi Part 5 · 4.14 Thẻ lật từ vựng · 4.15 Nâng cấp VIP
  - Hình 4.16 Tổng quan quản trị · 4.17 Quản lý bộ đề · 4.18 Tải đề từ Excel · 4.23 Xử lý báo lỗi
- Mã nguồn để đối chiếu khi cần: `ToeicMind/` (API), `ToeicMindFE/` (người học), `ToeicMindAdmin/` (quản trị).

### Bảng số liệu đã kiểm tra (lấy đúng như sau)

| Nội dung | Giá trị |
|---|---|
| Sinh viên / Khóa / Ngành | Hoàng Minh Đức · K67 · Công nghệ phần mềm |
| Giảng viên hướng dẫn | ThS. Đỗ Thị Nhâm |
| Phạm vi | TOEIC Nghe – Đọc: 7 Part, 200 câu, 120 phút; chưa có Nói – Viết |
| Tác nhân | Khách, Người học, Quản trị viên |
| Công nghệ | API ASP.NET Core (.NET 10) + Entity Framework Core · 2 web React + Vite (người học, quản trị) · SQL Server |
| Dịch vụ ngoài | Đăng nhập Google · OTP qua email · lưu tệp Cloudflare R2 · thanh toán VNPay (sandbox) |
| Bảo mật phiên | JWT: mã truy cập 15 phút, mã làm mới 7 ngày, tự làm mới phiên |
| Kiến trúc API | Controller → Service → Repository → DbContext; tác vụ nền tự nộp bài hết giờ |
| CSDL | 35 bảng, 7 nhóm (người dùng 3 · danh mục 5 · đề thi 8 · làm bài 6 · từ vựng 5 · ngữ pháp/nghe/báo lỗi 5 · VIP 3) |
| API | 134 API, phân quyền Người học / Admin |
| Giao diện | Người học 8 mục (Trang chủ, Lộ trình, Nghe, Đọc, Đề thi, Từ vựng, VIP, Lịch sử) · Quản trị 12 mục |
| Luyện đề | 2 chế độ: Luyện thi (giờ tính trên máy chủ, tự nộp khi hết giờ) và Luyện tập (xem đáp án + giải thích tiếng Việt ngay) |
| Phân loại câu | Mỗi câu gắn Part, Level 1–4, chủ điểm; Part 5 chia 15 chủ điểm ngữ pháp |
| Ngân hàng câu hỏi | Mỗi lượt tối đa 20 câu theo thẻ chọn, câu chung đoạn văn/audio lấy cùng nhau |
| Từ vựng | Lịch ôn SM-2 cải biên tự cài đặt (VocabScheduler), 4 mức: Quên / Khó / Nhớ / Dễ |
| SM-2 cải biên | Quên → ôn sau 10 phút, hệ số dễ −0,20 · Khó → ×1,2, −0,15 · Nhớ → 1 → 3 ngày → × hệ số dễ · Dễ → 4 → 7 ngày → × hệ số dễ × 1,3, +0,15 · hệ số dễ ban đầu 2,5, giới hạn 1,3–3,0 · khoảng ôn 1–365 ngày · ≥ 21 ngày = đã thuộc |
| Cá nhân hóa | Kiểm tra đầu vào, đặt mục tiêu, gợi ý bài học theo Part/chủ điểm yếu và số phút học mỗi ngày |
| VIP | Từ 99.000 đ/tháng, thanh toán VNPay; kiểm tra chữ ký và số tiền, mỗi đơn chỉ cộng ngày một lần |
| Soạn đề | Nhập cả đề từ Excel (báo lỗi theo từng dòng) · ghép đề từ ngân hàng câu hỏi (câu liên kết với câu gốc) · kiểm tra đủ 200 câu, đáp án, giải thích, audio trước khi xuất bản · xử lý báo lỗi |
| Kiểm thử | 26/26 tình huống đạt; bài Full Test đúng 149/200 → 865 điểm (Nghe 465, Đọc 400), khớp bảng quy đổi |
| Dữ liệu hiện có | 2 đề mẫu, 400 câu hỏi; 6/15 chủ điểm ngữ pháp đã có bài học |
| Khảo sát | STUDY4, Prep (từ ~2,6 triệu đ), ZIM/Ms Hoa, tài liệu ETS, Santa (trả phí), Duolingo (tiếng Anh tổng quát), Anki (phải tự tạo thẻ) |
| Hạn chế | Chưa tự xóa tài khoản, xác minh email, chế độ dùng thử cho khách · từ vựng chưa chia chủ đề, Admin chưa có màn hình quản lý từ vựng · chưa kiểm thử tải nhiều người · VNPay mới ở sandbox · kho nội dung còn ít · gợi ý dựa trên thống kê, chưa dùng học máy |
| Hướng phát triển | Bổ sung kho đề và bài ngữ pháp, kiểm thử tự động, triển khai máy chủ thật (làm trước) · sổ tay câu sai, nhắc học qua email · AI giải thích lỗi sai · mô hình dự đoán điểm khi đủ dữ liệu · Nói – Viết, ứng dụng điện thoại |

Số nào không có trong bảng này hoặc trong báo cáo thì **không đưa lên slide**.

## 4. Dàn ý gợi ý (10 slide + 1 slide cảm ơn)

| # | Ý chính (tiêu đề dạng khẳng định) | Nội dung / hình thức gợi ý |
|---|---|---|
| 1 | Bìa | Tên đề tài, ToeicMind, SV, GVHD, Khoa CNTT – HVNNVN. Không ghi ngày. |
| 2 | Người tự ôn TOEIC gặp 5 khó khăn chính | Chi phí cao · tài liệu rời rạc, thiếu giải thích tiếng Việt · thiếu môi trường thi thật · không biết mình yếu ở đâu · học từ vựng không có lịch ôn. Thẻ có icon. |
| 3 | Sản phẩm hiện có mới giải quyết từng phần | Bảng so sánh gọn 4–5 sản phẩm (ưu / hạn chế) → khoảng trống ToeicMind lấp vào. |
| 4 | Mục tiêu: một website ôn TOEIC Nghe – Đọc đầy đủ, chi phí thấp | Mục tiêu tổng quát + phạm vi (7 Part, 3 tác nhân, web, VNPay sandbox). |
| 5 | Người học có đủ công cụ từ thi thử đến ôn từ vựng | 6 thẻ: Luyện thi / Luyện tập · Ngân hàng câu hỏi theo Level, chủ điểm · Từ vựng SM-2 · Ngữ pháp, nghe chép · Đầu vào + lộ trình · VIP 99k/tháng. |
| 6 | Quản trị viên đưa cả đề 200 câu lên nhanh và ít sai sót | Quy trình: Nhập Excel / ghép từ ngân hàng → kiểm tra lỗi → xuất bản → nhận báo lỗi, sửa. Dạng process. |
| 7 | Hệ thống tách API và hai trang web, dùng chung một CSDL 35 bảng | Sơ đồ kiến trúc (dựng lại bằng shape gốc, hoặc dùng Hình 3.14) + công nghệ + dịch vụ ngoài. |
| 8 | Từ vựng được lên lịch ôn theo SM-2 cải biên | Bảng 4 mức chấm → lần ôn tiếp theo → hệ số dễ. (Có thể thay bằng: tính giờ trên máy chủ + tự nộp + quy đổi điểm.) |
| 9 | Sản phẩm đã chạy hoàn chỉnh trên cả hai trang | 2–3 ảnh chụp (vd. 4.8 Luyện thi, 4.14 Thẻ lật, 4.17 Quản lý đề) + dải số liệu: 35 bảng · 134 API · 8 + 12 mục · 26/26 test đạt. |
| 10 | Còn hạn chế về nội dung và kiểm thử; bước tiếp theo là triển khai thật | Hai cột: Hạn chế · Hướng phát triển (đánh dấu việc làm trước). |
| 11 | Cảm ơn – mong nhận góp ý của thầy cô | Slide kết, tối giản. |

Được phép đổi thứ tự hoặc gộp nếu làm câu chuyện mạch lạc hơn, nhưng giữ **10–11 slide**.
Không dùng cùng một kiểu bố cục cho hai slide liền nhau; tối đa 2 slide dạng gạch đầu dòng thuần.

## 5. Dùng TẤT CẢ các skill thiết kế slide — mỗi skill một vai trò

Trước khi làm, **đọc SKILL.md của từng skill** dưới đây (đường dẫn `C:\Users\Admin\.claude\skills\<tên>\`), rồi
dùng chúng theo các bước:

| Bước | Skill | Dùng để làm gì |
|---|---|---|
| A. Cốt truyện | `slides-spec` | Đọc `references/storylines.md` (mục *Class assignment / homework report* và *Project / team update*) để chốt mạch kể; áp quy tắc viết: tiêu đề hành động, mỗi slide một ý, giới hạn độ dài chữ. |
| B. Nội dung & ghi chú | `building-powerpoint-decks` | Theo `reference/CONTENT.md`: tiêu đề khẳng định, mỗi slide có `notes.say` (2–5 câu nói, tiếng Việt), `notes.assumptions` cho mọi giả định, `"sources": ["BaoCao_KLTN_ToeicMind_HoangMinhDuc.docx"]`, số liệu đặt trong `facts`. |
| C. Thiết kế | `ui-ux-pro-max` | Chọn bảng màu + cặp font cho sản phẩm giáo dục/edtech, trang trọng vừa phải. **Font phải hiển thị đủ tiếng Việt và có sẵn trên máy bộ môn** → chỉ chọn trong Segoe UI, Arial, Calibri. Kiểm tra độ tương phản chữ/nền đạt WCAG AA. Đối chiếu với `scripts/directions.json` của `building-powerpoint-decks` (gợi ý: `clean-corporate`, `teaching-friendly` đổi font Verdana → Segoe UI, hoặc `data-dense`) rồi chốt một hướng. |
| D. Dựng bản chính | `building-powerpoint-decks` | Viết spec JSON (mẫu: `examples/spec/sample-deck.json`; xem trường bằng `build_deck.py --print-schema`) → `--plan --apply` → `--check --apply`. Dùng icon Lucide có sẵn, `image_text`/`image` cho ảnh chụp (có `alt`), `process` cho quy trình soạn đề, `table` cho SM-2, `kpi`/`metrics` cho số liệu. 16:9. |
| E. Dựng bản đối chứng | `slides-spec` | Dựng cùng nội dung bằng `build_deck.js` (theme có `"font"` là font đã chốt ở bước C) để so sánh. |
| F. Chọn bản | — | Render cả hai, đặt hai contact sheet cạnh nhau, chọn bản đẹp và rõ hơn làm **bản chính**; bản kia giữ làm **bản dự phòng**. Ghi lý do chọn. Không trộn slide của hai bản vào một file. |
| G. Kiểm tra theo quy tắc | `slides-pptxgenjs` | Áp các *Authoring Rules* làm checklist: font khai báo rõ, không dùng ký tự `•` thủ công, ảnh cắt (crop) không kéo giãn, không chữ tràn/chồng lấn. Dùng `scripts/create_montage.py` để ghép ảnh render thành contact sheet nếu cần. |
| H. Kiểm tra bảng | `slide-builder` | Áp bảng *Common Mistakes* và quy ước bảng của skill (hàng tiêu đề đậm màu nhấn, hàng xen kẽ màu nhạt, cột đầu đậm, chữ bảng ≥ 14 pt) cho slide so sánh và slide SM-2. |
| I. Soát cuối | `anthropic-skills:pptx` | Đọc lại toàn bộ chữ trong file (markitdown) để soát chính tả tiếng Việt, chữ mẫu/placeholder còn sót, ghi chú thiếu; sửa nhỏ bằng cách sửa spec rồi build lại (không vá tay trong file). |

## 6. Ràng buộc kỹ thuật trên máy này

- Windows 11, **đã có PowerPoint 2016+** → render để xem bằng PowerPoint (Save As JPEG / `render_slides.py` của
  `building-powerpoint-decks`), không dùng `Slide.Export`. **Chưa cài LibreOffice**: bỏ qua các script chỉ chạy
  bằng LibreOffice (`render_lo.py`, `render.sh`, `slides_test.py`, `detect_font.py`) hoặc thay bằng render qua PowerPoint.
- Gọi Python bằng **`py`** (lệnh `python` đang trỏ tới Microsoft Store). Node 26 có sẵn.
- Nếu script báo `ERROR-REPORT-PENDING` (exit 4): **hỏi người dùng trước**, không tự gửi báo lỗi.
- Không sửa file báo cáo `.docx/.pdf`, không commit git.

## 7. Thư mục và sản phẩm bàn giao

- Làm việc trong `G:\ToeicMind\Slide_BaoCaoBoMon\` (spec JSON, ảnh trích từ docx, file render, contact sheet).
- Bản chính: `G:\ToeicMind\Slide_GioiThieu_ToeicMind_HoangMinhDuc.pptx`.
- Bản dự phòng: `G:\ToeicMind\Slide_BaoCaoBoMon\Slide_GioiThieu_ToeicMind_duphong.pptx`.

## 8. Tiêu chí hoàn thành (kiểm từng mục trước khi báo xong)

- [ ] 10–11 slide, 16:9, mỗi slide có tiêu đề khẳng định và ghi chú lời nói tiếng Việt (tổng ≈ 10 phút).
- [ ] Mọi con số khớp Bảng số liệu ở mục 3 / báo cáo; không có số bịa.
- [ ] Tiếng Việt hiển thị đủ dấu ở mọi slide (kiểm trên ảnh render), không có ô vuông/lỗi font.
- [ ] Chữ thân ≥ 18 pt (≥ 27 pt nếu khổ 1440 pt), ít chữ, không chữ tràn khung, không chồng lấn, ảnh không bị kéo giãn,
      mọi ảnh có alt text.
- [ ] `lint_deck.py` sạch (hoặc mỗi cảnh báo còn lại có lý do), `--check` exit 0.
- [ ] Đã **mở và nhìn** contact sheet của bản cuối; không có slide trống nửa trang, tiêu đề bị xuống dòng xấu,
      hai slide liền nhau cùng bố cục.
- [ ] Không có chữ "em", không nhắc view/procedure/trigger.

## 9. Báo cáo lại khi xong (ngắn gọn)

1. Đường dẫn bản chính và bản dự phòng, lý do chọn bản chính.
2. Danh sách tiêu đề 10–11 slide (đọc liền thành câu chuyện).
3. Hướng thiết kế đã chọn (màu, font) và skill nào đóng góp gì.
4. Những giả định cần người dùng xác nhận trước khi trình bày.
