import { useState } from 'react'
import { Chip } from '../../../components/ui/Controls.jsx'
import { Dialog } from '../../../components/ui/Dialog.jsx'
import { Icon } from '../../../components/ui/Icon.jsx'
import { MODES, MODE_IDS } from '../engine/modeCatalog.js'
import { WORD_COUNTS } from '../services/sessionLoader.js'

function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      className="study-switch"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span className="study-switch-track" aria-hidden="true">
        <i />
      </span>
    </button>
  )
}

// Tùy chọn học: các dạng câu hỏi hệ thống được dùng (tối thiểu 2), số từ mỗi lượt, tự phát âm.
// Bước phân loại bằng thẻ lật luôn chạy trước với từ mới nên không tắt được.
export function LearnSettings({ modeIds, count, autoSpeak, onClose, onApply }) {
  const [modes, setModes] = useState(modeIds)
  const [words, setWords] = useState(count)
  const [voice, setVoice] = useState(autoSpeak)
  const toggle = (id, on) =>
    setModes((current) =>
      on
        ? MODE_IDS.filter((x) => x === id || current.includes(x))
        : current.filter((x) => x !== id),
    )

  return (
    <Dialog
      title="Tùy chọn học"
      description="Thay đổi dạng câu hỏi hoặc số từ sẽ bắt đầu lượt học mới."
      onClose={onClose}
    >
      <ol className="ls-steps">
        <li className="ls-row" data-locked="true">
          <span className="ls-no">1</span>
          <div className="spacer">
            <b>Phân loại bằng thẻ lật</b>
            <p className="muted small">Bắt buộc với từ mới: lật thẻ, chọn Chưa biết / Đã biết.</p>
          </div>
          <Icon name="lock" size={16} className="muted" />
        </li>
        {MODE_IDS.map((id, i) => {
          const on = modes.includes(id)
          return (
            <li key={id} className="ls-row">
              <span className="ls-no">{i + 2}</span>
              <div className="spacer">
                <b>{MODES[id].vi}</b>
                <p className="muted small">{MODES[id].desc}</p>
              </div>
              <Switch
                checked={on}
                label={MODES[id].vi}
                disabled={on && modes.length <= 2}
                onChange={(value) => toggle(id, value)}
              />
            </li>
          )
        })}
      </ol>
      <p className="muted small">
        Bật ít nhất 2 dạng. Mỗi từ được hệ thống chọn dạng câu hỏi trong số này; từ thiếu câu ví dụ
        sẽ tự bỏ dạng cần câu ví dụ.
      </p>
      <div className="ls-row ls-row--plain">
        <div className="spacer">
          <b>Số từ mỗi lượt</b>
        </div>
        <div className="chip-row">
          {WORD_COUNTS.map((n) => (
            <Chip key={n} active={words === n} onClick={() => setWords(n)}>
              {n} từ
            </Chip>
          ))}
        </div>
      </div>
      <div className="ls-row ls-row--plain">
        <div className="spacer">
          <b>Tự phát âm</b>
          <p className="muted small">Đọc từ khi thẻ phân loại hiện ra.</p>
        </div>
        <Switch checked={voice} label="Tự phát âm" onChange={setVoice} />
      </div>
      <div className="dialog-actions">
        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            setModes(MODE_IDS)
            setWords(WORD_COUNTS[1])
            setVoice(true)
          }}
        >
          <Icon name="rotate-ccw" size={14} />
          Mặc định
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onApply({ modeIds: modes, count: words, autoSpeak: voice })}
        >
          Xong
        </button>
      </div>
    </Dialog>
  )
}
