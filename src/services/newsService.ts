import api from './api'
import type { ApiResponse } from '../types/api'
import type { NewsPost } from '../types/news'

const ALLOWED_PUBLIC_CATEGORIES = new Set(['all', 'patch', 'devlog'])

export const newsService = {
  // Lấy danh sách bản tin công khai (chỉ gửi category thuộc whitelist all|patch|devlog)
  getNews(category?: string) {
    const normalized = (category || 'all').trim().toLowerCase()
    const safeCategory = ALLOWED_PUBLIC_CATEGORIES.has(normalized) ? normalized : 'all'
    const params: Record<string, string> = {}
    if (safeCategory !== 'all') {
      params.category = safeCategory
    }
    return api.get<any, ApiResponse<NewsPost[]>>('/api/news', { params })
  },

  // Chi tiết bài viết (BE tự động tăng viewsCount)
  getNewsDetail(id: string) {
    return api.get<any, ApiResponse<NewsPost>>(`/api/news/${encodeURIComponent(id)}`)
  }
}
