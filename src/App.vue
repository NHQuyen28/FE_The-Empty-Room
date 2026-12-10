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
  ShieldAlert 
} from 'lucide-vue-next'
import { useAuthStore } from './stores/auth'
import { useLocaleStore } from './stores/locale'
import { formatDate } from './utils/formatters'
import { isLocalDevMode } from './utils/env'
import RetroModal from './components/common/RetroModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const localeStore = useLocaleStore()

watch(() => localeStore.locale, () => {
  updateDocumentTitle(route.meta)
})

const activeBanModal = ref<any>(null)

const onAccountBanned = (e: any) => {
  activeBanModal.value = e.detail
}

const onUnauthorized = () => {
  if (authStore.isAuthenticated) {
    void authStore.logout({ skipApi: true })
  }
  if (route.meta?.requiresAuth && route.path !== '/login') {
    void router.push('/login')
  }
}

onMounted(() => {
  window.addEventListener('ter:account-banned', onAccountBanned)
  window.addEventListener('ter:unauthorized', onUnauthorized)
})

onUnmounted(() => {
  window.removeEventListener('ter:account-banned', onAccountBanned)
  window.removeEventListener('ter:unauthorized', onUnauthorized)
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
    <!-- Header Retro OS (Chỉ hiển thị cho người chơi thông thường) -->
    <header v-if="!isAdminRoute" class="border-b-2 border-backrooms-border bg-backrooms-surface/95 backdrop-blur sticky top-0 z-40 select-none">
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
            <span>LỆNH ĐÌNH CHỈ AN NINH MỨC ĐỘ 4</span>
          </div>
          <div class="space-y-1 text-[11px]">
            <div><strong>Lý do kỷ luật:</strong> {{ activeBanModal.reason }}</div>
            <div><strong>Thời hạn hiệu lực:</strong> {{ activeBanModal.durationText || 'Vĩnh viễn' }}</div>
            <div v-if="activeBanModal.bannedAt"><strong>Thời điểm thi hành:</strong> {{ formatDate(activeBanModal.bannedAt, '') }}</div>
            <div v-if="activeBanModal.note"><strong>Ghi chú từ Admin:</strong> {{ activeBanModal.note }}</div>
          </div>
        </div>
        <p class="text-[10px] text-gray-400 italic">
          *Mọi thắc mắc hoặc khiếu nại liên quan đến quyết định này, vui lòng liên hệ Bộ phận An ninh qua email hỗ trợ của The Empty Room.
        </p>
        <button
          @click="activeBanModal = null"
          class="w-full py-2 bg-red-900 hover:bg-red-800 text-white font-bold uppercase tracking-wider transition cursor-pointer"
        >
          XÁC NHẬN & ĐÓNG CỬA SỔ
        </button>
      </div>
    </RetroModal>
  </div>
</template>
