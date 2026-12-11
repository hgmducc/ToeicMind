"use strict";
// Bộ slide báo cáo KLTN ToeicMind, dựng theo mẫu KLTN_Slides_LeQuangHuy.pptx
// (bìa và trang cuối nền navy, nhãn "PHẦN ...", tiêu đề kiểu Title Case, đường kẻ xanh dưới tiêu đề, Arial).
//
// Build (pptxgenjs nằm trong node_modules của skill slides-spec):
//   set NODE_PATH=C:\Users\Admin\.claude\skills\slides-spec\node_modules
//   node build_kltn.js [out.pptx]
// Số liệu lấy từ BaoCao_KLTN_ToeicMind_HoangMinhDuc.docx (chỉ đọc).

const path = require("path");
const pptxgen = require("pptxgenjs");
// index.js của helpers nạp skia-canvas (chưa cài) nên chỉ nạp các module cần dùng.
const { imageSizingCrop, imageSizingContain } = require("./helpers/image");
const { warnIfSlideHasOverlaps, warnIfSlideElementsOutOfBounds } = require("./helpers/layout");
const { safeOuterShadow } = require("./helpers/util");

const PPTX_SKILL = process.env.PPTX_SKILL ||
  "C:/Users/Admin/.claude/skills/synced/e54b8e55-fccd-40e7-847c-efebceab23f1_68e08a96-5a66-486e-808a-7e00f5694c3c/pptx";
const { applyTheme } = require(path.join(PPTX_SKILL, "scripts", "apply_theme.js"));

const OUT = path.resolve(process.argv[2] || path.join(__dirname, "out", "KLTN_ToeicMind.pptx"));
const IMG = (n) => path.join(__dirname, "assets", "img", n);
const ICON = (n, c = "2563EB") => path.join(__dirname, "assets", "icons", `${n}_${c}.png`);

// ── Theme: màu của file mẫu (navy 0F172A, chữ 334155, xanh 2563EB / 60A5FA, nền F8FAFC, viền E2E8F0)
const THEME = {
  name: "ToeicMind KLTN",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "0F172A", lt1: "FFFFFF", dk2: "334155", lt2: "F8FAFC",
    accent1: "2563EB", accent2: "60A5FA", accent3: "EFF6FF", accent4: "1E3A8A",
    accent5: "64748B", accent6: "E2E8F0", hlink: "2563EB", folHlink: "1E40AF",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in, như file mẫu
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.author = "Hoàng Minh Đức";
pres.company = "Học viện Nông nghiệp Việt Nam";
pres.subject = "Khóa luận tốt nghiệp";
pres.title = "Xây dựng website học và luyện thi TOEIC – ToeicMind";

const C = pres.SchemeColor;
const NAVY = C.text1, SLATE = C.text2, WHITE = C.background1, BG = C.background2;
const BLUE = C.accent1, LBLUE = C.accent2, TINT = C.accent3, DEEP = C.accent4, MUTED = C.accent5, RULE = C.accent6;

const L = 0.8, CW = 11.73, R = L + CW; // lề trái 0.8 in và bề rộng nội dung như file mẫu
const FOOTER = "Hoàng Minh Đức  ·  Khóa luận tốt nghiệp  ·  Website học và luyện thi TOEIC";

// ── Layouts (slide masters của pptxgenjs)
pres.defineSlideMaster({
  title: "COVER",
  background: { color: NAVY },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: L, y: 2.42, w: 7.0, h: 1.45, fontSize: 32, bold: true,
      color: WHITE, margin: 0, valign: "top", align: "left", lineSpacingMultiple: 1.05 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: BG },
  objects: [
    { line: { x: L, y: 1.36, w: CW, h: 0, line: { color: BLUE, width: 1.5 } } },
    { text: { text: FOOTER, options: { x: L, y: 7.0, w: 9.0, h: 0.3, fontSize: 11, color: MUTED, margin: 0, valign: "middle" } } },
    { placeholder: { options: { name: "kicker", type: "body", x: L, y: 0.36, w: CW, h: 0.32, fontSize: 14, bold: true,
      color: BLUE, charSpacing: 1, margin: 0, valign: "middle", bullet: false }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: L, y: 0.7, w: CW, h: 0.56, fontSize: 28, bold: true,
      color: NAVY, margin: 0, valign: "middle", align: "left" }, text: "" } },
  ],
  slideNumber: { x: 11.93, y: 7.0, w: 0.6, h: 0.3, fontSize: 11, color: HEX.accent5, align: "right", margin: 0 },
});
pres.defineSlideMaster({
  title: "CLOSING",
  background: { color: NAVY },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 1.0, y: 2.15, w: 11.33, h: 1.0, fontSize: 40, bold: true,
      color: WHITE, align: "center", margin: 0, valign: "middle" }, text: "" } },
  ],
});

// ── Helpers
const shadow = () => safeOuterShadow("0F172A", 0.08, 90, 6, 1.5); // đối tượng mới mỗi lần gọi
const NBSP = " ";
// Nối hai từ cuối bằng khoảng trắng không ngắt để dòng cuối không còn một chữ lẻ ("máy / chủ").
function nb(t) {
  const i = t.lastIndexOf(" ");
  return i > 0 && t.indexOf(" ") < i ? t.slice(0, i) + NBSP + t.slice(i + 1) : t;
}

function text(slide, t, o) {
  slide.addText(t, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontSize: 16, color: SLATE }, o));
}
function header(slide, kicker, title) {
  slide.addText(kicker, { placeholder: "kicker", bullet: false });
  slide.addText(title, { placeholder: "title" });
}
function card(slide, x, y, w, h, o = {}) {
  const opts = { x, y, w, h, rectRadius: o.r ?? 0.08, fill: { color: o.fill || WHITE }, objectName: o.name };
  if (o.line !== false) opts.line = { color: o.lineColor || RULE, width: 0.75 };
  if (o.shadow !== false) opts.shadow = shadow();
  slide.addShape(pres.ShapeType.roundRect, opts);
}
function iconCircle(slide, x, y, d, icon, o = {}) {
  slide.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: o.fill || TINT }, objectName: `Icon ${icon}` });
  const s = d * (o.scale || 0.54);
  slide.addImage({ path: ICON(icon, o.color || "2563EB"), x: x + (d - s) / 2, y: y + (d - s) / 2, w: s, h: s,
    altText: o.alt || `Biểu tượng ${icon}` });
}
// Gạch đầu dòng "Tiền tố: nội dung" — tiền tố đậm màu navy, phần sau màu chữ thường (quy ước slide-builder, giống file mẫu).
function richBullets(items, o = {}) {
  const runs = [];
  items.forEach((it, i) => {
    const last = i === items.length - 1;
    const [pre, rest] = Array.isArray(it) ? it : [null, it];
    const para = { bullet: o.bullet === false ? false : { indent: o.indent || 16 }, paraSpaceAfter: o.gap ?? 8 };
    if (pre) {
      runs.push({ text: pre + (rest ? ": " : ""), options: Object.assign({ bold: true, color: o.preColor || NAVY }, para) });
      if (rest) runs.push({ text: nb(rest), options: { color: o.color || SLATE, breakLine: !last } });
      else runs[runs.length - 1].options.breakLine = !last;
    } else {
      runs.push({ text: nb(rest), options: Object.assign({ color: o.color || SLATE, breakLine: !last }, para) });
    }
  });
  return runs;
}
function callout(slide, y, t, o = {}) {
  const h = o.h || 0.5;
  slide.addShape(pres.ShapeType.roundRect, { x: L, y, w: CW, h, rectRadius: 0.08, fill: { color: TINT }, objectName: "Callout" });
  slide.addImage({ path: ICON(o.icon || "lightbulb"), x: L + 0.2, y: y + (h - 0.3) / 2, w: 0.3, h: 0.3, altText: "Biểu tượng ghi nhớ" });
  text(slide, t, { x: L + 0.65, y, w: CW - 0.85, h, fontSize: 15.5, bold: true, color: NAVY, valign: "middle" });
}
function framedImage(slide, file, x, y, w, h, alt, mode = "crop", crop) {
  card(slide, x - 0.06, y - 0.06, w + 0.12, h + 0.12, { r: 0.06 });
  const box = mode === "contain" ? imageSizingContain(IMG(file), x, y, w, h)
    : crop ? imageSizingCrop(IMG(file), x, y, w, h, ...crop) : imageSizingCrop(IMG(file), x, y, w, h);
  slide.addImage(Object.assign({ path: IMG(file), altText: alt }, box));
}
// Ghi chú: với bảng (addTable) helper đọc toạ độ theo EMU nên báo "vượt khung" giả ở slide SM-2;
// mép phải thật của bảng là 12.53 in, nằm trong khung 13.33 in.
function check(slide) {
  warnIfSlideHasOverlaps(slide, pres);
  warnIfSlideElementsOutOfBounds(slide, pres);
}

// ═════════════ 1. Bìa
pres.addSection({ title: "Giới thiệu" });
{
  const s = pres.addSlide({ masterName: "COVER", sectionTitle: "Giới thiệu" });
  s.addImage({ path: IMG("logo_round.png"), x: L, y: 0.6, w: 0.85, h: 0.85, altText: "Logo Học viện Nông nghiệp Việt Nam" });
  text(s, [
    { text: "HỌC VIỆN NÔNG NGHIỆP VIỆT NAM", options: { bold: true, color: WHITE, fontSize: 14, breakLine: true } },
    { text: "KHOA CÔNG NGHỆ THÔNG TIN", options: { color: LBLUE, fontSize: 13 } },
  ], { x: 1.85, y: 0.66, w: 5.9, h: 0.75, valign: "middle", paraSpaceAfter: 4 });
  text(s, "KHÓA LUẬN TỐT NGHIỆP", { x: L, y: 1.9, w: 7.0, h: 0.42, fontSize: 20, bold: true, color: LBLUE, charSpacing: 2 });
  s.addText([
    { text: "XÂY DỰNG WEBSITE HỌC", options: { breakLine: true } },
    { text: "VÀ LUYỆN THI TOEIC" },
  ], { placeholder: "title" });
  text(s, [
    { text: "ToeicMind", options: { bold: true, color: WHITE } },
    { text: "  ·  ôn TOEIC Nghe – Đọc có định hướng, chi phí thấp", options: { color: LBLUE } },
  ], { x: L, y: 3.95, w: 7.0, h: 0.4, fontSize: 17 });
  const info = [
    ["Sinh viên thực hiện: ", "Hoàng Minh Đức"],
    ["Khóa: ", "67", "   |   Ngành: ", "Công nghệ phần mềm"],
    ["Khoa: ", "Công nghệ thông tin"],
    ["Giảng viên hướng dẫn: ", "ThS. Đỗ Thị Nhâm"],
  ];
  const runs = [];
  info.forEach((row, i) => {
    row.forEach((part, j) => {
      const isLabel = j % 2 === 0;
      const opt = { color: isLabel ? LBLUE : WHITE, bold: !isLabel };
      if (j === row.length - 1 && i < info.length - 1) opt.breakLine = true;
      runs.push({ text: part, options: opt });
    });
  });
  text(s, runs, { x: L, y: 4.75, w: 7.0, h: 1.5, fontSize: 16, paraSpaceAfter: 6 });
  text(s, "Hà Nội – 2026", { x: L, y: 6.65, w: 3.0, h: 0.3, fontSize: 13, color: LBLUE });
  // Ảnh trang chủ người học (Hình 4.2) trong khung trắng bo góc
  s.addShape(pres.ShapeType.roundRect, { x: 7.95, y: 0.78, w: 4.66, h: 5.84, rectRadius: 0.12, fill: { color: WHITE },
    shadow: safeOuterShadow("000000", 0.35, 90, 12, 4), objectName: "Khung ảnh bìa" });
  const box = imageSizingCrop(IMG("hinh_4.2.png"), 8.03, 0.86, 4.5, 5.68);
  s.addImage(Object.assign({ path: IMG("hinh_4.2.png"),
    altText: "Ảnh chụp trang chủ người học của ToeicMind: lời chào, chuỗi ngày học, gợi ý hôm nay nên học và các mục Nghe, Đọc, Đề thi, Từ vựng." }, box));
  text(s, "Trang chủ người học (Hình 4.2)", { x: 7.95, y: 6.72, w: 4.66, h: 0.3, fontSize: 12, color: LBLUE, align: "center" });
  s.addNotes("Kính chào Hội đồng. Đề tài khóa luận là Xây dựng website học và luyện thi TOEIC, sản phẩm có tên ToeicMind.\n" +
    "Sinh viên thực hiện là Hoàng Minh Đức, khóa 67, ngành Công nghệ phần mềm; giảng viên hướng dẫn là ThS. Đỗ Thị Nhâm.\n" +
    "Ảnh bên phải là trang chủ của người học trên ToeicMind.");
  check(s);
}

// ═════════════ 2. Nội dung trình bày
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Giới thiệu" });
  header(s, "TỔNG QUAN", "Nội Dung Trình Bày");
  const parts = [
    ["I", "Mở Đầu", "Lý do chọn đề tài · mục tiêu, yêu cầu"],
    ["II", "Công Nghệ Sử Dụng", "SQL Server · ASP.NET Core · React"],
    ["III", "Đặc Tả Yêu Cầu", "3 tác nhân và các chức năng chính"],
    ["IV", "Chức Năng Nổi Bật", "Nhập đề Excel · ôn từ vựng SM-2"],
    ["V", "Kết Quả & Kết Luận", "Kiểm thử · hạn chế · hướng phát triển"],
  ];
  const lw = 7.3, rh = 0.84, gap = 0.17;
  parts.forEach(([num, title, sub], i) => {
    const y = 1.7 + i * (rh + gap);
    card(s, L, y, lw, rh, { name: `Phần ${num}` });
    // Số La Mã nằm ngay trong hình tròn (một đối tượng), không đặt hộp chữ chồng lên hình
    s.addText(num, { shape: pres.ShapeType.ellipse, x: L + 0.2, y: y + 0.14, w: 0.56, h: 0.56, fill: { color: BLUE },
      fontSize: 15, bold: true, color: WHITE, align: "center", valign: "middle", margin: 0, objectName: `Số phần ${num}` });
    text(s, title, { x: L + 0.98, y, w: 2.6, h: rh, fontSize: 18, bold: true, color: NAVY, valign: "middle" });
    text(s, nb(sub), { x: L + 3.65, y, w: lw - 3.8, h: rh, fontSize: 14.5, color: SLATE, valign: "middle" });
  });
  // Ảnh trang Lộ trình (Hình 4.3), cắt giữ phần trên
  const ix = L + lw + 0.4, iw = R - ix - 0.06, ih = 4.45, ratio = 1440 / 1700;
  framedImage(s, "hinh_4.3.png", ix, 1.76, iw, ih,
    "Ảnh chụp trang Lộ trình của người học: điểm hiện tại, mục tiêu, Part và chủ điểm còn yếu, gợi ý hôm nay nên học.",
    "crop", [0, 0, 1, ratio / (iw / ih)]);
  text(s, "Trang Lộ trình của người học (Hình 4.3)", { x: ix - 0.06, y: 1.76 + ih + 0.12, w: iw + 0.12, h: 0.3, fontSize: 12.5, color: MUTED, align: "center" });
  s.addNotes("Phần trình bày gồm năm phần: mở đầu, công nghệ sử dụng, đặc tả yêu cầu, các chức năng nổi bật, cuối cùng là kết quả và kết luận.");
  check(s);
}

// ═════════════ 3. Lý do chọn đề tài
pres.addSection({ title: "I. Mở đầu" });
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "I. Mở đầu" });
  header(s, "PHẦN I: MỞ ĐẦU", "Lý Do Chọn Đề Tài");
  text(s, "Nhu cầu ôn TOEIC rất lớn, nhưng người tự ôn đang gặp 6 khó khăn chính:",
    { x: L, y: 1.6, w: CW, h: 0.42, fontSize: 17, color: SLATE, valign: "middle" });
  const items = [
    ["banknote", "Chi phí cao", "Khóa luyện thi trực tuyến từ 2.625.000 đ trở lên"],
    ["file-text", "Tài liệu rời rạc", "Đề miễn phí rải rác, thường thiếu giải thích tiếng Việt"],
    ["smartphone", `Ứng dụng không bám${NBSP}đề`, "App miễn phí dạy tiếng Anh tổng quát, không theo 7 Part"],
    ["timer", `Thiếu môi trường thi${NBSP}thật`, "Xem đáp án ngay, không tính giờ 200 câu trong 120 phút"],
    ["search", `Không biết mình yếu${NBSP}ở${NBSP}đâu`, "Chỉ có tổng điểm, không chia theo Part, chủ điểm, độ khó"],
    ["calendar", `Từ vựng không có lịch${NBSP}ôn`, "Từ mới ghi chép rời rạc, không ôn lại nên nhanh quên"],
  ];
  const gap = 0.3, w = (CW - gap * 2) / 3, h = 1.78;
  items.forEach(([icon, head, body], i) => {
    const x = L + (i % 3) * (w + gap), y = 2.2 + Math.floor(i / 3) * (h + 0.22);
    card(s, x, y, w, h, { name: `Khó khăn ${i + 1}` });
    iconCircle(s, x + 0.25, y + 0.25, 0.62, icon);
    text(s, head, { x: x + 1.02, y: y + 0.25, w: w - 1.2, h: 0.62, fontSize: 17, bold: true, color: NAVY, valign: "middle" });
    text(s, nb(body), { x: x + 0.25, y: y + 1.0, w: w - 0.5, h: 0.65, fontSize: 14.5 });
  });
  // Phía người soạn đề
  s.addShape(pres.ShapeType.roundRect, { x: L, y: 6.2, w: CW, h: 0.58, rectRadius: 0.08, fill: { color: TINT }, objectName: "Người soạn đề" });
  s.addImage({ path: ICON("folder"), x: L + 0.2, y: 6.34, w: 0.3, h: 0.3, altText: "Biểu tượng thư mục" });
  text(s, [
    { text: "Phía người soạn đề: ", options: { bold: true, color: NAVY } },
    { text: "nhập tay 200 câu kèm giải thích, tệp nghe, ảnh – tốn công, dễ sai sót.", options: { color: SLATE } },
  ], { x: L + 0.65, y: 6.2, w: CW - 0.85, h: 0.58, fontSize: 15.5, valign: "middle" });
  s.addNotes("Nhiều doanh nghiệp tuyển dụng và nhiều trường xét chuẩn đầu ra bằng TOEIC, nên số người tự ôn rất lớn.\n" +
    "Tuy vậy, người tự ôn gặp sáu khó khăn: khóa học tốn từ vài triệu đồng; đề miễn phí rời rạc, thiếu giải thích tiếng Việt; ứng dụng miễn phí không bám cấu trúc 7 Part; thiếu môi trường thi có tính giờ; không biết mình yếu ở Part nào; học từ vựng không có lịch ôn nên nhanh quên.\n" +
    "Về phía người soạn đề, nhập tay một đề 200 câu kèm giải thích, tệp nghe và ảnh rất tốn công và dễ sai. Đó là lý do chọn đề tài.\n\n" +
    "Nguồn: Báo cáo, mục 1.1.");
  check(s);
}

// ═════════════ 4. Mục tiêu & yêu cầu
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "I. Mở đầu" });
  header(s, "PHẦN I: MỞ ĐẦU", "Mục Tiêu & Yêu Cầu Của Đề Tài");
  // Mục tiêu tổng quát (khối nhấn màu xanh đậm)
  card(s, L, 1.7, 5.25, 2.55, { fill: DEEP, line: false, name: "Mục tiêu tổng quát" });
  iconCircle(s, L + 0.3, 1.95, 0.56, "target", { fill: WHITE });
  text(s, "MỤC TIÊU TỔNG QUÁT", { x: L + 1.02, y: 1.95, w: 3.9, h: 0.56, fontSize: 14, bold: true, color: WHITE, charSpacing: 1, valign: "middle" });
  text(s, "Xây dựng website ToeicMind giúp người tự học ôn TOEIC Nghe – Đọc đầy đủ, có định hướng, chi phí thấp; giúp quản trị viên soạn, kiểm tra, quản lý đề thuận tiện.",
    { x: L + 0.3, y: 2.68, w: 4.65, h: 1.45, fontSize: 16, color: WHITE });
  // Phạm vi
  text(s, "PHẠM VI", { x: L, y: 4.45, w: 5.25, h: 0.32, fontSize: 14, bold: true, color: BLUE, charSpacing: 1 });
  const scope = [
    ["layers", "Bài thi Nghe – Đọc: 7 Part, 200 câu, 120 phút"],
    ["users", "3 tác nhân: Khách, Người học, Quản trị viên"],
    ["laptop", "Web: người học dùng cả máy tính và điện thoại"],
    ["wallet", "VNPay tích hợp ở môi trường thử nghiệm"],
  ];
  scope.forEach(([icon, t], i) => {
    const y = 4.88 + i * 0.47;
    iconCircle(s, L, y, 0.38, icon, { scale: 0.6 });
    text(s, t, { x: L + 0.52, y, w: 4.75, h: 0.38, fontSize: 15, valign: "middle" });
  });
  // Yêu cầu chức năng chính
  card(s, 6.4, 1.7, R - 6.4, 4.95, { name: "Yêu cầu chức năng" });
  text(s, "YÊU CẦU CHỨC NĂNG CHÍNH", { x: 6.7, y: 1.95, w: 5.5, h: 0.35, fontSize: 14, bold: true, color: BLUE, charSpacing: 1 });
  text(s, richBullets([
    ["Trang người học", "luyện thi giống thi thật, luyện tập có giải thích tiếng Việt, ngân hàng câu hỏi theo Level, chủ điểm"],
    ["Học cá nhân hóa", `từ vựng theo lịch ôn SM-2, ngữ pháp, luyện nghe chép, kiểm tra đầu vào, lộ${NBSP}trình riêng`],
    ["Trang quản trị", "nhập đề từ Excel, kiểm tra và xuất bản đề; quản lý nội dung, báo lỗi, người dùng, gói VIP"],
    ["Tích hợp dịch vụ", "đăng nhập Google, OTP qua email, lưu tệp trên Cloudflare R2, thanh toán VNPay"],
  ], { gap: 12 }), { x: 6.7, y: 2.45, w: R - 6.4 - 0.55, h: 4.0, fontSize: 16 });
  s.addNotes("Mục tiêu tổng quát là xây dựng website ToeicMind giúp người tự học ôn TOEIC Nghe – Đọc đầy đủ, có định hướng, chi phí thấp, đồng thời giúp quản trị viên soạn và quản lý đề thuận tiện.\n" +
    "Yêu cầu chức năng chia bốn nhóm: trang người học, học cá nhân hóa, trang quản trị và tích hợp các dịch vụ bên ngoài.\n" +
    "Phạm vi là bài thi Nghe – Đọc đủ 7 Part; kỹ năng Nói, Viết chưa làm; VNPay mới tích hợp ở môi trường thử nghiệm.\n\n" +
    "Nguồn: Báo cáo, mục 1.2 và 1.3.");
  check(s);
}

// ═════════════ 5. Cơ sở dữ liệu
pres.addSection({ title: "II. Công nghệ" });
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "II. Công nghệ" });
  header(s, "PHẦN II: CÔNG NGHỆ", "Cơ Sở Dữ Liệu: SQL Server");
  text(s, richBullets([
    ["SQL Server 2025 Express", `hệ quản trị CSDL quan${NBSP}hệ, bản miễn phí`],
    ["35 bảng, 7 nhóm", "dữ liệu được chuẩn hóa, mỗi thông tin chỉ lưu ở một nơi"],
    ["Toàn vẹn dữ liệu", "khóa chính, khóa ngoại, ràng buộc CHECK; giao dịch khi nộp bài, cộng ngày VIP"],
    ["Tiếng Việt", `kiểu nvarchar, bảng so${NBSP}sánh Vietnamese_100_CI_AS`],
    ["Xóa mềm", "nội dung do quản trị viên tạo chỉ được đánh dấu IsDeleted"],
  ], { gap: 12 }), { x: L, y: 1.7, w: 5.6, h: 4.3, fontSize: 16.5 });
  // Biểu đồ số bảng theo nhóm (Bảng 3.25)
  const cx = 6.75, cw = R - cx;
  card(s, cx, 1.7, cw, 4.3, { name: "Biểu đồ số bảng" });
  text(s, "Số bảng theo nhóm (tổng 35 bảng)", { x: cx + 0.3, y: 1.88, w: cw - 0.6, h: 0.36, fontSize: 15, bold: true, color: NAVY });
  s.addChart(pres.ChartType.bar, [{
    name: "Số bảng",
    labels: ["Đề thi và câu hỏi", "Làm bài, tiến độ, đầu vào", "Danh mục và cấu hình", "Từ vựng",
      "Ngữ pháp, nghe, báo lỗi", "Người dùng, xác thực", "VIP và thanh toán"],
    values: [8, 6, 5, 5, 5, 3, 3],
  }], {
    x: cx + 0.15, y: 2.3, w: cw - 0.35, h: 3.6, barDir: "bar", chartColors: [HEX.accent1], barGapWidthPct: 55,
    catAxisOrientation: "maxMin", catAxisLabelFontSize: 13, catAxisLabelColor: HEX.dk2, catAxisLabelFontFace: "+mn-lt",
    catAxisLineShow: false, valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 9,
    valGridLine: { style: "none" }, catGridLine: { style: "none" },
    showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 13, dataLabelFontBold: true,
    dataLabelColor: HEX.dk1, dataLabelFontFace: "+mn-lt", showLegend: false, showTitle: false,
    altText: "Biểu đồ thanh: đề thi và câu hỏi 8 bảng; làm bài, tiến độ, đầu vào 6; danh mục 5; từ vựng 5; ngữ pháp, nghe, báo lỗi 5; người dùng 3; VIP 3.",
  });
  callout(s, 6.2, "Một bảng Attempt lưu mọi lượt làm bài: luyện thi, luyện tập, ngân hàng câu hỏi và kiểm tra đầu vào.");
  s.addNotes("Cơ sở dữ liệu dùng SQL Server 2025 bản Express, gồm 35 bảng chia 7 nhóm; nhóm lớn nhất là đề thi và câu hỏi với 8 bảng.\n" +
    "Dữ liệu được chuẩn hóa, dùng khóa ngoại, ràng buộc CHECK và giao dịch để giữ dữ liệu đúng; ví dụ khi nộp bài, điểm và kết quả từng câu được lưu cùng lúc.\n" +
    "Chữ tiếng Việt lưu bằng kiểu nvarchar với bảng so sánh tiếng Việt. Mọi lượt làm bài, dù là luyện thi hay luyện tập, đều lưu trong một bảng Attempt.\n\n" +
    "Nguồn: Báo cáo, mục 2.3.5, 3.7.1, Bảng 3.25; sơ đồ dữ liệu Hình 3.16 – 3.22.");
  check(s);
}

// ═════════════ 6. Backend
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "II. Công nghệ" });
  header(s, "PHẦN II: CÔNG NGHỆ", "Kiến Trúc Backend: C# và ASP.NET Core");
  text(s, richBullets([
    ["C# và .NET 10", "ngôn ngữ và nền tảng của máy chủ"],
    ["ASP.NET Core Web API", "134 API theo kiểu REST, trao đổi JSON; API quản trị có tiền tố /api/admin"],
    ["Mô hình phân lớp", "Controller – Service – Repository; EF Core 10 ánh xạ bảng thành lớp C#, truy vấn LINQ"],
    ["Bảo mật", "JWT ký HS256 (mã truy cập 15 phút, mã làm mới 7 ngày), mật khẩu băm BCrypt"],
    ["Tác vụ nền", "tự nộp các bài thi đã hết giờ; mỗi bài chỉ chấm một lần"],
  ], { gap: 22 }), { x: L, y: 1.7, w: 5.75, h: 5.0, fontSize: 16 });
  // Sơ đồ các lớp của máy chủ (rút gọn từ Hình 3.15)
  const px = 6.85, pw = R - px;
  card(s, px, 1.62, pw, 5.18, { name: "Sơ đồ lớp máy chủ" });
  const bx = px + 0.3, bw = 3.25, bh = 0.6, gap = 0.2;
  const layers = [
    ["HTTP request từ giao diện", null, "pill"],
    ["Middleware", "CORS, xác thực JWT, phân quyền"],
    ["Controllers (22)", "định tuyến, kiểm tra dữ liệu"],
    ["Services", "làm bài, chấm điểm, SM-2, VIP, nhập đề", "hot"],
    ["Repositories", "truy vấn LINQ, giao dịch"],
    ["AppDbContext", "EF Core 10, mỗi bảng một DbSet"],
  ];
  const ys = [];
  layers.forEach(([name, desc, kind], i) => {
    const y = 1.82 + i * (bh + gap);
    ys.push(y);
    const hot = kind === "hot";
    s.addShape(kind === "pill" ? pres.ShapeType.roundRect : pres.ShapeType.rect, {
      x: bx, y, w: bw, h: bh, rectRadius: kind === "pill" ? 0.3 : undefined,
      fill: { color: hot ? BLUE : TINT }, line: { color: hot ? BLUE : LBLUE, width: 0.75 }, objectName: `Lớp ${name}` });
    const runs = [{ text: name, options: { bold: true, color: hot ? WHITE : NAVY, fontSize: 14, breakLine: !!desc } }];
    if (desc) runs.push({ text: desc, options: { color: hot ? WHITE : SLATE, fontSize: 12 } });
    text(s, runs, { x: bx + 0.1, y, w: bw - 0.2, h: bh, align: "center", valign: "middle" });
    if (i > 0) s.addShape(pres.ShapeType.line, { x: bx + bw / 2, y: y - gap, w: 0, h: gap,
      line: { color: HEX.accent5, width: 1.25, endArrowType: "triangle" } });
  });
  // Tác vụ nền -> Services ; AppDbContext -> SQL Server
  const sx = bx + bw + 0.4, sw = R - 0.2 - sx;
  s.addShape(pres.ShapeType.rect, { x: sx, y: ys[3] - 0.1, w: sw, h: bh + 0.2, fill: { color: WHITE },
    line: { color: LBLUE, width: 0.75, dashType: "dash" }, objectName: "Tác vụ nền" });
  text(s, [
    { text: "Tác vụ nền", options: { bold: true, color: NAVY, fontSize: 12.5, breakLine: true } },
    { text: "tự nộp bài hết giờ", options: { color: SLATE, fontSize: 11.5 } },
  ], { x: sx + 0.05, y: ys[3] - 0.1, w: sw - 0.1, h: bh + 0.2, align: "center", valign: "middle" });
  s.addShape(pres.ShapeType.line, { x: bx + bw, y: ys[3] + bh / 2, w: sx - bx - bw, h: 0,
    line: { color: HEX.accent5, width: 1.25, beginArrowType: "triangle" } });
  s.addShape(pres.ShapeType.can, { x: sx + 0.1, y: ys[5] - 0.22, w: sw - 0.2, h: 1.0, fill: { color: NAVY }, objectName: "SQL Server" });
  text(s, "SQL Server", { x: sx + 0.1, y: ys[5] + 0.02, w: sw - 0.2, h: 0.7, fontSize: 13, bold: true, color: WHITE, align: "center", valign: "middle" });
  s.addShape(pres.ShapeType.line, { x: bx + bw, y: ys[5] + bh / 2, w: sx + 0.1 - bx - bw, h: 0,
    line: { color: HEX.accent5, width: 1.25, endArrowType: "triangle" } });
  s.addNotes("Máy chủ viết bằng C# trên ASP.NET Core, .NET 10, cung cấp 134 API theo kiểu REST.\n" +
    "Mã nguồn chia lớp: Controller nhận yêu cầu và kiểm tra quyền, Service xử lý nghiệp vụ, Repository đọc ghi dữ liệu qua Entity Framework Core.\n" +
    "Đăng nhập dùng JWT: mã truy cập hiệu lực 15 phút, mã làm mới 7 ngày; mật khẩu được băm bằng BCrypt.\n" +
    "Thời gian làm bài tính trên máy chủ; một tác vụ chạy nền tự nộp các bài thi đã hết giờ, kể cả khi người học đã rời trang.\n\n" +
    "Nguồn: Báo cáo, mục 2.3.2, 2.3.3, 2.3.6, 3.6.2, 3.6.3, 4.2; sơ đồ rút gọn từ Hình 3.15.");
  check(s);
}

// ═════════════ 7. Frontend
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "II. Công nghệ" });
  header(s, "PHẦN II: CÔNG NGHỆ", "Giao Diện Frontend: JavaScript và ReactJS");
  text(s, richBullets([
    ["JavaScript + React 19", "dựng giao diện từ các component, hợp với màn hình nhiều tương tác như làm bài, lật thẻ"],
    ["React Router 7 + Vite 8", "ứng dụng trang đơn (SPA): đổi trang không tải lại, chạy thử nhanh"],
    ["Hai trang web riêng", "trang người học (máy tính, điện thoại) và trang quản trị (máy tính)"],
    ["Thư viện hỗ trợ", "SheetJS đọc Excel khi nhập đề; DOMPurify lọc HTML trước khi hiển thị"],
  ], { gap: 18 }), { x: L, y: 1.7, w: 5.6, h: 4.2, fontSize: 16.5 });
  const iw = 2.72, ih = 3.68, x1 = 6.82, x2 = x1 + iw + 0.27, iy = 1.78;
  framedImage(s, "hinh_4.2.png", x1, iy, iw, ih,
    "Ảnh chụp trang chủ người học: lời chào, chuỗi ngày học, gợi ý hôm nay nên học và các mục học.");
  framedImage(s, "hinh_4.16.png", x2, iy, iw, ih,
    "Ảnh chụp trang Tổng quan của quản trị viên: số người dùng, đề thi, lượt làm bài và biểu đồ hoạt động.");
  text(s, "Trang người học (Hình 4.2)", { x: x1, y: iy + ih + 0.14, w: iw, h: 0.3, fontSize: 12.5, color: MUTED, align: "center" });
  text(s, "Trang quản trị (Hình 4.16)", { x: x2, y: iy + ih + 0.14, w: iw, h: 0.3, fontSize: 12.5, color: MUTED, align: "center" });
  callout(s, 6.2, "Dùng chung một máy chủ API: làm thêm ứng dụng điện thoại không phải viết lại máy chủ.");
  s.addNotes("Giao diện viết bằng JavaScript với React 19, chia thành hai trang web riêng: trang người học và trang quản trị.\n" +
    "Cả hai là ứng dụng trang đơn dùng React Router 7, chạy thử và đóng gói bằng Vite 8.\n" +
    "Trang quản trị dùng SheetJS để đọc tệp Excel ngay trên trình duyệt khi nhập đề; cả hai trang lọc nội dung HTML bằng DOMPurify trước khi hiển thị.\n\n" +
    "Nguồn: Báo cáo, mục 2.3.1, 2.3.4 và Bảng 4.1.");
  check(s);
}

// ═════════════ 8. Kiến trúc tổng thể & dịch vụ
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "II. Công nghệ" });
  header(s, "PHẦN II: CÔNG NGHỆ", "Kiến Trúc Tổng Thể & Dịch Vụ Tích Hợp");
  const cw = 7.75;
  card(s, L, 1.7, cw, 5.05, { name: "Hình kiến trúc" });
  const box = imageSizingContain(IMG("hinh_3.14.png"), L + 0.2, 1.85, cw - 0.4, 4.4);
  s.addImage(Object.assign({ path: IMG("hinh_3.14.png"),
    altText: "Sơ đồ kiến trúc: trình duyệt chạy trang người học và trang quản trị (React 19 + Vite) gọi ToeicMind API (ASP.NET Core, .NET 10) qua HTTPS; API dùng SQL Server qua EF Core, Google Identity, VNPay, Cloudflare R2 và máy chủ SMTP; tác vụ nền tự nộp bài hết giờ." }, box));
  text(s, "Hình 3.14. Kiến trúc tổng thể hệ thống ToeicMind", { x: L, y: 6.33, w: cw, h: 0.3, fontSize: 12.5, color: MUTED, align: "center" });
  const rx = L + cw + 0.35, rw = R - rx;
  text(s, "DỊCH VỤ BÊN NGOÀI", { x: rx, y: 1.7, w: rw, h: 0.35, fontSize: 14, bold: true, color: BLUE, charSpacing: 1 });
  const svc = [
    ["key-round", "Google", "Đăng nhập Google, máy chủ kiểm tra ID token"],
    ["wallet", "VNPay", "Thanh toán gói VIP, chữ ký HMAC-SHA512"],
    ["cloud", "Cloudflare R2", "Lưu tệp nghe, ảnh; tải bằng đường dẫn có chữ ký"],
    ["mail", "Email (SMTP)", "Gửi mã OTP 6 số, hiệu lực 5 phút"],
  ];
  svc.forEach(([icon, name, desc], i) => {
    const y = 2.2 + i * 1.15;
    card(s, rx, y, rw, 1.0, { name: `Dịch vụ ${name}` });
    iconCircle(s, rx + 0.18, y + 0.2, 0.6, icon);
    text(s, [
      { text: name, options: { bold: true, color: NAVY, fontSize: 15.5, breakLine: true } },
      { text: nb(desc), options: { color: SLATE, fontSize: 13 } },
    ], { x: rx + 0.92, y: y + 0.08, w: rw - 1.05, h: 0.84, valign: "middle" });
  });
  s.addNotes("Đây là kiến trúc tổng thể: hai trang web chạy trên trình duyệt gọi máy chủ API qua HTTPS; máy chủ đọc ghi SQL Server qua Entity Framework Core.\n" +
    "Bên ngoài, hệ thống dùng đăng nhập Google, thanh toán VNPay có chữ ký HMAC-SHA512, lưu tệp nghe và ảnh trên Cloudflare R2, và gửi mã OTP qua email.\n\n" +
    "Nguồn: Báo cáo, mục 2.3.8, 3.6.1 và Hình 3.14.");
  check(s);
}

// ═════════════ 9. Tác nhân & chức năng
pres.addSection({ title: "III. Đặc tả yêu cầu" });
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "III. Đặc tả yêu cầu" });
  header(s, "PHẦN III: ĐẶC TẢ YÊU CẦU", "Người Dùng & Các Tính Năng Chính");
  const actors = [
    ["user", ["TÁC NHÂN 1", "4 chức năng"], "KHÁCH",
      ["Đăng ký tài khoản", "Đăng nhập bằng email", "Đăng nhập bằng Google", "Quên mật khẩu: nhận OTP qua email"]],
    ["graduation-cap", ["TÁC NHÂN 2", "13 chức năng"], "NGƯỜI HỌC",
      ["Luyện thi, luyện tập theo Part", "Ngân hàng câu theo Level, chủ điểm", "Kết quả, xem lại bài, lịch sử",
        "Từ vựng SM-2, ngữ pháp, nghe chép", "Đầu vào, mục tiêu, lộ trình", "Báo lỗi, mua VIP, hồ sơ cá nhân"]],
    ["shield-check", ["TÁC NHÂN 3", "12 chức năng"], "QUẢN TRỊ VIÊN",
      ["Xem tổng quan, thống kê", "Quản lý bộ đề, đề thi", "Nhập đề Excel, kiểm tra, xuất bản",
        "Ngữ pháp, clip nghe, bài đầu vào", "Xử lý báo lỗi nội dung", "Người dùng, gói VIP, thanh toán"]],
  ];
  const gap = 0.3, w = (CW - gap * 2) / 3, y = 1.7, h = 4.6;
  actors.forEach(([icon, kicker, name, items], i) => {
    const x = L + i * (w + gap);
    card(s, x, y, w, h, { name: `Tác nhân ${i + 1}` });
    iconCircle(s, x + 0.3, y + 0.3, 0.72, icon, { fill: BLUE, color: "FFFFFF" });
    text(s, [
      { text: kicker[0], options: { bold: true, color: BLUE, charSpacing: 1, breakLine: true } },
      { text: kicker[1], options: { color: MUTED } },
    ], { x: x + 1.18, y: y + 0.3, w: w - 1.35, h: 0.72, fontSize: 13.5, valign: "middle" });
    text(s, name, { x: x + 0.3, y: y + 1.2, w: w - 0.6, h: 0.45, fontSize: 19, bold: true, color: NAVY, valign: "middle" });
    text(s, richBullets(items, { gap: 7, indent: 14 }), { x: x + 0.3, y: y + 1.85, w: w - 0.5, h: h - 2.05, fontSize: 14.5 });
  });
  text(s, "Use case chi tiết: Hình 3.1 – 3.8; yêu cầu chức năng: Bảng 3.1 – 3.3 trong báo cáo.",
    { x: L, y: 6.55, w: CW, h: 0.3, fontSize: 12.5, color: MUTED });
  s.addNotes("Hệ thống có ba tác nhân. Khách chỉ đăng ký, đăng nhập và khôi phục mật khẩu.\n" +
    "Người học có 13 chức năng, từ luyện thi, luyện tập, ngân hàng câu hỏi đến từ vựng, ngữ pháp, nghe chép, lộ trình và mua VIP.\n" +
    "Quản trị viên có 12 chức năng quản lý đề thi, nội dung học, báo lỗi, người dùng và gói VIP.\n\n" +
    "Nguồn: Báo cáo, mục 3.2.1 – 3.2.4 (Bảng 3.1, 3.2, 3.3), Hình 3.1.");
  check(s);
}

// ═════════════ 10. Quy trình nhập đề
pres.addSection({ title: "IV. Chức năng nổi bật" });
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "IV. Chức năng nổi bật" });
  header(s, "PHẦN IV: CHỨC NĂNG NỔI BẬT", "Quy Trình Nhập Đề & Xuất Bản");
  const steps = [
    ["folder", "Chọn thư mục đề", "Excel, tệp nghe, ảnh; hoặc lấy câu từ ngân hàng câu hỏi"],
    ["list-checks", "Kiểm tra từng dòng", "SheetJS đọc Excel, máy chủ kiểm tra lại; có lỗi thì báo theo dòng, không lưu"],
    ["rocket", "Xuất bản đề", "Chỉ khi đủ 7 Part, 200 câu, mỗi câu một đáp án đúng, có giải thích, audio"],
    ["refresh-cw", "Sửa lỗi, đồng bộ", "Câu lấy từ ngân hàng liên kết câu gốc: sửa một nơi, các đề cập nhật theo"],
  ];
  const gap = 0.42, w = (CW - gap * 3) / 4, y = 1.7, h = 2.4;
  steps.forEach(([icon, head, body], i) => {
    const x = L + i * (w + gap);
    card(s, x, y, w, h, { name: `Bước ${i + 1}` });
    iconCircle(s, x + 0.25, y + 0.22, 0.6, icon, { fill: BLUE, color: "FFFFFF" });
    text(s, `BƯỚC ${i + 1}`, { x: x + 0.98, y: y + 0.22, w: w - 1.15, h: 0.6, fontSize: 13, bold: true, color: BLUE, charSpacing: 1, valign: "middle" });
    text(s, head, { x: x + 0.25, y: y + 0.95, w: w - 0.45, h: 0.42, fontSize: 16.5, bold: true, color: NAVY });
    text(s, nb(body), { x: x + 0.25, y: y + 1.42, w: w - 0.4, h: 0.9, fontSize: 13.5 });
    if (i < steps.length - 1) {
      s.addShape(pres.ShapeType.chevron, { x: x + w + 0.1, y: y + h / 2 - 0.2, w: gap - 0.2, h: 0.4, fill: { color: LBLUE },
        objectName: `Mũi tên ${i + 1}` });
    }
  });
  // Ảnh màn hình tải đề + lợi ích
  const iy = 4.42, ih = 2.0, iw = ih * 1.6;
  framedImage(s, "hinh_4.18.png", L + 0.06, iy, iw, ih,
    "Ảnh chụp màn hình Tải lên đề từ thư mục Excel trên trang quản trị.", "contain");
  text(s, "Hình 4.18. Tải lên đề từ thư mục Excel", { x: L, y: iy + ih + 0.1, w: iw + 0.12, h: 0.28, fontSize: 12, color: MUTED, align: "center" });
  const bx = L + iw + 0.45, bw = R - bx;
  card(s, bx, iy - 0.06, bw, ih + 0.12, { name: "Lợi ích" });
  text(s, "LỢI ÍCH", { x: bx + 0.3, y: iy + 0.18, w: 3, h: 0.32, fontSize: 14, bold: true, color: BLUE, charSpacing: 1 });
  text(s, richBullets([
    "Đưa cả đề 200 câu lên trong một lần thay vì nhập tay từng câu",
    "Lỗi bị chặn trước khi xuất bản; người học báo lỗi thì sửa ngay",
    "Ngân hàng câu hỏi và kết quả học tính theo câu gốc, không bị lặp",
  ], { gap: 9, indent: 14 }), { x: bx + 0.3, y: iy + 0.62, w: bw - 0.5, h: 1.3, fontSize: 16 });
  s.addNotes("Chức năng nổi bật đầu tiên là nhập đề. Quản trị viên chọn cả thư mục đề gồm tệp Excel, tệp nghe và ảnh, hoặc lấy câu từ ngân hàng câu hỏi.\n" +
    "Máy chủ kiểm tra lại toàn bộ; có lỗi thì báo theo từng dòng và không lưu gì.\n" +
    "Đề chỉ được xuất bản khi đủ 7 Part, 200 câu, mỗi câu đúng một đáp án đúng, có giải thích và audio.\n" +
    "Câu lấy từ ngân hàng được liên kết với câu gốc, nên sửa một nơi thì các đề khác cập nhật theo.\n\n" +
    "Nguồn: Báo cáo, mục 3.2.4 (Bảng 3.3), 4.2, Hình 3.11 và Hình 4.18.");
  check(s);
}

// ═════════════ 11. SM-2 cải biên
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "IV. Chức năng nổi bật" });
  header(s, "PHẦN IV: CHỨC NĂNG NỔI BẬT", "Ôn Từ Vựng Theo Thuật Toán SM-2 Cải Biên");
  // Ba bước bên trái
  const lw = 3.85;
  const steps = [
    ["book-open", "Học một từ", "Trả lời 2–3 câu hỏi khác dạng cho mỗi từ"],
    ["brain", "Chấm mức nhớ", "Theo số câu đúng và thời gian trả lời: Quên, Khó, Nhớ, Dễ"],
    ["clock", "Hẹn lịch ôn", "Lớp VocabScheduler tính lại khoảng ôn và hệ số dễ"],
  ];
  steps.forEach(([icon, head, body], i) => {
    const y = 1.7 + i * 1.6;
    card(s, L, y, lw, 1.42, { name: `SM-2 bước ${i + 1}` });
    iconCircle(s, L + 0.22, y + 0.22, 0.58, icon);
    text(s, head, { x: L + 0.95, y: y + 0.22, w: lw - 1.1, h: 0.58, fontSize: 16.5, bold: true, color: NAVY, valign: "middle" });
    text(s, nb(body), { x: L + 0.22, y: y + 0.86, w: lw - 0.4, h: 0.5, fontSize: 13.5 });
  });
  // Bảng cách tính lịch ôn (Bảng 4.2) theo quy ước bảng của slide-builder
  const tx = L + lw + 0.35, tw = R - tx;
  const hdr = (t) => ({ text: t, options: { bold: true, color: WHITE, fill: { color: BLUE }, fontSize: 15, valign: "middle" } });
  const rowsData = [
    ["Quên", "sai tất cả", "Sau 10 phút", "Giảm 0,20"],
    ["Khó", "sai một phần hoặc chậm", "1 ngày, sau đó × 1,2", "Giảm 0,15"],
    ["Nhớ", "đúng hết, tốc độ thường", "1 → 3 ngày, sau đó × hệ số dễ", "Giữ nguyên"],
    ["Dễ", "đúng hết, trả lời nhanh", "4 → 7 ngày, sau đó × hệ số dễ × 1,3", "Tăng 0,15"],
  ];
  const rows = [[hdr("Mức chấm"), hdr("Lần ôn tiếp theo"), hdr("Hệ số dễ")]];
  rowsData.forEach(([lvl, crit, next, ef], i) => {
    const fill = { color: i % 2 === 1 ? TINT : WHITE };
    const base = { fill, fontSize: 15, color: SLATE, valign: "middle" };
    rows.push([
      { text: [
        { text: lvl, options: { bold: true, color: NAVY, fontSize: 15.5, breakLine: true } },
        { text: crit, options: { color: MUTED, fontSize: 13 } },
      ], options: Object.assign({}, base) },
      { text: next, options: Object.assign({}, base) },
      { text: ef, options: Object.assign({}, base, { bold: true, color: NAVY }) },
    ]);
  });
  s.addTable(rows, { x: tx, y: 1.7, w: tw, colW: [2.75, 3.1, tw - 5.85], rowH: [0.5, 0.78, 0.78, 0.78, 0.78],
    margin: [4, 8, 4, 10], border: { type: "solid", pt: 0.75, color: HEX.accent6 }, objectName: "Bảng SM-2" });
  // Ba giới hạn chung
  const facts = ["Hệ số dễ bắt đầu 2,5; giữ trong 1,3 – 3,0", "Khoảng ôn từ 1 đến 365 ngày", `Khoảng ôn ≥ 21${NBSP}ngày: đã${NBSP}thuộc`];
  const fg = 0.2, fw = (tw - fg * 2) / 3;
  facts.forEach((f, i) => {
    const x = tx + i * (fw + fg);
    s.addShape(pres.ShapeType.roundRect, { x, y: 5.6, w: fw, h: 0.82, rectRadius: 0.08, fill: { color: DEEP }, objectName: `Giới hạn ${i + 1}` });
    text(s, f, { x: x + 0.18, y: 5.6, w: fw - 0.36, h: 0.82, fontSize: 14, bold: true, color: WHITE, valign: "middle", align: "center" });
  });
  s.addNotes("Chức năng nổi bật thứ hai là ôn từ vựng theo thuật toán SM-2 cải biên, tự cài đặt trong lớp VocabScheduler, không dùng thư viện có sẵn.\n" +
    "Mỗi lượt học, người học trả lời 2 đến 3 câu hỏi cho một từ; dựa vào số câu đúng và thời gian trả lời, từ được xếp vào một trong bốn mức Quên, Khó, Nhớ, Dễ.\n" +
    "Quên thì ôn lại sau 10 phút; Nhớ thì ôn sau 1 ngày, rồi 3 ngày, rồi nhân với hệ số dễ; Dễ thì giãn nhanh hơn. Từ có khoảng ôn từ 21 ngày trở lên được coi là đã thuộc.\n\n" +
    "Hỏi – đáp (không đọc): Khác gì SM-2 gốc? Dùng 4 mức chấm thay thang điểm 0–5, tăng giảm hệ số dễ theo lượng cố định thay công thức, và hẹn lần ôn thứ hai sau 3 ngày thay 6 ngày.\n" +
    "Nguồn: Báo cáo, mục 2.3.7, 4.2 và Bảng 4.2.");
  check(s);
}

// ═════════════ 12. Kết quả
pres.addSection({ title: "V. Kết quả & kết luận" });
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "V. Kết quả & kết luận" });
  header(s, "PHẦN V: KẾT QUẢ & KẾT LUẬN", "Kết Quả Đạt Được & Kiểm Thử");
  const stats = [
    ["35", "bảng dữ liệu, chia 7 nhóm", "database"],
    ["134", `API, phân quyền Người${NBSP}học / Admin`, "network"],
    ["26/26", `tình huống kiểm thử chức${NBSP}năng đều đạt`, "badge-check"],
    ["865", "điểm Full Test: đúng 149/200 câu (Nghe 465, Đọc 400)", "award"],
  ];
  const gap = 0.3, w = (CW - gap * 3) / 4, y = 1.65, h = 1.72;
  stats.forEach(([num, label, icon], i) => {
    const x = L + i * (w + gap);
    card(s, x, y, w, h, { name: `Số liệu ${i + 1}` });
    text(s, num, { x: x + 0.25, y: y + 0.16, w: w - 1.0, h: 0.66, fontSize: 34, bold: true, color: BLUE, valign: "middle" });
    iconCircle(s, x + w - 0.75, y + 0.2, 0.52, icon);
    text(s, nb(label), { x: x + 0.25, y: y + 0.86, w: w - 0.4, h: 0.76, fontSize: 13.5 });
  });
  const shots = [
    ["hinh_4.8.png", "Luyện thi có đồng hồ đếm ngược (Hình 4.8)",
      "Ảnh chụp màn hình Luyện thi: câu hỏi Part 5, bốn phương án và đồng hồ đếm ngược ở góc trên."],
    ["hinh_4.14.png", "Học từ vựng bằng thẻ lật (Hình 4.14)",
      "Ảnh chụp màn hình học từ vựng bằng thẻ lật với từ accept và danh sách từ của phần thi."],
    ["hinh_4.17.png", "Quản lý bộ đề và đề thi (Hình 4.17)",
      "Ảnh chụp trang quản trị: quản lý bộ đề và đề thi, quyền miễn phí hoặc VIP cho từng tính năng."],
  ];
  // Hộp ảnh đúng tỉ lệ 16:10 của ảnh chụp nên không cắt mất thanh đồng hồ ở mép trên
  const sw = (CW - 0.3 * 2) / 3, sh = (sw - 0.12) / 1.6, sy = 3.62;
  shots.forEach(([file, cap, alt], i) => {
    const x = L + i * (sw + 0.3);
    framedImage(s, file, x + 0.06, sy, sw - 0.12, sh, alt);
    text(s, cap, { x, y: sy + sh + 0.1, w: sw, h: 0.3, fontSize: 12.5, color: MUTED, align: "center" });
  });
  callout(s, 6.32, "Trang người học có 8 mục, trang quản trị có 12 mục; phần lớn yêu cầu trong đề cương đã đạt.", { icon: "circle-check", h: 0.48 });
  s.addNotes("Về kết quả, hệ thống có cơ sở dữ liệu 35 bảng và 134 API, phân quyền rõ giữa Người học và Admin; trang người học có 8 mục, trang quản trị có 12 mục.\n" +
    "Đề tài kiểm thử chức năng bằng 26 tình huống gửi yêu cầu tới API, cả 26 tình huống đều đạt.\n" +
    "Một bài Full Test đúng 149 trên 200 câu được quy đổi 865 điểm, gồm Nghe 465 và Đọc 400, khớp với bảng quy đổi.\n\n" +
    "Lưu ý (không đọc): chưa kiểm thử thanh toán thật, đăng nhập Google, gửi email thật và tải nhiều người dùng đồng thời — nói rõ nếu được hỏi.\n" +
    "Nguồn: Báo cáo, mục 4.3, 4.4 (Bảng 4.3), 4.5 và 5.1.");
  check(s);
}

// ═════════════ 13. Hạn chế & hướng phát triển
{
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "V. Kết quả & kết luận" });
  header(s, "PHẦN V: KẾT QUẢ & KẾT LUẬN", "Hạn Chế & Hướng Phát Triển");
  const w = (CW - 0.35) / 2, y = 1.7, h = 4.5;
  // Hạn chế
  card(s, L, y, w, h, { name: "Hạn chế" });
  iconCircle(s, L + 0.3, y + 0.28, 0.62, "triangle-alert");
  text(s, "HẠN CHẾ", { x: L + 1.08, y: y + 0.28, w: w - 1.3, h: 0.62, fontSize: 17, bold: true, color: NAVY, charSpacing: 1, valign: "middle" });
  text(s, richBullets([
    ["Nội dung còn ít", "2 đề mẫu (400 câu), 6/15 chủ điểm ngữ pháp có bài học"],
    ["Kiểm thử", "máy chủ chưa có bộ kiểm thử tự động, chưa thử tải nhiều người dùng"],
    ["Thanh toán", "VNPay mới chạy ở môi trường thử nghiệm"],
    ["Còn thiếu", "tự xóa tài khoản, xác minh email, làm thử cho khách; từ vựng chưa chia chủ đề"],
    ["Gợi ý lộ trình", "dựa trên thống kê kết quả, chưa dùng học máy"],
  ], { gap: 9, indent: 14 }), { x: L + 0.3, y: y + 1.1, w: w - 0.55, h: h - 1.25, fontSize: 14.5 });
  // Hướng phát triển
  const x2 = L + w + 0.35;
  card(s, x2, y, w, h, { name: "Hướng phát triển" });
  iconCircle(s, x2 + 0.3, y + 0.28, 0.62, "trending-up");
  text(s, "HƯỚNG PHÁT TRIỂN", { x: x2 + 1.08, y: y + 0.28, w: w - 1.3, h: 0.62, fontSize: 17, bold: true, color: NAVY, charSpacing: 1, valign: "middle" });
  text(s, [
    { text: "LÀM TRƯỚC", options: { bold: true, color: BLUE, fontSize: 13, charSpacing: 1, breakLine: true, paraSpaceAfter: 4 } },
    ...richBullets([
      "Bổ sung đề thi, bài ngữ pháp, chức năng còn thiếu",
      "Viết kiểm thử tự động; triển khai máy chủ thật, chuyển VNPay sang môi trường chính thức",
    ], { gap: 7, indent: 14 }).map((r, i, a) => (i === a.length - 1 ? Object.assign({}, r, { options: Object.assign({}, r.options, { breakLine: true }) }) : r)),
    { text: "LÀM SAU", options: { bold: true, color: BLUE, fontSize: 13, charSpacing: 1, breakLine: true, paraSpaceAfter: 4, paraSpaceBefore: 8 } },
    ...richBullets([
      "Sổ tay câu sai, phân tích sau thi thử, nhắc học qua email",
      "AI giải thích lỗi sai bằng tiếng Việt; dự đoán điểm khi đủ dữ liệu",
      "Kỹ năng Nói – Viết; ứng dụng điện thoại dùng lại API",
    ], { gap: 7, indent: 14 }),
  ], { x: x2 + 0.3, y: y + 1.1, w: w - 0.55, h: h - 1.25, fontSize: 14.5 });
  callout(s, 6.35, "Ưu tiên có đủ nội dung và chạy thật trước; AI và học máy làm sau, khi đã có người dùng và dữ liệu.", { h: 0.48 });
  s.addNotes("Đề tài còn một số hạn chế: kho nội dung mới có 2 đề mẫu với 400 câu và 6 trên 15 chủ điểm ngữ pháp có bài học; máy chủ chưa có bộ kiểm thử tự động và chưa thử tải nhiều người dùng; VNPay mới ở môi trường thử nghiệm.\n" +
    "Việc nên làm trước là bổ sung nội dung, viết kiểm thử tự động và triển khai lên máy chủ thật.\n" +
    "Các hướng dùng trí tuệ nhân tạo và học máy nên làm sau, khi đã có đủ người dùng và dữ liệu; xa hơn là kỹ năng Nói – Viết và ứng dụng điện thoại.\n\n" +
    "Nguồn: Báo cáo, mục 5.2 và 5.3.");
  check(s);
}

// ═════════════ 14. Cảm ơn
pres.addSection({ title: "Kết thúc" });
{
  const s = pres.addSlide({ masterName: "CLOSING", sectionTitle: "Kết thúc" });
  s.addText("XIN CHÂN THÀNH CẢM ƠN!", { placeholder: "title" });
  text(s, [
    { text: "Cảm ơn Hội đồng chấm Khóa luận tốt nghiệp đã lắng nghe bài thuyết trình.", options: { breakLine: true } },
    { text: "Kính mong nhận được ý kiến đóng góp từ quý Thầy, Cô!", options: { italic: true } },
  ], { x: 1.0, y: 3.35, w: 11.33, h: 0.9, fontSize: 19, color: LBLUE, align: "center", paraSpaceAfter: 6 });
  s.addImage({ path: IMG("logo_round.png"), x: 6.27, y: 5.25, w: 0.8, h: 0.8, altText: "Logo Học viện Nông nghiệp Việt Nam" });
  text(s, "Hoàng Minh Đức  ·  GVHD: ThS. Đỗ Thị Nhâm  ·  Khoa Công nghệ thông tin – Học viện Nông nghiệp Việt Nam",
    { x: 1.0, y: 6.25, w: 11.33, h: 0.35, fontSize: 13, color: LBLUE, align: "center" });
  s.addNotes("Phần trình bày đến đây là kết thúc. Xin chân thành cảm ơn Hội đồng đã lắng nghe; kính mong nhận được ý kiến đóng góp của quý Thầy, Cô.");
  check(s);
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote " + OUT);
})().catch((e) => { console.error(e); process.exit(1); });
