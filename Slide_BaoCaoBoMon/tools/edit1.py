import json,sys
p='toeicmind_deck.json'
d=json.load(open(p,encoding='utf8'))
S={s['id']:s for s in d['slides']}
S['problem']['title']="Tự ôn TOEIC vẫn tốn kém, rời rạc, thiếu định hướng"
S['problem']['items']=["Chi phí khóa học cao","Thiếu giải thích tiếng Việt","Thiếu môi trường thi thật","Không rõ mình yếu ở đâu","Từ vựng thiếu lịch ôn"]
# learner: kpi -> bullets (6 short items)
L=S['learner']
for k in ['metrics','highlight','trend_chart']: L.pop(k,None)
L['pattern']='bullets'
L['items']=["Luyện thi có giờ, tự nộp bài","Luyện tập có giải thích tiếng Việt","Ngân hàng câu theo Level, chủ điểm","Từ vựng ôn theo lịch SM-2","Ngữ pháp, luyện nghe chép","Đầu vào, lộ trình · VIP 99.000 đ"]
L['icons']=["timer","lightbulb","layers","refresh-cw","book-open","route"]
A=S['admin']
A['steps']=[
 {"label":"Nhập Excel hoặc ghép đề","detail":"Cả đề từ Excel, hoặc câu từ ngân hàng","icon":"file-text"},
 {"label":"Kiểm tra lỗi","detail":"Đủ 200 câu, đáp án, giải thích, audio","icon":"list-checks"},
 {"label":"Xuất bản","detail":"Vẫn sửa được nếu còn đủ điều kiện","icon":"rocket"},
 {"label":"Nhận báo lỗi, sửa","detail":"Sửa câu gốc, mọi đề cập nhật theo","icon":"flag"}]
R=S['architecture']
R['columns']=[
 {"heading":"Hai trang web","icon":"laptop","points":["React + Vite","Người học và quản trị"]},
 {"heading":"Máy chủ API","icon":"server","points":["ASP.NET Core, .NET 10","Controller → Service → Repository","Tự nộp bài khi hết giờ"]},
 {"heading":"Dữ liệu, dịch vụ","icon":"database","points":["SQL Server: 35 bảng","Google, OTP email, R2, VNPay"]}]
N=S['next']
N['columns']=[
 {"heading":"Hạn chế","icon":"triangle-alert","points":["Nội dung ít: 2 đề, 6/15 bài ngữ pháp","Chưa kiểm thử tải nhiều người","VNPay mới ở sandbox"]},
 {"heading":"Hướng phát triển","icon":"rocket","points":["Trước: thêm đề, kiểm thử tự động","Trước: chạy trên máy chủ thật","Sau: AI giải thích, dự đoán điểm"]}]
json.dump(d,open(p,'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('ok')
