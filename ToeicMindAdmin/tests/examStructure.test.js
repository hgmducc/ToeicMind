import assert from 'node:assert/strict'
import test from 'node:test'
import { generateTest3ExamPackage, rowIssues } from '../src/features/exams/utils/folderParser.js'
import {
  groupPayload,
  linkedUpdateDetails,
  linkSummary,
} from '../src/features/exams/utils/examContent.js'
import {
  effectiveScope,
  bankGroupToLocal,
  bankSourceCount,
  partGaps,
  planAutoFill,
  renumberGroup,
  renumberText,
  structureIssues,
  structureOverview,
} from '../src/features/exams/utils/examStructure.js'

const option = (optionLabel, isCorrect = false) => ({
  optionLabel,
  optionText: `text ${optionLabel}`,
  isCorrect,
})
const question = (questionNo, partNo) => ({
  questionNo,
  questionText: 'Q?',
  options: [...(partNo === 2 ? 'ABC' : 'ABCD')].map((l) => option(l, l === 'A')),
})
const group = (partNo, numbers, extra = {}) => ({
  tempId: `t-${partNo}-${numbers[0]}`,
  partNo,
  groupOrder: numbers[0],
  passageHtml: [6, 7].includes(partNo) ? '<p>passage</p>' : null,
  questions: numbers.map((n) => question(n, partNo)),
  ...extra,
})

test('đề Test 3 đủ 200 câu đúng cấu trúc thì không bị chặn lưu', async () => {
  const pkg = await generateTest3ExamPackage()
  assert.deepEqual(structureIssues(pkg.groups), [])
  const overview = structureOverview(pkg.groups)
  assert.ok(overview.every((p) => p.complete))
  assert.equal(
    overview.reduce((n, p) => n + p.count, 0),
    200,
  )
})

test('thiếu cụm câu thì báo đúng Part và số câu còn thiếu', async () => {
  const pkg = await generateTest3ExamPackage()
  const groups = pkg.groups.filter((g) => !(g.partNo === 3 && g.groupOrder === 41))
  const issues = structureIssues(groups)
  assert.equal(issues.length, 1)
  assert.match(
    issues[0].message,
    /Part 3 cần đủ 39 câu \(32–70\), hiện có 36\. Còn thiếu câu 41–43/,
  )
  assert.deepEqual(partGaps(groups, 3), [[41, 43]])
})

test('cụm Part 3 thiếu câu, câu không liên tiếp, thiếu đáp án đều bị chặn kèm cách sửa', () => {
  const g = group(3, [32, 34])
  g.questions[0].options = g.questions[0].options.map((o) => ({ ...o, isCorrect: false }))
  g.questions[1].options[2].optionText = ''
  const messages = structureIssues([g]).map((i) => i.message)
  assert.ok(messages.some((m) => /nhóm có 2 câu, Part 3 cần đúng 3 câu/.test(m)))
  assert.ok(messages.some((m) => /phải liên tiếp/.test(m)))
  assert.ok(messages.some((m) => /Câu 32: chưa chọn đáp án đúng/.test(m)))
  assert.ok(messages.some((m) => /Câu 34: thiếu nội dung phương án C/.test(m)))
  assert.ok(structureIssues([g]).every((i) => i.hint))
})

test('câu đặt sai Part được chỉ ra Part đúng', () => {
  const issues = structureIssues([group(3, [71, 72, 73])])
  assert.ok(issues.some((i) => /câu 71 thuộc Part 4/.test(i.message)))
})

test('đánh lại số câu ở chỗ trống và tiêu đề, giữ nguyên số điện thoại', () => {
  const map = new Map([
    [131, 135],
    [132, 136],
    [133, 137],
    [134, 138],
  ])
  const html =
    '<p><b>Questions 131-134 refer to the following e-mail.</b></p><p>a ____131____ call 555-0143 at 10:08 ____134____</p>'
  assert.equal(
    renumberText(html, map),
    '<p><b>Questions 135-138 refer to the following e-mail.</b></p><p>a ____135____ call 555-0143 at 10:08 ____138____</p>',
  )
  assert.equal(renumberText('Câu hỏi 131–134 dựa vào', map), 'Câu hỏi 135–138 dựa vào')
  assert.equal(
    renumberText(
      'Questions 32 through 34',
      new Map([
        [32, 41],
        [34, 43],
      ]),
    ),
    'Questions 41 through 43',
  )
  const moved = renumberGroup(group(6, [131, 132, 133, 134], { passageHtml: html }), 135)
  assert.deepEqual(
    moved.questions.map((q) => q.questionNo),
    [135, 136, 137, 138],
  )
  assert.equal(moved.groupOrder, 135)
})

test('nhóm lấy từ ngân hàng bỏ mọi ID của đề nguồn nhưng giữ nguồn để chép media', () => {
  const server = {
    groupId: 85,
    examId: 1,
    partNo: 3,
    groupOrder: 32,
    categoryId: 7,
    media: [{ mediaId: 9, mediaType: 'AUDIO' }],
    audioSegments: [{ clipId: 4, seq: 1, clipKey: 'k', role: 'SENTENCE', text: 'Hi', media: [] }],
    questions: [32, 33, 34].map((n) => ({
      ...question(n, 3),
      questionId: n * 10,
      vocabularies: [],
      options: question(n, 3).options.map((o, i) => ({ ...o, optionId: n * 100 + i })),
    })),
  }
  const local = bankGroupToLocal(server, 41, { examCode: 'ETSTEST1' })
  assert.deepEqual(
    local.questions.map((q) => q.questionNo),
    [41, 42, 43],
  )
  assert.equal(local.bankSource.groupId, 85)
  assert.equal(local.bankSource.hasMedia, true)
  assert.deepEqual(local.bankSource.originalNos, [32, 33, 34])
  const payload = groupPayload(local)
  assert.equal(payload.groupId, undefined)
  assert.ok(payload.questions.every((q) => q.questionId === undefined))
  assert.ok(payload.audioSegments.every((s) => s.clipId === undefined))
  assert.ok(!JSON.stringify(payload).includes('optionId'))
  // CHG-015: nhóm mới lấy từ ngân hàng được nối với nhóm nguồn khi lưu
  assert.equal(payload.originGroupId, 85)
  assert.equal(payload.detachOrigin, undefined)
  assert.deepEqual(local.linkedGroups, [])
  assert.equal(linkSummary(local).label, 'Liên kết với ETSTEST1 câu 32–34')
  const detached = groupPayload({ ...local, detachOrigin: true })
  assert.equal(detached.detachOrigin, true)
  assert.equal(detached.originGroupId, undefined)
  assert.equal(linkSummary({ ...local, detachOrigin: true }).pending, true)
})

test('nhóm đã lưu giữ nguyên liên kết, chỉ gửi detachOrigin khi bấm Tách liên kết', () => {
  const saved = {
    ...group(5, [101]),
    groupId: 7,
    originGroupId: 3,
    bankSource: { groupId: 3, originalNos: [110] },
    linkedGroups: [
      {
        groupId: 3,
        examCode: 'ETS1',
        examStatus: 'PUBLISHED',
        firstQuestionNo: 110,
        lastQuestionNo: 110,
        isOrigin: true,
      },
    ],
  }
  const payload = groupPayload(saved)
  assert.equal(payload.originGroupId, undefined)
  assert.equal(payload.detachOrigin, undefined)
  assert.equal(linkSummary(saved).label, 'Liên kết với ETS1 câu 110 (gốc)')
  assert.equal(groupPayload({ ...saved, detachOrigin: true }).detachOrigin, true)
  assert.equal(linkSummary({ ...saved, linkedGroups: [], bankSource: null }), null)
  const many = linkSummary({
    ...saved,
    linkedGroups: [
      ...saved.linkedGroups,
      { ...saved.linkedGroups[0], examCode: 'ETS2', isOrigin: false, examStatus: 'DRAFT' },
    ],
  })
  assert.equal(many.label, 'Liên kết với 2 nhóm ở đề khác')
  assert.ok(many.title.includes('ETS2 câu 110 (nháp)'))
})

test('báo nhóm ở đề khác đã cập nhật theo sau khi lưu', () => {
  assert.deepEqual(
    linkedUpdateDetails([{ examCode: 'B1', examTitle: 'Đề B', questionRanges: ['1', '32–34'] }]),
    [{ message: 'Đã cập nhật theo ở đề B1 (Đề B): câu 1, 32–34.' }],
  )
  assert.deepEqual(linkedUpdateDetails(undefined), [])
})

test('đếm nguồn ngân hàng không cộng trùng bản sao ở mức tất cả và bộ đề', () => {
  const sources = [
    { groupCount: 30, questionCount: 30, originalGroupCount: 30, setGroupCount: 30 },
    { groupCount: 30, questionCount: 30, originalGroupCount: 0, setGroupCount: 0 },
  ]
  assert.equal(bankSourceCount(sources, 'group', 'all'), 30)
  assert.equal(bankSourceCount(sources, 'group', 'set'), 30)
  assert.equal(bankSourceCount(sources.slice(1), 'group', 'exam'), 30)
  // API cũ chưa có số đại diện: dùng tổng như trước
  assert.equal(bankSourceCount([{ questionCount: 4 }], 'question', 'all'), 4)
})

const candidate = (groupId, numbers) => ({ groupId, questionNos: numbers })

test('tự động lấy đủ ưu tiên nhóm đúng vị trí gốc và lấy nguyên cụm', () => {
  const pool = [candidate(1, [32, 33, 34]), candidate(2, [41, 42, 43]), candidate(3, [35, 36, 37])]
  const { picks, unfilled } = planAutoFill(3, [[41, 43]], pool, () => 0.5)
  assert.deepEqual(unfilled, [])
  assert.deepEqual(
    picks.map((p) => [p.candidate.groupId, p.startNo]),
    [[2, 41]],
  )
})

test('Part 7 lấp kín bằng cụm 2–5 câu, không chừa ô 1 câu', () => {
  const pool = [
    candidate(1, [147, 148]),
    candidate(2, [149, 150, 151]),
    candidate(3, [152, 153, 154, 155]),
    candidate(4, [176, 177, 178, 179, 180]),
  ]
  const { picks, unfilled } = planAutoFill(7, [[147, 155]], pool, () => 0.3)
  assert.deepEqual(unfilled, [])
  assert.equal(
    picks.reduce((n, p) => n + p.candidate.questionNos.length, 0),
    9,
  )
  let next = 147
  for (const p of picks) {
    assert.equal(p.startNo, next)
    next += p.candidate.questionNos.length
  }
})

test('ngân hàng không đủ nhóm thì lấp một phần, báo phần còn trống và không treo', () => {
  const pool = Array.from({ length: 8 }, (_, i) => candidate(i + 1, [147 + i * 2, 148 + i * 2]))
  const started = Date.now()
  const { picks, unfilled } = planAutoFill(7, [[147, 200]], pool, () => 0.7)
  assert.ok(Date.now() - started < 2000)
  assert.equal(picks.length, 8)
  assert.deepEqual(unfilled, [[163, 200]])
})

test('dòng Excel sai số câu, Part, đáp án được báo kèm số dòng', () => {
  const { issues } = rowIssues([
    { question_no: 'abc', part: 1 },
    { question_no: 7, part: 9 },
    { question_no: 8, part: 2, correct_answer: 'D' },
    { question_no: 9, part: 2, correct_answer: 'B' },
  ])
  assert.deepEqual(
    issues.map((i) => i.row),
    [2, 3, 4],
  )
  assert.match(issues[0].message, /question_no phải là số nguyên 1–200 \(đang là “abc”\)/)
  assert.match(issues[1].message, /cột part phải là số 1–7/)
  assert.match(issues[2].message, /correct_answer phải là A, B, C \(đang là “D”\)/)
})

test('effectiveScope bỏ bộ đề/đề không còn trong danh sách nguồn', () => {
  const sources = [
    { examSetId: 1, examId: 10 },
    { examSetId: 1, examId: 11 },
    { examSetId: 2, examId: 20 },
  ]
  // Chưa tải danh sách: giữ nguyên lựa chọn
  assert.deepEqual(effectiveScope(null, { examSetId: '9', examId: '99' }), {
    examSetId: '9',
    examId: '99',
  })
  assert.deepEqual(effectiveScope(sources, { examSetId: '1', examId: '11' }), {
    examSetId: '1',
    examId: '11',
  })
  // Đề không thuộc bộ đề đang chọn
  assert.deepEqual(effectiveScope(sources, { examSetId: '1', examId: '20' }), {
    examSetId: '1',
    examId: '',
  })
  // Bộ đề không còn (ví dụ bật "chỉ đề đã xuất bản")
  assert.deepEqual(effectiveScope(sources, { examSetId: '3', examId: '' }), {
    examSetId: '',
    examId: '',
  })
})
