import type { AuthUser } from '../../types/auth'
import type { NewsPost } from '../../types/news'
import type { StoreItem } from '../../types/store'
import { defaultNewsPosts } from '../newsArticles'
import { defaultStoreItems } from '../storeItems'
import {
  adminUsersList,
  adminOrdersList,
  adminStoreItemsList,
  adminNewsList,
  recentActivities
} from '../admin'

export const sampleNewsPosts: NewsPost[] = defaultNewsPosts
export const sampleStoreItems: StoreItem[] = defaultStoreItems
export const sampleAdminUsers = adminUsersList
export const sampleAdminOrders = adminOrdersList
export const sampleAdminStoreItems = adminStoreItemsList
export const sampleAdminNews = adminNewsList
export const sampleRecentActivities = recentActivities

export const sampleProfileUser: AuthUser = {
  id: '670000000000000000000001',
  username: 'Survivor_Alex',
  displayName: 'Alex K.',
  email: 'alex.k@theemptyroom.local',
  bio: 'Khảo sát viên độc lập đang thử nghiệm hệ thống tại Localhost.',
  role: 'admin',
  status: 'ACTIVE',
  totalSpent: 450000,
  orderCount: 3,
  ownedItemKeys: ['SKIN_PRIME_GOLD', 'SKIN_INVESTIGATOR_TRENCH', 'SKIN_NIGHT_OPERATOR'],
  createdAt: '2026-10-15T10:00:00Z',
  joinedDate: '15/10/2026'
}

export const sampleDashboardChartData = [
  { date: '2026-11-23', revenue: 45000, newUsers: 1 },
  { date: '2026-11-24', revenue: 65000, newUsers: 0 },
  { date: '2026-11-25', revenue: 40000, newUsers: 1 },
  { date: '2026-11-26', revenue: 85000, newUsers: 1 },
  { date: '2026-11-27', revenue: 55000, newUsers: 0 },
  { date: '2026-11-28', revenue: 150000, newUsers: 1 },
  { date: '2026-11-29', revenue: 60000, newUsers: 0 }
]

export const buildSampleDashboardData = () => {
  const paidOrders = sampleAdminOrders.filter(o => o.paymentStatus === 'success')
  const pendingOrders = sampleAdminOrders.filter(o => o.paymentStatus === 'pending')
  const failedOrders = sampleAdminOrders.filter(o => o.paymentStatus === 'failed')
  const cancelOrders = sampleAdminOrders.filter(o => o.paymentStatus === 'cancel')
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.amount, 0)
  const payingUsersCount = sampleAdminUsers.filter(u => u.totalSpent > 0).length
  const totalUsers = sampleAdminUsers.length

  return {
    kpis: {
      totalRevenue,
      totalUsers,
      payingUsersCount,
      payingRate: totalUsers > 0 ? (payingUsersCount / totalUsers) * 100 : 0,
      arppu: payingUsersCount > 0 ? Math.round(totalRevenue / payingUsersCount) : 0,
      orderStats: {
        total: sampleAdminOrders.length,
        success: paidOrders.length,
        pending: pendingOrders.length,
        failed: failedOrders.length,
        cancel: cancelOrders.length
      }
    },
    chartData: sampleDashboardChartData,
    recentActivities: sampleRecentActivities
  }
}
