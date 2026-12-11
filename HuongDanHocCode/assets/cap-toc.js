/* Trang "Đọc code cấp tốc 1–2 ngày": dữ liệu các trạm đọc code + phần hiển thị.
   Mỗi bước: s = file:dòng (mở trong VS Code), r = khoảng dòng để hiện nhãn, f = chữ phải có ở dòng đó
   (tools/check-cap-toc.mjs dùng f để báo khi code đổi làm lệch số dòng), star = vẫn đọc khi chỉ có 1 ngày. */
;(function () {
  'use strict'
  const BE = 'ToeicMind/'
  const FE = 'ToeicMindFE/src/'
  const AD = 'ToeicMindAdmin/src/'
  const DB = 'ToeicMind/Docs/DATABASE/'

  const stations = [
    {
      id: 't0', day: 1, n: 'T0', title: 'Chuẩn bị: chạy dự án và cài cách nhảy trong code', m2: 20, m1: 15,
      goal: 'Có 3 ứng dụng chạy được và nhảy qua lại trong code bằng phím tắt. Làm trước tiên vì cả 2 ngày đều cần.',
      steps: [
        { s: 'README.md:12', f: '.env', star: 1, t: 'Làm theo 4 bước: cấu hình .env → chạy API (dotnet run) → npm run dev cho web người học (5173) và web Admin (5174).' },
        { star: 1, t: 'Mở http://localhost:5078/swagger. Đây là danh sách mọi API, bấm "Try it out" để gọi thử.' },
        { star: 1, t: 'Cài extension C# Dev Kit cho VS Code. Thử ngay: mở AttemptsController.cs, đặt con trỏ vào chữ StartAsync, bấm Ctrl+F12 → nhảy thẳng vào AttemptService (bỏ qua interface).' },
        { star: 1, t: 'Trên web người học, mở DevTools (F12) → tab Network, lọc chữ "api". Từ giờ, bấm nút nào thì nhìn request nào được gửi đi.' },
      ],
    },
    {
      id: 't1', day: 1, n: 'T1', title: 'Khung backend: Program.cs và cách trả lỗi', m2: 50, m1: 35, lesson: '02-backend-nen-tang.html',
      goal: 'Biết một request đi qua những gì trước khi vào controller, và mọi lỗi được trả về theo cùng một kiểu.',
      steps: [
        { s: BE + 'Program.cs:51', r: '51–108', f: 'AddDbContext', star: 1, t: 'Phần đăng ký (DI). Mỗi dòng AddScoped<IX, X> nối interface với lớp thật. Chỉ lướt để biết hệ thống có những service nào.' },
        { s: BE + 'Program.cs:131', f: 'OnTokenValidated', star: 1, t: 'Mỗi request có token đều đọc lại Status và Role trong bảng Users. Vì vậy khóa tài khoản là có hiệu lực ngay.' },
        { s: BE + 'Program.cs:200', f: 'InvalidModelStateResponseFactory', t: 'Body thiếu trường hoặc sai kiểu → gom thành lỗi 400 VALIDATION_ERROR, kèm lỗi của từng trường.' },
        { s: BE + 'Program.cs:283', r: '283–331', f: 'UseExceptionHandler', star: 1, t: 'Pipeline theo thứ tự: bắt lỗi → HTTPS → nén → CORS → đo thời gian → xác thực (ai?) → phân quyền (được làm gì?) → controller.' },
        { s: BE + 'Controllers/ApiControllerBase.cs:15', f: 'IActionResult Respond<T>', star: 1, t: 'Hàm Respond(): Error rỗng → 200/201, có Error → đổi mã lỗi sang HTTP. Mọi controller đều dùng hàm này.' },
        { s: BE + 'Controllers/ApiErrors.cs:210', f: 'public static ObjectResult Result', star: 1, t: 'Bảng mã lỗi → HTTP (dòng 14 trở đi). Mã lạ: đuôi _NOT_FOUND → 404, còn lại → 409.' },
        { s: BE + 'Controllers/ClaimsPrincipalExtensions.cs:8', f: 'GetUserId', t: 'UserId lấy từ claim NameIdentifier trong token. Controller không bao giờ nhận userId từ body.' },
        { s: BE + 'Data/AppDbContext.cs:10', f: 'class AppDbContext', t: 'Chỉ khai báo các DbSet. Bảng do script SQL tạo, dự án không dùng migration.' },
      ],
      rc: [
        ['Controller có chứa logic nghiệp vụ không?', 'Không. Controller nhận HTTP, gọi đúng 1 hàm service, rồi dùng Respond() đổi kết quả sang HTTP. Logic nằm ở Service.'],
        ['Service báo lỗi bằng cách nào?', 'Trả về cặp (Result, Error). Error là chuỗi như "EXAM_NOT_FOUND", không ném exception. ApiErrors đổi chuỗi đó sang mã HTTP.'],
        ['Vì sao UseAuthentication phải đứng trước UseAuthorization?', 'Phải biết "ai đang gọi" trước, rồi mới xét "người đó được làm gì".'],
      ],
    },
    {
      id: 't2', day: 1, n: 'T2', title: 'Khung frontend: khởi động, định tuyến, 3 tầng gọi API', m2: 45, m1: 30, lesson: '05-frontend-react.html',
      goal: 'Biết web người học khởi động thế nào, URL nào mở trang nào, và một lần gọi API đi qua 3 tầng nào.',
      steps: [
        { s: FE + 'main.jsx:15', f: 'createRoot', star: 1, t: 'Cây bọc: StrictMode → BrowserRouter → Toast → Confirm → App.' },
        { s: FE + 'App.jsx:39', f: 'useState(loadSavedSession)', star: 1, t: 'Phiên đăng nhập đọc từ localStorage. Có phiên thì gọi /auth/me để kiểm lại (dòng 74–105). Hỏng thì về /login.' },
        { s: FE + 'App.jsx:123', f: 'onSessionRefreshed', t: 'Nghe 2 sự kiện từ apiClient: token vừa được làm mới, hoặc phiên đã hết hạn (khi đó về /login và nhớ trang đang mở).' },
        { s: FE + 'routes/LearnerRoutes.jsx:56', f: 'useProfileGate(session', star: 1, t: 'Chưa đặt mục tiêu học thì bị đưa sang /welcome. Từ dòng 70 là bảng route: URL nào mở trang nào.' },
        { s: FE + 'features/exams/services/examApi.js:17', f: 'startAttempt', star: 1, t: 'Tầng 3, chia theo tính năng: mỗi hàm là 1 API, chỉ ghép đường dẫn. Mở file này là biết màn hình thi gọi những API nào.' },
        { s: FE + 'lib/learnerHttp.js:47', f: 'export const api', star: 1, t: 'Tầng 2: tự gắn Bearer token, ghép query string, phát sự kiện khi gặp 402 VIP_REQUIRED.' },
        { s: FE + 'lib/apiClient.js:162', f: 'async function request(', star: 1, t: 'Tầng 1: gọi fetch thật, quá giờ thì hủy. Gặp 401 thì làm mới token 1 lần rồi gửi lại request.' },
        { s: FE + 'lib/apiClient.js:97', f: 'export async function requestTokenRefresh', t: 'Nhiều request cùng gặp 401 thì chỉ có 1 lượt refresh dùng chung (biến activeRefresh).' },
        { s: FE + 'hooks/useAsync.js:6', f: 'export function useAsync', star: 1, t: 'Hầu hết trang tải dữ liệu bằng hook này. Nó trả { data, error, loading, reload } và bỏ kết quả cũ khi tham số đổi.' },
      ],
      rc: [
        ['Muốn biết nút X gọi API nào thì mở file nào trước?', 'File services/xApi.js của tính năng đó (vd. features/exams/services/examApi.js). Mỗi hàm là 1 API. Sau đó tìm route đó trong Controllers.'],
        ['Kể 3 tầng gọi API của web người học.', 'xApi.js (đường dẫn) → learnerHttp.js (token, query, báo VIP) → apiClient.js (fetch, hết giờ, refresh khi 401).'],
        ['Web Admin gọi API khác gì?', 'Admin không có learnerHttp. Hàm trong services nhận accessToken làm tham số, tự tạo header rồi gọi thẳng apiClient (xem examService.js của Admin).'],
      ],
    },
    {
      id: 't3', day: 1, n: 'T3', title: 'Luồng đăng nhập và làm mới token', m2: 50, m1: 35, lesson: '04-dang-nhap-bao-mat.html',
      goal: 'Kể được từ lúc bấm "Đăng nhập" đến lúc trình duyệt giữ 2 token, và token được làm mới thế nào.',
      steps: [
        { s: FE + 'features/auth/hooks/useAuthForm.js:36', f: 'async function submit', star: 1, t: 'submit(): kiểm form, rồi gọi login(), hoặc register() xong mới login().' },
        { s: FE + 'features/auth/services/authApi.js:4', f: 'export async function login', t: 'login() gửi POST /api/auth/login.' },
        { s: BE + 'Controllers/AuthController.cs:36', f: 'HttpPost("login")', star: 1, t: 'Action Login: nhận email và mật khẩu, gọi AuthService.' },
        { s: BE + 'Services/Auth/AuthService.cs:59', f: 'LoginAsync', star: 1, t: 'LoginAsync: chặn mật khẩu quá 72 byte → tìm theo email → bị khóa? → BCrypt.Verify (dòng 74) → cấp token.' },
        { s: BE + 'Services/Auth/JwtService.cs:17', f: 'GenerateToken', star: 1, t: 'Access token sống 15 phút, mang userId và role (claims), ký HMAC-SHA256.' },
        { s: BE + 'Services/Auth/JwtService.cs:43', r: '43–51', f: 'GenerateRefreshToken', star: 1, t: 'Refresh token là chuỗi ngẫu nhiên, sống 7 ngày. CSDL chỉ lưu SHA-256 của nó (HashToken, dòng 51).' },
        { s: BE + 'Services/Auth/AuthService.cs:82', f: 'RefreshAsync', star: 1, t: 'RefreshAsync: token đã bị thu hồi mà vẫn được gửi lại → coi như bị lộ, thu hồi tất cả (dòng 89–91). Token hợp lệ → đổi lấy cặp token mới (xoay vòng).' },
        { s: FE + 'features/auth/services/sessionStore.js:51', f: 'export function writeSession', t: 'Lưu phiên vào localStorage (key toeicmind_fe_session).' },
        { s: BE + 'Services/Auth/AuthService.cs:192', f: 'ForgotPasswordAsync', t: 'Quên mật khẩu: tạo OTP, lưu bản băm, gửi email. Email không tồn tại vẫn báo thành công để không lộ tài khoản.' },
        { s: BE + 'Services/Auth/AuthService.cs:251', f: 'GoogleLoginAsync', t: 'Đăng nhập Google: xác minh ID token với Google, rồi tìm, liên kết hoặc tạo tài khoản.' },
      ],
      rc: [
        ['Access token và refresh token sống bao lâu?', '15 phút và 7 ngày (appsettings.json: Jwt:ExpireMinutes, Jwt:RefreshTokenDays).'],
        ['CSDL lưu refresh token và mật khẩu thế nào?', 'Refresh token: chỉ lưu SHA-256 dạng hex. Mật khẩu: băm BCrypt (có salt). Lộ CSDL cũng không dùng lại được.'],
        ['Admin khóa tài khoản khi người đó còn access token 10 phút. Chuyện gì xảy ra?', 'Bị chặn ngay ở request kế tiếp, vì OnTokenValidated trong Program.cs đọc lại Users.Status mỗi request.'],
      ],
    },
    {
      id: 't4', day: 1, n: 'T4', title: 'Luồng làm bài thi: từ bấm Bắt đầu đến có điểm', m2: 90, m1: 70, lesson: '07-lam-bai-thi.html',
      goal: 'Kể lại trọn vòng: chọn đề → tạo lượt → tải đề → chọn đáp án → nộp → chấm → kết quả, và 2 cách tự nộp khi hết giờ.',
      steps: [
        { s: FE + 'features/exams/components/ModeDialog.jsx:117', f: 'startAttempt({', star: 1, t: 'Bấm "Bắt đầu" → startAttempt({ examId, mode, scope… }) → chuyển sang /attempt/:id.' },
        { s: BE + 'Controllers/AttemptsController.cs:17', f: '[HttpPost]', star: 1, t: 'POST /api/attempts. Cả controller chỉ khoảng 50 dòng, mỗi action 1 dòng.' },
        { s: BE + 'Services/Learning/AttemptService.cs:41', f: 'StartAsync(int userId, StartAttemptRequestDto', star: 1, t: 'StartAsync: đề có tồn tại? → có quyền VIP? (dòng 47) → Part hợp lệ? → tính giờ (ExamTimeRules) → tạo lượt.' },
        { s: BE + 'Repositories/Learning/AttemptRepository.cs:39', f: 'CreateAsync', t: 'Trong 1 giao dịch: tạo 1 dòng Attempt và mỗi câu 1 dòng AttemptAnswer (chưa chọn đáp án).' },
        { s: FE + 'features/exams/AttemptPage.jsx:13', f: 'export default function AttemptPage', star: 1, t: 'Chọn bộ chạy: Luyện thi → ExamRunner, Luyện tập/ngân hàng → PracticeRunner, kiểm tra đầu vào → PlacementRunner.' },
        { s: FE + 'features/exams/ExamRunner.jsx:438', f: 'getExamPart(initial.examId', star: 1, t: 'Tải nội dung từng Part. Nội dung này không chứa đáp án đúng.' },
        { s: BE + 'Services/Learning/ExamPlayService.cs:104', f: 'GetPartAsync', t: 'GetPartAsync: kiểm quyền VIP, lấy đề từ cache RAM 30 phút (CachedAsync, dòng 257), ký link audio/ảnh có hạn qua PlayMediaSigner.' },
        { s: FE + 'features/exams/ExamRunner.jsx:517', f: 'initial.remainingSeconds == null', star: 1, t: 'Đồng hồ: hạn chót = bây giờ + số giây còn lại. Cứ 30 giây hỏi lại máy chủ một lần để chỉnh giờ.' },
        { s: FE + 'features/exams/ExamRunner.jsx:675', f: 'async function choose', star: 1, t: 'choose(): mỗi lần chọn đáp án là lưu ngay lên máy chủ (PUT /attempts/{id}/answers/{questionId}).' },
        { s: BE + 'Services/Learning/AttemptService.cs:162', f: 'SaveAnswerAsync', t: 'SaveAnswerAsync: hết giờ thì không cho lưu. Chế độ Luyện tập có "hiện đáp án" thì chấm câu đó ngay.' },
        { s: FE + 'features/exams/ExamRunner.jsx:695', f: 'async function submit', star: 1, t: 'submit(): hỏi xác nhận → POST /submit → sang trang kết quả.' },
        { s: BE + 'Services/Learning/AttemptService.cs:239', f: 'SubmitAsync', star: 1, t: 'SubmitAsync: quá giờ thì chấm theo hạn chót. Nộp lại lượt đã nộp thì trả kết quả cũ, không chấm lại.' },
        { s: BE + 'Services/Learning/AttemptService.cs:338', f: 'private async Task<Attempt> GradeAsync', star: 1, t: 'GradeAsync: đếm câu đúng phần Nghe (Part 1–4) và Đọc (Part 5–7). Làm đủ 100 câu của một kỹ năng mới quy đổi điểm.' },
        { s: BE + 'Repositories/Learning/AttemptRepository.cs:206', f: 'GetScaledScoreAsync', star: 1, t: 'Quy đổi điểm = tra bảng ScoreConversion theo (kỹ năng, số câu đúng).' },
        { s: BE + 'Repositories/Learning/AttemptRepository.cs:213', f: 'FinalizeAsync', star: 1, t: 'FinalizeAsync: UPDATE … WHERE Status = IN_PROGRESS. Nộp trùng (2 tab, hoặc người học và tác vụ nền) thì chỉ 1 bên thắng.' },
        { s: BE + 'Services/Learning/AttemptAutoSubmitWorker.cs:21', f: 'ExecuteAsync', star: 1, t: 'Tác vụ nền chạy định kỳ, quét các lượt quá giờ (người học tắt máy) và tự nộp (AttemptService.AutoSubmitOverdueAsync, dòng 322).' },
        { s: FE + 'features/exams/ResultPage.jsx:109', f: 'getAttemptResult(attemptId)', t: 'Trang kết quả: GET /attempts/{id}/result. Phần tính để hiển thị nằm ở resultModel.js.' },
      ],
      rc: [
        ['Hai tab cùng bấm Nộp bài thì sao?', 'FinalizeAsync chỉ cập nhật khi Status còn IN_PROGRESS. Bên đến sau thấy 0 dòng bị đổi, nên chỉ nhận lại kết quả đã chấm.'],
        ['Hết giờ mà người học đã đóng trình duyệt?', 'Có 2 đường. AttemptAutoSubmitWorker quét định kỳ, hoặc lần truy cập kế tiếp tự nộp (ExpireIfNeededAsync). Cả hai đều ghi giờ nộp đúng bằng hạn chót.'],
        ['Điểm TOEIC (10–990) tính ra sao?', 'Đếm câu đúng của từng kỹ năng (phải làm đủ 100 câu) → tra bảng ScoreConversion → cộng điểm Nghe và Đọc.'],
        ['Vì sao người học không thấy đáp án khi đang thi?', 'API tải Part không trả đáp án đúng. Đáp án chỉ có trong /result?includeReview=true, sau khi đã nộp.'],
      ],
    },
    {
      id: 't5', day: 1, n: 'T5', title: 'Cơ sở dữ liệu: các bảng chính', m2: 40, m1: 20, lesson: '03-co-so-du-lieu.html',
      goal: 'Vẽ lại được cây dữ liệu của đề thi, và biết bảng nào lưu kết quả, tiến độ, VIP.',
      steps: [
        { s: DB + '01_schema.sql:196', f: 'CREATE TABLE dbo.ExamSet', star: 1, t: 'Cây đề thi: ExamSet → Exam (dòng 209) → QuestionGroup (252) → Question (318) → QuestionOption (338).' },
        { s: DB + '01_schema.sql:289', f: 'CREATE TABLE dbo.Media', star: 1, t: 'Media: file audio/ảnh. Bảng chỉ lưu StorageKey, file thật nằm trên Cloudflare R2.' },
        { s: DB + '01_schema.sql:430', f: 'CREATE TABLE dbo.Attempt', star: 1, t: 'Attempt (một lượt làm) và AttemptAnswer (dòng 472, từng câu trong lượt).' },
        { s: DB + '01_schema.sql:57', f: 'CREATE TABLE dbo.Users', star: 1, t: 'Users: tài khoản, vai trò, trạng thái, hạn VIP và mục tiêu học (điểm mục tiêu, ngày thi…).' },
        { s: DB + '01_schema.sql:571', f: 'CREATE TABLE dbo.UserVocabProgress', t: 'UserVocabProgress: lịch ôn SM-2 của từng từ cho từng người.' },
        { s: DB + '01_schema.sql:1001', f: 'CREATE TABLE dbo.PaymentOrder', t: 'PaymentOrder: đơn thanh toán VNPay (PENDING → PAID/FAILED).' },
        { s: DB + '03_seed.sql:195', f: 'ScoreConversion', t: 'ScoreConversion: 202 dòng quy đổi điểm (101 mức × 2 kỹ năng).' },
        { s: DB + '02_views_procs_triggers.sql:207', f: 'sp_PublishExam', star: 1, t: 'Thủ tục xuất bản đề. Từ dòng 237: trigger *_BlockDelete chặn xóa thật, nên mọi thao tác xóa đều là xóa mềm (IsDeleted).' },
      ],
      rc: [
        ['CSDL có bao nhiêu bảng?', '35 bảng (sau các lần gộp CHG-011, CHG-012, CHG-013).'],
        ['Vì sao cần bảng QuestionGroup?', 'Nhiều câu dùng chung 1 audio hoặc 1 đoạn văn (Part 3, 4, 6, 7). Part 1, 2, 5 thì mỗi nhóm 1 câu.'],
        ['Xóa đề có làm mất lịch sử làm bài không?', 'Không. Xóa là xóa mềm (IsDeleted = 1). Trigger chặn lệnh DELETE thật.'],
      ],
    },
    {
      id: 'c1', day: 1, n: '✓1', title: 'Chốt ngày 1: tự kể lại', m2: 15, m1: 0,
      goal: 'Che màn hình, kể lại bằng lời. Chỗ nào kể không trôi thì mở lại đúng trạm đó.',
      steps: [
        { t: 'Vẽ ra giấy: 3 ứng dụng, 1 CSDL, 4 dịch vụ ngoài (R2, VNPay, Google, SMTP) và đường đi của 1 request.' },
        { t: 'Kể to luồng đăng nhập trong 2 phút, có cả phần làm mới token.' },
        { t: 'Kể to luồng làm bài thi trong 3 phút, có chấm điểm và tự nộp khi hết giờ.' },
        { t: 'Làm thử quiz "Đoán file" ở cuối trang. Chưa cần đạt, chỉ để biết mình còn hổng chỗ nào.' },
      ],
    },
    {
      id: 't6', day: 2, n: 'T6', title: 'Kiểm tra đầu vào, lộ trình cá nhân, ngân hàng câu', m2: 55, m1: 15, lesson: '08-ngan-hang-dau-vao-lo-trinh.html',
      goal: 'Biết hệ thống ước điểm và gợi ý bài học từ dữ liệu nào.',
      steps: [
        { s: FE + 'features/plan/useProfileGate.js:5', f: 'Cổng thiết lập', t: 'Tài khoản chưa lưu mục tiêu thì phải qua /welcome trước.' },
        { s: FE + 'features/plan/PlacementPage.jsx:27', f: 'startPlacement()', t: 'Bắt đầu kiểm tra đầu vào: POST /api/placement/attempts.' },
        { s: BE + 'Services/Learning/PlacementService.cs:238', f: 'StartAsync(int userId)', t: 'Lấy bài kiểm tra đầu vào đang dùng, tạo một lượt loại PLACEMENT.' },
        { s: BE + 'Services/Learning/AttemptService.cs:350', f: 'attempt.Scope == AttemptScope.Placement', star: 1, t: 'Bài đầu vào ngắn hơn đề thật, nên quy tỷ lệ đúng về thang 100 câu (ScoreBands.Per100) rồi mới tra bảng điểm.' },
        { s: BE + 'Services/Learning/PersonalizationService.cs:80', f: 'GetPlanAsync', star: 1, t: 'GetPlanAsync: ước điểm (EstimateAsync, dòng 107) → mạnh/yếu theo Part và chủ đề → gợi ý (RecommendAsync, dòng 353) → xếp vào số phút mỗi ngày (Schedule, dòng 677).' },
        { s: FE + 'features/plan/PlanPage.jsx:269', f: 'useAsync(getLearningPlan', t: 'Trang lộ trình chỉ gọi 1 API: GET /api/me/learning-plan.' },
        { s: BE + 'Services/Learning/AttemptService.cs:96', f: 'StartBankAsync', t: 'Luyện theo ngân hàng câu: người học chọn nhóm câu. Kiểu luyện này không quy đổi điểm TOEIC.' },
      ],
      rc: [
        ['Lộ trình gợi ý dựa trên dữ liệu nào?', 'Mục tiêu trong bảng Users, điểm kiểm tra đầu vào, lịch sử làm bài (Attempt, AttemptAnswer) và tỷ lệ đúng từng câu (UserQuestionProgress).'],
        ['Vì sao điểm kiểm tra đầu vào phải quy về 100 câu?', 'Bảng ScoreConversion tính theo 0–100 câu đúng của một kỹ năng. Bài đầu vào ít câu hơn, nên phải đổi tỷ lệ trước.'],
      ],
    },
    {
      id: 't7', day: 2, n: 'T7', title: 'Từ vựng và lịch ôn SM-2', m2: 60, m1: 30, lesson: '09-tu-vung.html',
      goal: 'Biết một phiên học từ được tạo ra sao, chấm thế nào, và lịch ôn tiếp theo được tính ở đâu.',
      steps: [
        { s: FE + 'features/vocab/services/vocabApi.js:7', f: 'getStudySession', star: 1, t: 'getStudySession: GET /api/vocab/study lấy danh sách từ cho một phiên học.' },
        { s: BE + 'Services/Learning/VocabLearningService.cs:247', f: 'GetStudySessionAsync', t: 'Chọn các từ đến hạn ôn và từ mới, trong phạm vi người học đã chọn.' },
        { s: FE + 'features/vocab/engine/planner.js:49', f: 'export function planSession', star: 1, t: 'planSession: chia từ thành nhóm nhỏ, xếp các dạng bài cho từng nhóm (7 dạng nằm trong thư mục modes/).' },
        { s: FE + 'features/vocab/engine/scoring.js:27', f: 'export function classify', t: 'classify: đúng hay sai, trả lời nhanh hay chậm, có dùng gợi ý không → mức độ nhớ của từ.' },
        { s: FE + 'features/vocab/VocabSession.jsx:154', f: 'reviewVocab(item.word.vocabId', star: 1, t: 'Gửi kết quả từng từ: POST /api/vocab/{id}/review kèm điểm (grade).' },
        { s: BE + 'Services/Learning/VocabLearningService.cs:355', f: 'ReviewAsync', t: 'ReviewAsync: kiểm quyền với từ đó rồi giao cho VocabScheduler tính lịch.' },
        { s: BE + 'Services/Learning/VocabScheduler.cs:110', f: 'public static UserVocabProgress Next', star: 1, t: 'Next() là thuật toán SM-2. Hằng số ở dòng 8–15: ease mặc định 2.5 (từ 1.3 đến 3.0), khoảng ôn tối đa 365 ngày, từ 21 ngày trở lên là "đã thuộc", quên thì ôn lại sau 10 phút.' },
      ],
      rc: [
        ['Nói SM-2 bằng 1 câu.', 'Nhớ tốt thì lần ôn sau cách xa hơn (khoảng ôn nhân với hệ số ease). Quên thì ôn lại sớm và giảm ease.'],
        ['planner.js và VocabScheduler.cs khác nhau thế nào?', 'planner.js chỉ xếp bài trong 1 phiên, chạy trên trình duyệt. VocabScheduler tính lịch ôn dài ngày, chạy ở máy chủ và lưu vào UserVocabProgress.'],
      ],
    },
    {
      id: 't8', day: 2, n: 'T8', title: 'Nghe chép và ngữ pháp', m2: 30, m1: 0, lesson: '10-nghe-chep-ngu-phap.html',
      goal: 'Biết câu gõ lại được so với câu gốc thế nào, và HTML bài ngữ pháp được làm sạch ở đâu.',
      steps: [
        { s: BE + 'Controllers/DictationController.cs:32', f: 'items/{itemId', t: 'GET /api/dictation/items/{id}: các clip và câu thoại, link audio ký có hạn. Lưu tiến độ ở dòng 35.' },
        { s: BE + 'Services/Learning/DictationService.cs:218', f: 'GetItemAsync', t: 'GetItemAsync: tải bộ clip và tiến độ của người học.' },
        { s: FE + 'features/dictation/dictationText.js:14', f: 'export function alignWords', t: 'alignWords: so từ gõ với câu gốc bằng LCS (quy hoạch động). Gõ thiếu hay thừa 1 từ thì các từ sau vẫn khớp đúng.' },
        { s: FE + 'features/dictation/dictationText.js:58', f: 'export function pickHidden', t: 'pickHidden: ẩn từ ngẫu nhiên theo seed. Cùng seed thì cùng các từ bị ẩn.' },
        { s: BE + 'Services/Grammar/GrammarArticleService.cs:63', f: '_html.Sanitize', t: 'HTML bài ngữ pháp được lọc khi lưu (HtmlSanitizer). Ở FE lọc thêm lần nữa bằng DOMPurify (lib/sanitize.js).' },
      ],
      rc: [['Vì sao dùng LCS chứ không so từng vị trí?', 'So từng vị trí thì gõ thiếu 1 từ sẽ làm lệch cả phần còn lại của câu. LCS tìm dãy từ khớp dài nhất nên vẫn chấm đúng các từ phía sau.']],
    },
    {
      id: 't9', day: 2, n: 'T9', title: 'VIP và thanh toán VNPay', m2: 45, m1: 30, lesson: '11-vip-thanh-toan.html',
      goal: 'Kể được đường đi của tiền: tạo đơn → VNPay → máy chủ xác nhận → cộng hạn VIP. Và vì sao không bị cộng 2 lần.',
      steps: [
        { s: FE + 'features/vip/VipPage.jsx:187', f: 'createVipOrder(plan.code)', star: 1, t: 'Tạo đơn, nhận paymentUrl, rồi chuyển trình duyệt sang trang thanh toán của VNPay.' },
        { s: BE + 'Services/Vip/VipService.cs:43', f: 'CreateOrderAsync', star: 1, t: 'CreateOrderAsync: tạo đơn PENDING có mã TxnRef riêng, rồi dựng URL thanh toán.' },
        { s: BE + 'Services/Vip/VnPayClient.cs:21', f: 'BuildPaymentUrl', t: 'BuildPaymentUrl: sắp tham số theo tên rồi ký HMAC-SHA512 bằng HashSecret.' },
        { s: BE + 'Controllers/VipController.cs:58', f: 'vnpay-ipn', star: 1, t: 'vnpay-ipn: VNPay gọi thẳng vào máy chủ (máy với máy) để báo kết quả. vnpay-return (dòng 37) là lúc trình duyệt quay về.' },
        { s: BE + 'Services/Vip/VipService.cs:111', f: 'ConfirmPaymentAsync', star: 1, t: 'ConfirmPaymentAsync: kiểm chữ ký → tìm đơn → số tiền phải khớp (VNPay gửi số tiền × 100) → chỉ xử lý đơn còn PENDING.' },
        { s: BE + 'Services/Vip/VnPayClient.cs:50', f: 'VerifySignature', t: 'VerifySignature: tự ký lại các tham số nhận được, rồi so với chữ ký VNPay gửi kèm.' },
        { s: BE + 'Repositories/Vip/VipRepository.cs:101', f: 'CompleteOrderAsync', star: 1, t: 'Một giao dịch: chốt đơn (chỉ khi còn PENDING) → cộng hạn VIP nối tiếp → ghi VipHistory. Return và IPN đến cùng lúc thì vẫn chỉ cộng 1 lần.' },
        { s: BE + 'Services/Vip/AccessService.cs:34', f: 'CanUseAsync', star: 1, t: 'CanUseAsync: nội dung VIP chỉ mở cho tài khoản VIP còn hạn hoặc ADMIN. Được gọi khi bắt đầu thi và khi tải Part.' },
      ],
      rc: [
        ['Vì sao không tin ngay trang vnpay-return?', 'Người dùng có thể tự sửa URL. Phải kiểm chữ ký HMAC và số tiền. IPN là kênh máy chủ với máy chủ nên đáng tin hơn.'],
        ['Return và IPN cùng đến thì có cộng VIP 2 lần không?', 'Không. Câu UPDATE chỉ đổi đơn còn PENDING. Bên đến sau thấy 0 dòng bị đổi nên dừng lại.'],
      ],
    },
    {
      id: 't10', day: 2, n: 'T10', title: 'Web Admin: nhập đề, tải media, xuất bản', m2: 75, m1: 45, lesson: '12-web-admin.html',
      goal: 'Kể được đường đi của một đề: thư mục Excel + audio → kiểm lỗi → lưu → tải media lên R2 → xuất bản.',
      steps: [
        { s: AD + 'App.jsx:277', f: 'Navigate to="/dashboard"', star: 1, t: 'Bảng route của Admin: dashboard, exams, exams/new, users, vip, reports…' },
        { s: AD + 'features/exams/services/examService.js:33', f: 'export function saveExamContent', t: 'Khác web người học: hàm nhận accessToken và gọi thẳng apiClient. Đề mới → POST /import, đề cũ → PUT /content.' },
        { s: AD + 'features/exams/components/ExamUploadView.jsx:382', f: 'async function selectFiles', star: 1, t: 'selectFiles: Admin chọn cả thư mục đề (1 file Excel, nhiều file audio và ảnh).' },
        { s: AD + 'features/exams/utils/folderParser.js:111', f: 'export async function parseExcelQuestions', star: 1, t: 'Đọc Excel bằng SheetJS, ngay trên trình duyệt. convertRowsToGroups (dòng 153) gom các dòng thành nhóm câu.' },
        { s: AD + 'features/exams/utils/examStructure.js:58', f: 'export function structureIssues', t: 'structureIssues: kiểm đủ 200 câu và đúng số câu mỗi Part trước khi gửi lên.' },
        { s: AD + 'features/exams/components/ExamUploadView.jsx:676', f: 'async function save()', star: 1, t: 'save(): gửi nội dung đề (dòng 718), rồi tải media của từng nhóm lên (dòng 743).' },
        { s: BE + 'Controllers/AdminExamsController.cs:64', f: 'HttpPost("import")', star: 1, t: 'POST /api/admin/exams/import.' },
        { s: BE + 'Services/Exams/ExamContentService.cs:143', f: 'SavePackageAsync', star: 1, t: 'SavePackageAsync: chạy 2 bộ kiểm lỗi (nội dung và cấu trúc). Có lỗi thì không ghi gì cả.' },
        { s: BE + 'Repositories/Exams/ExamContentRepository/ExamContentRepository.Package.cs:12', f: 'SavePackageAsync', t: 'Ghi cả đề trong 1 giao dịch.' },
        { s: BE + 'Services/Media/ExamMediaService.cs:34', f: 'UploadAsync', star: 1, t: 'UploadAsync: nhận diện loại file theo nội dung, giới hạn kích thước, kiểm tên file → đẩy lên R2 (dòng 129) → lưu StorageKey vào bảng Media.' },
        { s: BE + 'Controllers/AdminExamsController.cs:120', f: '/status', star: 1, t: 'Xuất bản: PUT /status. Đề chưa đủ điều kiện thì trả 400 kèm danh sách lỗi.' },
        { s: BE + 'Repositories/Exams/ExamContentRepository/ExamContentRepository.Publishing.cs:28', f: 'sp_PublishExam', t: 'Gọi EXEC dbo.sp_PublishExam. Điều kiện cuối cùng do SQL quyết định.' },
      ],
      rc: [
        ['File Excel có 1 câu sai thì sao?', 'FE báo lỗi trước. Nếu vẫn gửi lên, máy chủ kiểm lại và không ghi gì, vì cả đề được ghi trong 1 giao dịch.'],
        ['File audio được lưu ở đâu, người học nghe bằng link gì?', 'Lưu trên Cloudflare R2, CSDL chỉ giữ StorageKey. Người học nhận link ký có hạn, mặc định 10 phút (PlayMediaSigner).'],
      ],
    },
    {
      id: 't11', day: 2, n: 'T11', title: 'Tổng ôn: tập chỉ đúng file trong 30 giây', m2: 60, m1: 30, lesson: '14-on-tap.html',
      goal: 'Khi bị hỏi "chỗ đó code ở đâu?", mở được đúng file trong 30 giây.',
      steps: [
        { star: 1, t: 'Làm quiz "Đoán file" ở cuối trang, đạt từ 80% (đạt thì mục này tự được tích).' },
        { star: 1, t: 'Chỉ nhìn "Bản đồ 1 trang", kể to 5 luồng: đăng nhập, làm bài thi, ôn từ, mua VIP, nhập đề. Mỗi luồng tối đa 3 phút.' },
        { t: 'Mở 14-on-tap.html, ôn 20 thẻ nhớ.' },
        { t: 'Mở KeHoach_DocHieuCode_ToeicMind_3Ngay.xlsx, sheet "Hỏi đáp bảo vệ": tự trả lời 10 câu, mỗi câu mở đúng file trong code.' },
      ],
    },
  ]

  // Bản đồ 1 trang: mỗi luồng từ màn hình xuống bảng.
  const flows = [
    { n: 'Đăng nhập', ui: [FE + 'features/auth/hooks/useAuthForm.js:36', 'useAuthForm.submit'], api: 'POST /api/auth/login', be: [[BE + 'Controllers/AuthController.cs:36', 'AuthController.Login'], [BE + 'Services/Auth/AuthService.cs:59', 'AuthService.LoginAsync']], db: 'Users, RefreshTokens' },
    { n: 'Làm mới token', ui: [FE + 'lib/apiClient.js:97', 'requestTokenRefresh'], api: 'POST /api/auth/refresh', be: [[BE + 'Controllers/AuthController.cs:57', 'AuthController.Refresh'], [BE + 'Services/Auth/AuthService.cs:82', 'AuthService.RefreshAsync']], db: 'RefreshTokens' },
    { n: 'Bắt đầu thi', ui: [FE + 'features/exams/components/ModeDialog.jsx:117', 'ModeDialog'], api: 'POST /api/attempts', be: [[BE + 'Controllers/AttemptsController.cs:17', 'AttemptsController.Start'], [BE + 'Services/Learning/AttemptService.cs:41', 'AttemptService.StartAsync']], db: 'Attempt, AttemptAnswer' },
    { n: 'Tải đề (1 Part)', ui: [FE + 'features/exams/ExamRunner.jsx:438', 'ExamRunner'], api: 'GET /api/exams/{id}/parts/{p}', be: [[BE + 'Controllers/ExamsController.cs:45', 'ExamsController.Part'], [BE + 'Services/Learning/ExamPlayService.cs:104', 'ExamPlayService.GetPartAsync']], db: 'QuestionGroup, Question, QuestionOption, Media (+ cache RAM)' },
    { n: 'Chọn đáp án', ui: [FE + 'features/exams/ExamRunner.jsx:675', 'ExamRunner.choose'], api: 'PUT /api/attempts/{id}/answers/{q}', be: [[BE + 'Controllers/AttemptsController.cs:30', 'AttemptsController.SaveAnswer'], [BE + 'Services/Learning/AttemptService.cs:162', 'SaveAnswerAsync']], db: 'AttemptAnswer' },
    { n: 'Nộp bài, chấm điểm', ui: [FE + 'features/exams/ExamRunner.jsx:695', 'ExamRunner.submit'], api: 'POST /api/attempts/{id}/submit', be: [[BE + 'Controllers/AttemptsController.cs:40', 'AttemptsController.Submit'], [BE + 'Services/Learning/AttemptService.cs:338', 'GradeAsync']], db: 'Attempt, AttemptAnswer, ScoreConversion, UserQuestionProgress, StudyDay' },
    { n: 'Lộ trình cá nhân', ui: [FE + 'features/plan/PlanPage.jsx:269', 'PlanPage'], api: 'GET /api/me/learning-plan', be: [[BE + 'Controllers/MeController.cs:35', 'MeController.LearningPlan'], [BE + 'Services/Learning/PersonalizationService.cs:80', 'PersonalizationService.GetPlanAsync']], db: 'Users, Attempt, AttemptAnswer, UserQuestionProgress' },
    { n: 'Ôn một từ', ui: [FE + 'features/vocab/VocabSession.jsx:154', 'VocabSession'], api: 'POST /api/vocab/{id}/review', be: [[BE + 'Controllers/VocabLearningController.cs:33', 'VocabLearningController.Review'], [BE + 'Services/Learning/VocabScheduler.cs:110', 'VocabScheduler.Next (SM-2)']], db: 'UserVocabProgress' },
    { n: 'Nghe chép', ui: [FE + 'features/dictation/dictationText.js:14', 'alignWords (LCS)'], api: 'GET /api/dictation/items/{id} · POST …/progress', be: [[BE + 'Controllers/DictationController.cs:32', 'DictationController.Item'], [BE + 'Services/Learning/DictationService.cs:283', 'SaveProgressAsync']], db: 'ListeningItem, ListeningClip, UserListeningProgress' },
    { n: 'Mua VIP', ui: [FE + 'features/vip/VipPage.jsx:187', 'VipPage'], api: 'POST /api/vip/orders → VNPay → GET /api/vip/vnpay-ipn', be: [[BE + 'Services/Vip/VipService.cs:111', 'VipService.ConfirmPaymentAsync'], [BE + 'Repositories/Vip/VipRepository.cs:101', 'CompleteOrderAsync']], db: 'PaymentOrder, Users.VipExpiresAt, VipHistory' },
    { n: 'Admin nhập đề', ui: [AD + 'features/exams/components/ExamUploadView.jsx:676', 'ExamUploadView.save'], api: 'POST /api/admin/exams/import · POST …/groups/{g}/media', be: [[BE + 'Controllers/AdminExamsController.cs:64', 'AdminExamsController.Import'], [BE + 'Services/Exams/ExamContentService.cs:143', 'SavePackageAsync']], db: 'Exam, QuestionGroup, Question, QuestionOption, Media (+ R2)' },
    { n: 'Admin xuất bản', ui: [AD + 'features/exams/components/ExamUploadView.jsx:873', 'confirmPublish'], api: 'PUT /api/admin/exams/{id}/status', be: [[BE + 'Controllers/AdminExamsController.cs:120', 'AdminExamsController.ChangeStatus'], [DB + '02_views_procs_triggers.sql:207', 'sp_PublishExam']], db: 'Exam.Status' },
  ]

  // Quiz "Đoán file": đáp án đúng luôn ở vị trí 0, quizRunner sẽ đảo thứ tự.
  const drill = [
    { q: 'Admin khóa tài khoản, người đó bị chặn ngay ở request kế tiếp. Code kiểm nằm ở đâu?', o: ['Program.cs → JwtBearerEvents.OnTokenValidated', 'AuthService.LoginAsync → kiểm Users.Status', 'apiClient.js → request() kiểm mã 403', 'AdminUserService → xóa access token trong CSDL'], a: 0, w: 'Program.cs:131. Mỗi request có token đều đọc lại Users.Status và Role. Access token không được lưu trong CSDL nên không thể "xóa" nó.' },
    { q: 'Điểm 5–495 của từng kỹ năng được tra ở đâu?', o: ['AttemptRepository.GetScaledScoreAsync → bảng ScoreConversion', 'ScoreBands.LevelFor → công thức nhân hệ số', 'resultModel.js → bảng quy đổi nằm ở FE', 'ExamTimeRules → tính theo thời gian làm bài'], a: 0, w: 'AttemptRepository.cs:206. GradeAsync đếm câu đúng rồi tra bảng theo (Skill, CorrectCount). ScoreBands.LevelFor chỉ xếp mức (level) từ điểm đã có.' },
    { q: 'Hai tab cùng bấm Nộp bài. Cái gì bảo đảm chỉ chấm 1 lần?', o: ['FinalizeAsync: UPDATE … WHERE Status = IN_PROGRESS', 'ExamRunner.submit(): khóa nút sau lần bấm đầu', 'AttemptsController.Submit: dùng lock trong C#', 'Trigger SQL trên bảng Attempt chặn lần thứ 2'], a: 0, w: 'AttemptRepository.cs:213. Câu UPDATE có điều kiện nên chỉ 1 bên đổi được dòng. Khóa nút chỉ có tác dụng trong 1 tab.' },
    { q: 'Người học tắt máy khi đang thi. Ai nộp bài hộ?', o: ['AttemptAutoSubmitWorker, hoặc lần truy cập kế tiếp', 'Đồng hồ trong ExamRunner.jsx tự gọi submit', 'Job của SQL Server Agent chạy mỗi phút', 'Không ai, lượt nằm ở IN_PROGRESS mãi'], a: 0, w: 'AttemptAutoSubmitWorker.cs:21 gọi AutoSubmitOverdueAsync. Ngoài ra ExpireIfNeededAsync tự nộp khi có người mở lại lượt. Máy đã tắt thì đồng hồ FE không chạy nữa.' },
    { q: 'Lịch ôn từ vựng (SM-2) được tính ở đâu?', o: ['VocabScheduler.Next (backend)', 'planner.js → planSession (frontend)', 'scoring.js → classify (frontend)', 'VocabLearningRepository → thủ tục SQL'], a: 0, w: 'VocabScheduler.cs:110. planner.js chỉ xếp bài trong 1 phiên, scoring.js chỉ chấm mức nhớ để gửi lên. Lịch ôn dài ngày do máy chủ tính.' },
    { q: 'Câu gõ lại trong nghe chép được so với câu gốc ở đâu?', o: ['dictationText.js → alignWords (LCS, chạy trên trình duyệt)', 'DictationService.SaveProgressAsync (chạy ở máy chủ)', 'ClipStage.jsx → so từng vị trí từ', 'DictationRepository → so bằng SQL LIKE'], a: 0, w: 'dictationText.js:14. Đây là bảng quy hoạch động LCS. Máy chủ chỉ lưu kết quả (độ chính xác).' },
    { q: 'Chữ ký VNPay được kiểm ở đâu?', o: ['VnPayClient.VerifySignature (HMAC-SHA512)', 'VipResultPage.jsx → đọc vnp_ResponseCode', 'AccessService.HasVipAsync', 'Program.cs → middleware riêng cho VNPay'], a: 0, w: 'VnPayClient.cs:50, được gọi đầu tiên trong VipService.ConfirmPaymentAsync. Mọi thứ ở FE đều sửa được nên không dùng để xác nhận tiền.' },
    { q: 'Người không có VIP bị chặn làm đề VIP ở đâu?', o: ['AccessService.CanUseAsync (khi bắt đầu thi và khi tải Part)', 'LearnerRoutes.jsx chặn route /attempt/:id', 'ModeDialog.jsx ẩn nút Bắt đầu', 'View SQL vw_ExamSetSummary lọc đề VIP'], a: 0, w: 'AccessService.cs:34, gọi từ AttemptService.StartAsync và ExamPlayService.GetPartAsync. Chặn ở máy chủ thì gọi thẳng API cũng không qua được.' },
    { q: 'Refresh token đã bị thu hồi nhưng có người gửi lại. Code xử lý ở đâu?', o: ['AuthService.RefreshAsync → thu hồi mọi token của người đó', 'apiClient.requestTokenRefresh → đăng xuất', 'JwtService.GenerateToken → cấp token mới', 'Program.cs → OnChallenge trả 401'], a: 0, w: 'AuthService.cs:89–91. Đây là cơ chế phát hiện token bị dùng lại (reuse detection).' },
    { q: 'File Excel đề thi được đọc ở đâu?', o: ['folderParser.parseExcelQuestions (SheetJS, trên trình duyệt Admin)', 'ExamContentService.SavePackageAsync (máy chủ)', 'AdminExamsController.Import (nhận file .xlsx)', 'sp_ValidateExam (SQL đọc file Excel)'], a: 0, w: 'folderParser.js:111. Máy chủ chỉ nhận JSON đã được chuyển sẵn từ Excel.' },
    { q: 'Ai quyết định cuối cùng một đề có được xuất bản không?', o: ['Thủ tục SQL sp_ValidateExam / sp_PublishExam', 'ExamUploadView.jsx → checkPublish()', 'examStructure.js → publishWarnings()', 'ExamMapper.cs khi đổi Status'], a: 0, w: 'ExamContentRepository.Publishing.cs:28 gọi sp_PublishExam. FE có kiểm trước, nhưng chỉ để báo sớm cho Admin.' },
    { q: 'Link audio mà người học nghe được tạo ở đâu, dùng được bao lâu?', o: ['PlayMediaSigner → R2 ký link, mặc định 10 phút', 'Thư mục wwwroot của API, không hết hạn', 'CSDL lưu base64, gửi kèm nội dung đề', 'FE tự ghép URL R2 công khai, không hết hạn'], a: 0, w: 'PlayMediaSigner.cs:28 và R2MediaStorage.SignReadAsync. Cấu hình R2:SignedUrlMinutes, giới hạn từ 1 đến 60 phút.' },
    { q: '3 request cùng nhận 401. FE gọi refresh mấy lần?', o: ['1 lần (biến activeRefresh trong apiClient.js)', '3 lần, mỗi request tự refresh riêng', '0 lần, đăng xuất ngay lập tức', '2 lần: lần đầu và một lần thử lại'], a: 0, w: 'apiClient.js:97–98. Các request sau dùng chung promise của lượt refresh đang chạy.' },
    { q: 'Service trả mã lỗi "ABC_NOT_FOUND" không có trong bảng. API trả HTTP gì?', o: ['404, theo luật dự phòng trong ApiErrors.Result', '409, vì mọi mã lạ đều là xung đột', '400, vì đây là lỗi dữ liệu đầu vào', '500, vì mã không có trong bảng'], a: 0, w: 'ApiErrors.cs:215. Mã có đuôi _NOT_FOUND → 404, các mã lạ khác → 409.' },
  ]

  window.FAST = { stations, flows, drill }

  // ---------------- Hiển thị ----------------
  const MODE_KEY = 'fastMode'
  const stepId = (st, i) => `ct-${st.id}-${i}`
  const fmt = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m}′`)
  const label = (s) => {
    const { path, line } = TM.parseSrc(s.s)
    return `${path.split('/').pop()}${s.r ? ':' + s.r : line ? ':' + line : ''}`
  }

  TM.ready.push(() => {
    const { esc, state } = TM
    const page = '00-doc-code-cap-toc.html'
    TM.renderTop(page)
    const mode = () => (TM.state.settings[MODE_KEY] === '1' ? '1' : '2')
    const visible = (st) => mode() === '2' || st.m1 > 0
    const stepsOf = (st) => st.steps.map((s, i) => ({ ...s, id: stepId(st, i) })).filter((s) => mode() === '2' || s.star)

    // Số liệu đầu trang
    const files = new Set(stations.flatMap((st) => st.steps.filter((s) => s.s).map((s) => TM.parseSrc(s.s).path)))
    const codeSteps = stations.reduce((n, st) => n + st.steps.filter((s) => s.s).length, 0)
    document.getElementById('n-files').textContent = files.size
    document.getElementById('n-steps').textContent = codeSteps

    // Các trạm
    const box = document.getElementById('stations')
    box.innerHTML = stations
      .map((st) => {
        const steps = st.steps
          .map((s, i) => {
            const id = stepId(st, i)
            const link = s.s ? TM.srcLink(s.s, label(s)) + ' — ' : ''
            return `<li class="step" data-star="${s.star ? 1 : 0}"><label class="check-item"><input type="checkbox" data-id="${id}"><span>${s.star ? '<b class="star" title="Vẫn đọc khi chỉ có 1 ngày">★</b> ' : ''}${link}${esc(s.t)}</span></label></li>`
          })
          .join('')
        const rc = (st.rc || [])
          .map(([q, a]) => `<div class="recall"><b>${esc(q)}</b><div class="reveal">${esc(a)}</div></div>`)
          .join('')
        return `<section class="sec station" id="${st.id}" data-m1="${st.m1}">
          <div class="st-head">
            <span class="st-n">${esc(st.n)}</span>
            <div><h2>${esc(st.title)}</h2>
              <div class="st-meta"><span class="chip">Ngày ${st.day}</span><span class="chip">⏱ <span class="t2">${fmt(st.m2)}</span><span class="t1">${fmt(st.m1)}</span></span><span class="chip" data-count="${st.id}"></span>${st.lesson ? `<a class="chip chip-info" href="${st.lesson}">Đào sâu: bài ${st.lesson.slice(0, 2)} ↗</a>` : ''}</div>
            </div>
          </div>
          <p class="st-goal"><b>Mục tiêu:</b> ${esc(st.goal)}</p>
          <ol class="check-list steps">${steps}</ol>
          ${rc ? `<h3>Tự kiểm (nói to rồi mới bấm xem)</h3>${rc}` : ''}
        </section>`
      })
      .join('')
    box.querySelectorAll('input[data-id]').forEach((cb) => cb.addEventListener('change', () => TM.setDone(cb.dataset.id, cb.checked)))
    TM.initWidgets(box)

    // Bản đồ 1 trang
    document.getElementById('flows').innerHTML = flows
      .map(
        (f) => `<li class="flow-row"><div class="flow-name"><b>${esc(f.n)}</b><code>${esc(f.api)}</code></div><div class="flow-chain">${[
          TM.srcLink(f.ui[0], f.ui[1]),
          ...f.be.map(([s, l]) => TM.srcLink(s, l)),
        ].join('<span class="arrow">→</span>')}<span class="arrow">→</span><span class="flow-db"><b>Bảng:</b> ${esc(f.db)}</span></div></li>`,
      )
      .join('')

    // Quiz đoán file
    TM.quizRunner(document.getElementById('drill'), drill, {
      key: 'fast-drill',
      itemId: stepId(stations.find((s) => s.id === 't11'), 0),
      title: `${drill.length} câu. Đạt từ 80% thì mục đầu tiên của trạm T11 tự được tích.`,
    })

    // Mục lục trái
    const toc = document.getElementById('toc')
    const fixed = [...document.querySelectorAll('main section.sec[id]:not(.station)')]
    const tocItem = (id, text) => `<li><a href="#${id}" data-sec="${id}">${esc(text)}</a></li>`
    toc.innerHTML = `<h4>Trong trang này</h4><ol>${fixed
      .slice(0, 4)
      .map((s) => tocItem(s.id, s.querySelector('h2').textContent))
      .join('')}${stations.map((st) => tocItem(st.id, `${st.n}. ${st.title}`)).join('')}${fixed
      .slice(4)
      .map((s) => tocItem(s.id, s.querySelector('h2').textContent))
      .join('')}</ol>`
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) toc.querySelectorAll('a').forEach((a) => (a.dataset.active = String(a.dataset.sec === e.target.id)))
        }),
      { rootMargin: '-30% 0px -60% 0px' },
    )
    document.querySelectorAll('main section.sec[id]').forEach((s) => io.observe(s))

    // Ghi chú
    const notes = document.getElementById('notes')
    notes.value = state.notes.fast || ''
    let t
    notes.addEventListener('input', () => {
      clearTimeout(t)
      t = setTimeout(() => {
        TM.state.notes.fast = notes.value
        TM.commit()
      }, 400)
    })

    // Chọn chế độ
    document.querySelectorAll('[data-mode-btn]').forEach((b) =>
      b.addEventListener('click', () => {
        TM.state.settings[MODE_KEY] = b.dataset.modeBtn
        TM.commit()
      }),
    )

    function progress(list) {
      let done = 0,
        total = 0
      list.forEach((st) =>
        stepsOf(st).forEach((s) => {
          total++
          if (TM.isDone(s.id)) done++
        }),
      )
      return { done, total, pct: total ? Math.round((done * 100) / total) : 0 }
    }

    function refresh() {
      const m = mode()
      document.body.dataset.mode = m
      document.querySelectorAll('[data-mode-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modeBtn === m)))
      box.querySelectorAll('input[data-id]').forEach((cb) => {
        const on = TM.isDone(cb.dataset.id)
        cb.checked = on
        cb.closest('.check-item').dataset.done = String(on)
      })
      const shown = stations.filter(visible)
      for (const st of stations) {
        const p = progress([st])
        const chip = box.querySelector(`[data-count="${st.id}"]`)
        chip.textContent = `☑ ${p.done}/${p.total}`
        chip.className = `chip ${p.total && p.done === p.total ? 'chip-ok' : ''}`
        const sec = document.getElementById(st.id)
        sec.dataset.done = String(p.total > 0 && p.done === p.total)
        const a = toc.querySelector(`a[data-sec="${st.id}"]`)
        a.dataset.done = sec.dataset.done
        a.parentElement.hidden = !visible(st)
      }
      // Lịch tóm tắt
      document.getElementById('plan').innerHTML = [1, 2]
        .map((day) => {
          const list = shown.filter((st) => st.day === day)
          if (!list.length) return ''
          const mins = list.reduce((n, st) => n + (m === '1' ? st.m1 : st.m2), 0)
          return list
            .map((st, i) => {
              const p = progress([st])
              return `<tr>${i === 0 ? `<td rowspan="${list.length}"><b>${m === '1' ? 'Cả ngày' : 'Ngày ' + day}</b><br><span class="small muted">≈ ${fmt(mins)}</span></td>` : ''}<td><a href="#${st.id}">${esc(st.n)}. ${esc(st.title)}</a></td><td>${fmt(m === '1' ? st.m1 : st.m2)}</td><td><span class="bar"><i style="width:${p.pct}%"></i></span><span class="small">${p.done}/${p.total}</span></td></tr>`
            })
            .join('')
        })
        .join('')
      const total = shown.reduce((n, st) => n + (m === '1' ? st.m1 : st.m2), 0)
      const nSt = shown.filter((st) => st.id[0] === 't').length
      document.getElementById('plan-total').textContent = m === '1' ? `Chỉ có 1 ngày: ${nSt} trạm, khoảng ${fmt(total)}. Chỉ đọc các bước có ★.` : `2 ngày: ${nSt} trạm, khoảng ${fmt(total)} (mỗi ngày hơn 5 giờ, chưa tính nghỉ).`
      // Thanh tiến độ bên phải
      const all = progress(shown)
      const rows = [['Tất cả', all]]
      if (m === '2') rows.push(['Ngày 1', progress(shown.filter((s) => s.day === 1))], ['Ngày 2', progress(shown.filter((s) => s.day === 2))])
      document.getElementById('fast-progress').innerHTML = rows
        .map(([name, p]) => `<div class="fp-row"><span>${name}</span><span class="bar"><i style="width:${p.pct}%"></i></span><b>${p.pct}%</b></div>`)
        .join('')
      const next = shown.find((st) => {
        const p = progress([st])
        return p.done < p.total
      })
      const nb = document.getElementById('next-station')
      nb.href = next ? `#${next.id}` : '#doan-file'
      nb.textContent = next ? `Trạm tiếp theo: ${next.n} →` : '🎉 Xong hết. Làm lại quiz Đoán file →'
      TM.renderTop(page)
    }
    TM.onChange(refresh)
    refresh()
    // Các trạm được vẽ bằng JS nên lúc tải trang trình duyệt chưa thấy #t4…: cuộn lại sau khi vẽ xong.
    if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
  })
})()
