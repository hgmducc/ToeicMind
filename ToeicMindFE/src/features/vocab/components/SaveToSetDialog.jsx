import { useState } from 'react'
import { Dialog } from '../../../components/ui/Dialog.jsx'
import { ErrorState, Loading } from '../../../components/ui/Feedback.jsx'
import { Icon } from '../../../components/ui/Icon.jsx'
import { useAsync } from '../../../hooks/useAsync.js'
import { useStoredState } from '../../../hooks/useStoredState.js'
import { createMySet, getMySets } from '../services/vocabApi.js'

// Chọn bộ từ riêng để lưu từ vào (hoặc tạo bộ mới ngay tại đây). Nhớ bộ vừa chọn để lần sau chọn
// sẵn.
// onPick({ userVocabSetId, name }) khi bấm Lưu; onClose khi hủy.
export function SaveToSetDialog({ subtitle, onPick, onClose }) {
  const { data, error, loading, reload } = useAsync(getMySets, [])
  const [lastSet, setLastSet] = useStoredState('toeicmind_fe_vocab_last_set', 0)
  const [picked, setPicked] = useState(null)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState('')
  const sets = (data || []).filter((set) => !set.isUnsorted)
  const chosen =
    picked ??
    (sets.some((set) => set.userVocabSetId === lastSet)
      ? lastSet
      : (sets[0]?.userVocabSetId ?? null))

  async function create(event) {
    event.preventDefault()
    const value = name.trim()
    if (!value) {
      setMessage('Nhập tên bộ từ.')
      return
    }
    setCreating(true)
    setMessage('')
    try {
      const set = await createMySet(value)
      setLastSet(set.userVocabSetId)
      onPick(set)
    } catch (failure) {
      setMessage(failure.message)
      setCreating(false)
    }
  }

  function save() {
    const set = sets.find((entry) => entry.userVocabSetId === chosen)
    if (!set) return
    setLastSet(set.userVocabSetId)
    onPick(set)
  }

  return (
    <Dialog
      title="Lưu vào bộ từ của bạn"
      description={subtitle}
      size="sm"
      onClose={onClose}
      dismissible={!creating}
    >
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          {sets.length > 0 ? (
            <fieldset className="set-pick">
              <legend className="group-label">Chọn bộ</legend>
              {sets.map((set) => (
                <label key={set.userVocabSetId} className="set-pick-row">
                  <input
                    type="radio"
                    name="vocab-set"
                    checked={chosen === set.userVocabSetId}
                    onChange={() => setPicked(set.userVocabSetId)}
                  />
                  <span className="spacer">
                    <b>{set.name}</b>
                  </span>
                  <span className="muted small">{set.wordCount} từ</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <p className="muted small">Bạn chưa có bộ từ nào. Tạo bộ đầu tiên để lưu từ.</p>
          )}
          <form className="set-new" onSubmit={create} noValidate>
            <label className="form-field spacer">
              <span className="form-label">Hoặc tạo bộ mới</span>
              <input
                className="input"
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="VD: Từ khó Part 5"
              />
            </label>
            <button type="submit" className="btn btn-outline" disabled={creating}>
              <Icon name="plus" size={14} />
              {creating ? 'Đang tạo…' : 'Tạo và lưu'}
            </button>
          </form>
          {message && (
            <p className="form-error" role="alert">
              {message}
            </p>
          )}
          <div className="dialog-actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={creating}>
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={save}
              disabled={!sets.length || creating}
            >
              Lưu vào bộ này
            </button>
          </div>
        </>
      )}
    </Dialog>
  )
}
