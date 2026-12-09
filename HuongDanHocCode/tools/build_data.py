# Sinh dữ liệu cho bộ tài liệu HuongDanHocCode từ code + Excel của dự án.
import json, re, sys, pathlib, openpyxl

sys.stdout.reconfigure(encoding='utf-8')
ROOT = pathlib.Path(sys.argv[1])
OUT = pathlib.Path(sys.argv[2])
SCRATCH = pathlib.Path(sys.argv[3])
OUT.mkdir(parents=True, exist_ok=True)


def dump(name, var, data):
    (OUT / name).write_text(
        f'// Tự sinh từ code/Excel của dự án — đừng sửa tay.\nwindow.{var} = ' + json.dumps(data, ensure_ascii=False) + ';\n',
        encoding='utf-8',
    )


# ---------- API ----------
endpoints = json.loads((SCRATCH / 'endpoints.json').read_text(encoding='utf-8'))
NOTES = {
    'GET /vip/vnpay-return': 'Không có màn hình gọi trực tiếp: cổng VNPay chuyển trình duyệt về đây sau khi thanh toán.',
    'GET /vip/vnpay-ipn': 'Không có màn hình gọi: máy chủ VNPay gọi thẳng máy chủ ToeicMind (server ↔ server).',
}
for e in endpoints:
    if e['key'].startswith(('GET /admin/listening-items', 'POST /admin/listening-items', 'PUT /admin/listening-items', 'DELETE /admin/listening-items')):
        e['orphan'] = 'Chưa có màn hình gọi: trang Admin "Nghe chép" (ListeningItemsView.jsx) đã bị gỡ ở commit 91b813b ngày 08/12/2026. API vẫn chạy được qua Swagger.'
    if e['key'] in NOTES:
        e['orphan'] = NOTES[e['key']]
    if e['key'] == 'GET /admin/exams/{}/groups':
        e['callers'] = [{'app': 'Admin', 'file': 'ToeicMindAdmin/src/features/exams/services/examService.js', 'fn': 'getAdminExamGroups', 'usedIn': ['ExamPreviewView.jsx', 'ExamUploadView.jsx']}]
dump('api.js', 'API_DATA', endpoints)

# ---------- Mã lỗi ----------
src = (ROOT / 'ToeicMind/Controllers/ApiErrors.cs').read_text(encoding='utf-8')
consts = {'BadRequest': 400, 'NotFound': 404}
errors = []
for m in re.finditer(r'\["(\w+)"\]\s*=\s*\(\s*(BadRequest|NotFound|StatusCodes\.Status(\d+)\w*)\s*,\s*"((?:[^"\\]|\\.)*)"', src, re.S):
    errors.append([m.group(1), int(m.group(3)) if m.group(3) else consts[m.group(2)], m.group(4)])
dump('errors.js', 'API_ERRORS', errors)
print('errors', len(errors))

# ---------- Bảng quy đổi điểm ----------
seed = (ROOT / 'ToeicMind/Docs/DATABASE/03_seed.sql').read_text(encoding='utf-8')
i = seed.index('INSERT dbo.ScoreConversion')
L, R = [None] * 101, [None] * 101
for m in re.finditer(r"\('(LISTENING|READING)', (\d+), (\d+)\)", seed[i:i + 15000]):
    (L if m.group(1) == 'LISTENING' else R)[int(m.group(2))] = int(m.group(3))
assert None not in L and None not in R
dump('score.js', 'SCORE_TABLE', {'L': L, 'R': R})

# ---------- CSDL ----------
wb = openpyxl.load_workbook(ROOT / 'CSDL_ToeicMind_BangVaCot.xlsx', data_only=True)


def rows(sheet, header_row):
    ws = wb[sheet]
    all_rows = list(ws.iter_rows(values_only=True))
    head = [str(h).strip() if h else '' for h in all_rows[header_row]]
    for r in all_rows[header_row + 1:]:
        if not any(r):
            continue
        yield dict(zip(head, r))


def find_header(sheet, first):
    ws = wb[sheet]
    for idx, r in enumerate(ws.iter_rows(values_only=True)):
        if r and str(r[0]).strip() == first:
            return idx
    raise SystemExit('no header ' + sheet)


tables = []
for r in rows('Danh sách bảng', find_header('Danh sách bảng', 'STT')):
    if not r.get('Tên bảng'):
        continue
    tables.append({
        'group': r['Nhóm'], 'name': r['Tên bảng'], 'desc': r['Ý nghĩa của bảng'], 'pk': r['Khóa chính'],
        'cols': r['Số cột'], 'parents': r.get('Trỏ tới (bảng cha)') or '', 'children': r.get('Được trỏ tới bởi (bảng con)') or '',
        'model': r.get('Model C# (ToeicMind/Models/)') or '',
    })
cols = {}
for r in rows('Chi tiết cột', find_header('Chi tiết cột', 'Bảng')):
    if not r.get('Tên cột'):
        continue
    cols.setdefault(r['Bảng'], []).append({
        'n': r['Tên cột'], 't': r['Kiểu dữ liệu'], 'null': r['Cho NULL?'] == 'Có', 'k': r.get('Khóa') or '',
        'ref': r.get('Trỏ tới') or '', 'rule': r.get('Giá trị hợp lệ / ràng buộc') or '', 'd': r.get('Ý nghĩa') or '',
    })
fks = []
for r in rows('Khóa ngoại', find_header('Khóa ngoại', 'STT')):
    if not r.get('Bảng con'):
        continue
    fks.append({'child': r['Bảng con'], 'col': r['Cột (bảng con)'], 'parent': r['Bảng cha'], 'pcol': r['Cột (bảng cha)'],
                'rel': r['Quan hệ'], 'req': r['Bắt buộc?'], 'del': r['Khi xóa dòng ở bảng cha'], 'name': r['Tên ràng buộc'], 'd': r['Ý nghĩa']})
objects = []
for r in rows('View, hàm, trigger', find_header('View, hàm, trigger', 'Loại')):
    if r.get('Tên'):
        objects.append({'kind': r['Loại'], 'name': r['Tên'], 'd': r['Chức năng'], 'used': r['Code C# có gọi không?']})
for t in tables:
    t['columns'] = cols.get(t['name'], [])
dump('db.js', 'DB_DATA', {'tables': tables, 'fks': fks, 'objects': objects})
print('tables', len(tables), 'fks', len(fks), 'objects', len(objects), 'cols', sum(len(v) for v in cols.values()))

# ---------- Hỏi đáp + thuật ngữ ----------
wb2 = openpyxl.load_workbook(ROOT / 'KeHoach_DocHieuCode_ToeicMind_3Ngay.xlsx', data_only=True)
qa = []
for r in wb2['Hỏi đáp bảo vệ'].iter_rows(values_only=True):
    if isinstance(r[0], int) and r[2]:
        qa.append({'id': f'qa{r[0]}', 'topic': r[1], 'q': r[2], 'a': r[3], 'code': r[4]})
for item in qa:
    if item['id'] == 'qa44':
        item['a'] += ' Lưu ý (rà lại ngày 09/12/2026): trang Admin "Nghe chép" đã bị gỡ ngày 08/12, nên 11 API /api/admin/listening-items hiện không có màn hình gọi.'
glossary = []
for r in wb2['Thuật ngữ'].iter_rows(values_only=True):
    if isinstance(r[0], int) and r[1]:
        glossary.append({'id': f'gl{r[0]}', 'term': r[1], 'def': r[2]})
dump('qa.js', 'QA_DATA', {'qa': qa, 'glossary': glossary})
print('qa', len(qa), 'glossary', len(glossary))
