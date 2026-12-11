<!-- Slide number: 1 -->
![Logo Học viện Nông nghiệp Việt Nam](Image 0)
HỌC VIỆN NÔNG NGHIỆP VIỆT NAM
KHOA CÔNG NGHỆ THÔNG TIN
![Ảnh chụp trang chủ người học của ToeicMind: lời chào, chuỗi ngày học, gợi ý hôm nay nên học và các mục Nghe, Đọc, Đề thi, Từ vựng.](Image 1)
KHÓA LUẬN TỐT NGHIỆP
XÂY DỰNG WEBSITE HỌC
VÀ LUYỆN THI TOEIC
ToeicMind  ·  ôn TOEIC Nghe – Đọc có định hướng, chi phí thấp
Sinh viên thực hiện: Hoàng Minh Đức
Khóa: 67   |   Ngành: Công nghệ phần mềm
Khoa: Công nghệ thông tin
Giảng viên hướng dẫn: ThS. Đỗ Thị Nhâm
Hà Nội – 2026
Trang chủ người học (Hình 4.2)

### Notes:
Kính chào Hội đồng. Đề tài khóa luận là Xây dựng website học và luyện thi TOEIC, sản phẩm có tên ToeicMind.
Sinh viên thực hiện là Hoàng Minh Đức, khóa 67, ngành Công nghệ phần mềm; giảng viên hướng dẫn là ThS. Đỗ Thị Nhâm.
Ảnh bên phải là trang chủ của người học trên ToeicMind.

<!-- Slide number: 2 -->
TỔNG QUAN
Nội Dung Trình Bày
Mở Đầu
Lý do chọn đề tài · mục tiêu, yêu cầu
![Ảnh chụp trang Lộ trình của người học: điểm hiện tại, mục tiêu, Part và chủ điểm còn yếu, gợi ý hôm nay nên học.](Image 0)
I
Công Nghệ Sử Dụng
SQL Server · ASP.NET Core · React
II
Đặc Tả Yêu Cầu
3 tác nhân và các chức năng chính
III
Chức Năng Nổi Bật
Nhập đề Excel · ôn từ vựng SM-2
IV
Kết Quả & Kết Luận
Kiểm thử · hạn chế · hướng phát triển
V
Trang Lộ trình của người học (Hình 4.3)
2

### Notes:
Phần trình bày gồm năm phần: mở đầu, công nghệ sử dụng, đặc tả yêu cầu, các chức năng nổi bật, cuối cùng là kết quả và kết luận.

<!-- Slide number: 3 -->
PHẦN I: MỞ ĐẦU
Lý Do Chọn Đề Tài
Nhu cầu ôn TOEIC rất lớn, nhưng người tự ôn đang gặp 6 khó khăn chính:
Chi phí cao
Tài liệu rời rạc
Ứng dụng không bám đề
![Biểu tượng banknote](Image 0)
![Biểu tượng file-text](Image 1)
![Biểu tượng smartphone](Image 2)
Khóa luyện thi trực tuyến từ 2.625.000 đ trở lên
Đề miễn phí rải rác, thường thiếu giải thích tiếng Việt
App miễn phí dạy tiếng Anh tổng quát, không theo 7 Part
Thiếu môi trường thi thật
Không biết mình yếu ở đâu
Từ vựng không có lịch ôn
![Biểu tượng timer](Image 3)
![Biểu tượng search](Image 4)
![Biểu tượng calendar](Image 5)
Xem đáp án ngay, không tính giờ 200 câu trong 120 phút
Chỉ có tổng điểm, không chia theo Part, chủ điểm, độ khó
Từ mới ghi chép rời rạc, không ôn lại nên nhanh quên
Phía người soạn đề: nhập tay 200 câu kèm giải thích, tệp nghe, ảnh – tốn công, dễ sai sót.
![Biểu tượng thư mục](Image 6)
3

### Notes:
Nhiều doanh nghiệp tuyển dụng và nhiều trường xét chuẩn đầu ra bằng TOEIC, nên số người tự ôn rất lớn.
Tuy vậy, người tự ôn gặp sáu khó khăn: khóa học tốn từ vài triệu đồng; đề miễn phí rời rạc, thiếu giải thích tiếng Việt; ứng dụng miễn phí không bám cấu trúc 7 Part; thiếu môi trường thi có tính giờ; không biết mình yếu ở Part nào; học từ vựng không có lịch ôn nên nhanh quên.
Về phía người soạn đề, nhập tay một đề 200 câu kèm giải thích, tệp nghe và ảnh rất tốn công và dễ sai. Đó là lý do chọn đề tài.

Nguồn: Báo cáo, mục 1.1.

<!-- Slide number: 4 -->
PHẦN I: MỞ ĐẦU
Mục Tiêu & Yêu Cầu Của Đề Tài
MỤC TIÊU TỔNG QUÁT
YÊU CẦU CHỨC NĂNG CHÍNH
![Biểu tượng target](Image 0)
Trang người học: luyện thi giống thi thật, luyện tập có giải thích tiếng Việt, ngân hàng câu hỏi theo Level, chủ điểm
Học cá nhân hóa: từ vựng theo lịch ôn SM-2, ngữ pháp, luyện nghe chép, kiểm tra đầu vào, lộ trình riêng
Trang quản trị: nhập đề từ Excel, kiểm tra và xuất bản đề; quản lý nội dung, báo lỗi, người dùng, gói VIP
Tích hợp dịch vụ: đăng nhập Google, OTP qua email, lưu tệp trên Cloudflare R2, thanh toán VNPay
Xây dựng website ToeicMind giúp người tự học ôn TOEIC Nghe – Đọc đầy đủ, có định hướng, chi phí thấp; giúp quản trị viên soạn, kiểm tra, quản lý đề thuận tiện.
PHẠM VI
Bài thi Nghe – Đọc: 7 Part, 200 câu, 120 phút
![Biểu tượng layers](Image 1)
3 tác nhân: Khách, Người học, Quản trị viên
![Biểu tượng users](Image 2)
Web: người học dùng cả máy tính và điện thoại
![Biểu tượng laptop](Image 3)
VNPay tích hợp ở môi trường thử nghiệm
![Biểu tượng wallet](Image 4)
4

### Notes:
Mục tiêu tổng quát là xây dựng website ToeicMind giúp người tự học ôn TOEIC Nghe – Đọc đầy đủ, có định hướng, chi phí thấp, đồng thời giúp quản trị viên soạn và quản lý đề thuận tiện.
Yêu cầu chức năng chia bốn nhóm: trang người học, học cá nhân hóa, trang quản trị và tích hợp các dịch vụ bên ngoài.
Phạm vi là bài thi Nghe – Đọc đủ 7 Part; kỹ năng Nói, Viết chưa làm; VNPay mới tích hợp ở môi trường thử nghiệm.

Nguồn: Báo cáo, mục 1.2 và 1.3.

<!-- Slide number: 5 -->
PHẦN II: CÔNG NGHỆ
Cơ Sở Dữ Liệu: SQL Server
SQL Server 2025 Express: hệ quản trị CSDL quan hệ, bản miễn phí
35 bảng, 7 nhóm: dữ liệu được chuẩn hóa, mỗi thông tin chỉ lưu ở một nơi
Toàn vẹn dữ liệu: khóa chính, khóa ngoại, ràng buộc CHECK; giao dịch khi nộp bài, cộng ngày VIP
Tiếng Việt: kiểu nvarchar, bảng so sánh Vietnamese_100_CI_AS
Xóa mềm: nội dung do quản trị viên tạo chỉ được đánh dấu IsDeleted
Số bảng theo nhóm (tổng 35 bảng)

### Chart

| Category | Số bảng |
| --- | --- |
| Đề thi và câu hỏi | 8.0 |
| Làm bài, tiến độ, đầu vào | 6.0 |
| Danh mục và cấu hình | 5.0 |
| Từ vựng | 5.0 |
| Ngữ pháp, nghe, báo lỗi | 5.0 |
| Người dùng, xác thực | 3.0 |
| VIP và thanh toán | 3.0 |

Một bảng Attempt lưu mọi lượt làm bài: luyện thi, luyện tập, ngân hàng câu hỏi và kiểm tra đầu vào.
![Biểu tượng ghi nhớ](Image 0)
5

### Notes:
Cơ sở dữ liệu dùng SQL Server 2025 bản Express, gồm 35 bảng chia 7 nhóm; nhóm lớn nhất là đề thi và câu hỏi với 8 bảng.
Dữ liệu được chuẩn hóa, dùng khóa ngoại, ràng buộc CHECK và giao dịch để giữ dữ liệu đúng; ví dụ khi nộp bài, điểm và kết quả từng câu được lưu cùng lúc.
Chữ tiếng Việt lưu bằng kiểu nvarchar với bảng so sánh tiếng Việt. Mọi lượt làm bài, dù là luyện thi hay luyện tập, đều lưu trong một bảng Attempt.

Nguồn: Báo cáo, mục 2.3.5, 3.7.1, Bảng 3.25; sơ đồ dữ liệu Hình 3.16 – 3.22.

<!-- Slide number: 6 -->
PHẦN II: CÔNG NGHỆ
Kiến Trúc Backend: C# và ASP.NET Core
C# và .NET 10: ngôn ngữ và nền tảng của máy chủ
ASP.NET Core Web API: 134 API theo kiểu REST, trao đổi JSON; API quản trị có tiền tố /api/admin
Mô hình phân lớp: Controller – Service – Repository; EF Core 10 ánh xạ bảng thành lớp C#, truy vấn LINQ
Bảo mật: JWT ký HS256 (mã truy cập 15 phút, mã làm mới 7 ngày), mật khẩu băm BCrypt
Tác vụ nền: tự nộp các bài thi đã hết giờ; mỗi bài chỉ chấm một lần
HTTP request từ giao diện
Middleware
CORS, xác thực JWT, phân quyền
Controllers (22)
định tuyến, kiểm tra dữ liệu
Tác vụ nền
tự nộp bài hết giờ
Services
làm bài, chấm điểm, SM-2, VIP, nhập đề
Repositories
truy vấn LINQ, giao dịch
AppDbContext
EF Core 10, mỗi bảng một DbSet
SQL Server
6

### Notes:
Máy chủ viết bằng C# trên ASP.NET Core, .NET 10, cung cấp 134 API theo kiểu REST.
Mã nguồn chia lớp: Controller nhận yêu cầu và kiểm tra quyền, Service xử lý nghiệp vụ, Repository đọc ghi dữ liệu qua Entity Framework Core.
Đăng nhập dùng JWT: mã truy cập hiệu lực 15 phút, mã làm mới 7 ngày; mật khẩu được băm bằng BCrypt.
Thời gian làm bài tính trên máy chủ; một tác vụ chạy nền tự nộp các bài thi đã hết giờ, kể cả khi người học đã rời trang.

Nguồn: Báo cáo, mục 2.3.2, 2.3.3, 2.3.6, 3.6.2, 3.6.3, 4.2; sơ đồ rút gọn từ Hình 3.15.

<!-- Slide number: 7 -->
PHẦN II: CÔNG NGHỆ
Giao Diện Frontend: JavaScript và ReactJS
JavaScript + React 19: dựng giao diện từ các component, hợp với màn hình nhiều tương tác như làm bài, lật thẻ
React Router 7 + Vite 8: ứng dụng trang đơn (SPA): đổi trang không tải lại, chạy thử nhanh
Hai trang web riêng: trang người học (máy tính, điện thoại) và trang quản trị (máy tính)
Thư viện hỗ trợ: SheetJS đọc Excel khi nhập đề; DOMPurify lọc HTML trước khi hiển thị
![Ảnh chụp trang chủ người học: lời chào, chuỗi ngày học, gợi ý hôm nay nên học và các mục học.](Image 0)
![Ảnh chụp trang Tổng quan của quản trị viên: số người dùng, đề thi, lượt làm bài và biểu đồ hoạt động.](Image 1)
Trang người học (Hình 4.2)
Trang quản trị (Hình 4.16)
Dùng chung một máy chủ API: làm thêm ứng dụng điện thoại không phải viết lại máy chủ.
![Biểu tượng ghi nhớ](Image 2)
7

### Notes:
Giao diện viết bằng JavaScript với React 19, chia thành hai trang web riêng: trang người học và trang quản trị.
Cả hai là ứng dụng trang đơn dùng React Router 7, chạy thử và đóng gói bằng Vite 8.
Trang quản trị dùng SheetJS để đọc tệp Excel ngay trên trình duyệt khi nhập đề; cả hai trang lọc nội dung HTML bằng DOMPurify trước khi hiển thị.

Nguồn: Báo cáo, mục 2.3.1, 2.3.4 và Bảng 4.1.

<!-- Slide number: 8 -->
PHẦN II: CÔNG NGHỆ
Kiến Trúc Tổng Thể & Dịch Vụ Tích Hợp
DỊCH VỤ BÊN NGOÀI
![Sơ đồ kiến trúc: trình duyệt chạy trang người học và trang quản trị (React 19 + Vite) gọi ToeicMind API (ASP.NET Core, .NET 10) qua HTTPS; API dùng SQL Server qua EF Core, Google Identity, VNPay, Cloudflare R2 và máy chủ SMTP; tác vụ nền tự nộp bài hết giờ.](Image 0)
Google
Đăng nhập Google, máy chủ kiểm tra ID token
![Biểu tượng key-round](Image 1)
VNPay
Thanh toán gói VIP, chữ ký HMAC-SHA512
![Biểu tượng wallet](Image 2)
Cloudflare R2
Lưu tệp nghe, ảnh; tải bằng đường dẫn có chữ ký
![Biểu tượng cloud](Image 3)
Email (SMTP)
Gửi mã OTP 6 số, hiệu lực 5 phút
![Biểu tượng mail](Image 4)
Hình 3.14. Kiến trúc tổng thể hệ thống ToeicMind
8

### Notes:
Đây là kiến trúc tổng thể: hai trang web chạy trên trình duyệt gọi máy chủ API qua HTTPS; máy chủ đọc ghi SQL Server qua Entity Framework Core.
Bên ngoài, hệ thống dùng đăng nhập Google, thanh toán VNPay có chữ ký HMAC-SHA512, lưu tệp nghe và ảnh trên Cloudflare R2, và gửi mã OTP qua email.

Nguồn: Báo cáo, mục 2.3.8, 3.6.1 và Hình 3.14.

<!-- Slide number: 9 -->
PHẦN III: ĐẶC TẢ YÊU CẦU
Người Dùng & Các Tính Năng Chính
TÁC NHÂN 1
4 chức năng
TÁC NHÂN 2
13 chức năng
TÁC NHÂN 3
12 chức năng
![Biểu tượng user](Image 0)
![Biểu tượng graduation-cap](Image 1)
![Biểu tượng shield-check](Image 2)
KHÁCH
NGƯỜI HỌC
QUẢN TRỊ VIÊN
Đăng ký tài khoản
Đăng nhập bằng email
Đăng nhập bằng Google
Quên mật khẩu: nhận OTP qua email
Luyện thi, luyện tập theo Part
Ngân hàng câu theo Level, chủ điểm
Kết quả, xem lại bài, lịch sử
Từ vựng SM-2, ngữ pháp, nghe chép
Đầu vào, mục tiêu, lộ trình
Báo lỗi, mua VIP, hồ sơ cá nhân
Xem tổng quan, thống kê
Quản lý bộ đề, đề thi
Nhập đề Excel, kiểm tra, xuất bản
Ngữ pháp, clip nghe, bài đầu vào
Xử lý báo lỗi nội dung
Người dùng, gói VIP, thanh toán
Use case chi tiết: Hình 3.1 – 3.8; yêu cầu chức năng: Bảng 3.1 – 3.3 trong báo cáo.
9

### Notes:
Hệ thống có ba tác nhân. Khách chỉ đăng ký, đăng nhập và khôi phục mật khẩu.
Người học có 13 chức năng, từ luyện thi, luyện tập, ngân hàng câu hỏi đến từ vựng, ngữ pháp, nghe chép, lộ trình và mua VIP.
Quản trị viên có 12 chức năng quản lý đề thi, nội dung học, báo lỗi, người dùng và gói VIP.

Nguồn: Báo cáo, mục 3.2.1 – 3.2.4 (Bảng 3.1, 3.2, 3.3), Hình 3.1.

<!-- Slide number: 10 -->
PHẦN IV: CHỨC NĂNG NỔI BẬT
Quy Trình Nhập Đề & Xuất Bản
BƯỚC 1
BƯỚC 2
BƯỚC 3
BƯỚC 4
![Biểu tượng folder](Image 0)
![Biểu tượng list-checks](Image 1)
![Biểu tượng rocket](Image 2)
![Biểu tượng refresh-cw](Image 3)
Chọn thư mục đề
Kiểm tra từng dòng
Xuất bản đề
Sửa lỗi, đồng bộ
Excel, tệp nghe, ảnh; hoặc lấy câu từ ngân hàng câu hỏi
SheetJS đọc Excel, máy chủ kiểm tra lại; có lỗi thì báo theo dòng, không lưu
Chỉ khi đủ 7 Part, 200 câu, mỗi câu một đáp án đúng, có giải thích, audio
Câu lấy từ ngân hàng liên kết câu gốc: sửa một nơi, các đề cập nhật theo
![Ảnh chụp màn hình Tải lên đề từ thư mục Excel trên trang quản trị.](Image 4)
LỢI ÍCH
Đưa cả đề 200 câu lên trong một lần thay vì nhập tay từng câu
Lỗi bị chặn trước khi xuất bản; người học báo lỗi thì sửa ngay
Ngân hàng câu hỏi và kết quả học tính theo câu gốc, không bị lặp
Hình 4.18. Tải lên đề từ thư mục Excel
10

### Notes:
Chức năng nổi bật đầu tiên là nhập đề. Quản trị viên chọn cả thư mục đề gồm tệp Excel, tệp nghe và ảnh, hoặc lấy câu từ ngân hàng câu hỏi.
Máy chủ kiểm tra lại toàn bộ; có lỗi thì báo theo từng dòng và không lưu gì.
Đề chỉ được xuất bản khi đủ 7 Part, 200 câu, mỗi câu đúng một đáp án đúng, có giải thích và audio.
Câu lấy từ ngân hàng được liên kết với câu gốc, nên sửa một nơi thì các đề khác cập nhật theo.

Nguồn: Báo cáo, mục 3.2.4 (Bảng 3.3), 4.2, Hình 3.11 và Hình 4.18.

<!-- Slide number: 11 -->
PHẦN IV: CHỨC NĂNG NỔI BẬT
Ôn Từ Vựng Theo Thuật Toán SM-2 Cải Biên

| Mức chấm | Lần ôn tiếp theo | Hệ số dễ |
| --- | --- | --- |
| Quên sai tất cả | Sau 10 phút | Giảm 0,20 |
| Khó sai một phần hoặc chậm | 1 ngày, sau đó × 1,2 | Giảm 0,15 |
| Nhớ đúng hết, tốc độ thường | 1 → 3 ngày, sau đó × hệ số dễ | Giữ nguyên |
| Dễ đúng hết, trả lời nhanh | 4 → 7 ngày, sau đó × hệ số dễ × 1,3 | Tăng 0,15 |

Học một từ
![Biểu tượng book-open](Image 0)
Trả lời 2–3 câu hỏi khác dạng cho mỗi từ
Chấm mức nhớ
![Biểu tượng brain](Image 1)
Theo số câu đúng và thời gian trả lời: Quên, Khó, Nhớ, Dễ
Hẹn lịch ôn
![Biểu tượng clock](Image 2)
Hệ số dễ bắt đầu 2,5; giữ trong 1,3 – 3,0
Khoảng ôn từ 1 đến 365 ngày
Khoảng ôn ≥ 21 ngày: đã thuộc
Lớp VocabScheduler tính lại khoảng ôn và hệ số dễ
11

### Notes:
Chức năng nổi bật thứ hai là ôn từ vựng theo thuật toán SM-2 cải biên, tự cài đặt trong lớp VocabScheduler, không dùng thư viện có sẵn.
Mỗi lượt học, người học trả lời 2 đến 3 câu hỏi cho một từ; dựa vào số câu đúng và thời gian trả lời, từ được xếp vào một trong bốn mức Quên, Khó, Nhớ, Dễ.
Quên thì ôn lại sau 10 phút; Nhớ thì ôn sau 1 ngày, rồi 3 ngày, rồi nhân với hệ số dễ; Dễ thì giãn nhanh hơn. Từ có khoảng ôn từ 21 ngày trở lên được coi là đã thuộc.

Hỏi – đáp (không đọc): Khác gì SM-2 gốc? Dùng 4 mức chấm thay thang điểm 0–5, tăng giảm hệ số dễ theo lượng cố định thay công thức, và hẹn lần ôn thứ hai sau 3 ngày thay 6 ngày.
Nguồn: Báo cáo, mục 2.3.7, 4.2 và Bảng 4.2.

<!-- Slide number: 12 -->
PHẦN V: KẾT QUẢ & KẾT LUẬN
Kết Quả Đạt Được & Kiểm Thử
35
134
26/26
865
![Biểu tượng database](Image 0)
![Biểu tượng network](Image 1)
![Biểu tượng badge-check](Image 2)
![Biểu tượng award](Image 3)
bảng dữ liệu, chia 7 nhóm
API, phân quyền Người học / Admin
tình huống kiểm thử chức năng đều đạt
điểm Full Test: đúng 149/200 câu (Nghe 465, Đọc 400)
![Ảnh chụp màn hình Luyện thi: câu hỏi Part 5, bốn phương án và đồng hồ đếm ngược ở góc trên.](Image 4)
![Ảnh chụp màn hình học từ vựng bằng thẻ lật với từ accept và danh sách từ của phần thi.](Image 5)
![Ảnh chụp trang quản trị: quản lý bộ đề và đề thi, quyền miễn phí hoặc VIP cho từng tính năng.](Image 6)
Luyện thi có đồng hồ đếm ngược (Hình 4.8)
Học từ vựng bằng thẻ lật (Hình 4.14)
Quản lý bộ đề và đề thi (Hình 4.17)
Trang người học có 8 mục, trang quản trị có 12 mục; phần lớn yêu cầu trong đề cương đã đạt.
![Biểu tượng ghi nhớ](Image 7)
12

### Notes:
Về kết quả, hệ thống có cơ sở dữ liệu 35 bảng và 134 API, phân quyền rõ giữa Người học và Admin; trang người học có 8 mục, trang quản trị có 12 mục.
Đề tài kiểm thử chức năng bằng 26 tình huống gửi yêu cầu tới API, cả 26 tình huống đều đạt.
Một bài Full Test đúng 149 trên 200 câu được quy đổi 865 điểm, gồm Nghe 465 và Đọc 400, khớp với bảng quy đổi.

Lưu ý (không đọc): chưa kiểm thử thanh toán thật, đăng nhập Google, gửi email thật và tải nhiều người dùng đồng thời — nói rõ nếu được hỏi.
Nguồn: Báo cáo, mục 4.3, 4.4 (Bảng 4.3), 4.5 và 5.1.

<!-- Slide number: 13 -->
PHẦN V: KẾT QUẢ & KẾT LUẬN
Hạn Chế & Hướng Phát Triển
HẠN CHẾ
HƯỚNG PHÁT TRIỂN
![Biểu tượng triangle-alert](Image 0)
![Biểu tượng trending-up](Image 1)
Nội dung còn ít: 2 đề mẫu (400 câu), 6/15 chủ điểm ngữ pháp có bài học
Kiểm thử: máy chủ chưa có bộ kiểm thử tự động, chưa thử tải nhiều người dùng
Thanh toán: VNPay mới chạy ở môi trường thử nghiệm
Còn thiếu: tự xóa tài khoản, xác minh email, làm thử cho khách; từ vựng chưa chia chủ đề
Gợi ý lộ trình: dựa trên thống kê kết quả, chưa dùng học máy
LÀM TRƯỚC
Bổ sung đề thi, bài ngữ pháp, chức năng còn thiếu
Viết kiểm thử tự động; triển khai máy chủ thật, chuyển VNPay sang môi trường chính thức
LÀM SAU
Sổ tay câu sai, phân tích sau thi thử, nhắc học qua email
AI giải thích lỗi sai bằng tiếng Việt; dự đoán điểm khi đủ dữ liệu
Kỹ năng Nói – Viết; ứng dụng điện thoại dùng lại API
Ưu tiên có đủ nội dung và chạy thật trước; AI và học máy làm sau, khi đã có người dùng và dữ liệu.
![Biểu tượng ghi nhớ](Image 2)
13

### Notes:
Đề tài còn một số hạn chế: kho nội dung mới có 2 đề mẫu với 400 câu và 6 trên 15 chủ điểm ngữ pháp có bài học; máy chủ chưa có bộ kiểm thử tự động và chưa thử tải nhiều người dùng; VNPay mới ở môi trường thử nghiệm.
Việc nên làm trước là bổ sung nội dung, viết kiểm thử tự động và triển khai lên máy chủ thật.
Các hướng dùng trí tuệ nhân tạo và học máy nên làm sau, khi đã có đủ người dùng và dữ liệu; xa hơn là kỹ năng Nói – Viết và ứng dụng điện thoại.

Nguồn: Báo cáo, mục 5.2 và 5.3.

<!-- Slide number: 14 -->
XIN CHÂN THÀNH CẢM ƠN!
Cảm ơn Hội đồng chấm Khóa luận tốt nghiệp đã lắng nghe bài thuyết trình.
Kính mong nhận được ý kiến đóng góp từ quý Thầy, Cô!
![Logo Học viện Nông nghiệp Việt Nam](Image 0)
Hoàng Minh Đức  ·  GVHD: ThS. Đỗ Thị Nhâm  ·  Khoa Công nghệ thông tin – Học viện Nông nghiệp Việt Nam

### Notes:
Phần trình bày đến đây là kết thúc. Xin chân thành cảm ơn Hội đồng đã lắng nghe; kính mong nhận được ý kiến đóng góp của quý Thầy, Cô.
