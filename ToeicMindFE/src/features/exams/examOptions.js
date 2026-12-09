// Tùy chọn khi Luyện thi (lưu trên máy): tự phát âm thanh hướng dẫn, tự chuyển câu khi hết audio
// (mặc định bật), tắt hướng dẫn (mặc định tắt).
const KEY = 'toeicmind_fe_exam_options'
const DEFAULTS = Object.freeze({ autoDirections: true, autoNext: true, skipDirections: false })

export function readExamOptions(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(KEY) || '{}') || {}
    return {
      autoDirections: saved.autoDirections ?? DEFAULTS.autoDirections,
      autoNext: saved.autoNext ?? DEFAULTS.autoNext,
      skipDirections: saved.skipDirections ?? DEFAULTS.skipDirections,
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export function writeExamOptions(options, storage = globalThis.localStorage) {
  try {
    storage.setItem(
      KEY,
      JSON.stringify({
        autoDirections: !!options.autoDirections,
        autoNext: !!options.autoNext,
        skipDirections: !!options.skipDirections,
      }),
    )
  } catch {
    /* Storage bị chặn. */
  }
}

// Lựa chọn tắt hướng dẫn được chốt theo từng lượt: vị trí đã lưu là số thứ tự bước nên danh sách
// bước không được đổi giữa chừng.
export function attemptSkipsDirections(attemptId, preferred, storage = globalThis.localStorage) {
  try {
    const key = `toeicmind_fe_exam_nodir_${attemptId}`
    const saved = storage.getItem(key)
    if (saved !== null) return saved === '1'
    // Lượt đã làm dở từ trước (chưa chốt lựa chọn) vẫn giữ các bước hướng dẫn.
    const value = preferred && !readPosition(attemptId, storage)
    storage.setItem(key, value ? '1' : '0')
    return value
  } catch {
    return preferred
  }
}

// Tùy chọn khi Luyện tập (lưu trên máy): instantAnswer = hiện đáp án + giải thích ngay sau khi chọn
// (mặc định bật).
// Tắt: chỉ lưu lựa chọn (đổi được), xem đáp án từng câu bằng nút "Xem đáp án" hoặc xem tất cả sau
// khi kết thúc.
const PRACTICE_KEY = 'toeicmind_fe_practice_options'

export function readPracticeOptions(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(PRACTICE_KEY) || '{}') || {}
    return { instantAnswer: saved.instantAnswer ?? true }
  } catch {
    return { instantAnswer: true }
  }
}

export function writePracticeOptions(options, storage = globalThis.localStorage) {
  try {
    storage.setItem(PRACTICE_KEY, JSON.stringify({ instantAnswer: !!options.instantAnswer }))
  } catch {
    /* Storage bị chặn. */
  }
}

// Vị trí đang làm của một lượt thi để vào lại đúng nhóm câu sau khi tải lại trang.
export const positionKey = (attemptId) => `toeicmind_fe_exam_pos_${attemptId}`

export function readPosition(attemptId, storage = globalThis.localStorage) {
  try {
    const value = Number(storage.getItem(positionKey(attemptId)))
    return Number.isInteger(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}
export function writePosition(attemptId, value, storage = globalThis.localStorage) {
  try {
    if (value === null) storage.removeItem(positionKey(attemptId))
    else storage.setItem(positionKey(attemptId), String(value))
  } catch {
    /* Bỏ qua. */
  }
}
