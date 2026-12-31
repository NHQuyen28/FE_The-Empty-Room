<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { updateDocumentTitle } from './router'
import { 
  ShoppingBag, 
  LogIn, 
  Home, 
  Newspaper, 
  User,
  Users,
  ShieldAlert 
} from 'lucide-vue-next'
import { useAuthStore } from './stores/auth'
import { useLocaleStore } from './stores/locale'
import { usePendingPaymentStore } from './stores/pendingPayment'
import { useFriendsStore } from './stores/friends'
import { formatDate } from './utils/formatters'
import { isLocalDevMode } from './utils/env'
import { hasPendingSsoCodeInLocation, setStoredAuthUser } from './utils/authStorage'
import RetroModal from './components/common/RetroModal.vue'
import FloatingPendingPayment from './components/common/FloatingPendingPayment.vue'
import AppToastContainer from './components/common/AppToastContainer.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const localeStore = useLocaleStore()
const pendingPaymentStore = usePendingPaymentStore()
const friendsStore = useFriendsStore()

watch(
  () => [authStore.isAuthenticated, authStore.token, authStore.isSsoExchanging] as const,
  ([authenticated, token, exchanging]) => {
    if (exchanging || hasPendingSsoCodeInLocation()) {
      return
    }
    if (authenticated && token && token !== 'demo-localhost-token') {
      void pendingPaymentStore.fetchActivePendingOrders()
      void friendsStore.fetchRequestsSummary()
    } else {
      pendingPaymentStore.clearPendingState()
      friendsStore.clearState()
    }
  },
  { immediate: true }
)

watch(() => localeStore.locale, () => {
  updateDocumentTitle(route.meta)
})

const activeBanModal = ref<any>(null)

const isHandlingForbidden = ref(false)

const onAccountBanned = (e: any) => {
  activeBanModal.value = e.detail
  pendingPaymentStore.clearPendingState()
  friendsStore.clearState()
  if (authStore.isAuthenticated) {
    void authStore.logout({ skipApi: true })
  }
  if (route.path.startsWith('/admin')) {
    void router.replace({ path: '/login', query: { reason: 'session_revoked' } })
  }
}

const onUnauthorized = (e: Event) => {
  if (authStore.isSsoExchanging || hasPendingSsoCodeInLocation()) {
    return
  }
  const detail = (e as CustomEvent)?.detail || {}
  const wasAuthenticated = authStore.isAuthenticated
  pendingPaymentStore.clearPendingState()
  friendsStore.clearState()
  if (wasAuthenticated) {
    void authStore.logout({ skipApi: true })
  }
  const isProtected = Boolean(route.meta?.requiresAuth || route.meta?.isAdmin)
  if ((wasAuthenticated || isProtected) && route.path !== '/login') {
    const isSessionRevoked = detail?.errorCode === 'SESSION_REVOKED'
    void router.push({
      path: '/login',
      query: isSessionRevoked ? { reason: 'session_revoked' } : undefined
    })
  }
}

const onForbidden = async () => {
  if (!route.path.startsWith('/admin') || isHandlingForbidden.value) return
  isHandlingForbidden.value = true
  try {
    // Đồng bộ lại role mới nhất từ server để tránh vòng lặp Back -> /admin/* -> 403
    if (authStore.isAuthenticated) {
      await authStore.fetchProfile().catch(() => null)
      if (authStore.user && authStore.user.role?.toLowerCase() === 'admin') {
        authStore.user = { ...authStore.user, role: 'user' }
        setStoredAuthUser(authStore.user)
      }
    }
    await router.replace({ path: '/profile', query: { accessDenied: 'admin_only' } })
  } finally {
    isHandlingForbidden.value = false
  }
}

const onSessionSyncedLogout = () => {
  pendingPaymentStore.clearPendingState()
  friendsStore.clearState()
  const isProtected = Boolean(route.meta?.requiresAuth || route.meta?.isAdmin)
  if (isProtected && route.path !== '/login') {
    void router.replace('/login')
  }
}

const onSessionSyncedLogin = () => {
  if (route.path === '/login') {
    void router.replace(authStore.isAdmin ? '/admin/dashboard' : '/store')
  }
}

const isScrolled = ref(false)
const handleWindowScroll = () => {
  isScrolled.value = window.scrollY > 12
}

onMounted(() => {
  window.addEventListener('scroll', handleWindowScroll, { passive: true })
  handleWindowScroll()
  window.addEventListener('ter:account-banned', onAccountBanned)
  window.addEventListener('ter:unauthorized', onUnauthorized)
  window.addEventListener('ter:forbidden', onForbidden)
  window.addEventListener('ter:session-synced-logout', onSessionSyncedLogout)
  window.addEventListener('ter:session-synced-login', onSessionSyncedLogin)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleWindowScroll)
  window.removeEventListener('ter:account-banned', onAccountBanned)
  window.removeEventListener('ter:unauthorized', onUnauthorized)
  window.removeEventListener('ter:forbidden', onForbidden)
  window.removeEventListener('ter:session-synced-logout', onSessionSyncedLogout)
  window.removeEventListener('ter:session-synced-login', onSessionSyncedLogin)
})

// Kiểm tra trang Admin: Nếu là admin route, tắt sạch FX (CRT, scanlines, vhs-noise) và ẩn header/footer portal
const isAdminRoute = computed(() => route.path.startsWith('/admin'))

const showLocalAdminShortcut = computed(() => isLocalDevMode())
</script>

<template>
  <div 
    class="flex flex-col transition-all"
    :class="[
      isAdminRoute 
        ? 'h-screen overflow-hidden bg-[#0a0c0f] text-slate-100 font-sans' 
        : 'public-portal min-h-screen bg-backrooms-dark text-backrooms-fluorescent font-terminal selection:bg-backrooms-yellow selection:text-black'
    ]"
  >
    <!-- Header Retro OS (Chỉ hiển thị cho người chơi thông thường — Smoky Tactical Glass khi cuộn) -->
    <header
      v-if="!isAdminRoute"
      class="sticky top-0 z-40 select-none transition-all duration-200 border-b"
      :class="
        isScrolled
          ? 'tactical-glass border-backrooms-yellow/25'
          : 'bg-backrooms-surface/95 backdrop-blur border-backrooms-border'
      "
    >
      <div class="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mx-auto h-14 flex items-center justify-between text-sm sm:text-base">
        <!-- Logo & Terminal Status -->
        <RouterLink to="/" class="flex items-center gap-2 font-bold tracking-widest text-backrooms-yellow hover:text-white transition">
          <span class="w-3 h-3 bg-backrooms-rec rounded-none animate-rec inline-block"></span>
          <span class="tracking-widest hidden sm:inline">The Empty Room</span>
        </RouterLink>

        <!-- Navigation Links & System Controls -->
        <div class="flex items-center gap-3 sm:gap-4">
          <nav class="flex gap-2 sm:gap-3 text-xs sm:text-sm uppercase tracking-wider font-bold items-center">
            <RouterLink 
              to="/" 
              class="flex items-center gap-1.5 hover:text-backrooms-yellow transition px-2 py-1 border border-transparent hover:border-backrooms-border"
              active-class="text-backrooms-yellow border-backrooms-border bg-backrooms-dark"
            >
              <Home class="w-4 h-4" />
              <span class="hidden sm:inline">{{ localeStore.t('TRANG CHỦ', 'HOME') }}</span>
            </RouterLink>

            <RouterLink 
              to="/news" 
              class="flex items-center gap-1.5 hover:text-backrooms-yellow transition px-2 py-1 border border-transparent hover:border-backrooms-border"
              active-class="text-backrooms-yellow border-backrooms-border bg-backrooms-dark"
            >
              <Newspaper class="w-4 h-4" />
              <span>{{ localeStore.t('TIN TỨC', 'NEWS') }}</span>
            </RouterLink>
            
            <RouterLink 
              to="/store" 
              class="flex items-center gap-1.5 hover:text-backrooms-yellow transition px-2 py-1 border border-transparent hover:border-backrooms-border"
              active-class="text-backrooms-yellow border-backrooms-border bg-backrooms-dark"
            >
              <ShoppingBag class="w-4 h-4" />
              <span>{{ localeStore.t('CỬA HÀNG', 'STORE') }}</span>
            </RouterLink>

            <!-- Mục Bạn bè (chỉ hiện khi đã đăng nhập, kèm badge lời mời đang chờ) -->
            <RouterLink
              v-if="authStore.isAuthenticated"
              to="/friends"
              class="relative flex items-center gap-1.5 hover:text-backrooms-yellow transition px-2 py-1 border border-transparent hover:border-backrooms-border"
              active-class="text-backrooms-yellow border-backrooms-border bg-backrooms-dark"
              :title="localeStore.t('Bạn bè & Tặng Vé Đổi Nhân Vật', 'Friends & Gift Tickets')"
            >
              <Users class="w-4 h-4 shrink-0" />
              <span class="hidden md:inline">{{ localeStore.t('BẠN BÈ', 'FRIENDS') }}</span>
              <span
                v-if="friendsStore.incomingCount > 0"
                class="px-1.5 py-0.5 bg-backrooms-yellow text-black text-[10px] font-mono font-extrabold leading-none"
              >
                {{ friendsStore.incomingCount > 99 ? '99+' : friendsStore.incomingCount }}
              </span>
            </RouterLink>
            
            <!-- Trạng thái Đăng Nhập / Profile trên Header -->
            <RouterLink 
              :to="authStore.isAuthenticated ? '/profile' : '/login'" 
              class="flex items-center gap-1.5 hover:text-backrooms-yellow transition px-2 py-1 border border-transparent hover:border-backrooms-border"
              active-class="text-backrooms-yellow border-backrooms-border bg-backrooms-dark"
            >
              <component :is="authStore.isAuthenticated ? User : LogIn" class="w-4 h-4" :class="authStore.isAuthenticated ? 'text-emerald-400' : ''" />
              <span v-if="authStore.isAuthenticated" class="text-emerald-400 max-w-[80px] sm:max-w-[120px] truncate">
                {{ authStore.user?.username }}
              </span>
              <span v-else>{{ localeStore.t('ĐĂNG NHẬP', 'LOGIN') }}</span>
            </RouterLink>

            <!-- Lối tắt Admin Console (Chỉ hiển thị khi bật VITE_LOCAL_DEV_MODE trên npm run dev) -->
            <RouterLink 
              v-if="showLocalAdminShortcut"
              to="/admin/dashboard" 
              class="flex items-center gap-1.5 text-amber-400 hover:text-black hover:bg-amber-400 transition px-2 py-1 border border-amber-500/80 bg-amber-950/40 text-xs font-mono font-bold"
              :title="localeStore.t('Truy cập Bảng điều khiển Quản trị viên', 'Open Admin Console')"
            >
              <ShieldAlert class="w-3.5 h-3.5 text-amber-400 group-hover:text-black" />
              <span class="hidden sm:inline">{{ localeStore.t('Vào trang admin', 'Admin Page') }}</span>
            </RouterLink>

            <!-- Toggle Ngôn ngữ VN / EN -->
            <button
              type="button"
              @click="localeStore.toggleLocale()"
              class="flex items-center border border-backrooms-border bg-backrooms-dark text-xs font-mono font-bold cursor-pointer overflow-hidden"
              :title="localeStore.t('Chuyển sang Tiếng Anh', 'Switch to Vietnamese')"
            >
              <span class="px-2 py-1 transition" :class="localeStore.isVi ? 'bg-backrooms-yellow text-black' : 'text-gray-400 hover:text-white'">VN</span>
              <span class="px-2 py-1 transition" :class="localeStore.isEn ? 'bg-backrooms-yellow text-black' : 'text-gray-400 hover:text-white'">EN</span>
            </button>
          </nav>
        </div>
      </div>
    </header>

    <!-- Nội dung chính (RouterView) -->
    <main :class="isAdminRoute ? 'flex-1 w-full flex flex-col overflow-hidden' : 'flex-1 w-full relative z-10 pb-12'">
      <RouterView />
    </main>

    <!-- Footer (Đã xóa 2 dòng đầu theo yêu cầu) -->
    <footer v-if="!isAdminRoute" class="border-t-2 border-backrooms-border py-6 text-center text-sm font-mono select-none relative z-10 bg-backrooms-surface/40">
      <p class="text-gray-400 text-xs sm:text-sm">
        {{ localeStore.t('DỰ ÁN THE EMPTY ROOM © 2026. MỌI BẤT THƯỜNG ĐỀU ĐƯỢC KIỂM SOÁT.', 'THE EMPTY ROOM PROJECT © 2026. ALL ANOMALIES CONTAINED.') }}
      </p>
    </footer>

    <!-- Thông báo nổi đơn hàng đang chờ thanh toán (Public Portal) -->
    <FloatingPendingPayment v-if="!isAdminRoute" />

    <!-- Hệ thống Toast xếp chồng Kobra (dùng chung toàn app) -->
    <AppToastContainer />

    <!-- Modal Thông Báo Tài Khoản Bị Đình Chỉ (BANNED 403) -->
    <RetroModal
      :is-open="!!activeBanModal"
      :title="localeStore.t('TRUY CẬP BỊ TỪ CHỐI', 'ACCESS DENIED')"
      :subtitle="localeStore.t('Hồ sơ khảo sát viên đã bị phong tỏa bởi Ban Quản Trị', 'Account suspended by Administration')"
      max-width="max-w-md"
      @close="activeBanModal = null"
    >
      <div v-if="activeBanModal" class="space-y-4 font-mono text-xs">
        <div class="p-3 bg-red-950/60 border border-red-500/80 rounded space-y-2 text-red-200">
          <div class="flex items-center gap-2 font-bold text-red-400 uppercase">
            <ShieldAlert class="w-4 h-4 shrink-0" />
            <span>{{ localeStore.t('LỆNH ĐÌNH CHỈ AN NINH MỨC ĐỘ 4', 'LEVEL 4 SECURITY SUSPENSION') }}</span>
          </div>
          <div class="space-y-1 text-[11px]">
            <div><strong>{{ localeStore.t('Lý do kỷ luật:', 'Reason:') }}</strong> {{ activeBanModal.reason }}</div>
            <div><strong>{{ localeStore.t('Thời hạn hiệu lực:', 'Duration:') }}</strong> {{ activeBanModal.durationText || localeStore.t('Vĩnh viễn', 'Permanent') }}</div>
            <div v-if="activeBanModal.bannedAt"><strong>{{ localeStore.t('Thời điểm thi hành:', 'Issued at:') }}</strong> {{ formatDate(activeBanModal.bannedAt, '') }}</div>
            <div v-if="activeBanModal.bannedUntil"><strong>{{ localeStore.t('Hết hạn vào:', 'Expires at:') }}</strong> {{ formatDate(activeBanModal.bannedUntil, '') }}</div>
            <div v-if="activeBanModal.note"><strong>{{ localeStore.t('Ghi chú từ Admin:', 'Admin note:') }}</strong> {{ activeBanModal.note }}</div>
          </div>
        </div>
        <p class="text-[10px] text-gray-400 italic">
          {{ localeStore.t(
            '*Mọi thắc mắc hoặc khiếu nại liên quan đến quyết định này, vui lòng liên hệ Bộ phận An ninh qua email hỗ trợ của The Empty Room.',
            '*For questions or appeals regarding this suspension, please contact The Empty Room support team.'
          ) }}
        </p>
        <button
          @click="activeBanModal = null"
          class="w-full py-2 bg-red-900 hover:bg-red-800 text-white font-bold uppercase tracking-wider transition cursor-pointer"
        >
          {{ localeStore.t('XÁC NHẬN & ĐÓNG CỬA SỔ', 'ACKNOWLEDGE & CLOSE') }}
        </button>
      </div>
    </RetroModal>
  </div>
</template>
