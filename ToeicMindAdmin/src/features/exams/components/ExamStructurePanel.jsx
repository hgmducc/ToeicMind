// Sơ đồ cấu trúc đề 200 câu: mỗi Part một hàng, mỗi nhóm/cụm câu một ô; bấm để sửa hoặc bổ sung
import { PART_GROUP_SIZES, TOTAL_QUESTIONS } from '../utils/examStructure.js'

const SIZE_RULE = PART_GROUP_SIZES.map(([min, max], i) =>
  min === max
    ? min === 1
      ? '1 câu mỗi nhóm'
      : `cụm ${min} câu`
    : `cụm ${min}–${max} câu${i === 6 ? ' (câu 176–200: cụm 5)' : ''}`,
)
const rangeLabel = (first, last) => (first === last ? `${first}` : `${first}–${last}`)

// Mục chỉ cần khi xuất bản (audio, ảnh, bản dịch, độ khó…): không chặn lưu, thu gọn mặc định
function PublishWarnings({ warnings, onJump }) {
  if (!warnings.length) return null
  const byPart = new Map()
  for (const w of warnings) {
    const key = w.partNo ? `Part ${w.partNo}` : 'Chung'
    if (!byPart.has(key)) byPart.set(key, [])
    byPart.get(key).push(w)
  }
  return (
    <details className="structure-warnings">
      <summary>{warnings.length} mục cần bổ sung trước khi xuất bản (không chặn lưu)</summary>
      {[...byPart.entries()].map(([label, list]) => (
        <div className="structure-warning-part" key={label}>
          <strong>
            {label} · {list.length}
          </strong>
          <ul className="issue-rows">
            {list.map((w, i) => (
              <li className="issue-row" key={i}>
                <div className="issue-text">
                  <span>{w.message}</span>
                  {w.hint && <span className="issue-hint">Cách bổ sung: {w.hint}</span>}
                </div>
                {(w.partNo || w.groupTempId) && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => onJump(w)}
                  >
                    Xem
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </details>
  )
}

export function ExamStructurePanel({
  overview,
  readOnly,
  busy,
  warnings = [],
  onJump,
  onJumpIssue,
  onPickFromBank,
  onAddEmpty,
  onAutoFill,
}) {
  const total = overview.reduce((n, p) => n + p.count, 0)
  const groupCount = overview.reduce((n, p) => n + p.groupCount, 0)
  const complete = overview.filter((p) => p.complete).length
  const hasGaps = overview.some((p) => p.slots.some((s) => s.type === 'gap'))
  const canEdit = !readOnly && !busy
  return (
    <section className="admin-card structure-panel" aria-labelledby="structure-title">
      <div className="admin-card-header">
        <div>
          <h3 id="structure-title">3. Cấu trúc đề</h3>
          <p className="muted">
            <strong>
              {total}/{TOTAL_QUESTIONS} câu
            </strong>{' '}
            · {groupCount} nhóm · {complete}/7 Part đạt. Ô đỏ là nhóm còn lỗi (số trên ô là số lỗi),
            bấm vào để đến chỗ sửa. Bấm ô trống để lấy từ ngân hàng hoặc thêm nhóm trống.
          </p>
        </div>
        {!readOnly && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canEdit || !hasGaps}
            title={hasGaps ? 'Lấp mọi ô trống bằng nhóm câu có sẵn' : 'Đề đã đủ 200 câu'}
            onClick={() => onAutoFill(null)}
          >
            Tự động lấy đủ từ ngân hàng
          </button>
        )}
      </div>
      <ul className="structure-legend" aria-label="Chú thích">
        <li data-state="ok">Đạt</li>
        <li data-state="error">Có lỗi</li>
        <li data-state="bank">Lấy từ ngân hàng</li>
        <li data-state="gap">Còn trống</li>
      </ul>
      <div className="structure-parts">
        {overview.map((part) => {
          const gaps = part.slots.filter((s) => s.type === 'gap')
          return (
            <div
              className="structure-part"
              id={`structure-part-${part.partNo}`}
              key={part.partNo}
              data-complete={part.complete}
            >
              <div className="structure-part-head">
                <strong>Part {part.partNo}</strong>
                <span className="muted">
                  Câu {part.first}–{part.last} · {SIZE_RULE[part.partNo - 1]}
                </span>
                <span className="structure-count" data-complete={part.count === part.standard}>
                  {part.count}/{part.standard} câu
                </span>
                {!readOnly && gaps.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    disabled={!canEdit}
                    onClick={() => onAutoFill(part.partNo)}
                  >
                    Lấy đủ Part {part.partNo}
                  </button>
                )}
              </div>
              <div className="structure-slots">
                {part.slots.map((slot) =>
                  slot.type === 'group' ? (
                    <button
                      type="button"
                      key={slot.key}
                      className="structure-slot"
                      data-state={slot.issues ? 'error' : 'ok'}
                      data-bank={slot.fromBank}
                      aria-label={`Part ${part.partNo}, câu ${rangeLabel(slot.first, slot.last)}${slot.issues ? `, ${slot.issues} lỗi` : ''}${slot.fromBank ? ', lấy từ ngân hàng' : ''}. Bấm để sửa.`}
                      title={
                        slot.fromBank
                          ? `Từ ${slot.group.bankSource.examCode || 'ngân hàng'} · câu gốc ${rangeLabel(slot.group.bankSource.originalNos[0], slot.group.bankSource.originalNos.at(-1))}`
                          : undefined
                      }
                      onClick={() => onJump(slot.group)}
                    >
                      {rangeLabel(slot.first, slot.last)}
                      {slot.issues > 0 && (
                        <span className="structure-slot-badge">{slot.issues}</span>
                      )}
                    </button>
                  ) : (
                    <div className="structure-gap" key={slot.key}>
                      <span>Trống {rangeLabel(slot.first, slot.last)}</span>
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            className="structure-gap-action"
                            onClick={() => onPickFromBank(part.partNo, [slot.first, slot.last])}
                          >
                            Ngân hàng
                          </button>
                          <button
                            type="button"
                            className="structure-gap-action"
                            onClick={() => onAddEmpty(part.partNo, [slot.first, slot.last])}
                          >
                            Nhóm trống
                          </button>
                        </>
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
          )
        })}
      </div>
      {!readOnly && <PublishWarnings warnings={warnings} onJump={onJumpIssue} />}
    </section>
  )
}
