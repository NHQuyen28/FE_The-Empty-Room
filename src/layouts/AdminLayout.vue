<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import {
  LayoutDashboard,
  Radio,
  Users,
  ShoppingBag,
  Newspaper,
  Ticket,
  Database,
  Scale,
  ClipboardList,
  Activity,
  ExternalLink,
  Menu,
  LogOut,
  X
} from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useAdminStore } from '../stores/admin'
import { useLocaleStore } from '../stores/locale'
import { isLocalDevMode } from '../utils/env'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const adminStore = useAdminStore()
const localeStore = useLocaleStore()

const isSidebarOpen = ref(true)
const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value
}

const isLogoutModalOpen = ref(false)
const isLoggingOut = ref(false)

const handleConfirmLogout = async () => {
  if (isLoggingOut.value) return
  isLoggingOut.value = true
  try {
    await authStore.logout()
    isLogoutModalOpen.value = false
    router.push('/login')
  } finally {
    isLoggingOut.value = false
  }
}

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isLogoutModalOpen.value && !isLoggingOut.value) {
    isLogoutModalOpen.value = false
  }
}

// Tối ưu hóa phản hồi responsive trên thiết bị di động & Kiểm tra đặc quyền Admin
onMounted(() => {
  if (!isLocalDevMode()) {
    if (!authStore.isAuthenticated) {
      router.replace({ path: '/login', query: { redirect: route.fullPath } })
      return
    }
    if (!authStore.isAdmin) {
      router.replace({ path: '/profile', query: { accessDenied: 'admin_only' } })
      return
    }
  }

  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    isSidebarOpen.value = false
  }

  window.addEventListener('keydown', handleKeyDown)
  void adminStore.fetchPendingReconciliationCount()
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})

// Tự động thu gọn sidebar trên di động khi chuyển route
watch(
  () => route.path,
  () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      isSidebarOpen.value = false
    }
  }
)

const navItems = computed(() => [
  {
    name: localeStore.t('Tổng Quan Dashboard', 'Dashboard Overview'),
    path: '/admin/dashboard',
    icon: LayoutDashboard,
    badge: 0
  },
  {
    name: localeStore.t('Giám Sát Phòng Chơi', 'Game Room Monitor'),
    path: '/admin/live-rooms',
    icon: Radio,
    badge: 0
  },
  {
    name: localeStore.t('Quản Lý Người Dùng', 'User Management'),
    path: '/admin/users',
    icon: Users,
    badge: 0
  },
  {
    name: localeStore.t('Quản Lý Giao Dịch & Cửa Hàng', 'Orders & Store'),
    path: '/admin/store',
    icon: ShoppingBag,
    badge: 0
  },
  {
    name: localeStore.t('Đối Soát Late-PAID', 'Late-PAID Reconciliations'),
    path: '/admin/reconciliations',
    icon: Scale,
    badge: adminStore.pendingReconciliationCount
  },
  {
    name: localeStore.t('Kho Mã Quà Tặng', 'Reward Tickets'),
    path: '/admin/tickets',
    icon: Ticket,
    badge: 0
  },
  {
    name: localeStore.t('Kho Câu Hỏi', 'Question Pool'),
    path: '/admin/questions',
    icon: Database,
    badge: 0
  },
  {
    name: localeStore.t('Quản Trị Bản Tin (CMS)', 'News CMS'),
    path: '/admin/news',
    icon: Newspaper,
    badge: 0
  },
  {
    name: localeStore.t('Nhật Ký Kiểm Toán', 'Audit Logs'),
    path: '/admin/audit-logs',
    icon: ClipboardList,
    badge: 0
  },
  {
    name: localeStore.t('Sức Khỏe Hệ Thống', 'System Health'),
    path: '/admin/system',
    icon: Activity,
    badge: 0
  }
])
</script>

<template>
  <!-- Giao diện Admin: Header đặt trên cùng, nút 3 gạch nằm thẳng hàng chuẩn xác trên cột bên trái -->
  <div class="h-screen flex flex-col overflow-hidden bg-[#0a0c0f] text-slate-100 font-sans selection:bg-amber-400 selection:text-black">
    <!-- Topbar Điều Khiển Cố Định Trên Cùng (Nút 3 gạch dán thẳng trên cột 64px) -->
    <header class="h-14 shrink-0 border-b border-[#222732] bg-[#11141b] sticky top-0 z-50 flex items-center justify-between select-none pr-4 sm:pr-6">
      <div class="flex items-center">
        <!-- Nút 3 gạch ngang nằm trong box w-16 (64px), căn giữa hoàn hảo thẳng trục trên cột sidebar -->
        <div class="w-16 h-14 flex items-center justify-center shrink-0">
          <button
            @click="toggleSidebar"
            class="p-2 rounded text-slate-400 hover:text-white hover:bg-[#1a1f2c] transition cursor-pointer flex items-center justify-center"
            :title="localeStore.t('Thu gọn / Mở rộng Sidebar', 'Toggle Sidebar')"
          >
            <Menu class="w-5 h-5" />
          </button>
        </div>

        <!-- Tiêu đề Header nằm ngay cạnh nút 3 gạch -->
        <div class="flex items-center gap-2 pl-1 sm:pl-2">
          <span class="font-bold tracking-wide text-amber-400 text-sm sm:text-base whitespace-nowrap">
            {{ localeStore.t('QUẢN TRỊ HỆ THỐNG', 'SYSTEM ADMINISTRATION') }}
          </span>
        </div>
      </div>

      <!-- Tiện ích Topbar: Toggle VN/EN & Link Về Website -->
      <div class="flex items-center gap-4 text-sm shrink-0">
        <button
          type="button"
          @click="localeStore.toggleLocale()"
          class="flex items-center border border-[#262c3b] bg-[#0a0c0f] text-xs font-mono font-bold rounded cursor-pointer overflow-hidden"
        >
          <span class="px-2 py-1 transition" :class="localeStore.isVi ? 'bg-amber-400 text-black' : 'text-slate-400 hover:text-white'">VN</span>
          <span class="px-2 py-1 transition" :class="localeStore.isEn ? 'bg-amber-400 text-black' : 'text-slate-400 hover:text-white'">EN</span>
        </button>

        <RouterLink
          to="/"
          class="flex items-center gap-1.5 text-slate-300 hover:text-amber-400 transition font-medium"
          :title="localeStore.t('Mở giao diện trang người chơi', 'Open player website')"
        >
          <ExternalLink class="w-4 h-4" />
          <span>{{ localeStore.t('Về Website', 'Back to Website') }}</span>
        </RouterLink>
      </div>
    </header>

    <!-- Khung Thân 2 Cột: Sidebar Cố Định Dán Chặt Bên Trái + Viewport Cuộn Bên Phải -->
    <div class="flex-1 flex overflow-hidden relative">
      <!-- Backdrop khi Sidebar mở trên màn hình nhỏ -->
      <div
        v-if="isSidebarOpen"
        @click="isSidebarOpen = false"
        class="fixed inset-0 bg-black/60 z-30 md:hidden backdrop-blur-xs transition-opacity"
      ></div>

      <!-- SIDEBAR QUẢN TRỊ (LUÔN DÁN CỐ ĐỊNH TRÊN SCENE) -->
      <aside
        class="border-r border-[#222732] bg-[#0e1117] transition-all duration-200 flex flex-col justify-between shrink-0 h-full select-none z-30"
        :class="isSidebarOpen ? 'w-72' : 'w-16'"
      >
        <!-- Danh sách Menu Điều Hướng -->
        <div class="py-3 space-y-1 px-2 overflow-y-auto flex-1">
          <div v-if="isSidebarOpen" class="px-3 pb-2 text-[11px] uppercase tracking-wider text-slate-400 font-bold">
            {{ localeStore.t('DANH MỤC QUẢN TRỊ', 'ADMIN MENU') }}
          </div>

          <RouterLink
            v-for="item in navItems"
            :key="item.path"
            :to="item.path"
            class="flex items-center gap-3 px-3 py-2.5 rounded-md transition text-sm font-medium group relative"
            :class="[
              route.path === item.path || (item.path !== '/admin/dashboard' && route.path.startsWith(item.path))
                ? 'bg-amber-400 text-black font-bold shadow'
                : 'text-slate-300 hover:text-white hover:bg-[#181d28]',
              isSidebarOpen ? '' : 'justify-center px-0'
            ]"
            :title="item.name"
          >
            <component :is="item.icon" class="w-5 h-5 shrink-0" />
            <span v-if="isSidebarOpen" class="truncate flex-1">{{ item.name }}</span>
            <span
              v-if="item.badge > 0"
              class="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-red-600 text-white shrink-0"
              :class="isSidebarOpen ? '' : 'absolute -top-1 -right-1 min-w-[16px] text-center px-1 leading-none'"
            >
              {{ item.badge > 99 ? '99+' : item.badge }}
            </span>
          </RouterLink>
        </div>

        <!-- Chân Sidebar: Thông tin tài khoản Admin + Nút Đăng Xuất -->
        <div class="p-3 border-t border-[#222732] bg-[#0b0e14] shrink-0">
          <div class="flex items-center justify-between gap-2">
            <!-- Click trực tiếp vào Admin để vào trang Profile người dùng của Admin -->
            <RouterLink
              :to="authStore.user?.id ? ('/admin/users/' + authStore.user.id) : '/admin/users'"
              class="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-[#161a24] transition group cursor-pointer flex-1 min-w-0"
              :class="[
                (authStore.user?.id && route.path === '/admin/users/' + authStore.user.id) ? 'bg-[#181d28] border border-amber-400/40' : '',
                isSidebarOpen ? '' : 'justify-center p-1'
              ]"
              :title="localeStore.t('Xem hồ sơ Quản trị viên', 'View Administrator Profile')"
            >
              <div class="w-8 h-8 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-amber-400 group-hover:text-black transition">
                AD
              </div>
              <div v-if="isSidebarOpen" class="flex-1 min-w-0">
                <div class="text-xs font-bold text-white truncate group-hover:text-amber-400 transition">
                  {{ authStore.user?.username || 'Admin' }}
                </div>
                <div class="text-[11px] text-slate-400 truncate">
                  {{ localeStore.t('Quản trị viên', 'Administrator') }}
                </div>
              </div>
            </RouterLink>

            <!-- Nút Đăng Xuất (khi sidebar mở) -->
            <button
              v-if="isSidebarOpen"
              @click="isLogoutModalOpen = true"
              class="p-2 text-slate-400 hover:text-red-400 hover:bg-red-950/40 rounded-md transition cursor-pointer shrink-0"
              :title="localeStore.t('Đăng xuất khỏi phiên quản trị', 'Sign out of Admin session')"
            >
              <LogOut class="w-4 h-4" />
            </button>
          </div>

          <!-- Nút Đăng Xuất (khi sidebar thu gọn) -->
          <button
            v-if="!isSidebarOpen"
            @click="isLogoutModalOpen = true"
            class="mt-2 w-full p-2 text-slate-400 hover:text-red-400 hover:bg-red-950/40 rounded-md transition cursor-pointer flex items-center justify-center"
            title="Đăng xuất khỏi phiên quản trị"
          >
            <LogOut class="w-4 h-4" />
          </button>
        </div>
      </aside>

      <!-- VIEWPORT NỘI DUNG CHÍNH (ĐỘC LẬP CUỘN, FULL-WIDTH) -->
      <main class="flex-1 h-full overflow-y-auto bg-[#0a0c0f] p-4 sm:p-6 lg:p-8">
        <RouterView />
      </main>
    </div>

    <!-- MODAL XÁC NHẬN ĐĂNG XUẤT HỆ THỐNG -->
    <div
      v-if="isLogoutModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div
        class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-md w-full shadow-2xl shadow-black overflow-hidden flex flex-col"
      >
        <!-- Modal Header -->
        <div class="p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
          <div class="flex items-center gap-2.5 text-red-400 font-bold text-sm font-mono">
            <div class="p-2 rounded bg-red-950/60 border border-red-700/50">
              <LogOut class="w-4 h-4" />
            </div>
            <span>{{ localeStore.t('XÁC NHẬN ĐĂNG XUẤT', 'CONFIRM LOGOUT') }}</span>
          </div>

          <button
            @click="isLogoutModalOpen = false"
            class="p-1 text-zinc-400 hover:text-white hover:bg-[#202736] rounded transition"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Modal Body -->
        <div class="p-6 space-y-3 text-sm">
          <p class="text-zinc-200 leading-relaxed">
            {{ localeStore.t(
              'Bạn có chắc chắn muốn kết thúc phiên làm việc Quản trị viên và đăng xuất khỏi The Empty Room?',
              'Are you sure you want to end your Administrator session and sign out of The Empty Room?'
            ) }}
          </p>
          <div class="p-3 bg-red-950/30 border border-red-800/40 rounded text-red-300 text-xs font-mono">
            {{ localeStore.t(
              'Hệ thống sẽ dọn dẹp phiên làm việc của tài khoản và chuyển bạn về trang Đăng nhập.',
              'Your session will be cleared and you will be redirected to the Login page.'
            ) }}
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="p-4 border-t border-[#222732] bg-[#141822] flex items-center justify-end gap-3 font-mono text-xs">
          <button
            type="button"
            @click="isLogoutModalOpen = false"
            :disabled="isLoggingOut"
            class="px-4 py-2 rounded text-zinc-400 hover:text-white hover:bg-[#1f2533] transition disabled:opacity-50 cursor-pointer"
          >
            {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
          </button>
          <button
            type="button"
            @click="handleConfirmLogout"
            :disabled="isLoggingOut"
            class="px-5 py-2 rounded font-bold bg-red-600 text-white hover:bg-red-500 transition shadow-md shadow-red-600/30 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <LogOut class="w-3.5 h-3.5" />
            <span>{{ isLoggingOut ? localeStore.t('Đang đăng xuất...', 'Signing out...') : localeStore.t('Đăng Xuất Ngay', 'Log Out Now') }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
