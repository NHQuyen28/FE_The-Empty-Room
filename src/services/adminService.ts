import api from './api'
import type { ApiResponse, PagedResponse } from '../types/api'
import type {
  AdminDashboardKpis,
  AdminOrder,
  AdminStoreItem,
  AdminUser,
  RecentActivity,
  StoreStatsSummary,
  AdminNewsPost
} from '../types/admin'

export const adminService = {
  // 1. Dashboard
  getDashboardKpis() {
    return api.get<any, ApiResponse<AdminDashboardKpis>>('/api/admin/dashboard/kpis')
  },
  getDashboardCharts(days: number = 7) {
    return api.get<any, ApiResponse<{ dailyData: { date: string; revenue: number; newUsers: number }[] }>>(
      '/api/admin/dashboard/charts',
      { params: { days } }
    )
  },
  getDashboardActivities(limit: number = 10) {
    return api.get<any, ApiResponse<RecentActivity[]>>('/api/admin/dashboard/activities', { params: { limit } })
  },

  // 2. Users Management
  getUsers(params: { page?: number; limit?: number; status?: string; search?: string }) {
    return api.get<any, ApiResponse<PagedResponse<AdminUser>>>('/api/admin/users', { params })
  },
  getUserDetails(id: string) {
    return api.get<any, ApiResponse<{ user: AdminUser; orders: AdminOrder[]; ownedSkins: AdminStoreItem[] }>>(
      `/api/admin/users/${id}`
    )
  },
  updateUser(id: string, payload: { role?: string; status?: string; bio?: string; displayName?: string }) {
    return api.put<any, ApiResponse<AdminUser>>(`/api/admin/users/${id}`, payload)
  },
  banUser(id: string, payload: { reason: string; duration: string; note?: string }) {
    return api.post<any, ApiResponse<AdminUser>>(`/api/admin/users/${id}/ban`, payload)
  },
  unbanUser(id: string) {
    return api.post<any, ApiResponse<AdminUser>>(`/api/admin/users/${id}/unban`)
  },

  // 3. Store Management
  getStoreStats() {
    return api.get<any, ApiResponse<StoreStatsSummary>>('/api/admin/store/stats')
  },
  getStoreOrders(params: { page?: number; limit?: number; status?: string; search?: string }) {
    return api.get<any, ApiResponse<PagedResponse<AdminOrder>>>('/api/admin/store/orders', { params })
  },
  cancelStoreOrder(id: string) {
    return api.put<any, ApiResponse<any>>(`/api/admin/store/orders/${id}/cancel`)
  },
  createSkin(payload: Partial<AdminStoreItem>) {
    return api.post<any, ApiResponse<AdminStoreItem>>('/api/admin/store/skins', payload)
  },
  updateSkin(id: string, payload: Partial<AdminStoreItem>) {
    return api.put<any, ApiResponse<AdminStoreItem>>(`/api/admin/store/skins/${id}`, payload)
  },
  updateSkinStatus(id: string, status: 'active' | 'hidden') {
    return api.patch<any, ApiResponse<any>>(`/api/admin/store/skins/${id}/status`, { status })
  },
  deleteSkin(id: string) {
    return api.delete<any, ApiResponse<any>>(`/api/admin/store/skins/${id}`)
  },

  // 4. News CMS Management
  getAdminNews() {
    return api.get<any, ApiResponse<AdminNewsPost[]>>('/api/admin/news')
  },
  getNewsById(id: string) {
    return api.get<any, ApiResponse<AdminNewsPost>>(`/api/admin/news/${id}`)
  },
  createNews(payload: Partial<AdminNewsPost>) {
    return api.post<any, ApiResponse<AdminNewsPost>>('/api/admin/news', payload)
  },
  updateNews(id: string, payload: Partial<AdminNewsPost>) {
    return api.put<any, ApiResponse<AdminNewsPost>>(`/api/admin/news/${id}`, payload)
  },
  pinNews(id: string, pinned: boolean) {
    return api.patch<any, ApiResponse<any>>(`/api/admin/news/${id}/pin`, { pinned })
  },
  updateNewsStatus(id: string, status: 'published' | 'draft') {
    return api.patch<any, ApiResponse<any>>(`/api/admin/news/${id}/status`, { status })
  },
  deleteNews(id: string) {
    return api.delete<any, ApiResponse<any>>(`/api/admin/news/${id}`)
  },

  // 5. Media Upload
  uploadImage(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return api.post<any, ApiResponse<{ url: string }>>('/api/upload/image', formData, {
      headers: {
        'Content-Type': undefined as any
      }
    })
  },
  uploadSkinImage(file: File, skinId: string) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('skinId', skinId)
    return api.post<any, ApiResponse<{ url: string }>>('/api/upload/skin-image', formData, {
      headers: {
        'Content-Type': undefined as any
      }
    })
  }
}
