import { useEffect, useRef, useState } from 'react'
import { ProgressBar } from '../../../components/ui/Badges.jsx'
import { Icon } from '../../../components/ui/Icon.jsx'
import { useHotkeys } from '../../../hooks/useHotkeys.js'
import { speak } from '../../../lib/speech.js'
import { sortWord } from '../engine/lesson.js'
import { exampleOf, idOf } from '../engine/text.js'
import { useElapsed } from '../modes/useElapsed.js'
import { FlipCard } from './FlipCard.jsx'

// Một thẻ phân loại. Thời gian nhớ = tới lúc lật thẻ lần đầu hoặc bấm trả lời (cái đến trước).
function SortCard({ item, autoSpeak, onDecide }) {
  const word = item.word
  const [flipped, setFlipped] = useState(false)
  const recallMs = useRef(null)
  const decided = useRef(false)
  const elapsed = useElapsed()

  useEffect(() => {
    if (autoSpeak) speak(word.lemma)
  }, [autoSpeak, word.lemma])

  function flip() {
    if (recallMs.current === null) recallMs.current = elapsed()
    setFlipped((value) => !value)
  }
  function decide(known) {
    if (decided.current) return
    decided.current = true
    onDecide(known, recallMs.current ?? elapsed())
  }
  useHotkeys((event) => {
    if (event.code === 'Space') {
      event.preventDefault()
      flip()
    } else if (event.key === 'ArrowLeft' || event.key === '1') decide(false)
    else if (event.key === 'ArrowRight' || event.key === '2') decide(true)
  })

  return (
    <>
      <FlipCard word={word} example={exampleOf(item)} flipped={flipped} onFlip={flip} />
      <div className="sort-actions">
        <button
          type="button"
          className="sort-btn"
          data-kind="unknown"
          onClick={() => decide(false)}
        >
          <Icon name="x" size={18} />
          Chưa biết<small>phím ← hoặc 1</small>
        </button>
        <button type="button" className="sort-btn" data-kind="known" onClick={() => decide(true)}>
          <Icon name="check" size={18} />
          Đã biết<small>phím → hoặc 2</small>
        </button>
      </div>
    </>
  )
}

// Bước phân loại bắt buộc với từ mới (thẻ lật kiểu Quizlet). Xong thì gọi onDone({ [id]: { known,
// ms, sort } }).
// "Quay lại" bỏ lựa chọn của thẻ trước để chọn lại.
export function SortDeck({ items, autoSpeak, onDone }) {
  const [decisions, setDecisions] = useState([])
  const index = decisions.length
  const item = items[index]

  function decide(known, ms) {
    const next = [
      ...decisions,
      { id: idOf(item.word), known, ms, sort: sortWord({ known, ms, lemma: item.word.lemma }) },
    ]
    if (next.length >= items.length) {
      onDone(Object.fromEntries(next.map((d) => [d.id, d])))
      return
    }
    setDecisions(next)
  }

  if (!item) return null
  const known = decisions.filter((d) => d.known).length
  return (
    <section className="lc-card" aria-labelledby="sort-title">
      <div className="lc-head">
        <h2 className="lc-title" id="sort-title">
          Phân loại từ mới
        </h2>
        <span className="muted small">
          Thẻ {index + 1}/{items.length}
        </span>
      </div>
      <ProgressBar value={(index * 100) / items.length} label="Tiến độ phân loại" />
      <p className="muted small lc-note">
        Nhớ nghĩa của từ rồi chọn. Hệ thống dựa vào lựa chọn và tốc độ nhớ của bạn để quyết định cần
        luyện từ này bao nhiêu.
      </p>
      <SortCard key={index} item={item} autoSpeak={autoSpeak} onDecide={decide} />
      <div className="lc-foot">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setDecisions(decisions.slice(0, -1))}
          disabled={!index}
        >
          <Icon name="rotate-ccw" size={14} />
          Quay lại thẻ trước
        </button>
        <span className="muted small">
          Space: lật thẻ · {known} đã biết · {index - known} chưa biết
        </span>
      </div>
    </section>
  )
}
