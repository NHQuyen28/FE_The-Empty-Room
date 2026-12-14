<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  X,
  Search,
  FileText,
  ShoppingBag,
  UserPlus,
  ShieldAlert,
  Settings,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Info,
  ArrowRight,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'
import type { RecentActivity } from '../../types/admin'
import { formatVND, formatDate } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps<{
  isOpen: boolean
  activities: RecentActivity[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'navigate', targetRoute: string): void
}>()

const router = useRouter()

const searchQuery = ref('')
const activeFilter = ref<'all' | 'order' | 'user' | 'system'>('all')
const currentPage = ref(1)
const itemsPerPage = 5

// Reset trang về 1 khi đổi bộ lọc hoặc từ khóa tìm kiếm
watch([searchQuery, activeFilter], () => {
  currentPage.value = 1
})

const isAdminSystemActivity = (act: RecentActivity) => {
  if (act.type === 'system') return true
  if (act.type === 'order' && act.paymentStatus === 'cancel') return true
  if (act.type === 'user' && getNormalizedStatusType(act.statusType) === 'danger') return true
  return false
}

const filteredActivities = computed(() => {
  return props.activities.filter(act => {
    // Lọc theo loại
    if (activeFilter.value === 'system') {
      if (!isAdminSystemActivity(act)) return false
    } else if (activeFilter.value !== 'all' && act.type !== activeFilter.value) {
      return false
    }

    // Tìm kiếm theo từ khóa (an toàn khi field null/undefined)
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim()
      const matchActor = (act.actor || '').toLowerCase().includes(q)
      const matchEmail = (act.actorEmail || '').toLowerCase().includes(q)
      const matchAction = (act.action || '').toLowerCase().includes(q)
      const matchDetail = (act.detail || '').toLowerCase().includes(q)
      const matchId = (act.id || '').toLowerCase().includes(q)
      return matchActor || matchEmail || matchAction || matchDetail || matchId
    }

    return true
  })
})

const totalPages = computed(() => Math.ceil(filteredActivities.value.length / itemsPerPage) || 1)

const paginatedActivities = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return filteredActivities.value.slice(start, start + itemsPerPage)
})

const goToPage = (p: number) => {
  if (p >= 1 && p <= totalPages.value) {
    currentPage.value = p
  }
}

const handleItemClick = (act: RecentActivity) => {
  const routeTarget =
    act.targetRoute === '/admin/store/orders' ? '/admin/store' : act.targetRoute
  if (routeTarget) {
    emit('navigate', routeTarget)
    emit('close')
    router.push(routeTarget)
  }
}

const getNormalizedStatusType = (statusType?: string) => (statusType || '').toLowerCase().trim()

const getStatusBadgeClass = (act: RecentActivity) => {
  if (act.type === 'order' && act.paymentStatus === 'cancel') {
    return 'bg-red-950/70 text-red-300 border border-red-600/50'
  }
  switch (getNormalizedStatusType(act.statusType)) {
    case 'success':
      return 'bg-emerald-950/70 text-emerald-300 border border-emerald-600/40'
    case 'pending':
      return 'bg-amber-950/70 text-amber-300 border border-amber-600/40'
    case 'warning':
      return 'bg-orange-950/70 text-orange-300 border border-orange-500/50'
    case 'danger':
      return 'bg-red-950/70 text-red-300 border border-red-600/50'
    case 'info':
      return 'bg-sky-950/70 text-sky-300 border border-sky-600/40'
    default:
      return 'bg-slate-900/70 text-slate-300 border border-slate-600/40'
  }
}

const getActorIconBoxClass = (act: RecentActivity) => {
  if (act.type === 'order') {
    const st = getNormalizedStatusType(act.statusType)
    if (act.paymentStatus === 'failed' || act.paymentStatus === 'cancel' || st === 'danger') {
      return 'bg-rose-500/10 text-rose-400 border border-rose-500/25 group-hover:border-rose-400'
    }
    if (act.paymentStatus === 'pending' || st === 'pending') {
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/25 group-hover:border-amber-400'
    }
    return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:border-emerald-400'
  }
  if (act.type === 'user') {
    return 'bg-sky-500/10 text-sky-400 border border-sky-500/20 group-hover:border-sky-400'
  }
  return 'bg-amber-500/10 text-amber-400 border border-amber-500/20 group-hover:border-amber-400'
}
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
  >
    <div
      class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-4xl w-full shadow-2xl shadow-black overflow-hidden flex flex-col max-h-[90vh]"
    >
      <!-- Modal Header -->
      <div class="p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
        <div class="flex items-center gap-3">
          <div class="p-2 rounded bg-amber-400/10 border border-amber-400/20 text-amber-400">
            <FileText class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-bold text-base text-white flex items-center gap-2">
              <span>{{ localeStore.t('NHẬT KÝ HOẠT ĐỘNG TOÀN HỆ THỐNG', 'SYSTEM ACTIVITY LOGS') }}</span>
              <span class="text-xs px-2 py-0.5 bg-zinc-800 text-amber-400 font-mono rounded">
                {{ filteredActivities.length }} {{ localeStore.t('mục', 'items') }}
              </span>
            </h3>
            <p class="text-xs text-zinc-400 font-mono">
              {{ localeStore.t('Nhấp chuột vào bất kỳ nhật ký nào để chuyển thẳng đến màn hình quản trị liên quan.', 'Click any log entry to jump directly to the related admin screen.') }}
            </p>
          </div>
        </div>

        <button
          @click="emit('close')"
          class="p-1.5 text-zinc-400 hover:text-white hover:bg-[#202736] rounded transition-colors"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Controls: Search & Filter Tabs -->
      <div class="p-4 border-b border-[#222732] bg-[#121620] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <!-- Filter Tabs -->
        <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
          <button
            @click="activeFilter = 'all'"
            :class="[
              'px-3 py-1.5 rounded transition-colors font-medium',
              activeFilter === 'all'
                ? 'bg-amber-400 text-black font-bold shadow'
                : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
            ]"
          >
            {{ localeStore.t('TẤT CẢ', 'ALL') }} ({{ activities.length }})
          </button>
          <button
            @click="activeFilter = 'order'"
            :class="[
              'px-3 py-1.5 rounded transition-colors font-medium',
              activeFilter === 'order'
                ? 'bg-emerald-500 text-black font-bold shadow'
                : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
            ]"
          >
            {{ localeStore.t('ĐƠN HÀNG', 'ORDERS') }}
          </button>
          <button
            @click="activeFilter = 'user'"
            :class="[
              'px-3 py-1.5 rounded transition-colors font-medium',
              activeFilter === 'user'
                ? 'bg-sky-500 text-black font-bold shadow'
                : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
            ]"
          >
            {{ localeStore.t('NGƯỜI DÙNG', 'USERS') }}
          </button>
          <button
            @click="activeFilter = 'system'"
            :class="[
              'px-3 py-1.5 rounded transition-colors font-medium',
              activeFilter === 'system'
                ? 'bg-amber-400 text-black font-bold shadow'
                : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
            ]"
          >
            {{ localeStore.t('HỆ THỐNG / ADMIN', 'SYSTEM / ADMIN') }}
          </button>
        </div>

        <!-- Search Box -->
        <div class="relative w-full sm:w-64">
          <Search class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="localeStore.t('Tìm theo user, mã ID, hành động...', 'Search by user, ID, action...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded text-xs text-zinc-200 pl-8 pr-3 py-1.5 focus:border-amber-400 focus:outline-none placeholder-zinc-500 font-sans"
          />
        </div>
      </div>

      <!-- Logs List Body (Paginated) -->
      <div class="p-5 overflow-y-auto space-y-2.5 min-h-[360px] max-h-[55vh]">
        <div
          v-for="act in paginatedActivities"
          :key="act.id"
          @click="handleItemClick(act)"
          class="p-3.5 bg-[#141822] border border-[#222732] hover:border-amber-400/60 rounded-lg transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer hover:bg-[#181d29] shadow-sm"
        >
          <!-- Left Col: Icon + Actor + Detail -->
          <div class="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <div
              class="w-9 h-9 rounded-md flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 transition-colors"
              :class="getActorIconBoxClass(act)"
            >
              <ShoppingBag v-if="act.type === 'order'" class="w-4 h-4" />
              <UserPlus v-else-if="act.type === 'user' && act.statusType === 'info'" class="w-4 h-4" />
              <ShieldAlert v-else-if="act.type === 'user'" class="w-4 h-4 text-rose-400" />
              <Settings v-else class="w-4 h-4" />
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-white text-sm group-hover:text-amber-400 transition-colors">
                  {{ act.actor || localeStore.t('Hệ thống', 'System') }}
                </span>
                <span v-if="act.actorEmail" class="text-xs text-zinc-500 hidden md:inline font-mono">
                  ({{ act.actorEmail }})
                </span>
                <span class="text-xs text-zinc-400">• {{ act.action }}</span>
                <span class="text-[10px] font-mono text-zinc-600 bg-zinc-900 px-1.5 py-0.2 rounded border border-zinc-800">
                  {{ act.id }}
                </span>
              </div>
              <p class="text-xs text-zinc-300 mt-1 line-clamp-1">
                {{ act.detail }}
              </p>
              <!-- Target Location Hint -->
              <div v-if="act.targetLabel" class="text-[11px] font-mono text-amber-400/80 mt-1 flex items-center gap-1 group-hover:text-amber-300">
                <span>{{ localeStore.t('Vị trí:', 'Location:') }} {{ act.targetLabel }}</span>
                <ArrowRight class="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>

          <!-- Right Col: Amount + Status + Timestamp -->
          <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-12 sm:pl-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-[#1f2533]">
            <div v-if="act.amount && act.paymentStatus === 'success'" class="text-right">
              <span class="font-mono font-bold text-amber-400 text-sm block">
                +{{ formatVND(act.amount) }}
              </span>
            </div>

            <span
              class="px-2.5 py-1 rounded text-[11px] font-medium font-mono inline-flex items-center gap-1"
              :class="getStatusBadgeClass(act)"
            >
              <CheckCircle2 v-if="getNormalizedStatusType(act.statusType) === 'success'" class="w-3 h-3" />
              <Clock v-else-if="getNormalizedStatusType(act.statusType) === 'pending'" class="w-3 h-3" />
              <XCircle v-else-if="getNormalizedStatusType(act.statusType) === 'danger' || (act.type === 'order' && act.paymentStatus === 'cancel')" class="w-3 h-3" />
              <Info v-else-if="getNormalizedStatusType(act.statusType) === 'info'" class="w-3 h-3" />
              <AlertTriangle v-else class="w-3 h-3" />
              <span>{{ act.statusText }}</span>
            </span>

            <span class="text-xs font-mono text-zinc-500 whitespace-nowrap min-w-[75px] text-right">
              {{ formatDate(act.timestamp, '--') }}
            </span>
          </div>
        </div>

        <div v-if="paginatedActivities.length === 0" class="py-12 text-center text-zinc-500 font-mono text-xs">
          {{ localeStore.t('Không tìm thấy nhật ký nào phù hợp với từ khóa tìm kiếm.', 'No matching logs found.') }}
        </div>
      </div>

      <!-- Pagination & Action Footer -->
      <div class="p-4 border-t border-[#222732] bg-[#141822] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 font-mono">
        <div class="flex items-center gap-1.5">
          <span>{{ localeStore.t('Hiển thị', 'Showing') }} {{ paginatedActivities.length }} / {{ filteredActivities.length }} {{ localeStore.t('bản ghi', 'entries') }}</span>
          <span v-if="filteredActivities.length !== activities.length" class="text-zinc-600">
            ({{ localeStore.t('tổng', 'total') }} {{ activities.length }})
          </span>
        </div>

        <!-- Pagination Controls -->
        <div class="flex items-center gap-3">
          <div class="flex items-center gap-1">
            <button
              @click="goToPage(currentPage - 1)"
              :disabled="currentPage === 1"
              class="p-1.5 rounded bg-[#181d28] border border-[#262c3b] hover:bg-[#202736] disabled:opacity-40 disabled:cursor-not-allowed transition text-zinc-300"
              :title="localeStore.t('Trang trước', 'Previous page')"
            >
              <ChevronLeft class="w-4 h-4" />
            </button>

            <span class="px-2 font-mono text-zinc-300">
              {{ localeStore.t('Trang', 'Page') }} {{ currentPage }} / {{ totalPages }}
            </span>

            <button
              @click="goToPage(currentPage + 1)"
              :disabled="currentPage === totalPages"
              class="p-1.5 rounded bg-[#181d28] border border-[#262c3b] hover:bg-[#202736] disabled:opacity-40 disabled:cursor-not-allowed transition text-zinc-300"
              :title="localeStore.t('Trang sau', 'Next page')"
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>

          <button
            @click="emit('close')"
            class="px-4 py-1.5 rounded bg-[#1c2230] text-zinc-300 hover:text-white hover:bg-[#262c3b] transition-colors"
          >
            {{ localeStore.t('Đóng', 'Close') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
