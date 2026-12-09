import { api } from '../../../lib/learnerHttp.js'

// Hợp đồng: GrammarController (UC-18). Mỗi chủ điểm một bài học; article null = "Đang cập nhật".
// Mã chủ điểm là categoryId của phân loại Part 5.
export const getGrammarTopicArticle = (categoryId) =>
  api.get(`/grammar/topics/${categoryId}/article`)
