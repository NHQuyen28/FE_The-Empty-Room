import { createRouter, createWebHistory } from 'vue-router'
import { nextTick } from 'vue'
import { useAuthStore } from '../stores/auth'
import { isLocalDevMode } from '../utils/env'
import { getStoredAuthToken, getStoredAuthUser } from '../utils/authStorage'
import { prefersReducedMotion, supportsViewTransitions } from '../utils/viewTransition'

const routes = [
  { 
    path: '/', 
    name: 'Home', 
    component: () => import('../views/HomeView.vue'),
    meta: { title: 'The Empty Room', titleEn: 'The Empty Room' }
  },
  { 
    path: '/news', 
    name: 'News', 
    component: () => import('../views/NewsView.vue'),
    meta: { title: 'Tin tức | The Empty Room', titleEn: 'News | The Empty Room' }
  },
  { 
    path: '/news/:id', 
    name: 'NewsDetail', 
    component: () => import('../views/NewsView.vue'),
    meta: { title: 'Bản tin | The Empty Room', titleEn: 'News | The Empty Room' }
  },
  { 
    path: '/store', 
    name: 'Store', 
    component: () => import('../views/StoreView.vue'),
    meta: { title: 'Cửa hàng | The Empty Room', titleEn: 'Store | The Empty Room' }
  },
  { 
    path: '/friends', 
    name: 'Friends', 
    component: () => import('../views/FriendsView.vue'),
    meta: { title: 'Bạn bè | The Empty Room', titleEn: 'Friends | The Empty Room', requiresAuth: true }
  },
  { 
    path: '/profile', 
    name: 'Profile', 
    component: () => import('../views/ProfileView.vue'),
    meta: { title: 'Hồ sơ | The Empty Room', titleEn: 'Profile | The Empty Room', requiresAuth: true }
  },
  { 
    path: '/profile/edit', 
    name: 'EditProfile', 
    component: () => import('../views/EditProfileView.vue'),
    meta: { title: 'Hồ sơ | The Empty Room', titleEn: 'Profile | The Empty Room', requiresAuth: true }
  },
  { 
    path: '/login', 
    name: 'Login', 
    component: () => import('../views/auth/LoginView.vue'),
    meta: { title: 'Đăng nhập', titleEn: 'Login' }
  },
  { 
    path: '/register', 
    name: 'Register', 
    component: () => import('../views/auth/RegisterView.vue'),
    meta: { title: 'Đăng ký', titleEn: 'Register' }
  },
  { 
    path: '/forgot-password', 
    redirect: { path: '/login', query: { forgot: 'true' } }
  },
  { 
    path: '/verify-email', 
    alias: '/verify-otp',
    name: 'VerifyEmail', 
    component: () => import('../views/auth/VerifyEmailView.vue'),
    meta: { title: 'Xác thực OTP', titleEn: 'Verify OTP' }
  },
  { 
    path: '/reset-password', 
    name: 'ResetPassword', 
    component: () => import('../views/auth/ResetPasswordView.vue'),
    meta: { title: 'Đặt lại mật khẩu', titleEn: 'Reset Password' }
  },
  // NHÓM ROUTE QUẢN TRỊ VIÊN (ADMIN CONSOLE)
  {
    path: '/admin',
    component: () => import('../layouts/AdminLayout.vue'),
    meta: { isAdmin: true },
    children: [
      {
        path: '',
        redirect: '/admin/dashboard'
      },
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('../views/admin/AdminDashboardView.vue'),
        meta: { title: 'Tổng quan', titleEn: 'Dashboard', isAdmin: true }
      },
      {
        path: 'live-rooms',
        name: 'AdminLiveRooms',
        component: () => import('../views/admin/AdminLiveRoomsView.vue'),
        meta: { title: 'Giám Sát Phòng Chơi', titleEn: 'Game Room Monitor', requiresAuth: true, isAdmin: true }
      },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('../views/admin/AdminUsersView.vue'),
        meta: { title: 'Người dùng', titleEn: 'Users', isAdmin: true }
      },
      {
        path: 'users/:id',
        name: 'AdminUserDetail',
        component: () => import('../views/admin/AdminUserDetailView.vue'),
        meta: { title: 'Chi tiết người dùng', titleEn: 'User Detail', isAdmin: true }
      },
      {
        path: 'store',
        name: 'AdminStore',
        component: () => import('../views/admin/AdminStoreView.vue'),
        meta: { title: 'Cửa hàng & Đơn hàng', titleEn: 'Store & Orders', isAdmin: true }
      },
      {
        path: 'store/skins',
        redirect: '/admin/store'
      },
      {
        path: 'store/orders',
        redirect: '/admin/store'
      },
      {
        path: 'reconciliations',
        alias: 'store/reconciliations',
        name: 'AdminReconciliations',
        component: () => import('../views/admin/AdminReconciliationsView.vue'),
        meta: { title: 'Đối soát Late-PAID', titleEn: 'Late-PAID Reconciliations', isAdmin: true }
      },
      {
        path: 'tickets',
        name: 'AdminTickets',
        component: () => import('../views/admin/AdminTicketsView.vue'),
        meta: { title: 'Kho Mã Quà Tặng', titleEn: 'Reward Tickets', isAdmin: true }
      },
      {
        path: 'questions',
        name: 'AdminQuestions',
        component: () => import('../views/admin/AdminQuestionsView.vue'),
        meta: { title: 'Kho Câu Hỏi', titleEn: 'Question Pool', requiresAuth: true, isAdmin: true }
      },
      {
        path: 'news',
        name: 'AdminNews',
        component: () => import('../views/admin/AdminNewsView.vue'),
        meta: { title: 'Quản lý bản tin', titleEn: 'News CMS', isAdmin: true }
      },
      {
        path: 'news/editor',
        name: 'AdminNewsCreate',
        component: () => import('../views/admin/AdminNewsEditorView.vue'),
        meta: { title: 'Tạo bản tin', titleEn: 'Create News', isAdmin: true }
      },
      {
        path: 'news/editor/:id',
        name: 'AdminNewsEdit',
        component: () => import('../views/admin/AdminNewsEditorView.vue'),
        meta: { title: 'Sửa bản tin', titleEn: 'Edit News', isAdmin: true }
      },
      {
        path: 'news/:id',
        name: 'AdminNewsDetail',
        component: () => import('../views/admin/AdminNewsDetailView.vue'),
        meta: { title: 'Xem bản tin', titleEn: 'News Preview', isAdmin: true }
      },
      {
        path: 'audit-logs',
        name: 'AdminAuditLogs',
        component: () => import('../views/admin/AdminAuditLogsView.vue'),
        meta: { title: 'Nhật ký kiểm toán', titleEn: 'Admin Audit Logs', isAdmin: true }
      },
      {
        path: 'system',
        name: 'AdminSystem',
        component: () => import('../views/admin/AdminSystemView.vue'),
        meta: { title: 'Sức khỏe hệ thống', titleEn: 'System Health', isAdmin: true }
      }
    ]
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0, behavior: 'smooth' }
  }
})

// Navigation Guard: SSO Handoff & Phân quyền Authorization giữa Admin và User
router.beforeEach(async (to, _from, next) => {
  // Phân biệt PayOS callback (?code=00&orderCode=...&status=PAID&cancel=...) với Unity SSO code (?code=<one_time_code>)
  const isPayOSCallback =
    Boolean(to.query.orderCode) ||
    Boolean(to.query.payment) ||
    to.query.cancel !== undefined ||
    to.query.status === 'PAID' ||
    to.query.status === 'CANCELLED'

  // 0. Xử lý SSO Handoff từ Unity game (?code=<one_time_code>)
  const rawCode = Array.isArray(to.query.code) ? to.query.code[0] : to.query.code
  const ssoCode = !isPayOSCallback && typeof rawCode === 'string' ? rawCode.trim() : ''

  if (ssoCode && ssoCode !== '00') {
    const authStore = useAuthStore()
    try {
      await authStore.loginWithSsoCode(ssoCode)
    } catch {
      // Bỏ qua lỗi (code hết hạn/không hợp lệ/tài khoản bị khóa) để vẫn vào trang bình thường
    }

    const cleanedQuery = { ...to.query }
    delete cleanedQuery.code

    const targetPath = to.path === '/' ? '/store' : to.path
    return next({ path: targetPath, query: cleanedQuery, replace: true })
  }

  const authStore = useAuthStore()
  if (getStoredAuthToken()) {
    await authStore.verifySessionOnBoot()
  }

  const token = getStoredAuthToken()
  const user = getStoredAuthUser()

  const isAuthenticated = !!token && !!user
  const isAdmin = user?.role?.toLowerCase() === 'admin' && (user?.status?.toUpperCase() || 'ACTIVE') === 'ACTIVE'
  const localDevBypass = isLocalDevMode()

  // 1. Kiểm tra Route yêu cầu đăng nhập chung (như /profile, /profile/edit)
  if (to.matched.some(record => record.meta.requiresAuth) && !(localDevBypass && to.path === '/profile')) {
    if (!isAuthenticated) {
      next({ path: '/login', query: { redirect: to.fullPath } })
      return
    }
  }

  // 2. Kiểm tra Route đặc quyền Quản trị viên (Admin Console /admin/*)
  // Chỉ cho phép bypass khi bật VITE_LOCAL_DEV_MODE=true trên npm run dev; mọi môi trường khác bắt buộc kiểm tra quyền Admin
  if (to.matched.some(record => record.meta.isAdmin) && !localDevBypass) {
    if (!isAuthenticated) {
      next({ path: '/login', query: { redirect: to.fullPath } })
      return
    }
    // Nếu đã đăng nhập nhưng KHÔNG phải admin: chặn lại và chuyển về profile kèm thông báo từ chối
    if (!isAdmin) {
      next({ path: '/profile', query: { accessDenied: 'admin_only' } })
      return
    }
  }

  // 3. Nếu đã đăng nhập mà truy cập lại trang /login hoặc /register
  if ((to.path === '/login' || to.path === '/register') && isAuthenticated) {
    if (isAdmin) {
      next('/admin/dashboard')
    } else {
      next('/profile')
    }
    return
  }

  next()
})

export const updateDocumentTitle = (meta?: Record<string, any>) => {
  if (typeof document === 'undefined') return
  const isEn = typeof window !== 'undefined' && localStorage.getItem('ter_locale') === 'en'
  const rawTitle = isEn ? (meta?.titleEn || meta?.title) : meta?.title
  document.title = rawTitle || 'The Empty Room'
}

// Transitions.dev: View Transitions API mượt khi chuyển trang chính
let resolveRouteVt: (() => void) | null = null

router.beforeResolve((to, from) => {
  if (!from.name || to.path === from.path) return
  if (to.query.code || to.query.orderCode || to.query.payment) return
  if (!supportsViewTransitions() || prefersReducedMotion()) return

  return new Promise<void>((resolve) => {
    try {
      const doc = document as Document & {
        startViewTransition?: (cb: () => Promise<void>) => unknown
      }
      doc.startViewTransition?.(() => {
        resolve()
        return new Promise<void>((done) => {
          resolveRouteVt = done
          setTimeout(() => {
            if (resolveRouteVt === done) {
              resolveRouteVt = null
              done()
            }
          }, 120)
        })
      })
    } catch {
      resolve()
    }
  })
})

// Cập nhật tiêu đề tab trình duyệt theo ngôn ngữ hiện tại (VN/EN) & hoàn tất View Transition
router.afterEach((to) => {
  updateDocumentTitle(to.meta)
  if (resolveRouteVt) {
    const done = resolveRouteVt
    resolveRouteVt = null
    void nextTick(() => done())
  }
})
