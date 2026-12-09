// Phát âm từ tiếng Anh bằng giọng đọc của trình duyệt (không phụ thuộc dịch vụ ngoài).
// lang: 'en-US' (mặc định) hoặc 'en-GB' cho cách đọc Anh–Anh.
export function speak(text, lang = 'en-US') {
  try {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang
    utterance.rate = 0.9
    speechSynthesis.cancel()
    speechSynthesis.speak(utterance)
  } catch {
    /* Trình duyệt không hỗ trợ giọng đọc. */
  }
}

export function stopSpeaking() {
  try {
    speechSynthesis.cancel()
  } catch {
    /* Bỏ qua. */
  }
}
