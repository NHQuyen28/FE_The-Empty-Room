import api, { getPagedListWithHeaders } from './api'
import type { ApiResponse, PagedResponse } from '../types/api'
import type {
  AdminDashboardKpis,
  AdminOrder,
  AdminStoreItem,
  AdminUser,
  RecentActivity,
  StoreStatsSummary,
  AdminNewsPost,
  AdminReconciliationsListResponse,
  PaymentReconciliation,
  ResolveReconciliationRequest,
  AdminAuditLog,
  HealthCheckResponse,
  PangeaChatRequest,
  PangeaChatResponse
} from '../types/admin'
import type {
  AdminTicketItem,
  AdminTicketsListResponse,
  GenerateTicketsRequest,
  GenerateTicketsResponse,
  BulkRevokeTicketsRequest,
  BulkRevokeTicketsResponse,
  BatchRevokeTicketsRequest,
  BatchRevokeTicketsResponse
} from '../types/ticket'
import type {
  AdminQuestionItemResponse,
  AdminQuestionsOverviewResponse,
  QuestionGenerationLogResponse,
  QuestionStatus,
  RefillQuestionsRequest,
  UpdateQuestionSettingsRequest,
  UpdateQuestionSettingsResponse
} from '../types/question'
import type {
  AdminLiveRoomsSnapshotResponse,
  RoomSessionHistoryPagedResponse
} from '../types/liveRoom'

export const adminService = {
  // 1. Dashboard
  getDashboardKpis() {
    return api.get<any, ApiResponse<AdminDashboardKpis>>('/api/admin/dashboard/kpis')
  },
  getDashboardCharts(days: number = 7) {
    const safeDays = Math.min(365, Math.max(1, Math.round(days)))
    return api.get<any, ApiResponse<{ dailyData: { date: string; revenue: number; newUsers: number }[] }>>(
      '/api/admin/dashboard/charts',
      { params: { days: safeDays } }
    )
  },
  getDashboardActivities(limit: number = 10) {
    const safeLimit = Math.min(100, Math.max(1, Math.round(limit)))
    return api.get<any, ApiResponse<RecentActivity[]>>('/api/admin/dashboard/activities', {
      params: { limit: safeLimit }
    })
  },

  // 2. Users Management
  getUsers(params: { page?: number; limit?: number; status?: string; search?: string } = {}) {
    const query: Record<string, any> = {
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 10))
    }
    if (params.status && params.status !== 'all') query.status = params.status
    if (params.search?.trim()) query.search = params.search.trim()
    return api.get<any, ApiResponse<PagedResponse<AdminUser>>>('/api/admin/users', { params: query })
  },
  getUserDetails(id: string) {
    return api.get<any, ApiResponse<{ user: AdminUser; orders: AdminOrder[] }>>(
      `/api/admin/users/${encodeURIComponent(id)}`
    )
  },
  updateUser(id: string, payload: { role?: string; status?: string; bio?: string; displayName?: string }) {
    return api.put<any, ApiResponse<AdminUser>>(`/api/admin/users/${encodeURIComponent(id)}`, payload)
  },
  banUser(id: string, payload: { reason: string; duration: string; note?: string }) {
    return api.post<any, ApiResponse<AdminUser>>(`/api/admin/users/${encodeURIComponent(id)}/ban`, payload)
  },
  unbanUser(id: string) {
    return api.post<any, ApiResponse<AdminUser>>(`/api/admin/users/${encodeURIComponent(id)}/unban`)
  },

  // 3. Store & Orders Management
  getStoreStats() {
    return api.get<any, ApiResponse<StoreStatsSummary>>('/api/admin/store/stats')
  },
  getStoreOrders(params: { page?: number; limit?: number; status?: string; search?: string } = {}) {
    const query: Record<string, any> = {
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 10))
    }
    if (params.status && params.status !== 'all') query.status = params.status
    if (params.search?.trim()) query.search = params.search.trim()
    return api.get<any, ApiResponse<PagedResponse<AdminOrder>>>('/api/admin/store/orders', { params: query })
  },
  cancelStoreOrder(id: string, note?: string) {
    const body = note?.trim() ? JSON.stringify(note.trim()) : JSON.stringify('Admin hủy đơn hàng thủ công')
    return api.put<any, ApiResponse<null>>(`/api/admin/store/orders/${encodeURIComponent(id)}/cancel`, body, {
      headers: {
        'Content-Type': 'application/json'
      }
    })
  },
  getAdminSkins(params: { status?: string; search?: string; page?: number; limit?: number } = {}) {
    const query: Record<string, any> = {
      status: params.status || 'all',
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 50))
    }
    if (params.search?.trim()) query.search = params.search.trim()
    return getPagedListWithHeaders<AdminStoreItem>('/api/admin/store/skins', query)
  },
  createSkin(payload: Partial<AdminStoreItem>) {
    return api.post<any, ApiResponse<AdminStoreItem>>('/api/admin/store/skins', payload)
  },
  updateSkin(id: string, payload: Partial<AdminStoreItem>) {
    return api.put<any, ApiResponse<AdminStoreItem>>(`/api/admin/store/skins/${encodeURIComponent(id)}`, payload)
  },
  updateSkinStatus(id: string, status: 'active' | 'hidden') {
    return api.patch<any, ApiResponse<AdminStoreItem>>(
      `/api/admin/store/skins/${encodeURIComponent(id)}/status`,
      { status }
    )
  },
  deleteSkin(id: string) {
    return api.delete<any, ApiResponse<null>>(`/api/admin/store/skins/${encodeURIComponent(id)}`)
  },

  // 4. News CMS Management
  getAdminNews(params: { category?: string; status?: string; search?: string; page?: number; limit?: number } = {}) {
    const query: Record<string, any> = {
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 50))
    }
    if (params.category && params.category !== 'all') query.category = params.category
    if (params.status && params.status !== 'all') query.status = params.status
    if (params.search?.trim()) query.search = params.search.trim()
    return getPagedListWithHeaders<AdminNewsPost>('/api/admin/news', query)
  },
  getNewsById(id: string) {
    return api.get<any, ApiResponse<AdminNewsPost>>(`/api/admin/news/${encodeURIComponent(id)}`)
  },
  createNews(payload: Partial<AdminNewsPost>) {
    return api.post<any, ApiResponse<AdminNewsPost>>('/api/admin/news', payload)
  },
  updateNews(id: string, payload: Partial<AdminNewsPost>) {
    return api.put<any, ApiResponse<AdminNewsPost>>(`/api/admin/news/${encodeURIComponent(id)}`, payload)
  },
  pinNews(id: string, pinned: boolean) {
    return api.patch<any, ApiResponse<AdminNewsPost>>(
      `/api/admin/news/${encodeURIComponent(id)}/pin`,
      { pinned }
    )
  },
  updateNewsStatus(id: string, status: 'published' | 'draft') {
    return api.patch<any, ApiResponse<AdminNewsPost>>(
      `/api/admin/news/${encodeURIComponent(id)}/status`,
      { status }
    )
  },
  deleteNews(id: string) {
    return api.delete<any, ApiResponse<null>>(`/api/admin/news/${encodeURIComponent(id)}`)
  },

  // 5. Reward Tickets Management
  getTickets(params: { status?: string; search?: string; page?: number; limit?: number } = {}) {
    const query: Record<string, any> = {
      status: params.status || 'all',
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 20))
    }
    if (params.search?.trim()) query.search = params.search.trim()
    return api.get<any, ApiResponse<AdminTicketsListResponse>>('/api/admin/tickets', { params: query })
  },
  generateTickets(payload: GenerateTicketsRequest) {
    return api.post<any, ApiResponse<GenerateTicketsResponse>>('/api/admin/tickets/generate', payload)
  },
  revokeTicket(id: string) {
    return api.patch<any, ApiResponse<AdminTicketItem>>(`/api/admin/tickets/${encodeURIComponent(id)}/revoke`)
  },
  revokeTicketsBulk(payload: BulkRevokeTicketsRequest) {
    return api.post<any, ApiResponse<BulkRevokeTicketsResponse>>('/api/admin/tickets/revoke-bulk', payload)
  },
  revokeTicketsBatch(payload: BatchRevokeTicketsRequest) {
    return api.post<any, ApiResponse<BatchRevokeTicketsResponse>>('/api/admin/tickets/revoke-batch', payload)
  },

  // 6. Late-PAID Payment Reconciliations
  getReconciliations(params: { needsManualReview?: boolean | null; search?: string; page?: number; limit?: number } = {}) {
    const query: Record<string, any> = {
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 20))
    }
    if (typeof params.needsManualReview === 'boolean') {
      query.needsManualReview = params.needsManualReview
    }
    if (params.search?.trim()) query.search = params.search.trim()
    return api.get<any, ApiResponse<AdminReconciliationsListResponse>>('/api/admin/reconciliations', { params: query })
  },
  resolveReconciliation(id: string, payload: ResolveReconciliationRequest) {
    return api.post<any, ApiResponse<PaymentReconciliation>>(
      `/api/admin/reconciliations/${encodeURIComponent(id)}/resolve`,
      payload
    )
  },

  // 7. Admin Audit Logs
  getAuditLogs(params: {
    action?: string
    adminId?: string
    targetId?: string
    from?: string
    to?: string
    page?: number
    limit?: number
  } = {}) {
    const query: Record<string, any> = {
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 20))
    }
    if (params.action && params.action !== 'all') query.action = params.action
    if (params.adminId?.trim()) query.adminId = params.adminId.trim()
    if (params.targetId?.trim()) query.targetId = params.targetId.trim()
    if (params.from) query.from = params.from
    if (params.to) query.to = params.to
    return api.get<any, ApiResponse<PagedResponse<AdminAuditLog>>>('/api/admin/audit-logs', { params: query })
  },
  getAuditActions() {
    return api.get<any, ApiResponse<string[]>>('/api/admin/audit-logs/actions')
  },

  // 8. Question Pool & AI Generator Management
  getQuestionsOverview() {
    return api.get<any, ApiResponse<AdminQuestionsOverviewResponse>>('/api/admin/questions/overview')
  },
  updateQuestionSettings(payload: UpdateQuestionSettingsRequest) {
    return api.patch<any, ApiResponse<UpdateQuestionSettingsResponse>>('/api/admin/questions/settings', payload)
  },
  refillQuestionsNow(payload: RefillQuestionsRequest = {}) {
    return api.post<any, ApiResponse<QuestionGenerationLogResponse>>('/api/admin/questions/refill-now', payload)
  },
  getQuestionLogs(params: { status?: string; triggerType?: string; page?: number; limit?: number } = {}) {
    const query: Record<string, any> = {
      status: params.status || 'all',
      triggerType: params.triggerType || 'all',
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 20))
    }
    return api.get<any, ApiResponse<PagedResponse<QuestionGenerationLogResponse>>>('/api/admin/questions/logs', {
      params: query
    })
  },
  getQuestions(params: { status?: string; search?: string; page?: number; limit?: number } = {}) {
    const query: Record<string, any> = {
      status: params.status || 'all',
      page: params.page || 1,
      limit: Math.min(100, Math.max(1, params.limit || 20))
    }
    if (params.search?.trim()) query.search = params.search.trim()
    return api.get<any, ApiResponse<PagedResponse<AdminQuestionItemResponse>>>('/api/admin/questions', {
      params: query
    })
  },
  updateQuestionStatus(id: string, status: QuestionStatus) {
    return api.patch<any, ApiResponse<AdminQuestionItemResponse>>(
      `/api/admin/questions/${encodeURIComponent(id)}/status`,
      { status }
    )
  },
  deleteQuestion(id: string) {
    return api.delete<any, ApiResponse<null>>(`/api/admin/questions/${encodeURIComponent(id)}`)
  },

  // 9. Live Room Monitor (Real-time Active Rooms + History)
  getLiveRooms() {
    return api.get<any, ApiResponse<AdminLiveRoomsSnapshotResponse>>('/api/admin/live-rooms')
  },
  getLiveRoomHistory(params: { page?: number; pageSize?: number } = {}) {
    const query: Record<string, any> = {
      page: params.page || 1,
      pageSize: Math.min(100, Math.max(1, params.pageSize || 20))
    }
    return api.get<any, ApiResponse<RoomSessionHistoryPagedResponse>>('/api/admin/live-rooms/history', {
      params: query
    })
  },

  // 10. System Health & Pangea AI Sandbox
  getHealthLiveness() {
    return api.get<any, HealthCheckResponse>('/healthz')
  },
  getHealthReadiness() {
    return api.get<any, HealthCheckResponse>('/healthz/ready')
  },
  chatPangea(payload: PangeaChatRequest) {
    return api.post<any, ApiResponse<PangeaChatResponse>>('/api/pangea/chat', payload)
  },

  // 9. Media Upload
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
