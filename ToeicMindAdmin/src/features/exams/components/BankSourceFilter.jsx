// Hai ô lọc ngân hàng câu hỏi theo bộ đề và đề. Danh sách lấy từ API sources: chỉ gồm bộ đề/đề đang có nhóm câu.

import { bankSourceCount, effectiveScope } from '../utils/examStructure.js'

export function BankSourceFilter({ sources, value, unit = 'group', disabled, onChange }) {
  const { examSetId, examId } = effectiveScope(sources, value)
  const list = sources || []
  // Nhóm chép giữa các đề (cùng nội dung) chỉ đếm một lần ở mức “tất cả” và mức bộ đề, khớp ngân hàng
  const count = (items, scope) => {
    const n = bankSourceCount(items, unit, scope)
    return unit === 'group' ? `${n} nhóm` : `${n} câu`
  }
  const sets = [...new Map(list.map((s) => [s.examSetId, s.examSetName])).entries()]
  const exams = list.filter((s) => !examSetId || String(s.examSetId) === String(examSetId))
  return (
    <>
      <label>
        Bộ đề
        <select
          value={examSetId}
          disabled={disabled || !sources}
          onChange={(e) => onChange({ examSetId: e.target.value, examId: '' })}
        >
          <option value="">{sources ? `Tất cả bộ đề (${count(list, 'all')})` : 'Đang tải…'}</option>
          {sets.map(([id, name]) => (
            <option key={id} value={id}>
              {name} (
              {count(
                list.filter((s) => s.examSetId === id),
                'set',
              )}
              )
            </option>
          ))}
        </select>
      </label>
      <label>
        Đề
        <select
          value={examId}
          disabled={disabled || !sources}
          onChange={(e) => {
            const exam = list.find((s) => String(s.examId) === e.target.value)
            onChange({
              examSetId: exam ? String(exam.examSetId) : examSetId,
              examId: e.target.value,
            })
          }}
        >
          <option value="">
            {examSetId ? 'Tất cả đề trong bộ' : 'Tất cả đề'} ({exams.length})
          </option>
          {exams.map((s) => (
            <option key={s.examId} value={s.examId}>
              {s.examCode} · {s.examTitle}
              {s.examStatus === 'PUBLISHED' ? '' : ' (nháp)'} — {count([s], 'exam')}
            </option>
          ))}
        </select>
      </label>
    </>
  )
}
