import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Pill } from '../../components/ui/Badges.jsx'
import { ChipLink, Pagination } from '../../components/ui/Controls.jsx'
import { EmptyState, ErrorState, Loading } from '../../components/ui/Feedback.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { useHotkeys } from '../../hooks/useHotkeys.js'
import { formatDate } from '../../lib/format.js'
import { useToast } from '../../providers/toastContext.js'
import { ReportDialog } from '../reports/ReportDialog.jsx'
import { FlipCard } from './components/FlipCard.jsx'
import { VocabModeNav } from './components/VocabModeNav.jsx'
import { familiarityOfProgress } from './engine/scoring.js'
import { exampleOf, shuffle } from './engine/text.js'
import { SpeakButton } from './modes/SpeakButton.jsx'
import { getVocabWords, markVocabKnown, reviewVocab, saveMyVocab } from './services/vocabApi.js'
import { useSetPicker } from './useSetPicker.jsx'

const STATUSES = [
  ['', 'Tất cả'],
  ['NEW', 'Chưa học'],
  ['DUE', 'Đến hạn'],
  ['LEARNING', 'Đang học'],
  ['MASTERED', 'Đã thuộc'],
]
const PAGE_SIZE = 100
const SCOPE_KEYS = ['examSetId', 'examId', 'partNo', 'mine', 'userSetId']

// Thẻ lật học từng từ: lần lượt theo danh sách hoặc đảo trộn; đánh dấu đã thuộc được lưu vào tiến
// độ.
function CardViewer({ words, onMark }) {
  const toast = useToast()
  const [order, setOrder] = useState(null)
  const [at, setAt] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [hideKnown, setHideKnown] = useState(false)
  const [saving, setSaving] = useState(false)
  const ordered = useMemo(
    () => (order ? order.map((i) => words[i]).filter(Boolean) : words),
    [order, words],
  )
  const deck = hideKnown ? ordered.filter((item) => item.status !== 'MASTERED') : ordered
  const index = Math.max(0, Math.min(at, deck.length - 1))
  const word = deck[index]
  const known = word?.status === 'MASTERED'
  const knownCount = words.filter((item) => item.status === 'MASTERED').length
  const go = (step) => {
    setFlipped(false)
    setAt(Math.max(0, Math.min(deck.length - 1, index + step)))
  }
  const restart = (next) => {
    setOrder(next)
    setAt(0)
    setFlipped(false)
  }

  async function toggleKnown() {
    if (!word || saving) return
    setSaving(true)
    try {
      await onMark(word, !known)
      setFlipped(false)
      // Khi đang ẩn từ đã thuộc, từ vừa đánh dấu rời bộ thẻ nên vị trí hiện tại đã là từ kế tiếp.
      if (!known && !hideKnown) setAt(Math.min(deck.length - 1, index + 1))
    } catch (error) {
      toast(error.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  useHotkeys((event) => {
    if (event.code === 'Space') {
      event.preventDefault()
      setFlipped((value) => !value)
    } else if (event.key === 'ArrowLeft') go(-1)
    else if (event.key === 'ArrowRight') go(1)
    else if (event.key.toLowerCase() === 'k') toggleKnown()
  })

  return (
    <section className="wv" aria-label="Thẻ từ vựng">
      <div className="wv-tools">
        <div className="seg-tabs" role="group" aria-label="Thứ tự học">
          <button
            type="button"
            className="seg-tab"
            aria-pressed={!order}
            data-active={!order}
            onClick={() => restart(null)}
          >
            Lần lượt
          </button>
          <button
            type="button"
            className="seg-tab"
            aria-pressed={!!order}
            data-active={!!order}
            onClick={() => restart(shuffle(words.map((_, i) => i)))}
          >
            <Icon name="shuffle" size={15} />
            Đảo trộn
          </button>
        </div>
        <label className="check-row small">
          <input
            type="checkbox"
            checked={hideKnown}
            onChange={(event) => {
              setHideKnown(event.target.checked)
              setAt(0)
              setFlipped(false)
            }}
          />
          Ẩn từ đã thuộc
        </label>
      </div>
      <p className="muted small">
        Đã thuộc {knownCount}/{words.length} từ trong trang này.
      </p>
      {word ? (
        <>
          <FlipCard
            key={word.vocabId}
            word={word}
            example={exampleOf({ word })}
            flipped={flipped}
            onFlip={() => setFlipped((value) => !value)}
          />
          <div className="wv-nav">
            <button
              type="button"
              className="wv-step"
              onClick={() => go(-1)}
              disabled={index === 0}
              aria-label="Từ trước"
            >
              <Icon name="chevron-left" size={18} />
            </button>
            <b aria-live="polite">
              {index + 1} / {deck.length}
            </b>
            <button
              type="button"
              className="wv-step"
              onClick={() => go(1)}
              disabled={index >= deck.length - 1}
              aria-label="Từ sau"
            >
              <Icon name="chevron-right" size={18} />
            </button>
          </div>
          <div className="wv-nav">
            <button
              type="button"
              className={`btn ${known ? 'btn-outline' : 'btn-primary'}`}
              onClick={toggleKnown}
              disabled={saving}
            >
              <Icon name={known ? 'rotate-ccw' : 'check'} size={15} />
              {known ? 'Bỏ đánh dấu đã thuộc' : 'Đã thuộc'}
            </button>
          </div>
          <p className="muted small wv-hint">← → chuyển từ · Space lật thẻ · K đánh dấu đã thuộc</p>
        </>
      ) : (
        <div className="card">
          <EmptyState>
            Bạn đã thuộc hết từ trong trang này. Bỏ chọn “Ẩn từ đã thuộc” để xem lại.
          </EmptyState>
        </div>
      )}
    </section>
  )
}

function TermRow({ word, pickSet }) {
  const toast = useToast()
  const [reporting, setReporting] = useState(false)
  const familiarity = familiarityOfProgress(word)
  async function save() {
    const set = await pickSet(`Từ: ${word.lemma}`)
    if (!set) return
    try {
      await saveMyVocab({ userVocabSetId: set.userVocabSetId, vocabId: word.vocabId })
      toast(`Đã lưu “${word.lemma}” vào bộ “${set.name}”.`, 'success')
    } catch (error) {
      if (error.code === 'VOCAB_EXISTS') toast(`“${word.lemma}” đã có trong bộ “${set.name}”.`)
      else toast(error.message, 'error')
    }
  }
  return (
    <li className="term">
      <div className="term-word">
        <p>
          <b className="word-lemma">{word.lemma}</b>{' '}
          <span className="muted small">({word.posCode})</span>
        </p>
        {word.ipaUs && <p className="muted small">/{word.ipaUs}/</p>}
        <p className="term-state">
          <Pill tone={familiarity.tone === 'default' ? undefined : familiarity.tone}>
            {familiarity.label}
          </Pill>
          {word.pendingChecks > 0 && (
            <Pill tone="accent" title="Từ xếp Dễ, chờ hệ thống kiểm tra lại">
              Chờ kiểm tra
            </Pill>
          )}
          {word.isDue && <Pill tone="warning">Đến hạn ôn</Pill>}
        </p>
        {word.status !== 'NEW' && !word.isDue && word.nextReviewAt && (
          <p className="muted small">Ôn lại: {formatDate(word.nextReviewAt)}</p>
        )}
      </div>
      <div className="term-meaning">
        <p className="term-vi">{word.meaningVi}</p>
        {word.exampleEn ? (
          <p className="small term-example">
            {word.exampleEn}
            {word.exampleVi && <span className="muted">{word.exampleVi}</span>}
          </p>
        ) : (
          word.definitionEn && <p className="muted small">{word.definitionEn}</p>
        )}
      </div>
      <div className="term-actions">
        <SpeakButton text={word.lemma} compact />
        <button
          type="button"
          className="icon-btn"
          aria-label={`Lưu ${word.lemma} vào bộ từ của tôi`}
          title="Lưu vào bộ từ của tôi"
          onClick={save}
        >
          <Icon name="star" size={16} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={`Báo lỗi từ ${word.lemma}`}
          title="Báo lỗi từ này"
          onClick={() => setReporting(true)}
        >
          <Icon name="flag" size={15} />
        </button>
      </div>
      {reporting && (
        <ReportDialog
          targetType="VOCABULARY"
          targetId={word.vocabId}
          subtitle={`Từ: ${word.lemma} (${word.posCode})`}
          onClose={() => setReporting(false)}
        />
      )}
    </li>
  )
}

export default function VocabWordsPage() {
  useDocumentTitle('Xem từ vựng')
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const page = Number(params.get('page')) || 1
  const status = params.get('status') || ''
  const search = params.get('search') || ''
  const scope = Object.fromEntries(
    SCOPE_KEYS.filter((key) => params.get(key)).map((key) => [key, params.get(key)]),
  )
  const key = params.toString()
  const { data, error, loading, reload } = useAsync(
    () => getVocabWords({ ...scope, status, search, page, pageSize: PAGE_SIZE }),
    [key],
  )
  const [pickSet, setDialog] = useSetPicker()
  // Trạng thái vừa đổi trên thẻ, đè lên dữ liệu đã tải để thẻ và danh sách khớp nhau mà không tải
  // lại.
  const [marks, setMarks] = useState({})
  const words = useMemo(
    () => (data?.items || []).map((word) => ({ ...word, ...marks[word.vocabId] })),
    [data, marks],
  )

  async function mark(word, known) {
    const { status, nextReviewAt, pendingChecks } = await (known
      ? markVocabKnown(word.vocabId)
      : reviewVocab(word.vocabId, 0))
    setMarks((current) => ({
      ...current,
      [word.vocabId]: { status, nextReviewAt, pendingChecks, isDue: false },
    }))
  }

  const link = (extra) => {
    const next = new URLSearchParams({
      ...scope,
      ...(status && { status }),
      ...(search && { search }),
    })
    for (const [name, value] of Object.entries(extra)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    const text = next.toString()
    return `/vocab/words${text ? `?${text}` : ''}`
  }
  const back = scope.userSetId
    ? `/vocab/mine?set=${scope.userSetId}`
    : scope.mine
      ? '/vocab/mine'
      : scope.examSetId
        ? `/vocab?set=${scope.examSetId}`
        : '/vocab'

  return (
    <div className="stack wv-page">
      <div className="lc-top">
        <Link className="btn btn-outline btn-sm" to={back}>
          <Icon name="chevron-left" size={14} />
          Quay lại
        </Link>
        <VocabModeNav current="words" scope={scope} />
      </div>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          {data.items.length > 0 && <CardViewer key={key} words={words} onMark={mark} />}
          <div className="term-head">
            <h1 className="term-title">
              Thuật ngữ trong phần này <span className="muted">({data.total})</span>
              {scope.partNo ? <span className="muted small"> · Part {scope.partNo}</span> : null}
            </h1>
            <form
              className="term-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                navigate(
                  link({
                    search: new FormData(event.currentTarget).get('search').trim(),
                    page: '',
                  }),
                )
              }}
            >
              <input
                className="input"
                type="search"
                name="search"
                defaultValue={search}
                placeholder="Tìm từ hoặc nghĩa…"
                aria-label="Tìm từ"
              />
              <button type="submit" className="btn btn-outline">
                Tìm
              </button>
            </form>
          </div>
          <nav className="chip-row" aria-label="Lọc theo trạng thái">
            {STATUSES.map(([value, label]) => (
              <ChipLink
                key={value || 'all'}
                to={link({ status: value, page: '' })}
                active={status === value}
              >
                {label}
              </ChipLink>
            ))}
          </nav>
          {data.items.length ? (
            <ul className="term-list">
              {words.map((word) => (
                <TermRow key={word.vocabId} word={word} pickSet={pickSet} />
              ))}
            </ul>
          ) : (
            <div className="card">
              <EmptyState>Không có từ nào phù hợp.</EmptyState>
            </div>
          )}
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={data.total}
            unit="từ"
            linkFor={(target) => link({ page: String(target) })}
          />
        </>
      )}
      {setDialog}
    </div>
  )
}
