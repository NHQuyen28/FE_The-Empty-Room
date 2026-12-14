<script setup lang="ts">
import { ref, computed, onMounted, defineAsyncComponent } from 'vue'
import { RefreshCw } from 'lucide-vue-next'

// Component Loading dùng chung
import DataLoading from '../../components/common/DataLoading.vue'

import { useAdminStore } from '../../stores/admin'
import { useLocaleStore } from '../../stores/locale'
import { formatVND } from '../../utils/formatters'
import { getAdminOrderStatus } from '../../utils/paymentStatus'
import type { AdminMetric, OrderStatusCount, PayingUsersStats, RecentActivity } from '../../types/admin'

// 4 Module Sections Dashboard
import AdminKpiCards from '../../components/admin/AdminKpiCards.vue'
import AdminRevenueUserCharts from '../../components/admin/AdminRevenueUserCharts.vue'
import AdminConversionRatioCharts from '../../components/admin/AdminConversionRatioCharts.vue'
import AdminRecentActivities from '../../components/admin/AdminRecentActivities.vue'

const AdminLogsModal = defineAsyncComponent(() => import('../../components/admin/AdminLogsModal.vue'))

const adminStore = useAdminStore()
const localeStore = useLocaleStore()

// Quản lý trạng thái dữ liệu Dashboard (Dữ liệu thật 100% từ Backend)
const isLoading = ref(true)
const isRefreshing = ref(false)
const isLogsModalOpen = ref(false)

// 3 thẻ KPI đầu luôn hiển thị số liệu TỔNG toàn hệ thống
const totalMetrics = computed(() => {
  const raw = adminStore.kpis
  const orders = adminStore.orders || []
  const succOrders = orders.filter(o => getAdminOrderStatus(o) === 'success')
  const pendOrders = orders.filter(o => getAdminOrderStatus(o) === 'pending')
  const failOrders = orders.filter(o => getAdminOrderStatus(o) === 'failed')
  const cancOrders = orders.filter(o => getAdminOrderStatus(o) === 'cancel')

  if (raw) {
    const totalRevenue = Number(raw.totalRevenue || 0)
    const totalUsers = Number(raw.totalUsers || 0)
    const payingUsersCount = Number(raw.payingUsersCount || 0)
    const rawStats: any = raw.orderStats || {}
    const succ = Number(rawStats.success || 0)
    const pend = Number(rawStats.pending || 0)
    const fail = Number(rawStats.failed || 0)
    const canc = Number(rawStats.cancel ?? rawStats.cancelled ?? 0)
    const total = Number(rawStats.total ?? (succ + pend + fail + canc))
    return { totalRevenue, totalUsers, payingUsersCount, total, succ, pend, fail, canc }
  }

  const totalRevenue = succOrders.reduce((sum, o) => sum + (o.amount || 0), 0)
  const totalUsers = (adminStore.users || []).length
  const payingUsersCount = new Set(succOrders.map(o => o.userId).filter(Boolean)).size

  return {
    totalRevenue,
    totalUsers,
    payingUsersCount,
    total: orders.length,
    succ: succOrders.length,
    pend: pendOrders.length,
    fail: failOrders.length,
    canc: cancOrders.length
  }
})

const orderStats = computed<OrderStatusCount>(() => {
  const m = totalMetrics.value
  return {
    total: m.total,
    success: m.succ,
    pending: m.pend,
    failed: m.fail,
    cancel: m.canc
  }
})

const kpis = computed<AdminMetric[]>(() => {
  const m = totalMetrics.value
  const totalOrders = m.total || (m.succ + m.pend + m.fail + m.canc)
  const orderSuccessRate = totalOrders > 0 ? Math.round((m.succ / totalOrders) * 100) : 0

  return [
    {
      id: 'kpi-revenue',
      label: localeStore.t('TỔNG DOANH THU', 'TOTAL REVENUE'),
      value: formatVND(m.totalRevenue),
      subValue: localeStore.t('Từ tất cả đơn hàng đã thanh toán', 'From all paid orders'),
      changePercent: m.totalRevenue > 0 ? '100%' : '0%',
      isPositive: m.totalRevenue > 0,
      tag: ''
    },
    {
      id: 'kpi-users',
      label: localeStore.t('TỔNG NGƯỜI DÙNG', 'TOTAL USERS'),
      value: String(m.totalUsers),
      subValue: localeStore.t(
        `${m.payingUsersCount} người dùng đã nạp tiền (không gồm Admin/chờ duyệt)`,
        `${m.payingUsersCount} paying users (excl. Admin/Pending)`
      ),
      changePercent: `${m.payingUsersCount}/${m.totalUsers}`,
      isPositive: m.totalUsers >= 0,
      tag: ''
    },
    {
      id: 'kpi-orders',
      label: localeStore.t('TỔNG ĐƠN THÀNH CÔNG', 'TOTAL COMPLETED ORDERS'),
      value: String(m.succ),
      subValue: localeStore.t(
        `${orderSuccessRate}% / ${totalOrders} đơn • ${m.fail + m.canc} thất bại`,
        `${orderSuccessRate}% of ${totalOrders} • ${m.fail + m.canc} failed`
      ),
      changePercent: `${orderSuccessRate}% ${localeStore.t('đạt', 'OK')}`,
      isPositive: orderSuccessRate >= 50 || totalOrders === 0,
      tag: ''
    }
  ]
})

const extraChartPoints = ref<Array<{ date: string; revenue: number; newUsers: number }>>([])
const loadedChartDays = ref(90)
let chartRequestSeq = 0

const chartPoints30d = computed(() => {
  if (extraChartPoints.value.length > 0) return extraChartPoints.value
  return adminStore.chartData30d?.length ? adminStore.chartData30d : (adminStore.chartData || [])
})

const handleRequestChartDays = async (days: number) => {
  const safeDays = Math.min(365, Math.max(7, Math.ceil(days)))
  if (safeDays <= loadedChartDays.value) return
  const seq = ++chartRequestSeq
  try {
    const res = await adminStore.fetchChartData(safeDays)
    if (seq !== chartRequestSeq) return
    if (res && res.length > 0) {
      extraChartPoints.value = res
      loadedChartDays.value = safeDays
    }
  } catch (err) {
    console.error('Không thể tải thêm dữ liệu biểu đồ:', err)
  }
}

const payingStats = computed<PayingUsersStats>(() => {
  const m = totalMetrics.value
  const raw = adminStore.kpis
  const rawArppu = raw && Number.isFinite(Number(raw.arppu)) ? Number(raw.arppu) : null
  const rawPayingRate = raw && Number.isFinite(Number(raw.payingRate)) ? Number(raw.payingRate) : null

  const arppu = rawArppu !== null
    ? Math.round(rawArppu)
    : (m.payingUsersCount > 0 ? Math.round(m.totalRevenue / m.payingUsersCount) : 0)
  const avgSpendPerUser = m.totalUsers > 0 ? Math.round(m.totalRevenue / m.totalUsers) : 0
  const payingRate = rawPayingRate !== null
    ? Math.min(100, Math.max(0, rawPayingRate))
    : (m.totalUsers > 0 ? Math.min(100, (m.payingUsersCount / m.totalUsers) * 100) : 0)

  return {
    totalUsers: m.totalUsers,
    payingUsers: m.payingUsersCount,
    freeUsers: Math.max(0, m.totalUsers - m.payingUsersCount),
    conversionRate: Number(payingRate.toFixed(1)),
    arppu,
    avgSpendPerUser
  }
})

const normalizeActivityRoute = (act: RecentActivity): string => {
  const raw = (act.targetRoute || '').trim()
  if (raw === '/admin/store/orders' || raw.startsWith('/admin/store/orders')) {
    return '/admin/store'
  }
  if (raw) return raw
  if (act.type === 'order') return '/admin/store'
  if (act.type === 'user') return '/admin/users'
  return '/admin/dashboard'
}

const activities = computed<RecentActivity[]>(() => {
  const base = (adminStore.recentActivities || []).map(act => ({
    ...act,
    targetRoute: normalizeActivityRoute(act)
  }))

  // Đảm bảo tab Người dùng vẫn có dữ liệu ngay cả khi 50 bản ghi mới nhất từ BE toàn là đơn hàng
  const hasUserActivities = base.some(a => a.type === 'user')
  if (!hasUserActivities && (adminStore.users || []).length > 0) {
    const derivedUserActivities: RecentActivity[] = (adminStore.users || [])
      .slice(0, 15)
      .map(u => {
        const isBanned = String(u.status || '').toUpperCase() === 'BANNED'
        const isActive = String(u.status || '').toUpperCase() === 'ACTIVE'
        return {
          id: u.id,
          type: 'user',
          actor: u.displayName || u.username,
          actorEmail: u.email,
          action: isBanned
            ? localeStore.t('Tài khoản đang bị khóa', 'Account banned')
            : localeStore.t('Đăng ký tài khoản', 'Account registered'),
          detail: isBanned && u.banInfo?.reason
            ? `${localeStore.t('Lý do:', 'Reason:')} ${u.banInfo.reason}`
            : localeStore.t(`Người chơi ${u.username} đã gia nhập hệ thống`, `Player ${u.username} joined the system`),
          statusText: isBanned
            ? localeStore.t('Bị khóa', 'Banned')
            : isActive
              ? localeStore.t('Hoạt động', 'Active')
              : localeStore.t('Chờ kích hoạt', 'Pending'),
          statusType: isBanned ? 'danger' : isActive ? 'success' : 'warning',
          timestamp: u.banInfo?.bannedAt || u.createdAt || u.joinedDate || '',
          targetRoute: `/admin/users/${u.id}`,
          targetLabel: localeStore.t('Xem hồ sơ người dùng', 'View user profile')
        }
      })
    return [...base, ...derivedUserActivities].sort((a, b) => {
      const ta = new Date(a.timestamp).getTime() || 0
      const tb = new Date(b.timestamp).getTime() || 0
      return tb - ta
    })
  }

  return base
})

const syncDashboardData = async () => {
  extraChartPoints.value = []
  loadedChartDays.value = 90
  await adminStore.fetchDashboardData()
}

const loadDashboard = async () => {
  isLoading.value = true
  try {
    await syncDashboardData()
  } catch (err) {
    console.error('Lỗi khi tải dữ liệu Dashboard từ máy chủ:', err)
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  loadDashboard()
})

const refreshData = async () => {
  isRefreshing.value = true
  try {
    await syncDashboardData()
  } catch (err) {
    console.error('Không thể làm mới Dashboard:', err)
  } finally {
    isRefreshing.value = false
  }
}
</script>

<template>
  <div class="space-y-6 max-w-7xl mx-auto font-sans relative min-h-[600px]">
    <!-- Header của Dashboard -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222732]">
      <h1 class="text-xl sm:text-2xl font-bold text-white tracking-wide flex items-center gap-2">
        <span>{{ localeStore.t('BẢNG ĐIỀU KHIỂN QUẢN TRỊ', 'ADMIN DASHBOARD') }}</span>
      </h1>

      <!-- Action buttons -->
      <div class="flex flex-wrap items-center gap-3">
        <button
          @click="refreshData"
          :disabled="isRefreshing"
          class="flex items-center gap-2 px-3 py-1.5 bg-[#171b26] hover:bg-[#222736] border border-[#262c3d] text-slate-200 text-xs font-medium rounded transition disabled:opacity-50 cursor-pointer shadow-sm"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRefreshing }" />
          <span>{{ isRefreshing ? localeStore.t('Đang đồng bộ...', 'Syncing...') : localeStore.t('Làm mới số liệu', 'Refresh Data') }}</span>
        </button>
      </div>
    </div>

    <!-- Hiển thị Loading khi đang tải lần đầu -->
    <DataLoading 
      v-if="isLoading" 
      mode="admin"
      :text="localeStore.t('ĐANG TẢI DỮ LIỆU TỔNG QUAN...', 'LOADING DASHBOARD DATA...')" 
      :sub-text="localeStore.t('Đang đồng bộ số liệu thống kê hệ thống.', 'Synchronizing system analytics.')"
    />

    <!-- Nội dung chính sau khi tải xong -->
    <div v-else class="space-y-6">
      <!-- 1. 4 Thẻ KPI Chỉ số chính (Luôn hiển thị Tổng) -->
      <AdminKpiCards :kpis="kpis" />

      <!-- 2. Biểu đồ Doanh thu & Tăng trưởng người chơi (Mỗi bảng 1 dòng, toggle thời gian độc lập) -->
      <AdminRevenueUserCharts 
        :orders="adminStore.orders || []"
        :users="adminStore.users || []"
        :chart-points="chartPoints30d"
        @request-days="handleRequestChartDays"
      />

      <!-- 3. Tỷ lệ người dùng nạp tiền & Tỷ lệ trạng thái đơn hàng -->
      <AdminConversionRatioCharts
        :paying-stats="payingStats"
        :order-stats="orderStats"
      />

      <!-- 4. Hoạt động gần đây -->
      <AdminRecentActivities 
        :activities="activities" 
        @open-logs-modal="isLogsModalOpen = true" 
      />
    </div>

    <!-- Modal Xem Toàn Bộ Nhật Ký Hệ Thống -->
    <AdminLogsModal 
      :is-open="isLogsModalOpen" 
      :activities="activities" 
      @close="isLogsModalOpen = false" 
    />
  </div>
</template>
