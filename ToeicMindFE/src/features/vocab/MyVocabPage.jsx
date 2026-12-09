import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Pill } from '../../components/ui/Badges.jsx'
import { Pagination } from '../../components/ui/Controls.jsx'
import { Dialog } from '../../components/ui/Dialog.jsx'
import { EmptyState, ErrorState, Loading } from '../../components/ui/Feedback.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useConfirm } from '../../providers/confirmContext.js'
import { useToast } from '../../providers/toastContext.js'
import { VocabTabs } from './components/VocabTabs.jsx'
import {
  createMySet,
  deleteMyVocab,
  deleteMySet,
  getMySets,
  getMyVocab,
  renameMySet,
  saveMyVocab,
} from './services/vocabApi.js'

const PAGE_SIZE = 30

// Tạo bộ mới (set = null) hoặc đổi tên bộ có sẵn.
function SetNameDialog({ set, onClose, onSaved }) {
  const [name, setName] = useState(set?.name || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const value = name.trim()
    if (!value) {
      setError('Nhập tên bộ từ.')
      return
    }
    setBusy(true)
    setError('')
    try {
      onSaved(set ? await renameMySet(set.userVocabSetId, value) : await createMySet(value))
    } catch (failure) {
      setError(failure.message)
      setBusy(false)
    }
  }
  return (
    <Dialog
      title={set ? 'Đổi tên bộ từ' : 'Tạo bộ từ mới'}
      size="sm"
      onClose={onClose}
      dismissible={!busy}
    >
      <form onSubmit={submit} noValidate>
        <label className="form-field">
          <span className="form-label">Tên bộ từ</span>
          <input
            className="input"
            autoFocus
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="VD: Từ khó Part 5"
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Đang lưu…' : set ? 'Lưu tên' : 'Tạo bộ'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

function AddWordDialog({ set, onClose, onSaved }) {
  const [values, setValues] = useState({ word: '', meaning: '', example: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const word = values.word.trim()
    const meaning = values.meaning.trim()
    if (!word || !meaning) {
      setError('Nhập từ và nghĩa.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await saveMyVocab({
        userVocabSetId: set.userVocabSetId,
        customWord: word,
        customMeaning: meaning,
        customExample: values.example.trim() || null,
      })
      onSaved()
    } catch (failure) {
      setError(failure.message)
      setBusy(false)
    }
  }

  return (
    <Dialog
      title="Thêm từ mới"
      description={`Vào bộ “${set.name}”`}
      size="sm"
      onClose={onClose}
      dismissible={!busy}
    >
      <form onSubmit={submit} noValidate>
        <label className="form-field">
          <span className="form-label">Từ / cụm từ</span>
          <input
            className="input"
            autoFocus
            maxLength={100}
            value={values.word}
            onChange={(e) => setValues({ ...values, word: e.target.value })}
          />
        </label>
        <label className="form-field">
          <span className="form-label">Nghĩa</span>
          <input
            className="input"
            maxLength={500}
            value={values.meaning}
            onChange={(e) => setValues({ ...values, meaning: e.target.value })}
          />
        </label>
        <label className="form-field">
          <span className="form-label">Ví dụ (tùy chọn)</span>
          <textarea
            className="textarea"
            rows={2}
            maxLength={1000}
            value={values.example}
            onChange={(e) => setValues({ ...values, example: e.target.value })}
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
            Hủy
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Đang lưu…' : 'Lưu từ'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

// Xem từ / Học chỉ dùng được với từ hệ thống (có lịch ôn); từ tự thêm chỉ lưu và xem trong bảng.
function SetActions({ set }) {
  if (!set.learnableCount) {
    return (
      <span className="muted small">
        Lưu từ có sẵn trong hệ thống để học bằng thẻ lật và lịch ôn.
      </span>
    )
  }
  return (
    <>
      <Link className="btn btn-outline btn-sm" to={`/vocab/words?userSetId=${set.userVocabSetId}`}>
        <Icon name="eye" size={14} />
        Xem từ
      </Link>
      <Link className="btn btn-primary btn-sm" to={`/vocab/play?userSetId=${set.userVocabSetId}`}>
        <Icon name="book" size={14} />
        Học
      </Link>
    </>
  )
}

function SetList({ sets, onCreate }) {
  if (!sets.length) {
    return (
      <div className="card">
        <EmptyState
          title="Bạn chưa có bộ từ nào"
          action={
            <button type="button" className="btn btn-primary" onClick={onCreate}>
              <Icon name="plus" size={15} />
              Tạo bộ từ đầu tiên
            </button>
          }
        >
          Tạo bộ từ theo cách bạn muốn (theo chủ đề, theo Part, từ hay sai…), rồi lưu từ vào bộ khi
          xem đáp án hoặc danh sách từ.
        </EmptyState>
      </div>
    )
  }
  return (
    <div className="set-grid">
      {sets.map((set) => (
        <article
          key={set.userVocabSetId}
          className="set-card"
          data-unsorted={set.isUnsorted ? 'true' : undefined}
        >
          <h2>
            <Link to={`/vocab/mine?set=${set.userVocabSetId}`}>{set.name}</Link>
          </h2>
          <p className="muted small">
            {set.wordCount} từ
            {set.wordCount !== set.learnableCount ? ` · ${set.learnableCount} từ học được` : ''}
          </p>
          {set.isUnsorted && (
            <p className="muted small">Các từ bạn lưu trước khi có bộ từ riêng.</p>
          )}
          <div className="set-card-actions">
            <Link className="btn btn-outline btn-sm" to={`/vocab/mine?set=${set.userVocabSetId}`}>
              <Icon name="list" size={14} />
              Mở bộ
            </Link>
            <SetActions set={set} />
          </div>
        </article>
      ))}
    </div>
  )
}

function SetDetail({ set, onChanged }) {
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const [params] = useSearchParams()
  const page = Number(params.get('page')) || 1
  const search = params.get('search') || ''
  const [dialog, setDialog] = useState(null)
  const { data, error, loading, reload } = useAsync(
    () => getMyVocab({ setId: set.userVocabSetId, page, pageSize: PAGE_SIZE, search }),
    [set.userVocabSetId, page, search],
  )
  const base = `/vocab/mine?set=${set.userVocabSetId}`
  const link = (target) =>
    `${base}&${new URLSearchParams({ ...(search && { search }), page: String(target) })}`

  async function removeWord(entry) {
    if (
      !(await confirm({
        title: 'Xóa từ',
        message: `Xóa “${entry.word}” khỏi bộ “${set.name}”?`,
        danger: true,
        okLabel: 'Xóa',
      }))
    ) {
      return
    }
    try {
      await deleteMyVocab(entry.userVocabId)
      toast('Đã xóa.', 'success')
      reload()
      onChanged()
    } catch (failure) {
      toast(failure.message, 'error')
    }
  }
  async function removeSet() {
    if (
      !(await confirm({
        title: 'Xóa bộ từ',
        message: `Xóa bộ “${set.name}” và ${set.wordCount} từ trong bộ? Tiến độ ôn của từ không bị xóa.`,
        danger: true,
        okLabel: 'Xóa bộ',
      }))
    ) {
      return
    }
    try {
      await deleteMySet(set.userVocabSetId)
      toast('Đã xóa bộ từ.', 'success')
      onChanged()
      navigate('/vocab/mine')
    } catch (failure) {
      toast(failure.message, 'error')
    }
  }

  return (
    <>
      <div className="set-head">
        <Link className="btn btn-outline btn-sm" to="/vocab/mine">
          <Icon name="chevron-left" size={14} />
          Tất cả bộ từ
        </Link>
        <h1 className="page-title spacer">
          {set.name} <span className="muted small">· {set.wordCount} từ</span>
        </h1>
        <SetActions set={set} />
      </div>
      <div className="toolbar">
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            const value = new FormData(event.currentTarget).get('search').trim()
            navigate(`${base}${value ? `&search=${encodeURIComponent(value)}` : ''}`)
          }}
        >
          <input
            className="input"
            type="search"
            name="search"
            defaultValue={search}
            placeholder="Tìm theo từ hoặc nghĩa…"
            aria-label="Tìm từ"
          />
          <button type="submit" className="btn btn-outline">
            Tìm
          </button>
        </form>
        <span className="spacer" />
        {!set.isUnsorted && (
          <>
            <button type="button" className="btn btn-outline" onClick={() => setDialog('rename')}>
              Đổi tên
            </button>
            <button
              type="button"
              className="btn btn-outline"
              data-tone="danger"
              onClick={removeSet}
            >
              <Icon name="trash" size={15} />
              Xóa bộ
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setDialog('add')}>
              <Icon name="plus" size={15} />
              Thêm từ
            </button>
          </>
        )}
      </div>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          {data.items.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Từ</th>
                    <th>Nghĩa</th>
                    <th>Ví dụ</th>
                    <th>
                      <span className="sr-only">Thao tác</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((entry) => (
                    <tr key={entry.userVocabId}>
                      <td>
                        <b>{entry.word}</b>{' '}
                        {entry.pos && <i className="muted small">{entry.pos}</i>}
                        {entry.cefr && (
                          <>
                            {' '}
                            <Pill>{entry.cefr}</Pill>
                          </>
                        )}
                        {!entry.vocabId && (
                          <>
                            {' '}
                            <Pill tone="muted">Tự thêm</Pill>
                          </>
                        )}
                        {entry.ipa && <div className="muted small">/{entry.ipa}/</div>}
                      </td>
                      <td>{entry.meaning}</td>
                      <td className="muted small">{entry.example}</td>
                      <td className="cell-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          data-tone="danger"
                          aria-label={`Xóa từ ${entry.word}`}
                          title="Xóa"
                          onClick={() => removeWord(entry)}
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card">
              <EmptyState>
                {search
                  ? 'Không tìm thấy từ nào.'
                  : 'Bộ này chưa có từ. Bấm “Thêm từ”, hoặc bấm lưu từ khi xem đáp án chi tiết / danh sách từ và chọn bộ này.'}
              </EmptyState>
            </div>
          )}
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={data.totalCount}
            unit="từ"
            linkFor={link}
          />
        </>
      )}
      {dialog === 'add' && (
        <AddWordDialog
          set={set}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null)
            toast('Đã lưu từ.', 'success')
            reload()
            onChanged()
          }}
        />
      )}
      {dialog === 'rename' && (
        <SetNameDialog
          set={set}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null)
            toast('Đã đổi tên bộ từ.', 'success')
            onChanged()
          }}
        />
      )}
    </>
  )
}

export default function MyVocabPage() {
  useDocumentTitle('Từ vựng của tôi')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [creating, setCreating] = useState(false)
  const { data, error, loading, reload } = useAsync(getMySets, [])
  // Giữ danh sách cũ trong lúc tải lại (sau khi thêm/xóa từ) để trang không nháy.
  const [kept, setKept] = useState(null)
  if (data && data !== kept) setKept(data)
  const sets = data ?? kept
  const setParam = params.get('set')
  const current =
    setParam !== null && sets ? sets.find((set) => String(set.userVocabSetId) === setParam) : null

  return (
    <div className="stack">
      <VocabTabs current="mine" />
      {loading && (!sets || (setParam !== null && !current)) ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : current ? (
        <SetDetail set={current} onChanged={reload} />
      ) : (
        <>
          <div className="set-head">
            <h1 className="page-title spacer">Bộ từ của tôi</h1>
            <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
              <Icon name="plus" size={15} />
              Tạo bộ từ
            </button>
          </div>
          {setParam !== null && (
            <p className="muted small">Không tìm thấy bộ từ này, có thể đã bị xóa.</p>
          )}
          <SetList sets={sets} onCreate={() => setCreating(true)} />
        </>
      )}
      {creating && (
        <SetNameDialog
          onClose={() => setCreating(false)}
          onSaved={(set) => {
            setCreating(false)
            reload()
            navigate(`/vocab/mine?set=${set.userVocabSetId}`)
          }}
        />
      )}
    </div>
  )
}
