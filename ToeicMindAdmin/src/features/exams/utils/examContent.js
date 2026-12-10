// Cấu trúc 7 Part và chuyển đổi dữ liệu nội dung đề
export const PART_COUNTS = [6, 25, 39, 30, 30, 16, 54]
export const PART_STARTS = [1, 7, 32, 71, 101, 131, 147]
export const PART_GROUP_LIMITS = [1, 1, 3, 3, 1, 4, 5]
const trim = (value) => value?.trim?.() || ''
const POS_CODES = ['n', 'v', 'adj', 'adv', 'prep', 'phr', 'phr.v']

// Liên kết nội dung (CHG-015): nhóm mới lấy từ ngân hàng gửi nhóm nguồn để máy chủ nối vào họ của nhóm gốc;
// nhóm đã lưu giữ nguyên liên kết, trừ khi người soạn bấm “Tách liên kết”.
function linkPayload(group) {
  if (group.detachOrigin) return { detachOrigin: true }
  return !group.groupId && group.bankSource?.groupId
    ? { originGroupId: group.bankSource.groupId }
    : {}
}

export function groupPayload(group) {
  return {
    ...(group.groupId ? { groupId: group.groupId } : {}),
    ...linkPayload(group),
    partNo: group.partNo,
    groupOrder: group.groupOrder,
    categoryId: Number(group.categoryId),
    groupLevelNo: group.groupLevelNo || null,
    passageHtml: group.passageHtml || null,
    transcriptEn: group.transcriptEn || null,
    translationVi: group.translationVi || null,
    specialTagIds: group.specialTagIds || [],
    audioSegments: (group.audioSegments || []).map((s) => ({
      ...(s.clipId ? { clipId: s.clipId } : {}),
      seq: s.seq,
      clipKey: s.clip_id,
      role: s.kind === 'option' ? `OPTION_${s.label}` : s.kind.toUpperCase(),
      text: s.text,
      speaker: s.speaker || null,
      translationVi: s.translationVi || null,
      sourceAudio: s.source_audio || null,
      clipAudio: s.clip_audio || null,
      textSource: s.text_source || null,
      startSec: s.start_sec,
      endSec: s.end_sec,
      durationSec: s.duration_sec,
    })),
    questions: group.questions.map((q) => ({
      ...(q.questionId ? { questionId: q.questionId } : {}),
      questionNo: q.questionNo,
      levelNo: q.levelNo || null,
      questionText: q.questionText || null,
      explanation: q.explanation || null,
      optionExplanations: q.optionExplanations || null,
      options: q.options.map(({ optionLabel, optionText, isCorrect }) => ({
        optionLabel,
        optionText,
        isCorrect,
      })),
      vocabularies: (q.vocabularies || []).map((v) => ({
        term: v.term,
        base: v.base,
        pos: v.pos,
        ipa: v.ipa || null,
        cefr: v.cefr,
        meaningBase: v.meaning_base,
        termMeaningVi: v.term_meaning_vi || null,
        definitionEn: v.definition_en || null,
        exampleEn: v.example_en || null,
        exampleVi: v.example_vi || null,
      })),
    })),
  }
}

export function fromServerGroup(group, local) {
  return {
    ...group,
    sourceGroupId: local?.sourceGroupId,
    // Nhóm lấy từ ngân hàng: giữ nguồn tới khi đã chép xong media sang đề mới
    bankSource: local?.bankSource || null,
    tempId: local?.tempId || `saved-${group.groupId}`,
    audioPreviewUrl: local?.audioPreviewUrl || null,
    audioFile: local?.audioFile || null,
    imageFiles: local?.imageFiles || [],
    imagePreviewUrls: local?.imagePreviewUrls || [],
    audioSegments: (group.audioSegments || []).map((s) => ({
      ...s,
      clip_id: s.clipKey,
      clip_audio: s.clipAudio,
      source_audio: s.sourceAudio,
      text_source: s.textSource,
      kind: s.role.startsWith('OPTION_') ? 'option' : s.role.toLowerCase(),
      label: s.role.startsWith('OPTION_') ? s.role.slice(7) : '',
      start_sec: s.startSec,
      end_sec: s.endSec,
      duration_sec: s.durationSec,
      audioFile: local?.audioSegments?.find((c) => c.clip_id === s.clipKey)?.audioFile || null,
      previewUrl: local?.audioSegments?.find((c) => c.clip_id === s.clipKey)?.previewUrl || null,
    })),
    questions: group.questions.map((q) => ({
      ...q,
      sourceRow: local?.questions?.find((item) => item.questionNo === q.questionNo)?.sourceRow,
      vocabularies: (q.vocabularies || []).map((v) => ({
        ...v,
        meaning_base: v.meaningBase,
        term_meaning_vi: v.termMeaningVi || '',
        definition_en: v.definitionEn || '',
        example_en: v.exampleEn || '',
        example_vi: v.exampleVi || '',
        ipa: v.ipa || '',
      })),
    })),
  }
}

const rangeText = (first, last) => (first === last ? `${first}` : `${first}–${last}`)

// Mô tả liên kết của nhóm cho thẻ trên màn biên soạn: nhóm mới từ ngân hàng sẽ nối với nhóm nguồn khi lưu;
// nhóm đã lưu liệt kê các nhóm cùng nội dung ở đề khác (linkedGroups từ máy chủ).
export function linkSummary(group) {
  if (group.detachOrigin) {
    return {
      pending: true,
      label: 'Sẽ tách liên kết khi lưu',
      title: 'Sau khi lưu, nhóm này là nội dung riêng của đề; sửa ở đây không còn đổi đề khác.',
    }
  }
  if (!group.groupId && group.bankSource?.groupId) {
    const nos = group.bankSource.originalNos || []
    const where = `${group.bankSource.examCode || 'nhóm nguồn'} câu ${rangeText(nos[0], nos.at(-1))}`
    return {
      label: `Liên kết với ${where}`,
      title: `Khi lưu, nhóm này dùng chung nội dung với ${where}: sửa một bên thì bên kia cập nhật theo.`,
    }
  }
  const linked = group.linkedGroups || []
  if (!linked.length) return null
  const list = linked.map(
    (l) =>
      `${l.examCode} câu ${rangeText(l.firstQuestionNo, l.lastQuestionNo)}${l.isOrigin ? ' (gốc)' : ''}${l.examStatus === 'PUBLISHED' ? '' : ' (nháp)'}`,
  )
  return {
    label:
      linked.length === 1
        ? `Liên kết với ${list[0]}`
        : `Liên kết với ${linked.length} nhóm ở đề khác`,
    title: `Dùng chung nội dung với: ${list.join('; ')}. Sửa ở đây thì các nhóm này cập nhật theo khi lưu.`,
  }
}

// Dòng báo các nhóm ở đề khác đã được cập nhật theo sau khi lưu (linkedUpdates của API lưu nội dung)
export function linkedUpdateDetails(updates = []) {
  return updates.map((u) => ({
    message: `Đã cập nhật theo ở đề ${u.examCode}${u.examTitle && u.examTitle !== u.examCode ? ` (${u.examTitle})` : ''}: câu ${u.questionRanges.join(', ')}.`,
  }))
}

export function contentCounts(groups) {
  return {
    groups: groups.length,
    questions: groups.reduce((n, g) => n + g.questions.length, 0),
    vocab: groups.reduce(
      (n, g) => n + g.questions.reduce((m, q) => m + (q.vocabularies?.length || 0), 0),
      0,
    ),
    segments: groups.reduce((n, g) => n + (g.audioSegments?.length || 0), 0),
    audio: groups.filter((g) => g.audioFile || g.media?.some((m) => m.mediaType === 'AUDIO'))
      .length,
    images: groups.reduce(
      (n, g) =>
        n +
        Math.max(
          g.imageFiles?.length || 0,
          g.media?.filter((m) => m.mediaType === 'IMAGE').length || 0,
        ),
      0,
    ),
    clips: groups.reduce(
      (n, g) => n + (g.audioSegments || []).filter((s) => s.audioFile || s.media?.length).length,
      0,
    ),
  }
}

export function validOptionExplanations(question, partNo) {
  const labels = [...(partNo === 2 ? 'ABC' : 'ABCD')]
  const lines = trim(question.optionExplanations)
    .split(/\r?\n/)
    .filter((l) => l.trim())
  const correct = []
  if (lines.length !== labels.length) return false
  for (let i = 0; i < labels.length; i++) {
    if (
      !new RegExp(`^\\s*${labels[i]}:\\s*\\S`).test(lines[i]) ||
      /Sai\s*\/\s*Đúng|Đúng\s*\/\s*Sai/.test(lines[i])
    ) {
      return false
    }
    const marks = [...lines[i].matchAll(/[-–—]\s*(Đúng|Sai)(?=[\s,.:;!?)]|$)/g)]
    if (marks.length !== 1) return false
    if (marks[0][1] === 'Đúng') correct.push(labels[i])
  }
  return (
    correct.length === 1 &&
    question.options.filter((o) => o.isCorrect).length === 1 &&
    question.options.some((o) => o.isCorrect && o.optionLabel === correct[0])
  )
}

// Lỗi dữ liệu của từng nhóm (phân loại, độ khó, giải thích, từ vựng, audio cắt). Thiếu câu, trùng số câu,
// thiếu phương án/đáp án do structureIssues (examStructure.js) báo.
export function contentIssues(groups, catalog = {}) {
  const issues = []
  for (const g of groups) {
    const numbers = g.questions.map((q) => q.questionNo).sort((a, b) => a - b)
    const where = `Part ${g.partNo} · ${numbers.length > 1 ? `câu ${numbers[0]}–${numbers.at(-1)}` : `câu ${numbers[0] ?? g.groupOrder}`}`
    const add = (message, questionNo, sheet = 'Questions', row, hint) =>
      issues.push({
        kind: 'content',
        message,
        hint,
        partNo: g.partNo,
        questionNo: questionNo || g.groupOrder,
        groupTempId: g.tempId,
        sheet,
        row:
          row ||
          (sheet === 'Questions'
            ? g.questions.find((q) => q.questionNo === (questionNo || g.groupOrder))?.sourceRow
            : undefined),
      })
    if (!Number.isInteger(g.partNo) || g.partNo < 1 || g.partNo > 7) add('Part phải từ 1 đến 7.')
    if (
      !catalog.categories?.some(
        (c) => c.categoryId === Number(g.categoryId) && c.partNo === g.partNo && c.isLeaf,
      )
    ) {
      add(
        `${where}: chưa chọn phân loại.`,
        null,
        'Questions',
        undefined,
        g.categoryCode
          ? `Mã “${g.categoryCode}”${g.categoryParentCode ? ` (nhóm “${g.categoryParentCode}”)` : ''} ở cột cat không có trong danh mục lá của Part ${g.partNo}. Chọn phân loại trong nhóm hoặc sửa cột cat/cat_group.`
          : 'Chọn phân loại trong nhóm, hoặc điền cột cat (và cat_group) trong Excel.',
      )
    }
    if (g.questions.length > PART_GROUP_LIMITS[g.partNo - 1]) {
      add(
        `${where}: nhóm có ${g.questions.length} câu, vượt tối đa ${PART_GROUP_LIMITS[g.partNo - 1]} câu của Part ${g.partNo}.`,
        null,
        'Questions',
        undefined,
        'Kiểm tra cột group_id: các câu cùng group_id được ghép chung một nhóm.',
      )
    }
    if (
      g.groupLevelNo != null &&
      (!Number.isInteger(g.groupLevelNo) ||
        g.groupLevelNo < 1 ||
        g.groupLevelNo > 4 ||
        ![3, 4, 6, 7].includes(g.partNo))
    ) {
      add(
        `${where}: độ khó nhóm “${g.groupLevelNo}” không hợp lệ.`,
        null,
        'Questions',
        undefined,
        'group_level chỉ dùng cho Part 3, 4, 6, 7 và nhận giá trị 1–4.',
      )
    }
    if (g.partNo < 6 && trim(g.passageHtml)) {
      add(
        `${where}: bài đọc chỉ áp dụng Part 6–7.`,
        null,
        'Questions',
        undefined,
        'Xóa cột passage_html của nhóm này.',
      )
    }
    if (g.partNo > 4 && trim(g.transcriptEn)) {
      add(
        `${where}: transcript chỉ áp dụng Part 1–4.`,
        null,
        'Questions',
        undefined,
        'Xóa cột script_en của nhóm này.',
      )
    }
    for (const q of g.questions) {
      if (q.levelNo != null && (!Number.isInteger(q.levelNo) || q.levelNo < 1 || q.levelNo > 4)) {
        add(
          `Câu ${q.questionNo}: level “${q.levelNo}” không hợp lệ.`,
          q.questionNo,
          'Questions',
          undefined,
          'Cột level nhận 1–4 hoặc để trống.',
        )
      }
      if (trim(q.optionExplanations) && !validOptionExplanations(q, g.partNo)) {
        add(
          `Câu ${q.questionNo}: giải thích phương án không khớp đáp án.`,
          q.questionNo,
          'Questions',
          undefined,
          `Mỗi dòng một nhãn theo thứ tự (${g.partNo === 2 ? 'A, B, C' : 'A, B, C, D'}), dạng “A: … — Sai”; đúng một dòng “— Đúng” và trùng đáp án đúng.`,
        )
      }
      const vocabKeys = new Set()
      for (const v of q.vocabularies || []) {
        const key = `${v.base}|${v.pos}|${v.term}`.toLowerCase()
        const problems = [
          !trim(v.term) && 'thiếu term',
          !trim(v.base) && 'thiếu base (nguyên thể)',
          !trim(v.meaning_base) && 'thiếu meaning_base (nghĩa gốc)',
          !POS_CODES.includes(v.pos) && `pos “${v.pos || 'trống'}” không hợp lệ`,
          !/^[ABC][12]$/.test(v.cefr) && `cefr “${v.cefr || 'trống'}” không hợp lệ`,
          vocabKeys.has(key) && 'trùng từ trong cùng câu',
        ].filter(Boolean)
        if (problems.length) {
          add(
            `Câu ${q.questionNo}, từ “${v.term || '?'}”: ${problems.join('; ')}.`,
            q.questionNo,
            'Vocab',
            v.sourceRow,
            `pos nhận ${POS_CODES.join(', ')}; cefr nhận A1–C2.`,
          )
        }
        if (
          v.term?.length > 100 ||
          v.base?.length > 100 ||
          v.meaning_base?.length > 500 ||
          v.term_meaning_vi?.length > 500 ||
          v.example_en?.length > 1000 ||
          v.example_vi?.length > 1000
        ) {
          add(`Từ “${v.term}” vượt giới hạn độ dài.`, q.questionNo, 'Vocab', v.sourceRow)
        }
        vocabKeys.add(key)
      }
    }
    const seqs = new Set(),
      keys = new Set(),
      roles = new Set()
    for (const s of g.audioSegments || []) {
      const role = s.kind === 'option' ? `OPTION_${s.label}` : s.kind?.toUpperCase()
      const allowed =
        g.partNo === 1
          ? ['OPTION_A', 'OPTION_B', 'OPTION_C', 'OPTION_D']
          : g.partNo === 2
            ? ['QUESTION', 'OPTION_A', 'OPTION_B', 'OPTION_C']
            : g.partNo <= 4
              ? ['SENTENCE']
              : []
      if (
        !allowed.includes(role) ||
        !trim(s.clip_id) ||
        !trim(s.text) ||
        s.text.length > 1000 ||
        !Number.isInteger(s.seq) ||
        s.seq < 1 ||
        seqs.has(s.seq) ||
        keys.has(s.clip_id) ||
        (role !== 'SENTENCE' && roles.has(role)) ||
        s.end_sec < s.start_sec
      ) {
        add(
          `${where}, audio cắt “${s.clip_id || '?'}”: thứ tự, vai trò, nội dung hoặc mốc thời gian không hợp lệ.`,
          null,
          'Audio_Segments',
          s.sourceRow,
          `Vai trò hợp lệ của Part ${g.partNo}: ${allowed.join(', ') || 'không có audio cắt'}; seq không trùng, end_sec ≥ start_sec.`,
        )
      }
      seqs.add(s.seq)
      keys.add(s.clip_id)
      roles.add(role)
    }
  }
  return issues
}

export function sourceIssues(workbook, groups) {
  if (!workbook) return []
  const issues = [],
    numbers = new Set(groups.flatMap((g) => g.questions.map((q) => q.questionNo)))
  const keys = new Set(groups.map((g) => g.sourceGroupId))
  for (const [i, row] of workbook.vocabRows.entries()) {
    if (!numbers.has(Number(row.question_no))) {
      issues.push({
        sheet: 'Vocab',
        row: i + 2,
        message: `Không tìm thấy câu ${row.question_no} để gắn từ vựng.`,
      })
    }
  }
  for (const [i, row] of workbook.segments.entries()) {
    if (!keys.has(String(row.group_id).trim().toLowerCase().replace(/^grp-/, ''))) {
      issues.push({
        sheet: 'Audio_Segments',
        row: i + 2,
        message: `Không tìm thấy nhóm ${row.group_id}.`,
      })
    }
  }
  for (const [i, row] of workbook.rows.entries()) {
    const group = groups.find((g) =>
      g.questions.some((q) => q.questionNo === Number(row.question_no)),
    )
    if (group && group.partNo !== Number(row.part)) {
      issues.push({
        sheet: 'Questions',
        row: i + 2,
        message: 'Một mã nhóm đang chứa câu thuộc nhiều Part.',
      })
    }
  }
  return issues
}
