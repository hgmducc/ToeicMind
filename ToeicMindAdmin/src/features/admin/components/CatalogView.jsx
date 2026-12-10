// Xem danh mục dùng chung của đề: cấu trúc 7 Part, mức độ, cờ đặc biệt và cây phân loại câu (chỉ đọc)
import { useEffect, useState } from 'react'
import { ApiNotice } from '../../exams/components/ApiNotice.jsx'
import { getExamCatalog } from '../../exams/services/examService.js'

const SKILL_LABEL = { LISTENING: 'Nghe', READING: 'Đọc' }

// Bỏ dấu và viết thường để tìm "dong tu" vẫn ra "Động từ"
const fold = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()

// Xếp phân loại của một Part thành cây: nút cha rồi tới các nút con, kèm độ sâu để thụt lề
function categoryTree(categories) {
  const ids = new Set(categories.map((c) => c.categoryId))
  const children = new Map()
  for (const c of categories) {
    const parent = ids.has(c.parentCategoryId) ? c.parentCategoryId : null
    if (!children.has(parent)) children.set(parent, [])
    children.get(parent).push(c)
  }
  const out = []
  const walk = (parent, depth) => {
    const list = (children.get(parent) || []).toSorted(
      (a, b) => a.sortOrder - b.sortOrder || a.categoryId - b.categoryId,
    )
    for (const c of list) {
      out.push({ ...c, depth, childCount: children.get(c.categoryId)?.length || 0 })
      walk(c.categoryId, depth + 1)
    }
  }
  walk(null, 0)
  return out
}

// Giữ dòng khớp từ khóa và các nút cha của nó để vẫn thấy vị trí trong cây
function filterTree(rows, search) {
  const term = fold(search.trim())
  if (!term) return rows
  const hit = new Set(
    rows
      .filter((r) => [r.nameVi, r.nameEn, r.code].some((v) => fold(v).includes(term)))
      .map((r) => r.categoryId),
  )
  const byId = new Map(rows.map((r) => [r.categoryId, r]))
  for (const id of [...hit]) {
    let parent = byId.get(id)?.parentCategoryId
    while (parent && byId.has(parent)) {
      hit.add(parent)
      parent = byId.get(parent).parentCategoryId
    }
  }
  return rows.filter((r) => hit.has(r.categoryId))
}

function CategoryRows({ rows }) {
  return rows.map((c) => (
    <tr key={c.categoryId} data-parent={c.childCount > 0}>
      <td>
        <span className="catalog-tree" data-depth={c.depth}>
          <span className="catalog-name">{c.nameVi}</span>
          {c.childCount > 0 && <span className="muted"> · {c.childCount} mục con</span>}
        </span>
      </td>
      <td>
        <code className="catalog-code">{c.code}</code>
      </td>
      <td className="muted">{c.nameEn || '—'}</td>
      <td>
        <span className="status-badge" data-kind={c.childCount > 0 ? 'group' : 'leaf'}>
          {c.childCount > 0 ? 'Nhóm' : 'Gắn câu được'}
        </span>
      </td>
      <td className="catalog-num">{c.categoryId}</td>
    </tr>
  ))
}

export function CatalogView({ session }) {
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [reload, setReload] = useState(0),
    [tab, setTab] = useState(1),
    [search, setSearch] = useState('')
  useEffect(() => {
    let active = true
    getExamCatalog(session.accessToken)
      .then((c) => active && (setData(c), setError('')))
      .catch((e) => active && setError(e.message))
    return () => {
      active = false
    }
  }, [session.accessToken, reload])

  const parts = data?.parts || [],
    categories = data?.categories || [],
    tags = data?.specialTags || []
  const countOf = (list, partNo) => list.filter((x) => x.partNo === partNo).length
  const totalQuestions = parts.reduce((n, p) => n + p.standardQuestionCount, 0)
  // Cây đã lọc của từng Part; số trên tab là số dòng khớp từ khóa
  const trees = parts.map((p) => ({
    part: p,
    rows: filterTree(categoryTree(categories.filter((c) => c.partNo === p.partNo)), search),
  }))
  const sections = trees.filter((s) => (tab === 'all' || s.part.partNo === tab) && s.rows.length)
  const shownCount = sections.reduce((n, s) => n + s.rows.length, 0)
  const tabs = [
    ['all', 'Tất cả', trees.reduce((n, s) => n + s.rows.length, 0)],
    ...trees.map((s) => [s.part.partNo, `Part ${s.part.partNo}`, s.rows.length]),
  ]

  return (
    <div className="catalog-page">
      <div className="admin-section-heading">
        <div>
          <p className="eyebrow">DANH MỤC</p>
          <h2>Danh mục hệ thống</h2>
          <p className="muted">
            Dữ liệu dùng chung khi soạn đề. Chỉ xem; muốn sửa phải cập nhật bằng SQL.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={() => setReload((n) => n + 1)}>
          Tải lại
        </button>
      </div>
      {error && <ApiNotice notice={{ kind: 'error', text: error }} />}
      {!data && !error && <p role="status">Đang tải danh mục…</p>}
      {data && (
        <>
          <div className="kpi-grid">
            {[
              ['Part', parts.length],
              ['Câu chuẩn mỗi đề', totalQuestions],
              ['Phân loại câu', categories.length],
              ['Cờ đặc biệt', tags.length],
            ].map(([label, value]) => (
              <div className="kpi-card" key={label}>
                <div>
                  <div className="kpi-value">{value}</div>
                  <div className="kpi-label">{label}</div>
                </div>
              </div>
            ))}
          </div>

          <section className="admin-card">
            <h3>Cấu trúc đề theo Part</h3>
            <div className="admin-table-wrap">
              <table className="admin-table catalog-table">
                <thead>
                  <tr>
                    <th>Part</th>
                    <th>Tên</th>
                    <th>Kỹ năng</th>
                    <th className="catalog-num">Số câu</th>
                    <th className="catalog-num">Số đáp án</th>
                    <th className="catalog-num">Giây/câu gợi ý</th>
                    <th className="catalog-num">Phân loại</th>
                    <th className="catalog-num">Cờ đặc biệt</th>
                  </tr>
                </thead>
                <tbody>
                  {parts.map((p) => (
                    <tr key={p.partNo}>
                      <td>
                        <strong>Part {p.partNo}</strong>
                      </td>
                      <td>{p.partName}</td>
                      <td>
                        <span className="status-badge" data-kind={p.skill}>
                          {SKILL_LABEL[p.skill] || p.skill}
                        </span>
                      </td>
                      <td className="catalog-num">{p.standardQuestionCount}</td>
                      <td className="catalog-num">{p.optionCount}</td>
                      <td className="catalog-num">{p.defaultSecondsPerQuestion ?? '—'}</td>
                      <td className="catalog-num">{countOf(categories, p.partNo)}</td>
                      <td className="catalog-num">{countOf(tags, p.partNo) || '—'}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th colSpan={3}>Tổng</th>
                    <th className="catalog-num">{totalQuestions}</th>
                    <th colSpan={2} />
                    <th className="catalog-num">{categories.length}</th>
                    <th className="catalog-num">{tags.length}</th>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <div className="catalog-grid">
            <section className="admin-card">
              <h3>Mức độ ({data.levels.length})</h3>
              <div className="admin-table-wrap">
                <table className="admin-table catalog-table">
                  <thead>
                    <tr>
                      <th>Level</th>
                      <th>Tên</th>
                      <th>Nhãn ngắn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.levels.map((l) => (
                      <tr key={l.levelNo}>
                        <td>
                          <strong>{l.levelNo}</strong>
                        </td>
                        <td>{l.nameVi}</td>
                        <td className="muted">{l.shortLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="admin-card">
              <h3>Cờ đặc biệt ({tags.length})</h3>
              <div className="admin-table-wrap">
                <table className="admin-table catalog-table">
                  <thead>
                    <tr>
                      <th>Part</th>
                      <th>Tên</th>
                      <th>Mã</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tags.map((t) => (
                      <tr key={t.specialTagId}>
                        <td>
                          <strong>Part {t.partNo}</strong>
                        </td>
                        <td>{t.nameVi}</td>
                        <td>
                          <code className="catalog-code">{t.code}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="admin-card">
            <div className="admin-card-header">
              <div>
                <h3>Phân loại câu ({categories.length})</h3>
                <p className="muted">
                  Mục “Nhóm” gom các phân loại con; câu hỏi chỉ gắn vào mục “Gắn câu được”.
                </p>
              </div>
              <label className="search-field">
                Tìm theo tên hoặc mã
                <input
                  type="search"
                  maxLength={100}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </div>
            <div className="parts-nav-tabs catalog-tabs" role="tablist" aria-label="Lọc theo Part">
              {tabs.map(([id, label, count]) => (
                <button
                  type="button"
                  role="tab"
                  key={id}
                  className="part-tab-btn"
                  data-active={tab === id}
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                >
                  {label}
                  <span className="part-tab-count">{count}</span>
                </button>
              ))}
            </div>
            {search.trim() && (
              <p className="muted" role="status">
                {shownCount} phân loại khớp “{search.trim()}”
                {tab === 'all' ? '' : ` trong Part ${tab}`} (tính cả nhóm cha để thấy vị trí). Số
                trên mỗi tab là số dòng khớp của Part đó.
              </p>
            )}
            {sections.length ? (
              <div className="admin-table-wrap">
                <table className="admin-table catalog-table">
                  <thead>
                    <tr>
                      <th>Tên phân loại</th>
                      <th>Mã</th>
                      <th>Tên tiếng Anh</th>
                      <th>Loại</th>
                      <th className="catalog-num">ID</th>
                    </tr>
                  </thead>
                  {sections.map(({ part, rows }) => (
                    <tbody key={part.partNo}>
                      {tab === 'all' && (
                        <tr className="catalog-part-row">
                          <th colSpan={5} scope="rowgroup">
                            Part {part.partNo} · {part.partName}
                            <span className="muted"> · {rows.length} phân loại</span>
                          </th>
                        </tr>
                      )}
                      <CategoryRows rows={rows} />
                    </tbody>
                  ))}
                </table>
              </div>
            ) : (
              <p className="admin-empty">
                {!search.trim()
                  ? 'Part này chưa có phân loại.'
                  : tabs[0][2]
                    ? `Part ${tab} không có phân loại khớp “${search.trim()}”. Chọn tab “Tất cả” hoặc tab có số lớn hơn 0.`
                    : `Không có phân loại nào khớp “${search.trim()}”.`}
              </p>
            )}
          </section>
        </>
      )}
    </div>
  )
}
