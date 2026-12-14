<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  ShoppingBag,
  CreditCard,
  User,
  UserPlus,
  ShieldAlert,
  Settings,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Info,
  FileText
} from 'lucide-vue-next'
import type { RecentActivity } from '../../types/admin'
import { formatVND, formatDate } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps<{
  activities: RecentActivity[]
}>()

const emit = defineEmits<{
  (e: 'openLogsModal'): void
}>()

const router = useRouter()

// Bộ lọc hoạt động gần đây
const activeFilter = ref<'all' | 'order' | 'user' | 'system'>('all')
const MAX_VISIBLE_ON_CARD = 10

const isAdminSystemActivity = (act: RecentActivity) => {
  if (act.type === 'system') return true
  if (act.type === 'order' && act.paymentStatus === 'cancel') return true
  if (act.type === 'user' && getNormalizedStatusType(act.statusType) === 'danger') return true
  return false
}

const filteredActivities = computed(() => {
  if (activeFilter.value === 'all') return props.activities
  if (activeFilter.value === 'system') {
    return props.activities.filter(isAdminSystemActivity)
  }
  return props.activities.filter(a => a.type === activeFilter.value)
})

const displayedActivities = computed(() => filteredActivities.value.slice(0, MAX_VISIBLE_ON_CARD))

const handleActivityClick = (act: RecentActivity) => {
  const routeTarget =
    act.targetRoute === '/admin/store/orders' ? '/admin/store' : act.targetRoute
  if (routeTarget) {
    router.push(routeTarget)
  } else {
    emit('openLogsModal')
  }
}

const getNormalizedStatusType = (statusType?: string) => (statusType || '').toLowerCase().trim()

const getStatusBadgeClass = (act: RecentActivity) => {
  if (act.type === 'order' && act.paymentStatus === 'cancel') {
    return 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
  }
  switch (getNormalizedStatusType(act.statusType)) {
    case 'success':
      return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
    case 'pending':
      return 'bg-amber-500/10 text-amber-300 border border-amber-500/25'
    case 'warning':
      return 'bg-orange-500/10 text-orange-400 border border-orange-500/30'
    case 'danger':
      return 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
    case 'info':
      return 'bg-sky-500/10 text-sky-400 border border-sky-500/25'
    default:
      return 'bg-slate-500/10 text-slate-300 border border-slate-500/25'
  }
}

const getActorIconBoxClass = (act: RecentActivity) => {
  if (act.type === 'order') {
    const st = getNormalizedStatusType(act.statusType)
    if (act.paymentStatus === 'failed' || act.paymentStatus === 'cancel' || st === 'danger') {
      return 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
    }
    if (act.paymentStatus === 'pending' || st === 'pending') {
      return 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
    }
    return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
  }
  if (act.type === 'user') {
    return 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
  }
  return 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
}
</script>

<template>
  <!-- =========================================================================
       KHỐI 4: HOẠT ĐỘNG GẦN ĐÂY (RECENT ACTIVITIES) - HỢP NHẤT ĐƠN HÀNG, USER & HỆ THỐNG
       ========================================================================= -->
  <section class="bg-[#11141c] border border-[#222732] p-5 rounded-lg space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1f2533] pb-3">
      <h2 class="text-base font-bold text-white flex items-center gap-2">
        <span>{{ localeStore.t('Hoạt Động Gần Đây', 'Recent Activities') }}</span>
        <span class="text-xs px-2 py-0.5 bg-slate-800 text-slate-300 font-medium rounded">
          {{ filteredActivities.length }} {{ localeStore.t('mục', 'items') }}
        </span>
      </h2>

      <!-- Filter Tabs + Xem Thêm -->
      <div class="flex flex-wrap items-center gap-2">
        <div class="flex flex-wrap items-center gap-1.5 p-1 bg-[#0c0e14] border border-[#1f2533] rounded-md text-xs">
          <button
            @click="activeFilter = 'all'"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="activeFilter === 'all' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Tất cả', 'All') }}
          </button>
          <button
            @click="activeFilter = 'order'"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="activeFilter === 'order' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Đơn hàng & Thanh toán', 'Orders & Payments') }}
          </button>
          <button
            @click="activeFilter = 'user'"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="activeFilter === 'user' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Người dùng', 'Users') }}
          </button>
          <button
            @click="activeFilter = 'system'"
            class="px-2.5 py-1 rounded transition cursor-pointer font-medium"
            :class="activeFilter === 'system' ? 'bg-amber-400 text-black font-bold' : 'text-slate-400 hover:text-white'"
          >
            {{ localeStore.t('Hệ thống & Admin', 'System & Admin') }}
          </button>
        </div>

        <!-- Nút Xem Thêm Modal Nhật Ký -->
        <button
          @click="emit('openLogsModal')"
          class="px-3 py-1.5 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-amber-400 text-xs font-semibold rounded flex items-center gap-1.5 transition cursor-pointer shadow-sm"
          :title="localeStore.t('Mở toàn bộ nhật ký hệ thống', 'Open full system logs')"
        >
          <FileText class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Xem thêm', 'View more') }}</span>
        </button>
      </div>
    </div>

    <!-- Danh Sách Các Box Hoạt Động (Dạng Card độc lập, linh hoạt & tương tác chuyển trang) -->
    <div v-if="displayedActivities.length > 0" class="space-y-2.5">
      <div
        v-for="act in displayedActivities"
        :key="act.id"
        @click="handleActivityClick(act)"
        class="p-3.5 bg-[#0e1118] border border-[#1f2533] hover:border-amber-400/50 hover:bg-[#131722] rounded-lg transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer"
        :title="`${localeStore.t('Nhấn để xem:', 'Click to view:')} ${act.targetLabel || act.targetRoute || localeStore.t('Nhật ký', 'Logs')}`"
      >
        <!-- Cột Trái: Icon + Thông tin Tác nhân & Chi tiết hoạt động -->
        <div class="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <div
            class="w-9 h-9 rounded-md flex items-center justify-center shrink-0 mt-0.5 sm:mt-0"
            :class="getActorIconBoxClass(act)"
            :title="act.type === 'order' ? localeStore.t('Đơn hàng', 'Order') : act.type === 'user' ? localeStore.t('Người dùng', 'User') : localeStore.t('Hệ thống', 'System')"
          >
            <CreditCard v-if="act.type === 'order' && act.paymentStatus === 'success'" class="w-4 h-4" />
            <ShoppingBag v-else-if="act.type === 'order'" class="w-4 h-4" />
            <ShieldAlert v-else-if="act.type === 'user' && act.statusType === 'danger'" class="w-4 h-4 text-rose-400" />
            <UserPlus v-else-if="act.type === 'user' && act.statusType === 'info'" class="w-4 h-4" />
            <User v-else-if="act.type === 'user'" class="w-4 h-4" />
            <Settings v-else class="w-4 h-4" />
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold text-white text-sm">{{ act.actor || localeStore.t('Hệ thống', 'System') }}</span>
              <span v-if="act.actorEmail" class="text-xs text-slate-500 hidden md:inline">({{ act.actorEmail }})</span>
              <span class="text-xs text-slate-400">• {{ act.action }}</span>
            </div>
            <p class="text-xs text-slate-300 mt-0.5 truncate">
              {{ act.detail }}
            </p>
          </div>
        </div>

        <!-- Cột Phải: Số tiền (Chỉ hiển thị khi có amount VÀ paymentStatus === 'success') + Huy hiệu Trạng thái + Thời gian -->
        <div class="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 pl-12 sm:pl-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-[#1f2533]/60">
          <div v-if="act.amount && act.paymentStatus === 'success'" class="text-right">
            <span class="font-bold text-amber-300 text-sm block">+{{ formatVND(act.amount) }}</span>
          </div>

          <span
            class="px-2.5 py-1 rounded text-xs font-medium inline-flex items-center gap-1.5"
            :class="getStatusBadgeClass(act)"
          >
            <CheckCircle2 v-if="getNormalizedStatusType(act.statusType) === 'success'" class="w-3.5 h-3.5" />
            <Clock v-else-if="getNormalizedStatusType(act.statusType) === 'pending'" class="w-3.5 h-3.5" />
            <XCircle v-else-if="getNormalizedStatusType(act.statusType) === 'danger' || (act.type === 'order' && act.paymentStatus === 'cancel')" class="w-3.5 h-3.5" />
            <Info v-else-if="getNormalizedStatusType(act.statusType) === 'info'" class="w-3.5 h-3.5" />
            <AlertTriangle v-else class="w-3.5 h-3.5" />
            <span>{{ act.statusText }}</span>
          </span>

          <span class="text-xs text-slate-500 whitespace-nowrap min-w-[70px] text-right">
            {{ formatDate(act.timestamp, '--') }}
          </span>
        </div>
      </div>
    </div>

    <!-- Empty State khi tab lọc chưa có bản ghi -->
    <div
      v-else
      class="py-10 text-center border border-dashed border-[#1f2533] rounded-lg bg-[#0c0e14] text-xs font-mono text-slate-400"
    >
      {{ localeStore.t('Chưa có hoạt động nào trong danh mục này.', 'No activities in this category yet.') }}
    </div>
  </section>
</template>
