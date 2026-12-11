import json
NB='\u00a0'
p='toeicmind_deck.json'
d=json.load(open(p,encoding='utf8'))
S={s['id']:s for s in d['slides']}
c=S['cover']
c['title']="Xây dựng website học và\nluyện thi TOEIC – ToeicMind"
c['subtitle']="SV: Hoàng Minh Đức · K67 Công nghệ phần mềm\nGVHD: ThS. Đỗ Thị Nhâm\nKhoa CNTT – Học viện Nông nghiệp Việt Nam"
S['market']['rows']=[
 ["STUDY4","Kho đề lớn, có đề miễn phí","TOEIC chỉ là một phần"],
 ["Prep","Lộ trình bài bản, AI chấm chữa","Trả phí, từ khoảng 2,6 triệu đ"],
 ["ZIM, Ms Hoa","Đề thi thử có giải thích","Ít chia theo chủ điểm, độ khó"],
 ["Santa","Dự đoán điểm, chỉ ra Part yếu","Nhiều tính năng trả phí"],
 ["Duolingo, Anki","Miễn phí, tạo thói quen ôn","Không theo đề TOEIC"],
 ["ToeicMind","Thi thật, giải thích tiếng Việt, ôn điểm yếu","Kho đề còn ít (2 đề mẫu)"]]
S['market']['notes']['facts']=["Anki: phải tự tạo bộ thẻ, không gắn với đề đã làm (Bảng 2.1)."]
g=S['goal']
g['support']="Người học ôn có định hướng; quản trị viên soạn đề thuận tiện."
g['notes'].pop('moved',None)
L=S['learner']
L['items']=["Luyện thi có giờ, tự nộp bài","Luyện tập có giải thích tiếng"+NB+"Việt","Ngân hàng câu theo Level, chủ"+NB+"điểm","Từ vựng ôn theo lịch SM-2","Ngữ pháp, luyện nghe"+NB+"chép","Lộ trình riêng · VIP"+NB+"99.000"+NB+"đ/tháng"]
L.pop('icons',None)
st=S['admin']['steps']
st[0]['label']="Nhập Excel, ghép đề"
st[2]['detail']="Chỉ khi đủ 200"+NB+"câu hợp"+NB+"lệ"
R=S['architecture']
R['title']="Tách API và hai trang web, dùng chung CSDL 35 bảng"
N=S['next']
N['columns'][0]['points'][0]="Nội dung ít: 2 đề, 6/15 bài ngữ"+NB+"pháp"
N['columns'][1]['points'][0]="Trước: thêm đề, kiểm thử tự"+NB+"động"
s=S['sm2']
s['header']=["Mức chấm","Lần ôn tiếp theo","Hệ số dễ"]
s['rows']=[
 ["Quên: sai tất cả","Sau 10 phút","Giảm 0,20"],
 ["Khó: sai một phần hoặc chậm","1 ngày, sau đó × 1,2","Giảm 0,15"],
 ["Nhớ: đúng hết, tốc độ thường","1 → 3 ngày, sau đó × hệ số"+NB+"dễ","Giữ nguyên"],
 ["Dễ: đúng hết, trả lời nhanh","4 → 7 ngày, sau đó × hệ số"+NB+"dễ × 1,3","Tăng 0,15"],
 ["Giới hạn chung","1–365 ngày; từ 21 ngày là đã"+NB+"thuộc","Bắt đầu 2,5; giữ trong 1,3–3,0"]]
json.dump(d,open(p,'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('ok')
