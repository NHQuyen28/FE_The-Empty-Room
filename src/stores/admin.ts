import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  AdminDashboardKpis,
  AdminUser,
  AdminOrder,
  AdminNewsPost,
  RecentActivity,
  StoreStatsSummary
} from '../types/admin'
import { adminService } from '../services/adminService'
import { isLocalhost } from '../utils/env'
import {
  sampleAdminUsers,
  sampleAdminOrders,
  sampleAdminNews,
  buildSampleDashboardData
} from '../data/samples'

export const useAdminStore = defineStore('admin', () => {
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // 1. Dashboard State
  const kpis = ref<AdminDashboardKpis | null>(null)
  const chartData = ref<{ date: string; revenue: number; newUsers: number }[]>([])
  const chartData30d = ref<{ date: string; revenue: number; newUsers: number }[]>([])
  const recentActivities = ref<RecentActivity[]>([])

  const fetchDashboardData = async () => {
    isLoading.value = true
    error.value = null
    try {
      const [kpisRes, chartsRes, actRes] = await Promise.all([
        adminService.getDashboardKpis(),
        adminService.getDashboardCharts(90),
        adminService.getDashboardActivities(50)
      ])
      kpis.value = kpisRes.data
      const daily = chartsRes.data?.dailyData || []
      chartData30d.value = daily
      chartData.value = daily.slice(-7)
      recentActivities.value = actRes.data || []

      if (isLocalhost() && (!kpis.value || (!kpis.value.totalUsers && !kpis.value.totalRevenue))) {
        const fb = buildSampleDashboardData()
        kpis.value = fb.kpis
        chartData30d.value = fb.chartData
        chartData.value = fb.chartData.slice(-7)
        recentActivities.value = fb.recentActivities
      }
    } catch (err: any) {
      if (isLocalhost()) {
        const fb = buildSampleDashboardData()
        kpis.value = fb.kpis
        chartData30d.value = fb.chartData
        chartData.value = fb.chartData.slice(-7)
        recentActivities.value = fb.recentActivities
        return
      }
      error.value = err?.message || 'Không thể tải dữ liệu Admin Dashboard'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  // 2. Users State
  const users = ref<AdminUser[]>([])
  const userPaging = ref({ page: 1, limit: 10, totalItems: 0, totalPages: 0 })
  const currentUserDetail = ref<{ user: AdminUser; orders: AdminOrder[] } | null>(null)
  const pendingReconciliationCount = ref(0)

  const fetchPendingReconciliationCount = async () => {
    try {
      const res = await adminService.getReconciliations({ needsManualReview: true, page: 1, limit: 1 })
      pendingReconciliationCount.value = Number(res.data?.pendingReviewCount ?? 0)
    } catch {
      // Giữ nguyên số đếm cũ nếu lỗi mạng
    }
    return pendingReconciliationCount.value
  }

  const getLocalUsersFallback = (params: { status?: string; search?: string } = {}) => {
    let list = [...sampleAdminUsers]
    if (params.status && params.status !== 'all') {
      list = list.filter(u => u.status === params.status)
    }
    if (params.search?.trim()) {
      const q = params.search.toLowerCase().trim()
      list = list.filter(
        u =>
          u.username.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q)
      )
    }
    return list
  }

  const fetchUsers = async (params: { page?: number; limit?: number; status?: string; search?: string } = {}) => {
    isLoading.value = true
    error.value = null
    try {
      const res = await adminService.getUsers(params)
      if (res.data) {
        users.value = res.data.items || []
        userPaging.value = {
          page: res.data.page,
          limit: res.data.limit,
          totalItems: res.data.totalItems,
          totalPages: res.data.totalPages
        }
      }
      if (isLocalhost() && users.value.length === 0) {
        const fb = getLocalUsersFallback(params)
        users.value = fb
        userPaging.value = { page: 1, limit: 10, totalItems: fb.length, totalPages: 1 }
      }
      return users.value
    } catch (err: any) {
      if (isLocalhost()) {
        const fb = getLocalUsersFallback(params)
        users.value = fb
        userPaging.value = { page: 1, limit: 10, totalItems: fb.length, totalPages: 1 }
        return users.value
      }
      error.value = err?.message || 'Không thể tải danh sách người dùng'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const fetchUserDetails = async (id: string) => {
    isLoading.value = true
    try {
      const res = await adminService.getUserDetails(id)
      currentUserDetail.value = res.data || null
      return currentUserDetail.value
    } catch (err) {
      if (isLocalhost()) {
        const user = sampleAdminUsers.find(u => u.id === id) || sampleAdminUsers[0]
        if (user) {
          const orders = sampleAdminOrders.filter(o => o.userId === user.id)
          currentUserDetail.value = { user, orders }
          return currentUserDetail.value
        }
      }
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const banUser = async (id: string, payload: { reason: string; duration: string; note?: string }) => {
    const res = await adminService.banUser(id, payload)
    // Cập nhật lại user trong mảng
    const target = users.value.find(u => u.id === id)
    if (target && res.data) {
      target.status = 'BANNED'
      target.banInfo = res.data.banInfo
    }
    return res.data
  }

  const unbanUser = async (id: string) => {
    const res = await adminService.unbanUser(id)
    const target = users.value.find(u => u.id === id)
    if (target) {
      target.status = 'ACTIVE'
      target.banInfo = undefined
    }
    return res.data
  }

  // 3. Store State
  const storeStats = ref<StoreStatsSummary | null>(null)
  const orders = ref<AdminOrder[]>([])
  const orderPaging = ref({ page: 1, limit: 10, totalItems: 0, totalPages: 0 })

  const fetchStoreStats = async () => {
    const res = await adminService.getStoreStats()
    storeStats.value = res.data || null
    return storeStats.value
  }

  const fetchOrders = async (params: { page?: number; limit?: number; status?: string; search?: string } = {}) => {
    try {
      const res = await adminService.getStoreOrders(params)
      if (res.data) {
        orders.value = res.data.items || []
        orderPaging.value = {
          page: res.data.page,
          limit: res.data.limit,
          totalItems: res.data.totalItems,
          totalPages: res.data.totalPages
        }
      }
      if (isLocalhost() && orders.value.length === 0) {
        orders.value = [...sampleAdminOrders]
        orderPaging.value = { page: 1, limit: 10, totalItems: orders.value.length, totalPages: 1 }
      }
      return orders.value
    } catch (err) {
      if (isLocalhost()) {
        orders.value = [...sampleAdminOrders]
        orderPaging.value = { page: 1, limit: 10, totalItems: orders.value.length, totalPages: 1 }
        return orders.value
      }
      throw err
    }
  }

  const cancelOrder = async (orderId: string, note?: string) => {
    const res = await adminService.cancelStoreOrder(orderId, note)
    const order = orders.value.find(o => o.id === orderId)
    if (order) {
      order.paymentStatus = 'cancel'
      order.status = 'cancel'
    }
    return res.data
  }

  // 4. News CMS State
  const adminNewsList = ref<AdminNewsPost[]>([])

  const fetchAdminNews = async () => {
    isLoading.value = true
    try {
      const res = await adminService.getAdminNews()
      adminNewsList.value = res.data?.items || []
      if (isLocalhost() && adminNewsList.value.length === 0) {
        adminNewsList.value = [...sampleAdminNews]
      }
      return adminNewsList.value
    } catch (err) {
      if (isLocalhost()) {
        adminNewsList.value = [...sampleAdminNews]
        return adminNewsList.value
      }
      throw err
    } finally {
      isLoading.value = false
    }
  }

  const pinNews = async (id: string, pinned: boolean) => {
    const res = await adminService.pinNews(id, pinned)
    const post = adminNewsList.value.find(p => p.id === id)
    if (post) {
      post.pinned = pinned
    }
    return res.data
  }

  const updateNewsStatus = async (id: string, status: 'published' | 'draft') => {
    const res = await adminService.updateNewsStatus(id, status)
    const post = adminNewsList.value.find(p => p.id === id)
    if (post) {
      post.status = status
    }
    return res.data
  }

  const deleteNews = async (id: string) => {
    const res = await adminService.deleteNews(id)
    adminNewsList.value = adminNewsList.value.filter(p => p.id !== id)
    return res.data
  }

  const fetchChartData = async (days: number) => {
    const res = await adminService.getDashboardCharts(days)
    const daily = res.data?.dailyData || []
    chartData30d.value = daily
    return daily
  }

  return {
    isLoading,
    error,
    kpis,
    chartData,
    chartData30d,
    recentActivities,
    fetchDashboardData,
    fetchChartData,
    users,
    userPaging,
    currentUserDetail,
    fetchUsers,
    fetchUserDetails,
    banUser,
    unbanUser,
    storeStats,
    orders,
    orderPaging,
    fetchStoreStats,
    fetchOrders,
    cancelOrder,
    adminNewsList,
    fetchAdminNews,
    pinNews,
    updateNewsStatus,
    deleteNews,
    pendingReconciliationCount,
    fetchPendingReconciliationCount
  }
})
