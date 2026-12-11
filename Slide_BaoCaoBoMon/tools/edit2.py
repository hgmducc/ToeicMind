import json
p='toeicmind_deck.json'
d=json.load(open(p,encoding='utf8'))
S={s['id']:s for s in d['slides']}
st=S['admin']['steps']
st[0]['detail']="Excel, audio, ảnh trong một lần"
st[1]['detail']="Báo lỗi theo từng dòng"
st[2]['detail']="Chỉ khi đủ 200 câu hợp lệ"
st[3]['detail']="Sửa một nơi, mọi đề theo"
json.dump(d,open(p,'w',encoding='utf8'),ensure_ascii=False,indent=1)
