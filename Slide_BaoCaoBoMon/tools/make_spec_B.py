"""Write toeicmind_deck_B.json (slides-spec / build_deck.js) from the main spec's notes.

Slide content is laid out for slides-spec's own types; the speaker notes are generated from the
main spec (toeicmind_deck.json) so both decks say exactly the same thing.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
NB = " "

A = json.load(open(os.path.join(ROOT, "toeicmind_deck.json"), encoding="utf8"))
NOTES = {s["id"]: s.get("notes", {}) for s in A["slides"]}
DECK_SOURCES = A.get("sources", [])


def notes(sid):
    n = NOTES[sid]
    if isinstance(n, str):
        return n
    out = [" ".join(n.get("say", []))]
    ref = []
    if n.get("assumptions"):
        ref.append("Assumed (confirm before presenting): " + " ".join(n["assumptions"]))
    if n.get("pitfalls"):
        ref.append("Không nói: " + " ".join(n["pitfalls"]))
    for qa in n.get("qa", []):
        ref.append(f"Hỏi: {qa['q']} — Đáp: {qa.get('a', '')}")
    if n.get("facts"):
        ref.append("Số liệu: " + " ".join(n["facts"]))
    ref.append("Sources: " + "; ".join(n.get("sources", []) + DECK_SOURCES))
    out.append("--- Dành cho người trình bày, không đọc ---\n" + "\n".join(ref))
    return "\n\n".join(out)


SRC = "Nguồn: Báo cáo KLTN ToeicMind"
slides = [
    {"id": "cover", "type": "cover", "title": "ToeicMind",
     "subtitle": "Xây dựng website học và\nluyện thi TOEIC",
     "body": "SV: Hoàng Minh Đức · K67 Công nghệ phần mềm\nGVHD: ThS. Đỗ Thị Nhâm",
     "byline": "Khoa CNTT – Học viện Nông nghiệp Việt Nam",
     "image": "img/hinh_4.2_cover.png"},
    {"id": "problem", "type": "bullets", "section": "Vấn đề", "numbered": True,
     "title": "Tự ôn TOEIC vẫn tốn kém, rời rạc, thiếu định hướng",
     "source": SRC + ", mục 1.1",
     "items": [
         {"text": "Chi phí cao", "detail": "Khóa học trực tuyến thường từ vài triệu đồng"},
         {"text": "Tài liệu rời rạc, thiếu giải thích tiếng Việt", "detail": "Nhiều nơi chỉ có đáp án"},
         {"text": "Thiếu môi trường thi thật", "detail": "Xem đáp án ngay, không tính giờ chặt chẽ"},
         {"text": "Không biết mình yếu ở đâu", "detail": "Kết quả thường chỉ có tổng điểm"},
         {"text": "Từ vựng không có lịch ôn", "detail": "Ghi chép rời rạc nên nhanh quên"}]},
    {"id": "market", "type": "table", "section": "Khảo sát",
     "title": "Sản phẩm hiện có mới giải quyết từng phần nhu cầu",
     "source": SRC + ", mục 2.1, Bảng 2.1",
     "columns": ["Sản phẩm", "Ưu điểm", "Hạn chế"], "widths": [0.8, 1.3, 1.3],
     "rows": [
         ["STUDY4", "Kho đề lớn, có đề miễn phí", "Phục vụ nhiều kỳ thi, TOEIC chỉ là một phần"],
         ["Prep", "Lộ trình bài bản, AI chấm chữa", "Trả phí, học phí từ 2.625.000" + NB + "đ"],
         ["ZIM, Ms Hoa", "Đề thi thử có giải thích", "Ít chia câu theo chủ điểm, độ khó"],
         ["Santa", "Dự đoán điểm, chỉ ra Part yếu", "Nhiều tính năng trong gói trả phí"],
         ["Duolingo, Anki", "Miễn phí; ôn từ theo lặp lại ngắt quãng", "Không theo đề TOEIC; Anki phải tự tạo thẻ"]],
     "callout": "ToeicMind gom thi thật, giải thích tiếng Việt, ôn điểm yếu và lịch ôn từ vựng vào một nơi."},
    {"id": "goal", "type": "stats", "section": "Mục tiêu",
     "title": "Mục tiêu: website ôn TOEIC Nghe – Đọc đủ, chi phí thấp",
     "source": SRC + ", mục 1.2 và 1.3",
     "stats": [
         {"value": "7 Part", "label": "Nghe – Đọc", "detail": "200 câu, 120 phút;\nchưa có Nói – Viết"},
         {"value": "3", "label": "tác nhân", "detail": "Khách, Người học,\nQuản trị viên"},
         {"value": "2", "label": "trang web", "detail": "Người học và quản trị,\nchạy trên trình duyệt"},
         {"value": "VNPay", "label": "thanh toán", "detail": "Môi trường thử nghiệm\n(sandbox)"}],
     "banner": "Người học ôn có định hướng; quản trị viên soạn, kiểm tra đề thuận tiện."},
    {"id": "learner", "type": "cards", "section": "Người học", "numbering": "none",
     "title": "Người học có đủ công cụ từ thi thử đến ôn từ vựng",
     "source": SRC + ", mục 2.1.5, 4.2, 4.3.1",
     "cards": [
         {"heading": "Luyện đề", "body": "Luyện thi tính giờ thật\nLuyện tập có giải thích\nNgân hàng theo chủ điểm",
          "emphasis": "Tự nộp bài khi hết giờ"},
         {"heading": "Học kỹ năng", "body": "Từ vựng: lịch ôn SM-2\nNgữ pháp: 15 chủ điểm\nLuyện nghe chép",
          "emphasis": "6/15 chủ điểm đã có bài học"},
         {"heading": "Cá nhân hóa", "body": "Kiểm tra đầu vào, mục tiêu\nGợi ý bài theo phần yếu\nNội dung cơ bản miễn phí",
          "emphasis": "VIP từ 99.000" + NB + "đ/tháng"}]},
    {"id": "admin", "type": "flow", "section": "Quản trị",
     "title": "Quản trị viên đưa cả đề 200 câu lên nhanh, ít sai sót",
     "source": SRC + ", mục 4.2 và 4.3.2",
     "steps": [
         {"heading": "Nhập đề", "body": "Excel, audio, ảnh; hoặc ghép câu từ ngân hàng"},
         {"heading": "Kiểm tra lỗi", "body": "Có lỗi thì không lưu, báo theo từng dòng"},
         {"heading": "Xuất bản", "body": "Chỉ khi đủ 200 câu, đáp án, giải thích, audio"},
         {"heading": "Nhận báo lỗi, sửa", "body": "Câu ghép liên kết câu gốc: sửa một nơi, mọi đề theo"}]},
    {"id": "architecture", "type": "cards", "section": "Kiến trúc", "numbering": "01",
     "title": "Tách API và hai trang web, dùng chung CSDL 35 bảng",
     "source": SRC + ", Hình 3.14, 3.15; mục 3.6, 3.7",
     "cards": [
         {"heading": "Hai trang web", "body": "React + Vite\nNgười học và quản trị\nGọi API qua HTTPS",
          "emphasis": "Tự làm mới phiên đăng nhập"},
         {"heading": "Máy chủ API", "body": "ASP.NET Core (.NET 10)\n134 API, chia 3 lớp\nTự nộp bài khi hết giờ",
          "emphasis": "JWT: 15 phút / 7 ngày"},
         {"heading": "Dữ liệu, dịch vụ", "body": "SQL Server qua EF Core\nGoogle, OTP email, R2\nVNPay (sandbox)",
          "emphasis": "35 bảng, 7 nhóm"}]},
    {"id": "sm2", "type": "table", "section": "Thuật toán",
     "title": "Từ càng nhớ tốt, lịch ôn càng thưa: SM-2 cải biên",
     "source": SRC + ", mục 4.2, Bảng 4.2",
     "columns": ["Mức chấm", "Lần ôn tiếp theo", "Hệ số dễ"], "widths": [1.25, 1.55, 1.0],
     "rows": [
         ["Quên: sai tất cả", "Sau 10 phút", "Giảm 0,20"],
         ["Khó: sai một phần hoặc chậm", "1 ngày, sau đó × 1,2", "Giảm 0,15"],
         ["Nhớ: đúng hết, tốc độ thường", "1 → 3 ngày, sau đó × hệ số dễ", "Giữ nguyên"],
         ["Dễ: đúng hết, trả lời nhanh", "4 → 7 ngày, sau đó × hệ số dễ × 1,3", "Tăng 0,15"],
         ["Giới hạn chung", "1–365 ngày; từ 21 ngày là đã thuộc", "Bắt đầu 2,5; giữ từ 1,3 đến 3,0"]]},
    {"id": "results", "type": "image", "section": "Kết quả", "side": "left",
     "title": "Sản phẩm đã chạy hoàn chỉnh trên cả hai trang",
     "source": SRC + ", mục 4.3, 4.4, Bảng 4.3, mục 5.1",
     "image": "img/montage_ketqua_B.png",
     "caption": "Luyện thi có đồng hồ · Thẻ lật từ vựng · Quản lý bộ đề (Hình 4.8, 4.14, 4.17)",
     "heading": "Số liệu chính",
     "points": ["35 bảng dữ liệu, 134 API phân quyền", "Người học 8 mục, quản trị 12 mục",
                "26/26 tình huống kiểm thử đạt", "Full Test đúng 149/200 câu → 865 điểm\n(Nghe 465, Đọc 400)"]},
    {"id": "next", "type": "bullets", "section": "Đánh giá",
     "title": "Còn thiếu nội dung và kiểm thử; tiếp theo là triển khai thật",
     "source": SRC + ", mục 5.2 và 5.3",
     "columns": [
         {"heading": "Hạn chế", "items": [
             "Nội dung ít: 2 đề mẫu, 6/15 bài ngữ pháp",
             "Chưa kiểm thử tải nhiều người dùng",
             "VNPay mới ở môi trường thử nghiệm",
             "Chưa tự xóa tài khoản, xác minh email"]},
         {"heading": "Hướng phát triển", "items": [
             {"text": "Làm trước: thêm đề, bài ngữ pháp", "detail": "Viết kiểm thử tự động, lên máy chủ thật"},
             {"text": "Sau đó: sổ tay câu sai, nhắc học", "detail": "Nhắc học qua email"},
             {"text": "Khi đủ dữ liệu: AI, dự đoán điểm", "detail": "Xa hơn: Nói – Viết, ứng dụng điện thoại"}]}]},
    {"id": "thanks", "type": "closing", "title": "Cảm ơn thầy cô đã lắng nghe",
     "body": "Rất mong nhận được góp ý của thầy cô",
     "lines": ["Hoàng Minh Đức · K67 Công nghệ phần mềm", "GVHD: ThS. Đỗ Thị Nhâm"]},
]

for s in slides:
    s["notes"] = notes(s.pop("id"))

spec = {
    "title": "ToeicMind – Báo cáo bộ môn",
    "author": "Hoàng Minh Đức",
    "brand": {"kicker": "ToeicMind"},
    "theme": {"preset": "forest", "accent": "0F766E", "onAccent": "FFFFFF", "ink": "101828", "muted": "5B6577",
              "panel": "F1F5F6", "callout": "E3F1EF", "link": "0F766E", "font": "Segoe UI"},
    "footer": "ToeicMind · Khóa luận tốt nghiệp · Khoa CNTT – HVNNVN",
    "slides": slides,
}
out = os.path.join(ROOT, "toeicmind_deck_B.json")
json.dump(spec, open(out, "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(out, len(slides), "slides")
