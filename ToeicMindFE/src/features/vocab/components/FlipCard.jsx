import { Icon } from '../../../components/ui/Icon.jsx'
import { speak } from '../../../lib/speech.js'

// Phiên âm Anh–Mỹ / Anh–Anh, mỗi dòng có nút đọc. Từ không có IPA vẫn có nút đọc giọng Mỹ.
export function Pronunciations({ word }) {
  const rows = [['US', word.ipaUs, 'en-US']]
  if (word.ipaUk) rows.push(['UK', word.ipaUk, 'en-GB'])
  return (
    <span className="fc-ipa">
      {rows.map(([label, ipa, lang]) => (
        <button
          key={label}
          type="button"
          className="fc-say"
          data-accent={label}
          onClick={(event) => {
            event.stopPropagation()
            speak(word.lemma, lang)
          }}
          aria-label={`Phát âm ${word.lemma} giọng ${label === 'US' ? 'Mỹ' : 'Anh'}`}
        >
          <Icon name="volume" size={15} />
          <span>{ipa ? `/${ipa}/` : label}</span>
        </button>
      ))}
    </span>
  )
}

// Thẻ lật: mặt trước là từ + phát âm, mặt sau là nghĩa + câu ví dụ. Không có ảnh.
// Nút lật phủ cả thẻ; nút phát âm nằm trên nút lật (không lồng phần tử tương tác).
export function FlipCard({ word, example, flipped, onFlip, label = 'Lật thẻ' }) {
  return (
    <div className="fc" data-flipped={flipped ? 'true' : 'false'}>
      <button
        type="button"
        className="fc-hit"
        onClick={onFlip}
        aria-label={`${label}: ${flipped ? 'xem từ' : 'xem nghĩa'}`}
        aria-pressed={flipped}
      />
      {flipped ? (
        <div className="fc-face">
          <p className="fc-meaning">{word.meaningVi}</p>
          <p className="fc-word-sm">
            <b>{word.lemma}</b> <span className="muted">({word.posCode})</span>
          </p>
          {word.definitionEn && <p className="muted small fc-def">{word.definitionEn}</p>}
          {example?.en && (
            <p className="fc-example">
              {example.en}
              {example.vi && <span className="muted">{example.vi}</span>}
            </p>
          )}
        </div>
      ) : (
        <div className="fc-face">
          <p className="fc-word">
            {word.lemma} {word.posCode && <span className="fc-pos">({word.posCode})</span>}
          </p>
          <Pronunciations word={word} />
          <p className="muted small fc-tap">Nhấn để xem nghĩa</p>
        </div>
      )}
    </div>
  )
}
