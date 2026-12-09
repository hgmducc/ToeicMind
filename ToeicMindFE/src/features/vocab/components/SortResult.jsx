import { Icon } from '../../../components/ui/Icon.jsx'
import { SORTS } from '../engine/lesson.js'
import { idOf } from '../engine/text.js'

// Kết quả bước phân loại: hệ thống xếp mỗi từ mới vào Khó / Vừa / Dễ và cho biết sẽ luyện gì tiếp.
export function SortResult({ items, sorts, reviewCount, questionCount, onStart }) {
  const groups = ['hard', 'medium', 'easy'].map((key) => ({
    ...SORTS[key],
    words: items.filter((item) => sorts[idOf(item.word)]?.sort === key),
  }))
  return (
    <section className="lc-card" aria-labelledby="sorted-title">
      <div className="lc-head">
        <h2 className="lc-title" id="sorted-title" tabIndex={-1}>
          Hệ thống đã phân loại {items.length} từ mới
        </h2>
      </div>
      <p className="muted small lc-note">
        Dựa trên lựa chọn và thời gian bạn nhớ ra nghĩa. Từ Dễ không luyện ở lượt này mà được kiểm
        tra lại ở 2 lần học tới; sai thì hệ thống đánh giá lại từ đó.
      </p>
      <div className="sr-groups">
        {groups.map((group) => (
          <div key={group.key} className="sr-group" data-tone={group.tone}>
            <p className="sr-head">
              <b>{group.words.length}</b> {group.label}
              <span className="muted small"> · {group.hint}</span>
            </p>
            {group.words.length > 0 && (
              <p className="sr-words">
                {group.words.map((item) => (
                  <span key={idOf(item.word)} className="sr-word">
                    {item.word.lemma}
                  </span>
                ))}
              </p>
            )}
          </div>
        ))}
      </div>
      {reviewCount > 0 && (
        <p className="muted small">Lượt này còn có {reviewCount} từ ôn tập / kiểm tra lại.</p>
      )}
      <div className="vq-row">
        <button type="button" className="btn btn-primary" onClick={onStart}>
          {questionCount ? (
            <>Bắt đầu luyện tập · {questionCount} câu (Enter)</>
          ) : (
            'Xem kết quả (Enter)'
          )}
          <Icon name="arrow-right" size={16} />
        </button>
      </div>
    </section>
  )
}
