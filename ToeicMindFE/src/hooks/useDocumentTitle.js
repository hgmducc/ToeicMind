// Đặt tiêu đề tab trình duyệt
import { useEffect } from 'react'

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ToeicMind` : 'ToeicMind'
  }, [title])
}
