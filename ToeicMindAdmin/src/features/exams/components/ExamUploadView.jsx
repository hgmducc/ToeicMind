import { useEffect, useRef, useState } from 'react'
import {
  checkPublishExam,
  copyGroupMedia,
  createAdminExamSet,
  getAdminExam,
  getAdminExamGroups,
  getAllExamSets,
  getAllQuestionBank,
  getExamCatalog,
  getExamEditInfo,
  getImportSource,
  getQuestionBankGroups,
  getQuestionBankSources,
  publishExam,
  saveExamContent,
  updateAdminExam,
  uploadGroupMedia,
  uploadSegmentMedia,
} from '../services/examService.js'
import {
  convertRowsToGroups,
  downloadExcelTemplate,
  parseExcelQuestions,
  parseFolderFiles,
  readDroppedFiles,
  releaseFolderFiles,
  rowIssues,
} from '../utils/folderParser.js'
import {
  contentCounts,
  contentIssues,
  fromServerGroup,
  groupPayload,
  linkedUpdateDetails,
  PART_COUNTS,
  PART_GROUP_LIMITS,
  sourceIssues,
} from '../utils/examContent.js'
import {
  bankGroupToLocal,
  contentKey,
  effectiveScope,
  groupContentKey,
  PART_GROUP_SIZES,
  partGaps,
  partRange,
  planAutoFill,
  publishWarnings,
  structureIssues,
  structureOverview,
} from '../utils/examStructure.js'
import { ACCESS_LABEL, SetAccessBadges } from './AccessControls.jsx'
import { ApiNotice } from './ApiNotice.jsx'
import { errorNotice } from '../utils/apiErrors.js'
import { ExamQuestionEditor } from './ExamQuestionEditor.jsx'
import { ExamPreviewView } from './ExamPreviewView.jsx'
import { ExamStructurePanel } from './ExamStructurePanel.jsx'
import { BankSourceFilter } from './BankSourceFilter.jsx'
import { PublishCheckModal } from './PublishCheckModal.jsx'
import { QuestionBankDialog } from './QuestionBankDialog.jsx'
import { DirectionsEditor } from './DirectionsEditor.jsx'

const sortGroups = (groups) =>
  [...groups].sort((a, b) => a.partNo - b.partNo || a.groupOrder - b.groupOrder)

// Khóa ghép nhóm: tập số câu của nhóm (duy nhất trong đề)
const questionKey = (group) =>
  (group.questions || [])
    .map((q) => Number(q.questionNo))
    .sort((a, b) => a - b)
    .join(',')

// Nhóm lấy từ ngân hàng cần chép media: có media nguồn, Part 1–4, hoặc thay cho nhóm đã lưu (máy chủ
// khớp nhóm mới vào nhóm cũ cùng vị trí, nên phải thay luôn media cũ)
const needsBankCopy = (group) =>
  !!group.bankSource &&
  (group.bankSource.hasMedia || group.partNo <= 4 || group.bankSource.replacesSaved)

// Nhóm có file chọn trên máy (hoặc media ngân hàng) nhưng chưa được tải/chép lên
const hasPendingMedia = (group) =>
  !!group.audioFile ||
  (group.imageFiles?.length || 0) > 0 ||
  (group.audioSegments || []).some((s) => s.audioFile) ||
  needsBankCopy(group)

// Ghi chú khi sửa đề đang xuất bản, đề đã có lượt làm hoặc có nhóm dùng chung nội dung với đề khác (CHG-015)
function editNoticeText(published, info) {
  const parts = []
  if (published) {
    parts.push(
      'Đề đang xuất bản: sửa và lưu được ngay, học viên thấy nội dung mới. Hệ thống chỉ nhận thay đổi nếu đề vẫn đủ điều kiện xuất bản.',
    )
  }
  if (info?.submittedAttempts || info?.inProgressAttempts) {
    parts.push(
      `Đề đã có ${info.submittedAttempts} bài nộp${info.inProgressAttempts ? ` và ${info.inProgressAttempts} lượt đang làm dở` : ''}: điểm cũ giữ nguyên; nhóm bị thay được lưu thành dòng mới để bài cũ vẫn xem lại được.`,
    )
  }
  if (info?.linkedGroupCount) {
    parts.push(
      `${info.linkedGroupCount} nhóm đang dùng chung nội dung với đề khác: sửa nhóm đó thì đề kia cập nhật theo. Muốn sửa riêng, bấm “Tách liên kết” trên nhóm.`,
    )
  }
  return parts.join(' ')
}

// Ghép nhóm đọc từ máy chủ với nhóm đang biên soạn (giữ file chọn trên máy)
function mergeLocalMedia(serverGroups, localGroups) {
  const byKey = new Map(localGroups.map((l) => [questionKey(l), l]))
  return serverGroups.map((s) =>
    fromServerGroup(
      s,
      byKey.get(questionKey(s)) || localGroups.find((l) => l.groupOrder === s.groupOrder),
    ),
  )
}

// Tên media theo quy tắc của backend (MediaFileNaming): sai tên sẽ bị từ chối
function groupMediaName(examCode, group) {
  const numbers = group.questions.map((q) => Number(q.questionNo))
  const pad = (n) => String(n).padStart(3, '0')
  const first = Math.min(...numbers),
    last = Math.max(...numbers)
  return `${examCode}_Part${group.partNo}_${first === last ? pad(first) : `${pad(first)}-${pad(last)}`}`
}

// Danh sách tác vụ upload media cho các nhóm đã có groupId trên máy chủ
function buildMediaJobs(token, { examId, examCode }, groups) {
  const jobs = []
  for (const g of groups) {
    const label = `nhóm câu ${g.groupOrder}`
    const fileName = groupMediaName(examCode, g)
    // Chép media của nhóm nguồn trước; tệp chọn trên máy (nếu có) tải sau để ghi đè
    if (needsBankCopy(g)) {
      jobs.push({
        label: `Media ngân hàng của ${label} (từ ${g.bankSource.examCode || 'đề nguồn'})`,
        run: () => copyGroupMedia(token, examId, g.groupId, g.bankSource.groupId),
        done: () => {
          g.bankSource = null
        },
      })
    }
    if (g.audioFile) {
      jobs.push({
        label: `Audio ${label}`,
        run: () => uploadGroupMedia(token, examId, g.groupId, g.audioFile, { fileName }),
        done: () => {
          g.audioFile = null
        },
      })
    }
    for (const s of g.audioSegments || []) {
      if (s.audioFile) {
        jobs.push({
          label: `Clip ${s.clip_id} (${label})`,
          run: () =>
            uploadSegmentMedia(
              token,
              examId,
              g.groupId,
              s.clipId,
              s.audioFile,
              `${fileName}_s${String(s.seq).padStart(2, '0')}`,
            ),
          done: () => {
            s.audioFile = null
          },
        })
      }
    }
    for (const [i, file] of (g.imageFiles || []).entries()) {
      jobs.push({
        label: `Ảnh ${file.name} (${label})`,
        run: () =>
          uploadGroupMedia(token, examId, g.groupId, file, {
            fileName,
            sortOrder: Math.min(i + 1, 255),
          }),
        done: () => {
          const index = g.imageFiles.indexOf(file)
          if (index >= 0) {
            g.imageFiles = g.imageFiles.filter((_, j) => j !== index)
            g.imagePreviewUrls = (g.imagePreviewUrls || []).filter((_, j) => j !== index)
          }
        },
      })
    }
  }
  return jobs
}

export function ExamUploadView({
  session,
  examId,
  initialSource,
  onDirtyChange,
  onNavigateToExams,
}) {
  const { accessToken } = session
  const tokenRef = useRef(accessToken),
    folderRef = useRef(null),
    fileRef = useRef(null),
    resources = useRef(new Set()),
    busyRef = useRef(false)
  const contentDirty = useRef(false)
  const [catalog, setCatalog] = useState({}),
    [sets, setSets] = useState([]),
    [groups, setGroups] = useState([])
  const [meta, setMeta] = useState({
    examSetId: '',
    examCode: '',
    title: '',
    description: '',
    accessLevel: '',
  })
  const currentSet = sets.find((s) => String(s.examSetId) === String(meta.examSetId))
  // Số lượt làm bài và nhóm liên kết của đề đã lưu (để báo trước khi sửa)
  const [editInfo, setEditInfo] = useState(null)
  const [savedExam, setSavedExam] = useState(null),
    [sourceErrors, setSourceErrors] = useState([]),
    [folder, setFolder] = useState(null)
  const [activePart, setActivePart] = useState(1),
    [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false),
    [retry, setRetry] = useState(0)
  const [notice, setNotice] = useState(null),
    [progress, setProgress] = useState('')
  const [newSet, setNewSet] = useState(''),
    [modal, setModal] = useState(null),
    [sourceSheets, setSourceSheets] = useState(null),
    [previewing, setPreviewing] = useState(false)
  // Nguồn dữ liệu của bước 1: tải Excel/thư mục hoặc lấy từ ngân hàng câu hỏi
  const [sourceTab, setSourceTab] = useState(initialSource === 'bank' ? 'bank' : 'excel'),
    [bankPublishedOnly, setBankPublishedOnly] = useState(true),
    [bankTarget, setBankTarget] = useState(null),
    [sourceWarnings, setSourceWarnings] = useState([])
  const nextIssueRef = useRef(0)
  // Giới hạn nguồn khi lấy từ ngân hàng: một bộ đề và/hoặc một đề (bỏ trống = mọi nguồn)
  const [bankSources, setBankSources] = useState(null),
    [bankScopeInput, setBankScopeInput] = useState({ examSetId: '', examId: '' })
  const bankScope = effectiveScope(bankSources, bankScopeInput)
  const examIdForBank = savedExam?.examId
  useEffect(() => {
    if (sourceTab !== 'bank') return
    let active = true
    getQuestionBankSources(accessToken, {
      excludeExamId: examIdForBank,
      publishedOnly: bankPublishedOnly,
    })
      .then((list) => active && setBankSources(list))
      .catch(() => active && setBankSources([]))
    return () => {
      active = false
    }
  }, [accessToken, sourceTab, examIdForBank, bankPublishedOnly])
  useEffect(() => {
    tokenRef.current = accessToken
  }, [accessToken])
  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const [nextCatalog, nextSets, exam, storedGroups, source, info] = await Promise.all([
          getExamCatalog(tokenRef.current),
          getAllExamSets(tokenRef.current),
          examId ? getAdminExam(tokenRef.current, examId) : null,
          examId ? getAdminExamGroups(tokenRef.current, examId) : [],
          examId ? getImportSource(tokenRef.current, examId) : null,
          // Chỉ để cảnh báo: lỗi đọc số lượt làm không chặn việc mở đề
          examId ? getExamEditInfo(tokenRef.current, examId).catch(() => null) : null,
        ])
        if (!active) return
        setCatalog(nextCatalog)
        setSets(nextSets)
        if (exam) {
          setSavedExam(exam)
          setMeta(exam)
          setGroups(storedGroups.map((g) => fromServerGroup(g)))
          setSourceSheets(source)
          setEditInfo(info)
        } else setMeta((m) => ({ ...m, examSetId: nextSets[0]?.examSetId || '' }))
        setNotice(null)
      } catch (err) {
        if (active) setNotice(errorNotice(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [examId, retry])
  useEffect(() => {
    for (const g of groups) {
      for (const url of [
        g.audioPreviewUrl,
        ...(g.imagePreviewUrls || []),
        ...(g.audioSegments || []).map((s) => s.previewUrl),
      ]) {
        if (url?.startsWith('blob:')) resources.current.add(url)
      }
    }
  }, [groups])
  useEffect(() => {
    const urls = resources.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
    }
  }, [])
  useEffect(() => {
    const warn = (e) => {
      if (dirty || busy) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, busy])

  function markDirty(value = true) {
    setDirty(value)
    onDirtyChange?.(value)
  }
  function updateMeta(field, value) {
    setMeta((m) => ({ ...m, [field]: value }))
    markDirty()
  }
  const counts = contentCounts(groups)
  // Lỗi chặn: dòng Excel không đọc được, đề chưa đủ 200 câu/sai cấu trúc, dữ liệu nhóm sai.
  // Còn lỗi thì không lưu, không xem trước, không kiểm tra xuất bản.
  const inputIssues = [
    ...sourceErrors,
    ...structureIssues(groups),
    ...contentIssues(groups, catalog),
  ]
  const blocked = inputIssues.length > 0
  const warnings = [...sourceWarnings, ...publishWarnings(groups)]
  // Lỗi hiện ngay tại chỗ: khung đỏ trong từng nhóm, ô đỏ ở Cấu trúc đề, dòng Excel ở bước 1
  const issuesByGroup = new Map()
  for (const issue of inputIssues) {
    if (issue.groupTempId) {
      issuesByGroup.set(issue.groupTempId, [...(issuesByGroup.get(issue.groupTempId) || []), issue])
    }
  }
  const issueCountByGroup = new Map([...issuesByGroup].map(([id, list]) => [id, list.length]))
  const overview = structureOverview(groups, issueCountByGroup)
  // Mỗi chỗ cần sửa một lần: dòng Excel, từng nhóm có lỗi, từng Part còn thiếu câu
  const issueTargets = [
    ...(sourceErrors.length ? [{ source: true }] : []),
    ...[
      ...new Map(
        inputIssues
          .filter((i) => i.groupTempId || i.gap)
          .map((i) => [i.groupTempId || `gap-${i.partNo}`, i]),
      ).values(),
    ].sort((a, b) => a.partNo - b.partNo || (a.questionNo || 0) - (b.questionNo || 0)),
  ]
  const blockedReason = `Chưa thể lưu: còn ${inputIssues.length} lỗi. Bấm “Đến lỗi tiếp theo” ở thanh dưới, hoặc ô đỏ trong mục Cấu trúc đề.`
  const published = savedExam?.status === 'PUBLISHED'
  const filtered = groups.filter((g) => g.partNo === activePart)
  const linkedFiles = new Set(
    groups
      .flatMap((g) => [
        g.audioFile,
        ...(g.imageFiles || []),
        ...(g.audioSegments || []).map((s) => s.audioFile),
      ])
      .filter(Boolean),
  )
  const unusedFiles = savedExam
    ? []
    : (folder?.mediaFiles || []).filter((m) => !linkedFiles.has(m.file))
  const lastPage = Math.max(1, Math.ceil(filtered.length / 5)),
    currentPage = Math.min(page, lastPage)

  async function selectFiles(files) {
    if (!files?.length || busyRef.current) return
    if (dirty && !window.confirm('Thay nội dung đang biên soạn bằng file Excel vừa chọn?')) return
    busyRef.current = true
    setBusy(true)
    setNotice(null)
    let nextFolder
    try {
      nextFolder = parseFolderFiles(files)
      if (nextFolder.excelFiles.length > 1) {
        throw new Error(
          'Thư mục có nhiều file Excel. Hãy giữ một file chính hoặc dùng “Chọn Excel và media”.',
        )
      }
      const nextWorkbook = await parseExcelQuestions(nextFolder.excelFile)
      const nextGroups = convertRowsToGroups(
        nextWorkbook.rows,
        nextFolder.mediaIndex,
        nextWorkbook.segments,
        nextWorkbook.vocabRows,
        catalog,
      )
      if (nextGroups.length === 0) {
        throw new Error(
          `Sheet Questions có ${nextWorkbook.rows.length} dòng nhưng không dòng nào có question_no (1–200) và part (1–7) hợp lệ. Kiểm tra lại hai cột này.`,
        )
      }
      setFolder(nextFolder)
      const rowCheck = rowIssues(nextWorkbook.rows, nextFolder.mediaIndex)
      setSourceErrors([...rowCheck.issues, ...sourceIssues(nextWorkbook, nextGroups)])
      setSourceWarnings(rowCheck.warnings)
      setSourceSheets(nextWorkbook.sourceSheets)
      setGroups(nextGroups)
      setActivePart(1)
      setPage(1)
      contentDirty.current = true
      markDirty()
      setMeta((m) => ({
        ...m,
        title: m.title || nextFolder.excelFile.name.replace(/\.[^.]+$/, ''),
      }))
      const found =
        rowCheck.issues.length +
        sourceIssues(nextWorkbook, nextGroups).length +
        structureIssues(nextGroups).length +
        contentIssues(nextGroups, catalog).length
      const read = nextGroups.reduce((n, g) => n + g.questions.length, 0)
      setNotice({
        kind: found ? 'error' : 'info',
        text:
          `Đã đọc ${read}/200 câu (${nextGroups.length} nhóm) từ ${nextWorkbook.rows.length} dòng của sheet Questions. ` +
          (found
            ? `Phát hiện ${found} lỗi cần sửa trước khi lưu: nhóm có lỗi được tô đỏ ở mục Cấu trúc đề và ghi rõ trong từng nhóm câu.`
            : 'Dữ liệu hợp lệ, đang ở bước xem trước, chưa lưu lên hệ thống.'),
      })
    } catch (err) {
      releaseFolderFiles(nextFolder)
      setNotice(errorNotice(err))
    } finally {
      busyRef.current = false
      setBusy(false)
      if (folderRef.current) folderRef.current.value = ''
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function updateGroup(group) {
    setGroups((all) =>
      all.map((g) =>
        g.tempId === group.tempId
          ? { ...group, groupOrder: Math.min(...group.questions.map((q) => q.questionNo)) }
          : g,
      ),
    )
    contentDirty.current = true
    markDirty()
  }
  // Đến đúng trang và cuộn tới thẻ nhóm trong mục Câu hỏi và nội dung
  function jumpToGroup(group, list = groups) {
    setActivePart(group.partNo)
    const index = list
      .filter((g) => g.partNo === group.partNo)
      .findIndex((g) => g.tempId === group.tempId)
    setPage(index < 0 ? 1 : Math.floor(index / 5) + 1)
    // Cùng cách đặt id với ExamQuestionEditor
    const no = group.questions?.[0]?.questionNo || group.groupOrder
    setTimeout(
      () =>
        document
          .getElementById(`group-p${group.partNo}-q${no}`)
          ?.scrollIntoView({ block: 'start' }),
      0,
    )
  }

  // Nhóm trống đúng cỡ của Part tại đầu ô trống [first, last]
  function addEmptyGroup(partNo, [first, last]) {
    const [min, max] = PART_GROUP_SIZES[partNo - 1]
    const room = last - first + 1
    let size = Math.min(max, room)
    if (room - size > 0 && room - size < min) size = Math.max(min, room - min)
    size = Math.min(size, room)
    const group = {
      tempId: crypto.randomUUID(),
      partNo,
      groupOrder: first,
      categoryId: null,
      groupLevelNo: null,
      specialTagIds: [],
      audioSegments: [],
      questions: Array.from({ length: size }, (_, i) => ({
        questionNo: first + i,
        levelNo: null,
        questionText: '',
        explanation: '',
        optionExplanations: '',
        vocabularies: [],
        options: [...(partNo === 2 ? 'ABC' : 'ABCD')].map((optionLabel) => ({
          optionLabel,
          optionText: '',
          isCorrect: false,
        })),
      })),
    }
    const next = sortGroups([...groups, group])
    setGroups(next)
    contentDirty.current = true
    markDirty()
    jumpToGroup(group, next)
  }

  function addGroup() {
    const gap = partGaps(groups, activePart)[0]
    if (!gap) {
      setNotice({
        kind: 'error',
        text: `Part ${activePart} đã đủ ${PART_COUNTS[activePart - 1]} câu. Hãy sửa nhóm đang có hoặc xóa nhóm trước khi thêm.`,
      })
      return
    }
    addEmptyGroup(activePart, gap)
  }

  // Nhóm đã dùng trong đề: theo ID nhóm nguồn và theo nội dung (nhận ra cả nhóm đã lưu từ trước)
  const usedSourceIds = new Set(groups.map((g) => g.bankSource?.groupId).filter(Boolean))
  const usedContentKeys = new Set(groups.map(groupContentKey).filter(Boolean))
  const isUsed = (item) =>
    usedSourceIds.has(item.groupId) ||
    (!!contentKey(item.preview) && usedContentKeys.has(contentKey(item.preview)))

  // Đọc nội dung đầy đủ của các nhóm đã chọn, đánh lại số câu rồi thêm vào đề.
  // replaced: nhóm đang có bị thay (nút “Đổi câu khác”), bỏ khỏi đề cùng lúc thêm nhóm mới.
  async function insertFromBank(picks, replaced = null) {
    const contents = await getQuestionBankGroups(
      tokenRef.current,
      picks.map((p) => p.candidate.groupId),
    )
    const byId = new Map(contents.map((g) => [g.groupId, g]))
    const added = picks
      .filter((p) => byId.has(p.candidate.groupId))
      .map((p) => bankGroupToLocal(byId.get(p.candidate.groupId), p.startNo, p.candidate))
      .map((g) =>
        replaced?.groupId ? { ...g, bankSource: { ...g.bankSource, replacesSaved: true } } : g,
      )
    if (added.length) {
      setGroups((all) =>
        sortGroups([...all.filter((g) => g.tempId !== replaced?.tempId), ...added]),
      )
      contentDirty.current = true
      markDirty()
    }
    return added
  }

  // Mở ngân hàng để thay một nhóm đang có bằng nhóm khác cùng vị trí
  function swapGroup(group) {
    const numbers = group.questions.map((q) => Number(q.questionNo)).filter(Number.isInteger)
    const [partFirst, partLast] = partRange(group.partNo)
    const first = Math.max(partFirst, Math.min(...numbers, group.groupOrder || partLast))
    const last = Math.min(partLast, first + Math.max(1, group.questions.length) - 1)
    setBankTarget({ partNo: group.partNo, gap: [first, last], replace: group })
  }

  async function pickFromBank(item, startNo) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      const replaced = bankTarget.replace || null
      const [added] = await insertFromBank([{ candidate: item, startNo }], replaced)
      if (!added) throw new Error('Nhóm nguồn vừa bị xóa khỏi ngân hàng. Hãy chọn nhóm khác.')
      const end = startNo + added.questions.length - 1
      const [, gapEnd] = bankTarget.gap
      const source = `${item.examCode} câu gốc ${item.questionNos[0]}–${item.questionNos.at(-1)}`
      setNotice({
        kind: 'success',
        text: replaced
          ? `Đã đổi câu ${startNo}–${gapEnd} (Part ${item.partNo}) sang ${source}${end < gapEnd ? `; còn trống câu ${end + 1}–${gapEnd}` : ''}. Nhóm cũ bị bỏ khỏi đề khi bấm Lưu.`
          : `Đã lấy ${source} vào câu ${startNo}–${end} (Part ${item.partNo}). Chưa lưu lên hệ thống.`,
      })
      // Còn chỗ trống phía sau thì giữ hộp thoại để chọn tiếp
      setBankTarget(end < gapEnd ? { partNo: item.partNo, gap: [end + 1, gapEnd] } : null)
    } catch (err) {
      setNotice(errorNotice(err))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  // Tên nguồn đang giới hạn, để ghi trong thông báo
  const scopeExam = bankSources?.find((x) => String(x.examId) === String(bankScope.examId))
  const scopeSet = bankSources?.find((x) => String(x.examSetId) === String(bankScope.examSetId))
  const scopeLabel = scopeExam
    ? `đề ${scopeExam.examCode}`
    : scopeSet
      ? `bộ đề ${scopeSet.examSetName}`
      : ''

  async function autoFill(partNo) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setNotice(null)
    try {
      const picks = [],
        unfilled = []
      for (const p of partNo ? [partNo] : [1, 2, 3, 4, 5, 6, 7]) {
        const gaps = partGaps(groups, p)
        if (!gaps.length) continue
        setProgress(`Đang tìm nhóm Part ${p} trong ngân hàng câu hỏi…`)
        const candidates = (
          await getAllQuestionBank(tokenRef.current, {
            partNo: p,
            excludeExamId: savedExam?.examId,
            publishedOnly: bankPublishedOnly,
            examSetId: bankScope.examSetId,
            examId: bankScope.examId,
          })
        ).filter((c) => !isUsed(c))
        const plan = planAutoFill(p, gaps, candidates)
        picks.push(...plan.picks)
        unfilled.push(
          ...plan.unfilled.map(([a, b]) => `Part ${p}: câu ${a === b ? a : `${a}–${b}`}`),
        )
      }
      if (!picks.length) {
        setNotice({
          kind: 'error',
          text: `Ngân hàng không còn nhóm phù hợp để lấp chỗ trống${scopeLabel ? ` (đang chỉ lấy từ ${scopeLabel})` : ''}${bankPublishedOnly ? ' (chỉ đề đã xuất bản)' : ''}. Còn trống: ${unfilled.join('; ') || 'không có'}.`,
        })
        return
      }
      setProgress(`Đang chép nội dung ${picks.length} nhóm…`)
      const added = await insertFromBank(picks)
      const samePosition = picks.filter((p) => p.candidate.questionNos?.[0] === p.startNo).length
      const questions = added.reduce((n, g) => n + g.questions.length, 0)
      setNotice({
        kind: unfilled.length ? 'error' : 'success',
        text:
          `Đã lấy ${added.length} nhóm (${questions} câu) từ ${scopeLabel || 'ngân hàng'}, ${samePosition} nhóm đúng vị trí gốc. ` +
          (unfilled.length
            ? `Ngân hàng không đủ nhóm cho: ${unfilled.join('; ')}. Hãy bổ sung bằng Excel hoặc nhóm trống.`
            : 'Kiểm tra lại rồi bấm Lưu; media của các nhóm được chép sang đề mới khi lưu.'),
      })
    } catch (err) {
      setNotice(errorNotice(err))
    } finally {
      busyRef.current = false
      setBusy(false)
      setProgress('')
    }
  }

  async function createSet() {
    if (!newSet.trim() || busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      const created = await createAdminExamSet(tokenRef.current, {
        name: newSet.trim(),
        description: null,
      })
      setSets((all) => [...all, created])
      updateMeta('examSetId', created.examSetId)
      setNewSet('')
    } catch (err) {
      setNotice(errorNotice(err))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function save() {
    if (busyRef.current) return
    const missing = [
      !meta.examSetId && 'chọn bộ đề',
      !meta.title.trim() && 'nhập tên đề',
      blocked && `sửa ${inputIssues.length} lỗi (bấm “Đến lỗi tiếp theo” để xem từng chỗ)`,
    ].filter(Boolean)
    if (missing.length) {
      setNotice({
        kind: 'error',
        text: `Chưa lưu được. Cần ${missing.join(', ')}. Chưa gửi nội dung lên hệ thống.`,
      })
      return
    }
    if (meta.examCode && !/^[A-Za-z0-9][A-Za-z0-9_-]{0,29}$/.test(meta.examCode)) {
      setNotice({
        kind: 'error',
        text: 'Mã đề tối đa 30 ký tự, chỉ gồm chữ, số, gạch dưới hoặc gạch ngang; bắt đầu bằng chữ/số.',
      })
      return
    }
    busyRef.current = true
    setBusy(true)
    setNotice(null)
    const token = tokenRef.current
    try {
      // Đề có người đang làm dở: chỉ cảnh báo, người soạn quyết định có lưu hay không
      if (savedExam) {
        setProgress('Đang kiểm tra lượt làm bài của đề…')
        const info = await getExamEditInfo(token, savedExam.examId).catch(() => null)
        if (info) setEditInfo(info)
        if (
          info?.inProgressAttempts &&
          !window.confirm(
            `Có ${info.inProgressAttempts} lượt làm bài đang dở trên đề này. Lưu bây giờ thì người đang làm sẽ gặp nội dung mới; câu bị thay hoặc bỏ khỏi đề có thể làm lệch bài của họ. Vẫn lưu?`,
          )
        ) {
          setNotice({ kind: 'info', text: 'Chưa lưu. Nội dung đang sửa vẫn giữ trên trang.' })
          return
        }
      }
      setProgress('Đang lưu nội dung trong một giao dịch…')
      const exam = await saveExamContent(token, savedExam?.examId, {
        examSetId: Number(meta.examSetId),
        examCode: meta.examCode.trim() || null,
        title: meta.title.trim(),
        description: meta.description?.trim() || null,
        accessLevel: meta.accessLevel || null,
        groups: groups.map(groupPayload),
        sourceSheets,
      })
      setSavedExam(exam)
      setMeta(exam)

      // Nội dung đã lưu; media luôn được thử tải lên, kể cả khi số liệu đọc lại lệch.
      // Nhóm ngân hàng không cần chép media thì bỏ dấu nguồn ngay.
      let stored = mergeLocalMedia(await getAdminExamGroups(token, exam.examId), groups).map((g) =>
        g.bankSource && !needsBankCopy(g) ? { ...g, bankSource: null } : g,
      )
      const expected = contentCounts(groups),
        actual = contentCounts(stored)
      const countMismatch = ['groups', 'questions', 'vocab', 'segments'].some(
        (key) => expected[key] !== actual[key],
      )
      const storedKeys = new Set(stored.map(questionKey))
      const unmatched = groups.filter((l) => hasPendingMedia(l) && !storedKeys.has(questionKey(l)))

      const jobs = buildMediaJobs(token, exam, stored)
      const failures = [],
        linkedMediaErrors = []
      let linkedCopies = 0
      for (const [index, job] of jobs.entries()) {
        setProgress(`Đang tải media ${index + 1}/${jobs.length}: ${job.label}`)
        try {
          const result = await job.run()
          job.done()
          // Tệp tải lên nhóm có liên kết được máy chủ chép sang các nhóm cùng nội dung ở đề khác
          linkedCopies += result?.linkedCopies || 0
          for (const message of result?.linkedErrors || []) {
            linkedMediaErrors.push({ message: `${job.label}: ${message}` })
          }
        } catch (err) {
          failures.push({
            message: `${job.label}: ${err.message}${err.code ? ` (${err.code})` : ''}`,
          })
          if (
            err?.status === 401 ||
            err?.code === 'UNAUTHORIZED' ||
            err?.code === 'INVALID_REFRESH_TOKEN'
          ) {
            break
          }
        }
      }

      // Đọc lại để hiển thị đúng trạng thái media trên máy chủ
      stored = mergeLocalMedia(await getAdminExamGroups(token, exam.examId), stored)
      const listening = stored.filter((g) => g.partNo <= 4)
      const missingAudio = listening.filter((g) => !g.media?.some((m) => m.mediaType === 'AUDIO'))
      const missingImage = stored.filter(
        (g) => g.partNo === 1 && !g.media?.some((m) => m.mediaType === 'IMAGE'),
      )
      const live = exam.status === 'PUBLISHED'
      const linkedDetails = linkedUpdateDetails(exam.linkedUpdates)
      const problems = [
        ...(countMismatch
          ? [
              {
                message:
                  'Số liệu đọc lại từ máy chủ lệch bản xem trước. Nội dung đã lưu; hãy kiểm tra lại nhóm câu.',
              },
            ]
          : []),
        ...failures,
        ...linkedMediaErrors,
        ...unmatched.map((l) => ({
          message: `Nhóm câu ${l.groupOrder}: file đã chọn không khớp nhóm đã lưu, hãy chọn lại.`,
        })),
        ...missingAudio.map((g) => ({
          message: `Part ${g.partNo} · câu ${g.groupOrder}: chưa có audio chính trên máy chủ (${live ? 'đề đang xuất bản, học viên đang thấy nhóm này thiếu audio; tải bổ sung ngay' : 'bắt buộc để xuất bản'}).`,
        })),
        ...missingImage.map((g) => ({
          message: `Part 1 · câu ${g.groupOrder}: chưa có hình trên máy chủ${live ? ' (đề đang xuất bản; tải bổ sung ngay)' : ''}.`,
        })),
      ]
      const needRetry = failures.length > 0 || unmatched.length > 0
      contentDirty.current = needRetry
      markDirty(needRetry)
      setGroups(stored)
      getExamEditInfo(token, exam.examId)
        .then(setEditInfo)
        .catch(() => {})
      setNotice({
        kind: problems.length ? 'error' : 'success',
        text:
          `Đề #${exam.examId}: đã lưu nội dung, ${listening.length - missingAudio.length}/${listening.length} nhóm Listening có audio chính trên máy chủ.` +
          (linkedDetails.length
            ? ` Nội dung dùng chung đã cập nhật theo ở ${linkedDetails.length} đề khác.`
            : '') +
          (linkedCopies ? ` Đã chép ${linkedCopies} tệp media sang nhóm liên kết.` : '') +
          (failures.length ? ` ${failures.length} tệp chưa tải được; bấm Lưu để thử lại.` : '') +
          (problems.length ? ' Xem danh sách bên dưới.' : ' Đã đủ media.'),
        details: [...problems, ...linkedDetails],
      })
    } catch (err) {
      setNotice(errorNotice(err))
      markDirty()
    } finally {
      busyRef.current = false
      setBusy(false)
      setProgress('')
    }
  }

  async function saveMetadata() {
    if (busyRef.current || !savedExam || !meta.title.trim()) return
    if (blocked) {
      setNotice({ kind: 'error', text: blockedReason })
      return
    }
    busyRef.current = true
    setBusy(true)
    try {
      const exam = await updateAdminExam(tokenRef.current, savedExam.examId, meta)
      setSavedExam(exam)
      setMeta(exam)
      markDirty(contentDirty.current)
      setNotice({ kind: 'success', text: 'Đã lưu thông tin đề thi.' })
    } catch (err) {
      setNotice(errorNotice(err))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function checkPublish() {
    if (blocked) {
      setNotice({ kind: 'error', text: blockedReason })
      return
    }
    if (!savedExam || dirty) {
      setNotice({ kind: 'error', text: 'Lưu toàn bộ thay đổi trước khi kiểm tra xuất bản.' })
      return
    }
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      setModal(await checkPublishExam(tokenRef.current, savedExam.examId))
    } catch (err) {
      setNotice(errorNotice(err))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  async function confirmPublish() {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    try {
      await publishExam(tokenRef.current, savedExam.examId)
      setSavedExam((e) => ({ ...e, status: 'PUBLISHED' }))
      setModal(null)
      setNotice({ kind: 'success', text: 'Backend đã xác nhận xuất bản đề thi.' })
    } catch (err) {
      setNotice(errorNotice(err))
      if (err.raw?.issues) setModal({ isValid: false, issues: err.raw.issues })
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  // Lần lượt đến từng chỗ còn lỗi (dòng Excel, nhóm câu, Part thiếu câu), hết thì quay lại chỗ đầu
  function jumpToNextIssue() {
    if (!issueTargets.length) return
    const target = issueTargets[nextIssueRef.current % issueTargets.length]
    nextIssueRef.current += 1
    if (target.source) {
      document.getElementById('source-errors')?.scrollIntoView({ block: 'center' })
      return
    }
    jump(target)
  }
  function jump(issue) {
    // Part còn thiếu câu: cuộn tới hàng của Part trong mục Cấu trúc đề
    if (issue.gap) {
      document.getElementById(`structure-part-${issue.partNo}`)?.scrollIntoView({ block: 'center' })
      return
    }
    const group =
      (issue.groupTempId && groups.find((g) => g.tempId === issue.groupTempId)) ||
      groups.find(
        (g) =>
          (issue.groupId && g.groupId === issue.groupId) ||
          g.questions.some(
            (q) =>
              (issue.questionId && q.questionId === issue.questionId) ||
              q.questionNo === issue.questionNo,
          ),
      )
    if (group) {
      jumpToGroup(group)
      return
    }
    const part = issue.partNo
    if (!part) return
    setActivePart(part)
    const index = groups
      .filter((g) => g.partNo === part)
      .findIndex((g) => g.tempId === group?.tempId)
    setPage(index < 0 ? 1 : Math.floor(index / 5) + 1)
    setTimeout(
      () =>
        document
          .getElementById(`group-p${part}-q${group?.groupOrder || issue.questionNo}`)
          ?.scrollIntoView({ block: 'start' }),
      0,
    )
  }

  if (loading) return <p role="status">Đang tải danh mục và nội dung đề…</p>
  if (!catalog.parts) {
    return (
      <>
        <ApiNotice notice={notice} />
        <button className="btn btn-outline" onClick={() => setRetry((n) => n + 1)}>
          Thử tải lại
        </button>
      </>
    )
  }
  // Trang xem trước dùng dữ liệu đã lưu, nên chỉ mở khi không còn thay đổi chưa lưu
  if (previewing && savedExam) {
    return (
      <ExamPreviewView
        accessToken={accessToken}
        examId={savedExam.examId}
        onBack={() => setPreviewing(false)}
      />
    )
  }
  return (
    <div className="exam-upload-page">
      <div className="admin-section-heading">
        <div>
          <p className="eyebrow">
            {savedExam ? `ĐỀ #${savedExam.examId} · ${savedExam.status}` : 'TẠO ĐỀ MỚI'}
          </p>
          <h2>Biên soạn đề thi</h2>
          <p className="muted">
            Nạp từ Excel hoặc lấy từ ngân hàng câu hỏi, đủ 200 câu đúng cấu trúc mới lưu được.
          </p>
        </div>
        <div className="admin-actions">
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy || !savedExam || dirty || blocked}
            title={
              blocked
                ? blockedReason
                : !savedExam || dirty
                  ? 'Lưu nội dung trước khi xem trước'
                  : 'Xem đề như bài thi thật'
            }
            onClick={() => setPreviewing(true)}
          >
            Xem trước đề
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy}
            onClick={onNavigateToExams}
          >
            Danh sách đề
          </button>
        </div>
      </div>
      <ApiNotice notice={notice} />
      {!!savedExam?.importWarnings?.length && (
        <ApiNotice
          notice={{
            kind: 'info',
            text: `Đã giữ nghĩa gốc đang lưu cho ${savedExam.importWarnings.length} dòng từ vựng. Nghĩa theo ngữ cảnh được lưu riêng.`,
            details: savedExam.importWarnings,
          }}
        />
      )}
      {(published || editInfo?.hasHistory || editInfo?.linkedGroupCount > 0) && (
        <ApiNotice notice={{ kind: 'info', text: editNoticeText(published, editInfo) }} />
      )}
      <fieldset disabled={busy} className="editor-fieldset">
        <section className="admin-card">
          <div className="admin-card-header">
            <h3>1. Chọn dữ liệu</h3>
            {sourceTab === 'excel' && (
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={() => downloadExcelTemplate().catch((e) => setNotice(errorNotice(e)))}
              >
                Tải mẫu Excel
              </button>
            )}
          </div>
          <div className="source-tabs" role="tablist" aria-label="Nguồn dữ liệu đề">
            {[
              ['excel', 'Tải từ Excel / thư mục'],
              ['bank', 'Lấy từ ngân hàng câu hỏi'],
            ].map(([id, label]) => (
              <button
                type="button"
                role="tab"
                key={id}
                id={`source-tab-${id}`}
                aria-selected={sourceTab === id}
                aria-controls={`source-panel-${id}`}
                className="source-tab"
                onClick={() => setSourceTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
          {sourceTab === 'bank' && (
            <div
              className="bank-source-panel"
              role="tabpanel"
              id="source-panel-bank"
              aria-labelledby="source-tab-bank"
            >
              <p>
                Lấy nhóm câu có sẵn trong các đề đã nhập. Part 3, 4, 6, 7 luôn lấy nguyên cụm (bài
                nghe/đọc kèm mọi câu hỏi), số câu được đánh lại theo vị trí mới; audio, ảnh và audio
                cắt của nhóm nguồn được chép sang đề này khi bấm Lưu.
              </p>
              <ol className="bank-steps">
                <li>
                  Chọn bộ đề hoặc đề nếu chỉ muốn lấy từ nguồn đó, rồi bấm “Tự động lấy đủ” để lấp
                  mọi chỗ trống (ưu tiên nhóm đúng vị trí gốc).
                </li>
                <li>
                  Hoặc ở mục 3. Cấu trúc đề, bấm “Ngân hàng” trên từng ô trống để tự chọn cụm.
                </li>
                <li>Sửa nội dung nếu cần, chọn bộ đề, đặt tên đề rồi bấm Lưu.</li>
              </ol>
              <div className="bank-scope">
                <BankSourceFilter
                  sources={bankSources}
                  value={bankScope}
                  unit="question"
                  disabled={busy}
                  onChange={setBankScopeInput}
                />
              </div>
              <div className="admin-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!overview.some((p) => p.count < p.standard)}
                  onClick={() => autoFill(null)}
                >
                  Tự động lấy đủ 200 câu
                </button>
                <label className="bank-check">
                  <input
                    type="checkbox"
                    checked={bankPublishedOnly}
                    onChange={(e) => setBankPublishedOnly(e.target.checked)}
                  />
                  Chỉ lấy từ đề đã xuất bản (nội dung đã được kiểm tra đầy đủ)
                </label>
              </div>
            </div>
          )}
          <div
            hidden={sourceTab !== 'excel'}
            role="tabpanel"
            id="source-panel-excel"
            aria-labelledby="source-tab-excel"
          >
            <div
              className="folder-dropzone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={async (e) => {
                e.preventDefault()
                if (!busy) {
                  try {
                    await selectFiles(await readDroppedFiles(e.dataTransfer))
                  } catch (err) {
                    setNotice(errorNotice(err))
                  }
                }
              }}
            >
              <h3>Thả thư mục chứa Excel, audio và ảnh vào đây</h3>
              <p>
                Đọc Questions, Vocab, Audio_Segments và giữ đủ các sheet nguồn. Có thể chọn riêng
                Excel để kiểm tra nội dung trước.
              </p>
              <div className="admin-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => folderRef.current.click()}
                >
                  Chọn thư mục bộ đề
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => fileRef.current.click()}
                >
                  Chọn Excel và media
                </button>
              </div>
              <input
                ref={folderRef}
                type="file"
                webkitdirectory="true"
                multiple
                hidden
                aria-label="Thư mục bộ đề"
                onChange={(e) => selectFiles(e.target.files)}
              />
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv,.mp3,.wav,.png,.jpg,.jpeg"
                multiple
                hidden
                aria-label="Excel và media"
                onChange={(e) => selectFiles(e.target.files)}
              />
            </div>
            {folder && (
              <p className="muted">
                {folder.excelFile.name} · {folder.totalFiles} tệp đã chọn
              </p>
            )}
          </div>
          {sourceErrors.length > 0 && (
            <div className="source-errors" id="source-errors">
              <strong>Lỗi trong file Excel ({sourceErrors.length} dòng)</strong>
              <ul>
                {sourceErrors.slice(0, 50).map((issue, i) => (
                  <li key={i}>
                    {issue.sheet && issue.row ? `Sheet ${issue.sheet}, dòng ${issue.row}: ` : ''}
                    {issue.message}
                    {issue.hint ? ` Cách sửa: ${issue.hint}` : ''}
                  </li>
                ))}
                {sourceErrors.length > 50 && <li>… và {sourceErrors.length - 50} dòng khác.</li>}
              </ul>
              <p className="muted">
                Các dòng này không nhập được đầy đủ. Sửa file rồi chọn lại, hoặc bấm “Bỏ qua các
                dòng này” rồi sửa, bổ sung ngay trên trang. Mục Cấu trúc đề và từng nhóm câu vẫn báo
                nếu đề còn thiếu hoặc sai.
              </p>
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={() => setSourceErrors([])}
              >
                Bỏ qua các dòng này
              </button>
            </div>
          )}
          <div className="intake-summary-bar">
            {[
              ['Câu hỏi', counts.questions],
              ['Nhóm', counts.groups],
              ['Vocab', counts.vocab],
              ['Audio cắt', `${counts.clips}/${counts.segments} tệp`],
              ['Audio chính', `${counts.audio}/${groups.filter((g) => g.partNo <= 4).length}`],
              ['Ảnh', counts.images],
            ].map(([label, value]) => (
              <div className="intake-stat-item" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          {counts.clips < counts.segments && (
            <p className="field-error">
              Còn {counts.segments - counts.clips} phân đoạn chưa có tệp. Mở Audio cắt của nhóm để
              chọn tệp còn thiếu.
            </p>
          )}
          {!!unusedFiles.length && (
            <details>
              <summary>{unusedFiles.length} tệp chưa gắn vào nhóm, sẽ chưa được tải lên</summary>
              <ul>
                {unusedFiles.map((m) => (
                  <li key={m.path}>{m.path}</li>
                ))}
              </ul>
            </details>
          )}
        </section>
      </fieldset>
      <fieldset disabled={busy} className="editor-fieldset">
        <section className="admin-card">
          <h3>2. Thông tin đề</h3>
          <div className="admin-form-grid">
            <label>
              Bộ đề *
              <select
                value={meta.examSetId}
                onChange={(e) => updateMeta('examSetId', e.target.value)}
              >
                <option value="">Chọn bộ đề</option>
                {sets.map((s) => (
                  <option value={s.examSetId} key={s.examSetId}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mã đề
              <input
                value={meta.examCode}
                maxLength={30}
                pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
                placeholder="Để trống để tự tạo mã"
                onChange={(e) => updateMeta('examCode', e.target.value)}
              />
            </label>
            <label>
              Tên đề *
              <input
                value={meta.title}
                maxLength={200}
                onChange={(e) => updateMeta('title', e.target.value)}
              />
            </label>
            <label>
              Quyền truy cập đề
              <select
                value={meta.accessLevel || ''}
                onChange={(e) => updateMeta('accessLevel', e.target.value)}
              >
                <option value="">
                  Theo bộ đề{currentSet ? ` (${ACCESS_LABEL[currentSet.examAccess] || ''})` : ''}
                </option>
                <option value="FREE">Miễn phí — mọi tài khoản đã đăng nhập</option>
                <option value="VIP">VIP — trả phí để mở khóa</option>
              </select>
            </label>
            <label>
              Mô tả
              <textarea
                value={meta.description || ''}
                maxLength={1000}
                onChange={(e) => updateMeta('description', e.target.value)}
              />
            </label>
          </div>
          {currentSet && <SetAccessBadges set={currentSet} />}
          <div className="admin-actions">
            <label>
              Tạo bộ đề mới
              <input value={newSet} maxLength={200} onChange={(e) => setNewSet(e.target.value)} />
            </label>
            <button
              type="button"
              className="btn btn-outline"
              disabled={!newSet.trim()}
              onClick={createSet}
            >
              Tạo bộ đề
            </button>
            {savedExam && (
              <button
                type="button"
                className="btn btn-outline"
                disabled={blocked}
                title={blocked ? blockedReason : undefined}
                onClick={saveMetadata}
              >
                Lưu thông tin đề
              </button>
            )}
          </div>
        </section>
      </fieldset>
      <ExamStructurePanel
        overview={overview}
        busy={busy}
        warnings={warnings}
        onJump={jumpToGroup}
        onJumpIssue={jump}
        onPickFromBank={(partNo, gap) => setBankTarget({ partNo, gap })}
        onAddEmpty={addEmptyGroup}
        onAutoFill={autoFill}
      />
      <section className="admin-card">
        <h3>4. Câu hỏi và nội dung</h3>
        <div className="parts-nav-tabs" aria-label="Chọn Part">
          {PART_COUNTS.map((standard, i) => (
            <button
              type="button"
              className="part-tab-btn"
              data-active={activePart === i + 1}
              aria-pressed={activePart === i + 1}
              key={i}
              onClick={() => {
                setActivePart(i + 1)
                setPage(1)
              }}
            >
              Part {i + 1}
              <span className="part-tab-count" data-complete={overview[i].complete}>
                {overview[i].count}/{standard}
              </span>
            </button>
          ))}
        </div>
        <fieldset className="editor-fieldset" disabled={busy}>
          {filtered.slice((currentPage - 1) * 5, currentPage * 5).map((group) => (
            <ExamQuestionEditor
              key={group.tempId}
              group={group}
              catalog={catalog}
              accessToken={accessToken}
              isReadOnly={busy}
              issues={issuesByGroup.get(group.tempId)}
              onSwap={swapGroup}
              onUpdateGroup={updateGroup}
              onDeleteGroup={(g) => {
                if (window.confirm('Xóa nhóm và các câu trong nhóm khỏi đề?')) {
                  setGroups((all) => all.filter((x) => x.tempId !== g.tempId))
                  contentDirty.current = true
                  markDirty()
                }
              }}
              maxQuestions={PART_GROUP_LIMITS[activePart - 1]}
            />
          ))}
          {!filtered.length && <p className="admin-empty">Chưa có nhóm câu hỏi trong Part này.</p>}
          <button type="button" className="btn btn-outline" onClick={addGroup}>
            Thêm nhóm vào Part {activePart}
          </button>
        </fieldset>
        <div className="pagination">
          <button
            type="button"
            className="btn btn-sm btn-outline"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Trước
          </button>
          <span>
            Trang {currentPage}/{lastPage} · {filtered.length} nhóm
          </span>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            disabled={currentPage === lastPage}
            onClick={() => setPage(currentPage + 1)}
          >
            Sau
          </button>
        </div>
      </section>
      {savedExam && (
        <DirectionsEditor accessToken={accessToken} examId={savedExam.examId} readOnly={busy} />
      )}
      <div className="editor-sticky-bar" data-blocked={blocked}>
        <span role="status">
          {progress ||
            (blocked
              ? `Chưa thể lưu: còn ${inputIssues.length} lỗi ở ${issueTargets.length} chỗ · ${counts.questions}/200 câu.`
              : dirty
                ? 'Có thay đổi chưa lưu'
                : savedExam
                  ? 'Đang xem dữ liệu đã lưu'
                  : 'Chưa lưu lên hệ thống')}
        </span>
        <div className="sticky-buttons">
          {blocked && !progress && (
            <button
              type="button"
              className="btn btn-outline sticky-next-issue"
              onClick={jumpToNextIssue}
            >
              Đến lỗi tiếp theo
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !groups.length || blocked}
            title={blocked ? blockedReason : undefined}
            onClick={save}
          >
            {busy ? 'Đang xử lý…' : 'Lưu nội dung và media'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy || !savedExam || dirty || blocked}
            title={blocked ? blockedReason : undefined}
            onClick={() => setPreviewing(true)}
          >
            Xem trước đề
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy || !savedExam || dirty || published || blocked}
            title={
              blocked
                ? blockedReason
                : published
                  ? 'Đề đang xuất bản; lưu được là đã đủ điều kiện'
                  : undefined
            }
            onClick={checkPublish}
          >
            Kiểm tra xuất bản
          </button>
        </div>
      </div>
      {bankTarget && (
        <QuestionBankDialog
          accessToken={accessToken}
          catalog={catalog}
          target={bankTarget}
          excludeExamId={savedExam?.examId}
          usedSourceIds={usedSourceIds}
          usedContentKeys={usedContentKeys}
          publishedOnly={bankPublishedOnly}
          scope={bankScope}
          busy={busy}
          onPick={pickFromBank}
          onClose={() => setBankTarget(null)}
        />
      )}
      <PublishCheckModal
        isOpen={!!modal}
        isValid={modal?.isValid}
        issues={modal?.issues || []}
        isPublishing={busy}
        onClose={() => {
          if (!busy) setModal(null)
        }}
        onJumpToIssue={(partNo, questionNo, issue) => jump(issue || { partNo, questionNo })}
        onConfirmPublish={confirmPublish}
      />
    </div>
  )
}
