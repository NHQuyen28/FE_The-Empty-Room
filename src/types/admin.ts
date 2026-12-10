// =========================================================================
// Types definitions cho hệ thống Admin Manager (The Empty Room)
// =========================================================================

export interface AdminMetric {
  id: string
  label: string
  value: string
  subValue: string
  changePercent: string
  isPositive: boolean
  tag: string
}

export interface RevenueDataPoint {
  date: string
  day: string
  amount: number
  transactions: number
}

export interface UserGrowthPoint {
  date: string
  day: string
  newUsers: number
  activeUsers: number
}

export interface PayingUsersStats {
  totalUsers: number
  payingUsers: number
  freeUsers: number
  conversionRate: number
  arppu: number
  avgSpendPerUser?: number
}

import type { PaymentStatus } from './store'

// Thanh toán gồm 4 trạng thái chuẩn nghiệp vụ: pending, success, failed, cancel
export type { PaymentStatus }

export interface OrderStatusCount {
  total: number
  success: number
  pending: number
  cancel: number   // Đơn do Admin hủy
  failed: number   // Đơn giao dịch thất bại / hết hạn 5 phút
}

export interface AdminDashboardKpis {
  totalRevenue: number
  totalUsers: number
  payingUsersCount: number
  payingRate?: number
  arppu?: number
  orderStats?: OrderStatusCount
}

export interface PaymentStatusStats {
  status: PaymentStatus
  label: string
  count: number
  percentage: number
  color: string
}

// Kiểu dữ liệu Hoạt Động Gần Đây (Hợp nhất Đơn hàng, User & Hệ thống)
export interface RecentActivity {
  id: string
  type: 'order' | 'user' | 'system'
  actor: string
  actorEmail?: string
  action: string
  detail: string
  amount?: number
  paymentStatus?: PaymentStatus
  statusText: string
  statusType: 'success' | 'pending' | 'danger' | 'info' | 'warning'
  timestamp: string
  targetRoute?: string
  targetLabel?: string
}

// =========================================================================
// Types Quản lý Người dùng (User Management)
// =========================================================================

import type { UserBanInfo } from './auth'

export type UserStatus = 'ACTIVE' | 'BANNED' | 'PENDING'
export type UserRole = 'admin' | 'user' | string

export type { UserBanInfo }

export interface AdminUser {
  id: string
  username: string
  displayName?: string
  email: string
  bio?: string
  role: UserRole
  status: UserStatus
  totalSpent: number
  orderCount: number
  ownedItemKeys: string[]
  joinedDate?: string
  createdAt?: string
  lastLogin?: string | null
  banInfo?: UserBanInfo
}

export interface UserStatsSummary {
  totalUsers: number
  activeUsers: number
  payingUsers: number
  bannedUsers: number
}

export interface BanActionPayload {
  userId: string
  reason: string
  duration: '1d' | '3d' | '7d' | '30d' | 'permanent'
  durationText: string
  note?: string
}

export interface UserEditPayload {
  userId: string
  username: string
  displayName?: string
  email: string
  bio?: string
  role: UserRole
  status: UserStatus
  note?: string
}

// =========================================================================
// Types Quản lý Giao Dịch & Cửa Hàng (Store & Transaction Management)
// =========================================================================

export interface AdminOrder {
  id: string
  orderCode: number
  userId: string
  username: string
  userEmail: string
  itemKey: string
  itemName: string
  itemType?: 'item' | 'bundle' | 'prime' | 'skin' | string
  category?: 'outfit' | 'light' | 'accessory' | 'bundle' | string
  amount: number
  paymentGateway?: 'PayOS' | 'VietQR' | 'AdminGrant' | string
  paymentStatus?: PaymentStatus
  status?: PaymentStatus | string
  createdAt: string
  expiryTime?: string | null
  paidAt?: string | null
  transactionRef?: string | null
  note?: string | null
}

export interface AdminStoreItem {
  id: string
  itemKey: string
  name: string
  category: 'outfit' | 'light' | 'accessory' | 'bundle'
  rarity: 'standard' | 'rare' | 'epic' | 'legendary' | 'anomalous'
  price: number
  description: string
  imageUrl?: string
  imageUrls?: string[]
  imagePlaceholderText?: string
  features: string[]
  status: 'active' | 'hidden'
  salesCount: number
  revenue: number
}

export interface AdminBundleItem {
  id: string
  itemKey: string
  title: string
  subtitle?: string
  tag: string
  tagType?: 'trending' | 'prime' | 'weapons' | 'accessories' | 'sale'
  priceVnd: number
  originalPriceVnd?: number
  discountPercent?: number
  imageUrl?: string
  imagePlaceholder: string
  lore: string
  perks: string[]
  status: 'active' | 'hidden'
  salesCount: number
  revenue: number
}

export interface StoreStatsSummary {
  totalRevenue: number
  revenue7d?: number
  revenue30d?: number
  successOrdersCount: number
  pendingOrdersCount: number
  failedOrdersCount?: number
  cancelledOrdersCount?: number
  activeProductsCount: number
}

export interface StoreItemPayload {
  id?: string
  itemKey: string
  name: string
  category: 'outfit' | 'light' | 'accessory' | 'bundle'
  rarity: 'standard' | 'rare' | 'epic' | 'legendary' | 'anomalous'
  price: number
  description: string
  imageUrl?: string
  imageUrls?: string[]
  imagePlaceholderText: string
  status: 'active' | 'hidden'
}

// =========================================================================
// Types Quản lý Bản Tin News (Admin News CMS Management)
// =========================================================================

export type NewsStatus = 'published' | 'draft' | 'pinned'

export interface AdminNewsPost {
  id: string
  title: string
  category: 'patch' | 'devlog'
  author: string
  authorRole: string
  summary: string
  imageUrl?: string
  bodyText: string
  status: NewsStatus
  viewsCount: number
  pinned?: boolean
  createdAt: string
  updatedAt?: string // Thời gian chỉnh sửa gần nhất
}

export interface NewsPostPayload {
  id?: string
  title: string
  category: 'patch' | 'devlog'
  author: string
  authorRole: string
  summary: string
  bodyText: string
  imageUrl?: string
  status: NewsStatus
  pinned?: boolean
}

export interface NewsStatsSummary {
  totalPosts: number
  publishedCount: number
  draftCount: number
  pinnedCount: number
  totalViews: number
}

