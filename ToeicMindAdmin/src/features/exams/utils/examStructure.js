// Cấu trúc chuẩn của đề TOEIC 200 câu, kiểm tra đủ đề và lấy nhóm câu từ ngân hàng
import { fromServerGroup, PART_COUNTS, PART_STARTS } from './examContent.js'

// Số câu mỗi nhóm theo Part: [tối thiểu, tối đa]. Part 3, 4, 6, 7 là cụm câu đi chung một bài nghe/đọc.
export const PART_GROUP_SIZES = [
  [1, 1],
  [1, 1],
  [3, 3],
  [3, 3],
  [1, 1],
  [4, 4],
  [2, 5],
]
export const TOTAL_QUESTIONS = 200
export const partRange = (partNo) => [
  PART_STARTS[partNo - 1],
  PART_STARTS[partNo - 1] + PART_COUNTS[partNo - 1] - 1,
]
export const isClusterPart = (partNo) => [3, 4, 6, 7].includes(partNo)
const OPTION_LABELS = (partNo) => [...(partNo === 2 ? 'ABC' : 'ABCD')]
const numbersOf = (group) =>
  (group.questions || []).map((q) => Number(q.questionNo)).sort((a, b) => a - b)

// 32, 33, 34, 41 → "32–34, 41"
export function formatRanges(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  const parts = []
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i]
    while (i + 1 < sorted.length && sorted[i + 1] === sorted[i] + 1) i++
    parts.push(start === sorted[i] ? `${start}` : `${start}–${sorted[i]}`)
  }
  return parts.join(', ')
}

export const groupLabel = (group) => {
  const numbers = numbersOf(group)
  if (!numbers.length) return `nhóm thứ tự ${group.groupOrder}`
  return numbers.length === 1 ? `câu ${numbers[0]}` : `câu ${formatRanges(numbers)}`
}

// Các đoạn số câu còn trống trong một Part: [[41, 43], [60, 62]]
export function partGaps(groups, partNo) {
  const [first, last] = partRange(partNo)
  const used = new Set(groups.filter((g) => g.partNo === partNo).flatMap((g) => numbersOf(g)))
  const gaps = []
  for (let n = first; n <= last; n++) {
    if (used.has(n)) continue
    const start = n
    while (n + 1 <= last && !used.has(n + 1)) n++
    gaps.push([start, n])
  }
  return gaps
}

// Lỗi cấu trúc: thiếu câu, nhóm sai số câu, câu không liên tiếp, thiếu phương án/đáp án/nội dung.
// Có lỗi thì không cho lưu, xem trước hay xuất bản (cùng quy tắc với ExamStructureValidator ở backend).
export function structureIssues(groups) {
  const issues = []
  const add = (group, message, hint, question) =>
    issues.push({
      kind: 'structure',
      message,
      hint,
      partNo: group?.partNo,
      questionNo: question?.questionNo ?? group?.groupOrder,
      groupTempId: group?.tempId,
      sheet: question?.sourceRow ? 'Questions' : undefined,
      row: question?.sourceRow,
    })
  const owner = new Map()
  for (const g of groups) {
    if (!Number.isInteger(g.partNo) || g.partNo < 1 || g.partNo > 7) continue
    const [first, last] = partRange(g.partNo)
    const [min, max] = PART_GROUP_SIZES[g.partNo - 1]
    const numbers = numbersOf(g)
    const label = `Part ${g.partNo} · ${groupLabel(g)}`
    if (numbers.length < min || numbers.length > max) {
      const size = min === max ? `đúng ${min}` : `từ ${min} đến ${max}`
      add(
        g,
        `${label}: nhóm có ${numbers.length} câu, Part ${g.partNo} cần ${size} câu mỗi nhóm.`,
        isClusterPart(g.partNo)
          ? 'Thêm hoặc xóa câu trong nhóm, hoặc xóa nhóm rồi lấy nguyên cụm từ ngân hàng.'
          : 'Mỗi nhóm của Part này chỉ có một câu.',
      )
    }
    if (numbers.length > 1 && numbers.at(-1) - numbers[0] + 1 !== numbers.length) {
      add(g, `${label}: các câu trong nhóm phải liên tiếp.`, 'Sửa lại số câu cho liền nhau.')
    }
    for (const q of g.questions || []) {
      const no = Number(q.questionNo)
      if (!Number.isInteger(no) || no < first || no > last) {
        const real = PART_STARTS.findLastIndex((start) => no >= start) + 1
        add(
          g,
          `Câu ${q.questionNo} đang nằm ở Part ${g.partNo}, nhưng Part ${g.partNo} chỉ gồm câu ${first}–${last}${real && no <= TOTAL_QUESTIONS ? ` (câu ${no} thuộc Part ${real})` : ''}.`,
          'Sửa số câu, hoặc sửa cột part trong Excel cho khớp.',
          q,
        )
      } else if (owner.has(no)) {
        add(
          g,
          `Câu ${no} bị trùng (đã có ở ${owner.get(no)}).`,
          'Mỗi số câu chỉ xuất hiện một lần.',
          q,
        )
      } else {
        owner.set(no, label)
      }
      const labels = OPTION_LABELS(g.partNo)
      const empty = labels.filter(
        (l) => !q.options?.find((o) => o.optionLabel === l)?.optionText?.trim(),
      )
      if (empty.length || (q.options || []).length !== labels.length) {
        add(
          g,
          `Part ${g.partNo} · Câu ${q.questionNo}: thiếu nội dung phương án ${empty.join(', ') || labels.join(', ')}.`,
          `Câu Part ${g.partNo} cần đủ ${labels.length} phương án ${labels.join(', ')} (Excel: cột option_${labels
            .map((l) => l.toLowerCase())
            .join('/option_')}).`,
          q,
        )
      }
      if ((q.options || []).filter((o) => o.isCorrect).length !== 1) {
        add(
          g,
          `Part ${g.partNo} · Câu ${q.questionNo}: chưa chọn đáp án đúng.`,
          `Chọn một đáp án ${labels.join('/')} (Excel: cột correct_answer).`,
          q,
        )
      }
      if (![1, 6].includes(g.partNo) && !q.questionText?.trim()) {
        add(
          g,
          `Part ${g.partNo} · Câu ${q.questionNo}: thiếu nội dung câu hỏi.`,
          'Nhập nội dung câu hỏi (Excel: cột question).',
          q,
        )
      }
    }
    if ([6, 7].includes(g.partNo) && !g.passageHtml?.trim()) {
      add(
        g,
        `${label}: thiếu đoạn văn.`,
        'Nhập bài đọc của nhóm (Excel: cột passage_html).',
        g.questions?.[0],
      )
    }
  }
  for (let partNo = 1; partNo <= 7; partNo++) {
    const gaps = partGaps(groups, partNo)
    if (!gaps.length) continue
    const [first, last] = partRange(partNo)
    const missing = gaps.reduce((n, [a, b]) => n + b - a + 1, 0)
    issues.push({
      kind: 'structure',
      partNo,
      questionNo: gaps[0][0],
      message: `Part ${partNo} cần đủ ${last - first + 1} câu (${first}–${last}), hiện có ${last - first + 1 - missing}. Còn thiếu câu ${formatRanges(gaps.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)))}.`,
      hint: 'Bổ sung trong Excel, thêm nhóm trống hoặc lấy từ ngân hàng câu hỏi ở mục Cấu trúc đề.',
      gap: gaps[0],
    })
  }
  return issues
}

// Mục chỉ bắt buộc khi xuất bản (sp_ValidateExam): không chặn lưu, hiện riêng để người soạn biết còn
// thiếu gì.
export function publishWarnings(groups) {
  const out = []
  for (const g of groups) {
    const label = `Part ${g.partNo} · ${groupLabel(g)}`
    const add = (message, hint) =>
      out.push({
        kind: 'publish',
        message,
        hint,
        partNo: g.partNo,
        questionNo: g.groupOrder,
        groupTempId: g.tempId,
      })
    const hasAudio = !!g.audioFile || g.media?.some((m) => m.mediaType === 'AUDIO')
    const hasImage = !!g.imageFiles?.length || g.media?.some((m) => m.mediaType === 'IMAGE')
    if (g.partNo <= 4 && !hasAudio) {
      add(`${label}: chưa có audio chính.`, 'Chọn tệp .mp3 trong nhóm hoặc trong thư mục bộ đề.')
    }
    if (g.partNo === 1 && !hasImage) {
      add(`${label}: chưa có hình.`, 'Chọn tệp ảnh .png/.jpg cho nhóm.')
    }
    if (g.partNo <= 4 && !g.transcriptEn?.trim()) {
      add(`${label}: thiếu transcript.`, 'Excel: cột script_en.')
    }
    if (!g.translationVi?.trim())
      add(`${label}: thiếu bản dịch tiếng Việt.`, 'Excel: cột script_vi.')
    if (isClusterPart(g.partNo) && !g.groupLevelNo) {
      add(`${label}: thiếu độ khó của nhóm.`, 'Excel: cột group_level (1–4).')
    }
    const incomplete = (g.questions || []).filter(
      (q) => !q.levelNo || !q.explanation?.trim() || !q.optionExplanations?.trim(),
    )
    if (incomplete.length) {
      add(
        `${label}: câu ${formatRanges(incomplete.map((q) => q.questionNo))} thiếu độ khó, giải thích hoặc giải thích phương án.`,
        'Excel: cột level, explanation, option_explanations.',
      )
    }
  }
  return out
}

// Tóm tắt cấu trúc để hiển thị: mỗi Part là dãy ô nhóm và ô trống theo thứ tự số câu.
export function structureOverview(groups, issueCountByGroup = new Map()) {
  return PART_COUNTS.map((standard, i) => {
    const partNo = i + 1
    const [first, last] = partRange(partNo)
    const partGroups = groups
      .filter((g) => g.partNo === partNo)
      .map((g) => ({ group: g, numbers: numbersOf(g) }))
    const slots = [
      ...partGroups.map(({ group, numbers }) => ({
        type: 'group',
        key: group.tempId,
        group,
        first: numbers[0] ?? group.groupOrder,
        last: numbers.at(-1) ?? group.groupOrder,
        size: numbers.length,
        issues: issueCountByGroup.get(group.tempId) || 0,
        fromBank: !!group.bankSource,
      })),
      ...partGaps(groups, partNo).map(([a, b]) => ({
        type: 'gap',
        key: `gap-${partNo}-${a}`,
        first: a,
        last: b,
        size: b - a + 1,
      })),
    ].sort((a, b) => a.first - b.first || (a.type === 'gap') - (b.type === 'gap'))
    const present = new Set(
      partGroups.flatMap((g) => g.numbers).filter((n) => n >= first && n <= last),
    )
    return {
      partNo,
      first,
      last,
      standard,
      count: present.size,
      groupCount: partGroups.length,
      complete: present.size === standard && slots.every((s) => s.type === 'group' && !s.issues),
      slots,
    }
  })
}

// --- Đánh lại số câu khi đưa nhóm từ đề khác vào vị trí mới ---

const mapNo = (map, value) => String(map.get(Number(value)) ?? value)

// Chỉ đổi số câu ở các mẫu chắc chắn chỉ số câu: chỗ trống ____131____, "Questions 131-134",
// "Câu 131–134". Số khác (giờ, số điện thoại 555-0143…) giữ nguyên.
export function renumberText(text, map) {
  if (!text || !map.size) return text
  return String(text)
    .replace(/(_{2,}\s*)(\d{1,3})(\s*_{2,})/g, (_, a, n, b) => `${a}${mapNo(map, n)}${b}`)
    .replace(
      /\b(Questions?\s+)(\d{1,3})(?:(\s*(?:-|–|—|to|through|and)\s*)(\d{1,3}))?\b/gi,
      (all, word, a, sep, b) =>
        map.has(Number(a)) ? `${word}${mapNo(map, a)}${sep ? `${sep}${mapNo(map, b)}` : ''}` : all,
    )
    .replace(
      /(Câu(?:\s+hỏi)?\s+)(\d{1,3})(?:(\s*(?:-|–|—|đến|tới|và)\s*)(\d{1,3}))?(?!\d)/giu,
      (all, word, a, sep, b) =>
        map.has(Number(a)) ? `${word}${mapNo(map, a)}${sep ? `${sep}${mapNo(map, b)}` : ''}` : all,
    )
}

export function renumberGroup(group, startNo) {
  const sorted = [...(group.questions || [])].sort((a, b) => a.questionNo - b.questionNo)
  const map = new Map(sorted.map((q, i) => [Number(q.questionNo), startNo + i]))
  const re = (text) => renumberText(text, map)
  return {
    ...group,
    groupOrder: startNo,
    passageHtml: re(group.passageHtml),
    transcriptEn: re(group.transcriptEn),
    translationVi: re(group.translationVi),
    audioSegments: (group.audioSegments || []).map((s) => ({
      ...s,
      text: re(s.text),
      translationVi: re(s.translationVi),
    })),
    questions: sorted.map((q) => ({
      ...q,
      questionNo: map.get(Number(q.questionNo)),
      questionText: re(q.questionText),
      explanation: re(q.explanation),
      optionExplanations: re(q.optionExplanations),
    })),
  }
}

// Nhóm đọc từ ngân hàng → nhóm mới của đề đang soạn: bỏ mọi ID của đề nguồn, đánh lại số câu, giữ
// media nguồn để nghe/xem trước; media được chép sang đề mới sau khi lưu nội dung.
export function bankGroupToLocal(serverGroup, startNo, summary = {}) {
  const local = renumberGroup(fromServerGroup(serverGroup), startNo)
  const media = serverGroup.media || []
  const clipMedia = (serverGroup.audioSegments || []).some((s) => s.media?.length)
  return {
    ...local,
    groupId: undefined,
    examId: undefined,
    sourceGroupId: undefined,
    // Liên kết của nhóm nguồn không thuộc nhóm mới; máy chủ nối nhóm mới vào họ của nhóm nguồn khi lưu.
    originGroupId: undefined,
    linkedGroups: [],
    detachOrigin: false,
    tempId: crypto.randomUUID(),
    bankSource: {
      groupId: serverGroup.groupId,
      examId: serverGroup.examId,
      examCode: summary.examCode || '',
      originalNos: numbersOf(serverGroup),
      hasMedia: media.length > 0 || clipMedia,
    },
    media,
    audioSegments: local.audioSegments.map((s) => ({ ...s, clipId: undefined })),
    questions: local.questions.map((q) => ({
      ...q,
      questionId: undefined,
      sourceRow: undefined,
      options: (q.options || []).map(({ optionLabel, optionText, isCorrect }) => ({
        optionLabel,
        optionText,
        isCorrect,
      })),
    })),
  }
}

// Khóa nội dung (bỏ số, dấu câu) để nhận ra cùng một nhóm câu đã có trong đề, dù đã đánh lại số.
export function contentKey(text) {
  return String(text || '')
    .replace(/<[^>]*>?/g, ' ')
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, '')
    .slice(0, 120)
}

export function groupContentKey(group) {
  return contentKey(
    group.passageHtml || group.questions?.[0]?.questionText || group.transcriptEn || '',
  )
}

// Nhóm của ngân hàng vừa khoảng trống không: Part 7 còn lại phải lấp được (0 hoặc ≥ 2 câu).
export function fitsGap(partNo, size, gapSize) {
  const [min] = PART_GROUP_SIZES[partNo - 1]
  const rest = gapSize - size
  return size <= gapSize && (rest === 0 || rest >= min)
}

// Kích thước ưu tiên tại vị trí n: Part 7 câu 176–200 là bài đọc nhiều đoạn (5 câu), trước đó 2–4.
function preferredSizes(partNo, n) {
  if (partNo !== 7) return [PART_GROUP_SIZES[partNo - 1][0]]
  return n >= 176 ? [5] : [2, 3, 4]
}

function shuffle(items, random) {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Chọn nhóm ngân hàng lấp kín các khoảng trống của một Part. Ưu tiên nhóm có đúng số câu gốc ở vị trí
// đó (audio/bài đọc gốc khớp số câu), sau đó chọn ngẫu nhiên. Trả về [{ candidate, startNo }] và các
// khoảng không lấp được.
export function planAutoFill(partNo, gaps, candidates, random = Math.random) {
  const [minSize, maxSize] = PART_GROUP_SIZES[partNo - 1]
  const size = (c) => c.questionNos?.length || 0
  const pool = shuffle(
    candidates.filter((c) => size(c) >= minSize && size(c) <= maxSize),
    random,
  )
  const used = new Set()
  const picks = []
  const unfilled = []

  // Ứng viên tại vị trí n theo thứ tự ưu tiên: đúng vị trí gốc → kích thước ưu tiên → còn lại
  function ordered(n, fits) {
    const options = pool.filter((c) => !used.has(c.groupId) && fits(size(c)))
    const exact = options.filter((c) => c.questionNos?.[0] === n)
    const preferred = preferredSizes(partNo, n)
    return [
      ...exact,
      ...options.filter((c) => !exact.includes(c) && preferred.includes(size(c))),
      ...options.filter((c) => !exact.includes(c) && !preferred.includes(size(c))),
    ]
  }

  // Quay lui có ghi nhớ: trạng thái thất bại xác định bởi vị trí và số nhóm còn lại của từng kích thước
  const failed = new Set()
  function fill(n, end, chosen) {
    if (n > end) return chosen
    const rest = end - n + 1
    const left = pool.filter((c) => !used.has(c.groupId))
    const key = `${n}|${[2, 3, 4, 5, 1].map((s) => left.filter((c) => size(c) === s).length)}`
    if (failed.has(key) || left.reduce((sum, c) => sum + size(c), 0) < rest) return null
    const tried = new Set()
    for (const c of ordered(n, (s) => fitsGap(partNo, s, rest))) {
      // Mỗi kích thước chỉ thử ứng viên tốt nhất: các nhóm cùng cỡ thay thế được cho nhau
      if (tried.has(size(c))) continue
      tried.add(size(c))
      used.add(c.groupId)
      const result = fill(n + size(c), end, [...chosen, { candidate: c, startNo: n }])
      if (result) return result
      used.delete(c.groupId)
    }
    failed.add(key)
    return null
  }

  for (const [a, b] of gaps) {
    failed.clear()
    const full = fill(a, b, [])
    if (full) {
      picks.push(...full)
      continue
    }
    // Ngân hàng không đủ để lấp kín: lấp từ đầu khoảng trống đến khi hết nhóm phù hợp
    let n = a
    while (n <= b) {
      const c = ordered(n, (s) => s <= b - n + 1)[0]
      if (!c) break
      used.add(c.groupId)
      picks.push({ candidate: c, startNo: n })
      n += size(c)
    }
    if (n <= b) unfilled.push([n, b])
  }
  return { picks, unfilled }
}

// Số nhóm/câu của nguồn ngân hàng theo phạm vi lọc (CHG-015): một đề đếm mọi nhóm của đề; một bộ đề đếm mỗi nội
// dung một lần trong bộ (setGroupCount); “tất cả” đếm mỗi nội dung một lần trên toàn ngân hàng (originalGroupCount).
export function bankSourceCount(items, unit = 'group', scope = 'exam') {
  const field = {
    exam: unit === 'group' ? 'groupCount' : 'questionCount',
    set: unit === 'group' ? 'setGroupCount' : 'setQuestionCount',
    all: unit === 'group' ? 'originalGroupCount' : 'originalQuestionCount',
  }[scope]
  const fallback = unit === 'group' ? 'groupCount' : 'questionCount'
  return items.reduce((sum, s) => sum + (s[field] ?? s[fallback] ?? 0), 0)
}

// Giá trị lọc còn hợp lệ với danh sách hiện có (đổi Part hoặc bỏ "chỉ đề đã xuất bản" có thể làm mất lựa chọn cũ).
// Chưa tải xong danh sách thì giữ nguyên.
export function effectiveScope(sources, { examSetId = '', examId = '' } = {}) {
  if (!sources) return { examSetId, examId }
  const set = sources.some((s) => String(s.examSetId) === String(examSetId)) ? examSetId : ''
  const exam = sources.some(
    (s) => String(s.examId) === String(examId) && (!set || String(s.examSetId) === String(set)),
  )
    ? examId
    : ''
  return { examSetId: set, examId: exam }
}
