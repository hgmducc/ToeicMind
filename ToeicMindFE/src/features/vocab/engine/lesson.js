import { GROUP_MODE, MODES } from './modeCatalog.js'
import { planSession } from './planner.js'
import { evaluateWord, levelFromProgress } from './scoring.js'
import { idOf, lettersOf, shuffle } from './text.js'

// Một lượt học gồm hai bước:
//  1. Phân loại (bắt buộc với từ mới): thẻ lật kiểu Quizlet, người học bấm "Chưa biết" / "Đã biết".
// Hệ thống xếp loại từ lựa chọn đó cộng thời gian nhớ ra: Khó (3 dạng câu hỏi), Vừa (2 dạng), Dễ
// (bỏ qua lượt này).
// 2. Luyện tập: các dạng câu hỏi do hệ thống chọn; độ quen thuộc (điểm gửi lịch ôn) do hệ thống
// chấm.
// Từ Dễ được kiểm tra lại ở 2 lần học tới (mỗi lần 1 câu, dạng chấm khách quan); sai thì hệ thống
// đánh giá lại ngay bằng 2 câu nữa.

export const SORTS = {
  hard: { key: 'hard', label: 'Khó', tone: 'danger', modes: 3, hint: 'Học kỹ với 3 dạng câu hỏi' },
  medium: {
    key: 'medium',
    label: 'Vừa',
    tone: 'warning',
    modes: 2,
    hint: 'Luyện thêm 2 dạng câu hỏi',
  },
  easy: {
    key: 'easy',
    label: 'Dễ',
    tone: 'success',
    modes: 0,
    hint: 'Bỏ qua lượt này, kiểm tra lại ở 2 lần học tới',
  },
}

// Thời gian nhớ ra nghĩa (ms) để một từ "Đã biết" được xếp Dễ: 3,5 giây + 150 ms mỗi chữ cái.
export const EASY_BASE_MS = 3500
export const EASY_PER_CHAR_MS = 150
export const easyLimit = (lemma) => EASY_BASE_MS + EASY_PER_CHAR_MS * lettersOf(lemma).length

// known: người học bấm "Đã biết"; ms: thời gian tới lúc lật thẻ hoặc trả lời (lấy cái đến trước).
export function sortWord({ known, ms, lemma }) {
  if (!known) return 'hard'
  return ms <= easyLimit(lemma) ? 'easy' : 'medium'
}

// Kiểm tra lại cần một câu riêng, chấm khách quan: không dùng thẻ nhớ (tự chấm), đúng/sai (đoán mò
// 50%) hay ghép cặp (loại trừ dần).
export const CHECK_EXCLUDED = ['flash', 'tf', 'match']
export const CHECK_MIN_LEVEL = 1
export const FOLLOW_UP_COUNT = 2

// Số dạng câu hỏi của một từ trong bước luyện tập.
export function modeCountFor(item, sort, rng = Math.random) {
  if (item.kind === 'CHECK') return 1
  if (item.kind === 'NEW') return SORTS[sort]?.modes ?? 3
  return 2 + Math.floor(rng() * 2)
}

// Lập bước luyện tập sau khi phân loại. Từ Dễ không vào bước này.
// @param {object} options
// @param {Array} options.items  thẻ của lượt [{ word, contexts, kind: NEW|REVIEW|CHECK }]
// @param {object} options.sorts kết quả phân loại theo id từ: { [id]: { sort } }
// @param {object} options.config { modeIds, diff }
export function planLearning({ items, env, sorts = {}, config, rng = Math.random }) {
  const learn = items.filter(
    (item) => item.kind !== 'NEW' || sorts[idOf(item.word)]?.sort !== 'easy',
  )
  const levelOf = (item) => {
    const base = config.diff === 'auto' ? levelFromProgress(item.word) : config.diff
    return item.kind === 'CHECK' ? Math.max(CHECK_MIN_LEVEL, base) : base
  }
  const { slots, plans } = planSession({
    items: learn,
    env,
    modeIds: config.modeIds,
    rng,
    levelOf,
    countOf: (item) => modeCountFor(item, sorts[idOf(item.word)]?.sort, rng),
    allowed: (item, mode) => item.kind !== 'CHECK' || !CHECK_EXCLUDED.includes(mode),
  })
  return {
    slots,
    plans: plans.map((plan) => ({ ...plan, check: plan.item.kind === 'CHECK', reeval: false })),
  }
}

// Dạng câu hỏi để đánh giá lại một từ vừa sai khi kiểm tra: khác dạng đã làm, ưu tiên dạng chấm
// khách quan.
export function followUpModes({
  item,
  env,
  modeIds,
  used = [],
  count = FOLLOW_UP_COUNT,
  rng = Math.random,
}) {
  const eligible = modeIds.filter(
    (id) => id !== GROUP_MODE && MODES[id] && MODES[id].eligible(item, env),
  )
  const fresh = shuffle(
    eligible.filter((id) => !used.includes(id)),
    rng,
  )
  const objective = fresh.filter((id) => !CHECK_EXCLUDED.includes(id))
  const ordered = [...objective, ...fresh.filter((id) => CHECK_EXCLUDED.includes(id))]
  return ordered.slice(0, count)
}

// Chấm độ quen thuộc của một từ theo loại kế hoạch:
// - kiểm tra lại: chỉ câu kiểm tra; - đánh giá lại sau khi kiểm tra sai: chỉ các câu sau câu kiểm
// tra; - còn lại: mọi câu.
export function evaluatePlan(plan, records = []) {
  if (plan.reeval) return evaluateWord(records.slice(1))
  if (plan.check) return evaluateWord(records.slice(0, 1))
  return evaluateWord(records)
}

// Kế hoạch đã xong khi làm đủ số câu. Kiểm tra sai thì phiên học nối thêm câu đánh giá lại
// (withFollowUp) nên chưa xong.
export const isPlanComplete = (plan, records = []) => records.length >= plan.modes.length

// Từ vừa sai khi kiểm tra lại: thêm các câu đánh giá lại vào kế hoạch và vào hàng đợi câu hỏi.
// Câu đầu chèn cách câu hiện tại vài câu (tránh nhớ ngắn hạn), các câu sau ở cuối lượt.
export const FOLLOW_UP_GAP = 3
export function withFollowUp({ slots, plans, plan, modes, index }) {
  if (!modes.length) return { slots, plans, plan }
  const updated = { ...plan, reeval: true, modes: [...plan.modes, ...modes] }
  const extra = modes.map((mode, i) => ({
    key: `f-${plan.id}-${i}`,
    mode,
    round: -1,
    items: [plan.item],
  }))
  const at = Math.min(index + 1 + FOLLOW_UP_GAP, slots.length)
  const nextSlots = [...slots.slice(0, at), extra[0], ...slots.slice(at), ...extra.slice(1)]
  return {
    slots: nextSlots,
    plans: plans.map((p) => (p.id === plan.id ? updated : p)),
    plan: updated,
  }
}
