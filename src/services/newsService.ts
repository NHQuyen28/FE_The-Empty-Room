import api from './api'
import type { ApiResponse } from '../types/api'
import type { NewsPost } from '../types/news'

export const newsService = {
  // Lấy danh sách bản tin công khai (đã xuất bản)
  getNews(category?: string, page: number = 1, limit: number = 20) {
    const params: Record<string, any> = { page, limit }
    if (category && category !== 'all') {
      params.category = category
    }
    return api.get<any, ApiResponse<NewsPost[]>>('/api/news', { params })
  },

  // Chi tiết bài viết (BE tự động tăng viewsCount)
  getNewsDetail(id: string) {
    return api.get<any, ApiResponse<NewsPost>>(`/api/news/${id}`)
  }
}
