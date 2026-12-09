import { api } from '../../../lib/learnerHttp.js'

// Hợp đồng: Controllers/VocabLearningController.cs và MeController.cs (từ vựng cá nhân).
export const getVocabOverview = () => api.get('/vocab/overview')
export const getVocabSetExams = (examSetId) => api.get(`/vocab/sets/${examSetId}/exams`)
export const getVocabWords = (query) => api.get('/vocab/words', query)
export const getStudySession = (query) => api.get('/vocab/study', query)
// grade: 0 Quên, 1 Khó, 2 Nhớ, 3 Dễ — máy chủ tính lịch ôn kế tiếp (SM-2 cải biên).
// kind EASY: từ mới được xếp Dễ ở bước phân loại → máy chủ hẹn 2 lượt kiểm tra lại. Từ đang chờ
// kiểm tra được máy chủ tự chấm như lượt kiểm tra.
export const reviewVocab = (vocabId, grade, kind = 'REVIEW') =>
  api.post(`/vocab/${vocabId}/review`, kind === 'REVIEW' ? { grade } : { grade, kind })

// Người học tự đánh dấu đã thuộc (bỏ đánh dấu = reviewVocab(id, 0): từ về lại Đang học).
export const markVocabKnown = (vocabId) =>
  api.post(`/vocab/${vocabId}/review`, { grade: 3, kind: 'KNOWN' })

// Bộ từ riêng của người học. Id 0 = nhóm "Từ đã lưu trước đây" (từ lưu trước khi có bộ riêng, không
// đổi tên/xóa được).
export const getMySets = () => api.get('/me/vocabulary/sets')
export const createMySet = (name) => api.post('/me/vocabulary/sets', { name })
export const renameMySet = (id, name) => api.put(`/me/vocabulary/sets/${id}`, { name })
export const deleteMySet = (id) => api.del(`/me/vocabulary/sets/${id}`)

// query.setId lọc theo bộ; body.userVocabSetId (bắt buộc) là bộ nhận từ.
export const getMyVocab = (query) => api.get('/me/vocabulary', query)
export const saveMyVocab = (body) => api.post('/me/vocabulary', body)
export const deleteMyVocab = (userVocabId) => api.del(`/me/vocabulary/${userVocabId}`)
