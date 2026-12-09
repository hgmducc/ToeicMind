import { useRef, useState } from 'react'
import { SaveToSetDialog } from './components/SaveToSetDialog.jsx'

// Mở hộp thoại chọn bộ từ và chờ kết quả: const set = await pick('Từ: manager') → bộ đã chọn, hoặc
// null nếu hủy.
// Trả [pick, dialog]; đặt `dialog` vào cây giao diện của component gọi.
export function useSetPicker() {
  const [request, setRequest] = useState(null)
  const resolver = useRef(null)
  const finish = (value) => {
    resolver.current?.(value)
    resolver.current = null
    setRequest(null)
  }
  const pick = (subtitle) =>
    new Promise((resolve) => {
      resolver.current = resolve
      setRequest({ subtitle })
    })
  const dialog = request && (
    <SaveToSetDialog subtitle={request.subtitle} onPick={finish} onClose={() => finish(null)} />
  )
  return [pick, dialog]
}
