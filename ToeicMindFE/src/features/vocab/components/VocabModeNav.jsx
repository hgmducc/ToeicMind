import { Link } from 'react-router-dom'
import { Icon } from '../../../components/ui/Icon.jsx'

// Chuyển giữa "Xem từ" (thẻ lật xem tự do + danh sách) và "Học" (phân loại rồi luyện tập) của cùng
// một phạm vi.
export function VocabModeNav({ current, scope }) {
  const query = new URLSearchParams(scope).toString()
  const items = [
    { key: 'words', label: 'Xem từ', icon: 'eye', to: `/vocab/words${query ? `?${query}` : ''}` },
    { key: 'learn', label: 'Học', icon: 'book', to: `/vocab/play${query ? `?${query}` : ''}` },
  ]
  return (
    <nav className="seg-tabs vm-nav" aria-label="Chế độ từ vựng">
      {items.map((item) => (
        <Link
          key={item.key}
          to={item.to}
          className="seg-tab"
          data-active={current === item.key ? 'true' : 'false'}
          aria-current={current === item.key ? 'page' : undefined}
        >
          <Icon name={item.icon} size={15} />
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
