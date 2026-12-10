import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { NewsPost } from '../types/news'
import { newsService } from '../services/newsService'
import { sampleNewsPosts } from '../data/samples'
import { isLocalhost } from '../utils/env'

const getLocalNewsFallback = (category?: string): NewsPost[] => {
  const publishedSamples = sampleNewsPosts.filter(p => p.status?.toLowerCase() !== 'draft')
  if (!category || category === 'all') return [...publishedSamples]
  return publishedSamples.filter(p => p.category === category)
}

const getHttpStatus = (err: unknown): number | undefined => {
  if (!err || typeof err !== 'object') return undefined
  const anyErr = err as { status?: unknown; response?: { status?: unknown } }
  const status = anyErr.status ?? anyErr.response?.status
  return typeof status === 'number' ? status : undefined
}

export const useNewsStore = defineStore('news', () => {
  const posts = ref<NewsPost[]>([])
  const currentPost = ref<NewsPost | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  let detailRequestSeq = 0

  const clearCurrentPost = () => {
    detailRequestSeq++
    currentPost.value = null
  }

  const fetchNews = async (category?: string, page: number = 1, limit: number = 20) => {
    isLoading.value = true
    error.value = null
    try {
      const res = await newsService.getNews(category, page, limit)
      const data = (res.data || []).filter(p => p.status?.toLowerCase() !== 'draft')
      posts.value = data.length === 0 && isLocalhost() ? getLocalNewsFallback(category) : data
      return posts.value
    } catch (err: any) {
      if (isLocalhost() && !getHttpStatus(err)) {
        posts.value = getLocalNewsFallback(category)
        return posts.value
      }
      error.value = err?.message || 'Không thể tải bản tin từ máy chủ'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const fetchNewsDetail = async (id: string) => {
    const requestSeq = ++detailRequestSeq
    isLoading.value = true
    error.value = null
    currentPost.value = null
    try {
      const res = await newsService.getNewsDetail(id)
      const post = res.data || null

      if (!post || post.status?.toLowerCase() === 'draft') {
        if (requestSeq === detailRequestSeq) {
          currentPost.value = null
        }
        posts.value = posts.value.filter(p => p.id !== id)
        return null
      }

      if (requestSeq !== detailRequestSeq) {
        return null
      }

      currentPost.value = post
      // Cập nhật viewsCount trong danh sách posts nếu có
      const found = posts.value.find(p => p.id === id)
      if (found) {
        found.viewsCount = currentPost.value.viewsCount
      }
      return currentPost.value
    } catch (err: any) {
      if (requestSeq === detailRequestSeq) {
        currentPost.value = null
      }
      const httpStatus = getHttpStatus(err)

      if (httpStatus !== undefined) {
        if (httpStatus === 404 || httpStatus === 403 || httpStatus === 410) {
          posts.value = posts.value.filter(p => p.id !== id)
        }
        if (requestSeq === detailRequestSeq) {
          error.value = err?.message || 'Không thể tải chi tiết bản tin'
        }
        throw err
      }

      // Chỉ fallback dữ liệu mẫu trên localhost khi không kết nối được BE (lỗi mạng offline)
      if (isLocalhost()) {
        const fallback = sampleNewsPosts.find(p => p.id === id && p.status?.toLowerCase() !== 'draft') || null
        if (requestSeq === detailRequestSeq) {
          currentPost.value = fallback
        }
        return requestSeq === detailRequestSeq ? fallback : null
      }

      if (requestSeq === detailRequestSeq) {
        error.value = err?.message || 'Không thể tải chi tiết bản tin'
      }
      throw err
    } finally {
      if (requestSeq === detailRequestSeq) {
        isLoading.value = false
      }
    }
  }

  return {
    posts,
    currentPost,
    isLoading,
    error,
    clearCurrentPost,
    fetchNews,
    fetchNewsDetail
  }
})
