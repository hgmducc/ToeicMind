import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Pill, ProgressBar } from '../../components/ui/Badges.jsx'
import { Icon } from '../../components/ui/Icon.jsx'
import { useHotkeys } from '../../hooks/useHotkeys.js'
import { stopSpeaking } from '../../lib/speech.js'
import { useConfirm } from '../../providers/confirmContext.js'
import { useToast } from '../../providers/toastContext.js'
import { SessionFeedback } from './components/SessionFeedback.jsx'
import { SessionSummary } from './components/SessionSummary.jsx'
import { SortDeck } from './components/SortDeck.jsx'
import { SortResult } from './components/SortResult.jsx'
import {
  SORTS,
  evaluatePlan,
  followUpModes,
  isPlanComplete,
  planLearning,
  withFollowUp,
} from './engine/lesson.js'
import { MODES } from './engine/modeCatalog.js'
import { adaptLevel, classify, evaluateWord, levelFromProgress } from './engine/scoring.js'
import { idOf } from './engine/text.js'
import { MODE_VIEWS } from './modes/index.js'
import { reviewVocab } from './services/vocabApi.js'

const KIND_LABEL = {
  NEW: ['Từ mới', 'accent'],
  REVIEW: ['Ôn lại', 'warning'],
  CHECK: ['Kiểm tra lại', 'accent'],
}
const STAGES = [
  ['sort', 'Phân loại'],
  ['learn', 'Luyện tập'],
  ['done', 'Kết quả'],
]

// Độ khó của một câu: theo tiến độ đã lưu của từ; ở chế độ tự động còn tăng khi từ đó vừa đúng
// nhanh, giảm khi vừa sai.
function levelForSlot(slot, results, diff) {
  if (!slot) return 0
  const levels = slot.items.map((item) => {
    if (diff !== 'auto') return diff
    const base = adaptLevel(levelFromProgress(item.word), results[idOf(item.word)] || [])
    return item.kind === 'CHECK' && !(results[idOf(item.word)] || []).length
      ? Math.max(1, base)
      : base
  })
  return Math.round(levels.reduce((sum, value) => sum + value, 0) / levels.length)
}

const Dots = ({ level }) => (
  <span className="vq-dots" role="img" aria-label={`Độ khó ${level + 1}/4`}>
    {[0, 1, 2, 3].map((i) => (
      <i key={i} data-on={i <= level ? 'true' : 'false'} />
    ))}
  </span>
)

function Stepper({ stage }) {
  const current = stage === 'sorted' ? 'sort' : stage
  const at = STAGES.findIndex(([key]) => key === current)
  return (
    <ol className="lc-stepper" aria-label="Các bước của lượt học">
      {STAGES.map(([key, label], i) => (
        <li
          key={key}
          data-state={i < at ? 'done' : i === at ? 'current' : 'todo'}
          aria-current={i === at ? 'step' : undefined}
        >
          <span>{i < at ? <Icon name="check" size={12} /> : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  )
}

// Một lượt học: (1) phân loại từ mới bằng thẻ lật → (2) luyện tập bằng các dạng câu hỏi hệ thống
// chọn → (3) kết quả.
// Từ ôn lại và từ đến lượt kiểm tra lại bỏ qua bước 1. Độ quen thuộc gửi lịch ôn luôn do hệ thống
// chấm từ câu trả lời.
export default function VocabSession({
  prepared,
  config,
  autoSpeak,
  onRestart,
  header,
  homeLink,
  wordsLink,
}) {
  const { items, env } = prepared
  const navigate = useNavigate()
  const confirm = useConfirm()
  const toast = useToast()
  const newItems = useMemo(() => items.filter((item) => item.kind === 'NEW'), [items])
  const [lesson, setLesson] = useState(() =>
    newItems.length ? { slots: [], plans: [] } : planLearning({ items, env, config }),
  )
  const [stage, setStage] = useState(() =>
    newItems.length ? 'sort' : lesson.slots.length ? 'learn' : 'done',
  )
  const [sorts, setSorts] = useState({})
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState('ask')
  const [feedback, setFeedback] = useState(null)
  const [results, setResults] = useState({})
  const [saved, setSaved] = useState({})
  const [startedAt] = useState(() => Date.now())
  const lessonRef = useRef(lesson)
  const resultsRef = useRef({})
  const answeredRef = useRef(false)
  const chainsRef = useRef({})
  const nextRef = useRef(null)
  const { slots, plans } = lesson
  const planById = useMemo(() => new Map(plans.map((plan) => [plan.id, plan])), [plans])
  const totalQuestions = useMemo(
    () => slots.reduce((sum, slot) => sum + slot.items.length, 0),
    [slots],
  )

  const slot = slots[index]
  // Độ khó chốt một lần khi vào câu (không đổi khi vừa trả lời xong).
  const [level, setLevel] = useState(() => levelForSlot(lesson.slots[0], {}, config.diff))
  const updateLesson = (next) => {
    lessonRef.current = next
    setLesson(next)
  }
  const enterSlot = (target) => {
    answeredRef.current = false
    setIndex(target)
    const next = lessonRef.current.slots[target]
    if (next) setLevel(levelForSlot(next, resultsRef.current, config.diff))
  }

  useEffect(() => () => stopSpeaking(), [])
  useEffect(() => {
    if (phase === 'feedback') nextRef.current?.focus()
  }, [phase, index])

  const markSaved = (id, value) =>
    setSaved((current) => ({ ...current, [id]: { ...current[id], ...value } }))

  // Ghi một kết quả lên máy chủ. Các lần ghi của cùng một từ chạy tuần tự (kiểm tra sai rồi đánh
  // giá lại = 2 lần ghi).
  // Từ chưa đến hạn (luyện tự do) giữ nguyên lịch ôn.
  const saveWord = useCallback((id, item, grade, kind = 'REVIEW') => {
    if (!(item.kind === 'NEW' || item.kind === 'CHECK' || item.word.isDue)) {
      markSaved(id, { state: 'skipped', grade, kind })
      return
    }
    markSaved(id, { state: 'saving', grade, kind, item })
    const run = () =>
      reviewVocab(item.word.vocabId, grade, kind).then(
        (result) => markSaved(id, { state: 'saved', grade, kind, result }),
        (error) => markSaved(id, { state: 'failed', grade, kind, error: error.message }),
      )
    chainsRef.current[id] = (chainsRef.current[id] || Promise.resolve()).then(run, run)
  }, [])

  function retrySave() {
    for (const [id, entry] of Object.entries(saved)) {
      if (entry.state === 'failed' && entry.item) saveWord(id, entry.item, entry.grade, entry.kind)
    }
  }

  function finishSort(result) {
    setSorts(result)
    for (const item of newItems) {
      const id = idOf(item.word)
      if (result[id]?.sort === 'easy') saveWord(id, item, 3, 'EASY')
    }
    const next = planLearning({ items, env, sorts: result, config })
    updateLesson(next)
    setLevel(levelForSlot(next.slots[0], {}, config.diff))
    setIndex(0)
    setStage('sorted')
  }

  function startLearning() {
    if (!lessonRef.current.slots.length) {
      setStage('done')
      return
    }
    answeredRef.current = false
    setPhase('ask')
    setStage('learn')
  }
  useHotkeys((event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      startLearning()
    }
  }, stage === 'sorted')

  function advance() {
    setFeedback(null)
    if (index + 1 >= lessonRef.current.slots.length) {
      answeredRef.current = false
      setStage('done')
      return
    }
    enterSlot(index + 1)
    setPhase('ask')
  }

  function submit(entries, extra) {
    if (answeredRef.current) return
    answeredRef.current = true
    const next = { ...resultsRef.current }
    let current = lessonRef.current
    const outcomes = entries.map((entry) => {
      const id = idOf(entry.item.word)
      const record = {
        mode: slot.mode,
        level,
        ms: Math.round(entry.ms || 0),
        hint: !!entry.hint,
        cls: classify({
          ok: entry.ok,
          ms: entry.ms,
          hint: entry.hint,
          cls: entry.cls,
          mode: slot.mode,
          level,
          lemma: entry.item.word.lemma,
        }),
      }
      next[id] = [...(next[id] || []), record]
      let plan = current.plans.find((p) => p.id === id)
      let check = null
      if (plan.check && next[id].length === 1) {
        // Lượt kiểm tra lại: máy chủ tự chấm như lượt kiểm tra. Sai thì đánh giá lại ngay bằng các
        // câu khác dạng.
        saveWord(id, plan.item, evaluateWord([record]).grade)
        check = {
          passed: record.cls !== 'wrong',
          remaining: plan.item.word.pendingChecks || 1,
          followUp: 0,
        }
        if (!check.passed) {
          const modes = followUpModes({
            item: plan.item,
            env,
            modeIds: config.modeIds,
            used: [slot.mode],
          })
          current = withFollowUp({ ...current, plan, modes, index })
          plan = current.plan
          check.followUp = modes.length
        }
      }
      const complete = isPlanComplete(plan, next[id])
      const evaluation = complete ? evaluatePlan(plan, next[id]) : null
      if (complete && plan.reeval) saveWord(id, plan.item, evaluation.grade)
      else if (complete && !plan.check) saveWord(id, plan.item, evaluation.grade)
      return {
        id,
        item: entry.item,
        record,
        note: entry.note,
        position: next[id].length,
        total: plan.modes.length,
        complete,
        evaluation,
        check,
      }
    })
    resultsRef.current = next
    setResults(next)
    if (current !== lessonRef.current) updateLesson({ slots: current.slots, plans: current.plans })
    // Thẻ tự chấm không cần bảng phản hồi, trừ khi vừa hoàn tất một từ (để thấy độ quen thuộc).
    if (MODES[slot.mode].self && outcomes.every((o) => !o.complete && !o.check)) {
      advance()
      return
    }
    setFeedback({ slot, outcomes, extra })
    setPhase('feedback')
  }

  const next = () => {
    if (answeredRef.current) advance()
  }
  useHotkeys(
    (event) => {
      if (event.key === 'Enter') {
        event.preventDefault()
        next()
      }
    },
    stage === 'learn' && phase === 'feedback',
  )

  // Câu không dựng được (thiếu đáp án gây nhiễu…): bỏ qua, không ghi kết quả.
  const skipRef = useRef(null)
  // useLayoutEffect: cập nhật trước khi effect của component con (dạng câu hỏi) gọi onSkip ở cùng
  // lượt vẽ.
  useLayoutEffect(() => {
    skipRef.current = () => {
      toast('Không hiển thị được câu này, đã bỏ qua.', 'error')
      advance()
    }
  })
  const skip = useCallback(() => skipRef.current?.(), [])

  async function leave() {
    if (stage === 'done') {
      navigate(homeLink)
      return
    }
    const ok = await confirm({
      title: 'Thoát lượt học?',
      danger: true,
      okLabel: 'Thoát',
      message:
        'Từ đã phân loại Dễ và từ đã làm đủ câu đã được lưu. Từ đang làm dở sẽ không được tính.',
    })
    if (ok) navigate(homeLink)
  }

  const easyCount = Object.values(sorts).filter((s) => s.sort === 'easy').length
  const doneWords =
    easyCount + plans.filter((plan) => isPlanComplete(plan, results[plan.id])).length
  const counters = (
    <p className="lc-counters" aria-label="Thống kê lượt học">
      <span data-tone="new">
        <b>{newItems.length}</b> Từ mới
      </span>
      <span data-tone="done">
        <b>{doneWords}</b> Đã học
      </span>
      <span data-tone="review">
        <b>{items.length - newItems.length}</b> Ôn tập
      </span>
    </p>
  )
  const top = (
    <div className="lc-top">
      <button type="button" className="btn btn-outline btn-sm" onClick={leave}>
        <Icon name="chevron-left" size={14} />
        Thoát
      </button>
      {header}
    </div>
  )

  if (stage === 'done') {
    return (
      <div className="lc-session">
        {top}
        <Stepper stage="done" />
        <SessionSummary
          items={items}
          plans={plans}
          results={results}
          saved={saved}
          sorts={sorts}
          startedAt={startedAt}
          onRestart={onRestart}
          onRetrySave={retrySave}
          homeLink={homeLink}
          wordsLink={wordsLink}
        />
      </div>
    )
  }

  if (stage === 'sort' || stage === 'sorted') {
    return (
      <div className="lc-session">
        {top}
        <Stepper stage={stage} />
        {stage === 'sort' ? (
          <SortDeck items={newItems} autoSpeak={autoSpeak} onDone={finishSort} />
        ) : (
          <SortResult
            items={newItems}
            sorts={sorts}
            reviewCount={items.length - newItems.length}
            questionCount={totalQuestions}
            onStart={startLearning}
          />
        )}
        {counters}
      </div>
    )
  }

  const View = MODE_VIEWS[slot.mode]
  const answered = Object.values(results).reduce((sum, list) => sum + list.length, 0)
  const single = slot.items.length === 1
  const word = slot.items[0]
  const wordResults = results[idOf(word.word)] || []
  const plan = planById.get(idOf(word.word))
  const [kindLabel, kindTone] = KIND_LABEL[word.kind] || KIND_LABEL.REVIEW
  const sort = sorts[idOf(word.word)]?.sort

  return (
    <div className="lc-session">
      {top}
      <Stepper stage="learn" />
      <ProgressBar value={(answered * 100) / totalQuestions} label="Tiến độ luyện tập" />
      <div
        className={`lc-card${single ? '' : ' lc-card--wide'}`}
        data-mode={slot.mode}
        data-kind={single ? word.kind : 'GROUP'}
        data-word={single ? idOf(word.word) : undefined}
      >
        <div className="lc-modes" aria-label="Các dạng câu hỏi của từ này">
          {single && plan ? (
            plan.modes.map((mode, i) => (
              <span
                key={`${mode}-${i}`}
                className="lc-mode"
                data-state={
                  i < wordResults.length ? 'done' : i === wordResults.length ? 'current' : 'todo'
                }
              >
                {MODES[mode].vi}
              </span>
            ))
          ) : (
            <span className="lc-mode" data-state="current">
              {MODES[slot.mode].vi} · {slot.items.length} từ
            </span>
          )}
        </div>
        <div className="vq-meta">
          {single && <Pill tone={kindTone}>{kindLabel}</Pill>}
          {single && sort && <Pill tone={SORTS[sort].tone}>Phân loại: {SORTS[sort].label}</Pill>}
          {single && plan?.reeval && wordResults.length >= 1 && (
            <Pill tone="danger">Đánh giá lại</Pill>
          )}
          <span className="muted small">
            Độ khó <Dots level={level} />
          </span>
        </div>
        <div className="vq-body">
          <View
            key={slot.key}
            item={word}
            items={slot.items}
            level={level}
            env={env}
            onAnswer={(result) => submit([{ item: word, ...result }])}
            onGroup={(list, extra) => submit(list, extra)}
            onSkip={skip}
          />
        </div>
        {phase === 'feedback' && feedback && (
          <div className="vq-feedback">
            <SessionFeedback feedback={feedback} resultsOf={(id) => resultsRef.current[id] || []} />
            <div className="vq-row">
              <button ref={nextRef} type="button" className="btn btn-primary" onClick={next}>
                {index + 1 < slots.length ? 'Câu tiếp (Enter)' : 'Xem kết quả (Enter)'}
                <Icon name="arrow-right" size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
      {counters}
    </div>
  )
}
