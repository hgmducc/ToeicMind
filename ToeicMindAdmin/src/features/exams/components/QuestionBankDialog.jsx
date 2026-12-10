// Chọn nhóm câu từ ngân hàng để lấp một ô trống của đề. Cụm Part 3, 4, 6, 7 luôn lấy nguyên cụm và
// được đánh lại số câu theo vị trí mới.
import { useEffect, useRef, useState } from 'react'
import { getQuestionBank, getQuestionBankSources } from '../services/examService.js'
import { errorNotice } from '../utils/apiErrors.js'
import { contentKey, effectiveScope, fitsGap, PART_GROUP_SIZES } from '../utils/examStructure.js'
import { ApiNotice } from './ApiNotice.jsx'
import { BankSourceFilter } from './BankSourceFilter.jsx'

const PAGE_SIZE = 10
// "1" cho một câu, "32–34" cho cụm (kể cả khi truyền [1, 1])
const range = (numbers) =>
  numbers.length
    ? numbers[0] === numbers.at(-1)
      ? `${numbers[0]}`
      : `${numbers[0]}–${numbers.at(-1)}`
    : '—'

export function QuestionBankDialog({
  accessToken,
  catalog,
  target,
  excludeExamId,
  usedSourceIds,
  usedContentKeys,
  publishedOnly: initialPublished = true,
  scope = {},
  busy,
  onPick,
  onClose,
}) {
  const ref = useRef(null)
  // replace: nhóm đang có cần đổi (nút “Đổi câu khác”); không có là lấp ô trống
  const { partNo, gap, replace } = target
  const cluster = [3, 4, 6, 7].includes(partNo)
  const gapSize = gap[1] - gap[0] + 1
  const [min, max] = PART_GROUP_SIZES[partNo - 1]
  // Cỡ cụm vừa ô trống (Part 7 phải chừa lại 0 hoặc ≥ 2 câu)
  const fitting = Array.from({ length: max - min + 1 }, (_, i) => min + i).filter((s) =>
    fitsGap(partNo, s, gapSize),
  )
  const [filter, setFilter] = useState({
    categoryId: '',
    levelNo: '',
    // Đổi cụm Part 7: mặc định tìm cụm cùng số câu để giữ nguyên cấu trúc
    questionCount: replace ? String(gapSize) : '',
    search: '',
    publishedOnly: initialPublished,
    // Bộ đề/đề chọn sẵn ở bước 1 (mục Lấy từ ngân hàng câu hỏi)
    examSetId: scope.examSetId || '',
    examId: scope.examId || '',
    page: 1,
  })
  // Ô trống thu hẹp sau mỗi lần lấy: chỉ một cỡ cụm vừa thì lọc luôn theo cỡ đó; cỡ đã chọn không còn
  // vừa thì bỏ lọc
  const questionCount =
    fitting.length === 1
      ? String(fitting[0])
      : fitting.includes(Number(filter.questionCount))
        ? filter.questionCount
        : ''
  const [data, setData] = useState({ items: [], totalCount: 0 })
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [reload, setReload] = useState(0)
  // Bộ đề/đề có nhóm câu của Part này; null = đang tải
  const [sources, setSources] = useState(null)
  const source = effectiveScope(sources, filter)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.open && dialog.close()
  }, [])

  useEffect(() => {
    let active = true
    getQuestionBankSources(accessToken, {
      partNo,
      excludeExamId,
      publishedOnly: filter.publishedOnly,
    })
      .then((list) => active && setSources(list))
      .catch(() => active && setSources([]))
    return () => {
      active = false
    }
  }, [accessToken, partNo, excludeExamId, filter.publishedOnly])

  useEffect(() => {
    let active = true
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const result = await getQuestionBank(accessToken, {
          partNo,
          excludeExamId,
          categoryId: filter.categoryId,
          levelNo: filter.levelNo,
          questionCount,
          examSetId: source.examSetId,
          examId: source.examId,
          search: filter.search,
          publishedOnly: filter.publishedOnly,
          page: filter.page,
          pageSize: PAGE_SIZE,
        })
        if (active) {
          setData(result)
          setNotice(null)
        }
      } catch (err) {
        if (active) setNotice(errorNotice(err))
      } finally {
        if (active) setLoading(false)
      }
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [
    accessToken,
    partNo,
    excludeExamId,
    filter,
    questionCount,
    source.examSetId,
    source.examId,
    reload,
  ])

  const set = (patch) => setFilter((f) => ({ ...f, ...patch, page: patch.page ?? 1 }))
  const pages = Math.max(1, Math.ceil(data.totalCount / PAGE_SIZE))
  const categories = (catalog.categories || []).filter((c) => c.partNo === partNo)
  const categoryName = (id) => categories.find((c) => c.categoryId === id)?.nameVi || `#${id}`

  return (
    <dialog
      ref={ref}
      className="publish-dialog bank-dialog"
      aria-labelledby="bank-dialog-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(e) => e.target === ref.current && !busy && onClose()}
    >
      <div className="modal-header">
        <div>
          <h2 id="bank-dialog-title">
            {replace
              ? `Đổi ${cluster ? 'cụm' : 'câu'} ${range([gap[0], gap[1]])} · Part ${partNo}`
              : `Lấy từ ngân hàng câu hỏi · Part ${partNo}`}
          </h2>
          <p className="muted">
            {replace
              ? `Đang dùng: ${replace.bankSource ? `${replace.bankSource.examCode || 'ngân hàng'} câu gốc ${range(replace.bankSource.originalNos)}` : 'nội dung hiện tại của đề'}. Chọn nhóm khác để thay vào câu ${range([gap[0], gap[1]])}; nhóm cũ bị bỏ khỏi đề khi bấm Lưu.`
              : `Ô trống: câu ${range([gap[0], gap[1]])} (${gapSize} câu).`}{' '}
            {cluster
              ? 'Mỗi lựa chọn lấy nguyên cụm (bài nghe/đọc kèm mọi câu hỏi) và đánh lại số câu từ câu ' +
                gap[0] +
                '.'
              : `Câu được đặt vào vị trí câu ${gap[0]}.`}{' '}
            Câu lấy về là bản sao: sửa ở đề này không làm đổi đề gốc.
          </p>
        </div>
        <button
          type="button"
          className="modal-close-btn"
          disabled={busy}
          onClick={onClose}
          aria-label="Đóng"
        >
          ×
        </button>
      </div>
      <div className="bank-filters">
        <label>
          Tìm (nội dung, mã đề)
          <input
            type="search"
            maxLength={200}
            value={filter.search}
            onChange={(e) => set({ search: e.target.value })}
          />
        </label>
        <BankSourceFilter sources={sources} value={source} onChange={(scope) => set(scope)} />
        <label>
          Phân loại
          <select value={filter.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
            <option value="">Tất cả</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.isLeaf ? '' : '▸ '}
                {c.nameVi}
              </option>
            ))}
          </select>
        </label>
        <label>
          Độ khó
          <select value={filter.levelNo} onChange={(e) => set({ levelNo: e.target.value })}>
            <option value="">Tất cả</option>
            {(catalog.levels || []).map((l) => (
              <option key={l.levelNo} value={l.levelNo}>
                {l.levelNo} · {l.nameVi}
              </option>
            ))}
          </select>
        </label>
        {min !== max && (
          <label>
            Số câu của cụm
            <select value={questionCount} onChange={(e) => set({ questionCount: e.target.value })}>
              <option value="">Tất cả</option>
              {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((s) => (
                <option key={s} value={s} disabled={!fitting.includes(s)}>
                  {s} câu{fitting.includes(s) ? '' : ' (không vừa ô trống)'}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="bank-check">
          <input
            type="checkbox"
            checked={filter.publishedOnly}
            onChange={(e) => set({ publishedOnly: e.target.checked })}
          />
          Chỉ đề đã xuất bản
        </label>
      </div>
      <ApiNotice notice={notice} />
      {notice && (
        <button
          type="button"
          className="btn btn-sm btn-outline"
          onClick={() => setReload((n) => n + 1)}
        >
          Thử tải lại
        </button>
      )}
      <div className="bank-list" aria-busy={loading}>
        {loading ? (
          <p role="status">Đang tải ngân hàng câu hỏi…</p>
        ) : !data.items.length ? (
          <p className="admin-empty">
            Không có nhóm phù hợp. Thử bỏ bộ lọc hoặc bỏ chọn “Chỉ đề đã xuất bản”.
          </p>
        ) : (
          data.items.map((item) => {
            const size = item.questionNos.length
            const used =
              usedSourceIds.has(item.groupId) ||
              (contentKey(item.preview) && usedContentKeys.has(contentKey(item.preview)))
            const fits = fitsGap(partNo, size, gapSize)
            const samePosition = item.questionNos[0] === gap[0]
            const level = item.groupLevelNo || item.levelNo
            return (
              <article className="bank-item" key={item.groupId} data-used={used}>
                <div className="bank-item-main">
                  <div className="bank-item-meta">
                    <span className="muted">{item.examSetName} ›</span>
                    <strong>{item.examCode}</strong>
                    <span className="status-badge" data-status={item.examStatus}>
                      {item.examStatus === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}
                    </span>
                    <span>
                      Câu gốc {range(item.questionNos)} · {size} câu
                    </span>
                    {samePosition && <span className="bank-tag">Đúng vị trí gốc</span>}
                    {used && (
                      <span className="bank-tag" data-kind="used">
                        {item.groupId === replace?.bankSource?.groupId
                          ? 'Đang dùng ở vị trí này'
                          : 'Đã có trong đề'}
                      </span>
                    )}
                  </div>
                  <p className="bank-preview">{item.preview || '(Không có nội dung xem trước)'}</p>
                  <p className="muted bank-item-detail">
                    {categoryName(item.categoryId)}
                    {level ? ` · Độ khó ${level}` : ''}
                    {partNo <= 4
                      ? ` · ${item.hasAudio ? 'Có audio' : 'Chưa có audio'}${item.clipCount ? ` · ${item.clipAudioCount}/${item.clipCount} audio cắt` : ''}`
                      : ''}
                    {item.imageCount ? ` · ${item.imageCount} ảnh` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={busy || used || !fits}
                  title={
                    used
                      ? 'Nhóm này đã có trong đề'
                      : !fits
                        ? `Cụm ${size} câu không vừa ô trống ${gapSize} câu`
                        : undefined
                  }
                  onClick={() => onPick(item, gap[0])}
                >
                  {replace
                    ? cluster
                      ? 'Đổi sang cụm này'
                      : 'Đổi sang câu này'
                    : cluster
                      ? 'Lấy cả cụm'
                      : 'Lấy câu này'}
                </button>
              </article>
            )
          })
        )}
      </div>
      <div className="pagination">
        <button
          type="button"
          className="btn btn-sm btn-outline"
          disabled={loading || filter.page <= 1}
          onClick={() => set({ page: filter.page - 1 })}
        >
          Trước
        </button>
        <span>
          Trang {filter.page}/{pages} · {data.totalCount} nhóm
        </span>
        <button
          type="button"
          className="btn btn-sm btn-outline"
          disabled={loading || filter.page >= pages}
          onClick={() => set({ page: filter.page + 1 })}
        >
          Sau
        </button>
      </div>
      {partNo <= 4 && (
        <p className="muted bank-note">
          Audio gốc có thể đọc số câu của đề nguồn (ví dụ “Questions 32 through 34”). Chọn nhóm
          “Đúng vị trí gốc” để số câu khớp audio.
        </p>
      )}
      <div className="admin-actions modal-actions">
        <button type="button" className="btn btn-outline" disabled={busy} onClick={onClose}>
          Đóng
        </button>
      </div>
    </dialog>
  )
}
