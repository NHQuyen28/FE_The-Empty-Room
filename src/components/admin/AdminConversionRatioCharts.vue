<script setup lang="ts">
import { computed } from 'vue'
import { Percent, PieChart } from 'lucide-vue-next'
import type { OrderStatusCount, PayingUsersStats } from '../../types/admin'
import { formatVND } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps<{
  payingStats: PayingUsersStats
  orderStats?: OrderStatusCount
}>()

const resolvedOrderStats = computed<OrderStatusCount>(() => {
  const s = props.orderStats
  if (!s) {
    return { total: 0, success: 0, pending: 0, failed: 0, cancel: 0 }
  }
  const total = s.total || (s.success + s.pending + s.failed + s.cancel)
  return {
    total,
    success: s.success || 0,
    pending: s.pending || 0,
    failed: s.failed || 0,
    cancel: s.cancel || 0
  }
})

const safeConversionRate = computed(() => {
  const n = Number(props.payingStats?.conversionRate ?? 0)
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, Number(n.toFixed(1))))
})

const orderBreakdown = computed(() => {
  const s = resolvedOrderStats.value
  const denom = s.total > 0 ? s.total : 1
  const calcPct = (count: number) => (s.total > 0 ? Number(((count / denom) * 100).toFixed(1)) : 0)

  return [
    {
      key: 'success',
      label: localeStore.t('Thành công', 'Success'),
      count: s.success,
      percent: calcPct(s.success),
      dotClass: 'bg-emerald-400',
      barClass: 'bg-emerald-500',
      textClass: 'text-emerald-300'
    },
    {
      key: 'pending',
      label: localeStore.t('Đang chờ', 'Pending'),
      count: s.pending,
      percent: calcPct(s.pending),
      dotClass: 'bg-sky-400',
      barClass: 'bg-sky-400',
      textClass: 'text-sky-300'
    },
    {
      key: 'failed',
      label: localeStore.t('Thất bại / Hết hạn', 'Failed / Expired'),
      count: s.failed,
      percent: calcPct(s.failed),
      dotClass: 'bg-red-400',
      barClass: 'bg-red-500',
      textClass: 'text-red-300'
    },
    {
      key: 'cancel',
      label: localeStore.t('Admin đã hủy', 'Admin Cancelled'),
      count: s.cancel,
      percent: calcPct(s.cancel),
      dotClass: 'bg-amber-400',
      barClass: 'bg-amber-500',
      textClass: 'text-amber-300'
    }
  ]
})
</script>

<template>
  <!-- =========================================================================
       KHỐI 3: BENCHO 5-7 BENTO — TỶ LỆ NGƯỜI DÙNG NẠP TIỀN & TRẠNG THÁI ĐƠN HÀNG
       ========================================================================= -->
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <!-- Card 1 (5/12): Tỷ Lệ Người Dùng Nạp Tiền -->
    <section class="lg:col-span-5 bg-[#11141c] border border-[#222732] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 rounded-lg space-y-4">
      <div class="border-b border-[#1f2533] pb-3 flex items-center gap-2">
        <Percent class="w-4 h-4 text-emerald-400" />
        <h2 class="text-base font-bold text-white">{{ localeStore.t('Tỷ Lệ Người Dùng Nạp Tiền', 'Paying User Rate') }}</h2>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pt-1">
        <!-- Hình ảnh Donut Chart SVG -->
        <div class="sm:col-span-5 flex flex-col items-center justify-center space-y-2">
          <div class="relative flex items-center justify-center">
            <svg class="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="transparent"
                stroke="#1e2433"
                stroke-width="12"
              />
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="transparent"
                stroke="#10b981"
                stroke-width="12"
                stroke-dasharray="238.76"
                :stroke-dashoffset="238.76 * (1 - safeConversionRate / 100)"
                stroke-linecap="round"
                class="transition-all duration-1000"
              />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span class="text-xl font-bold font-mono tabular-nums text-white">{{ safeConversionRate }}%</span>
              <span class="text-[10px] text-slate-400 uppercase">{{ localeStore.t('Đã nạp tiền', 'Paying') }}</span>
            </div>
          </div>
          <span class="text-xs font-mono tabular-nums text-slate-400 font-medium text-center">
            {{ payingStats.payingUsers }} {{ localeStore.t('trong tổng', 'of') }} {{ payingStats.totalUsers }} {{ localeStore.t('người dùng', 'users') }}
          </span>
        </div>

        <!-- Chi tiết các thông số -->
        <div class="sm:col-span-7 space-y-2.5">
          <div class="p-3 bg-[#0c0e14] border border-[#1f2533] rounded space-y-2">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="flex items-center gap-2 text-slate-200 font-medium">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                <span>{{ localeStore.t('Người dùng đã nạp tiền:', 'Paying users:') }}</span>
              </span>
              <span class="font-bold font-mono tabular-nums text-white whitespace-nowrap">{{ payingStats.payingUsers }} {{ localeStore.t('người', 'users') }}</span>
            </div>

            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="flex items-center gap-2 text-slate-300 font-medium">
                <span class="w-2.5 h-2.5 rounded-full bg-[#1e2433] border border-slate-600 shrink-0"></span>
                <span>{{ localeStore.t('Người dùng chưa nạp tiền:', 'Free users:') }}</span>
              </span>
              <span class="font-bold font-mono tabular-nums text-slate-400 whitespace-nowrap">{{ payingStats.freeUsers }} {{ localeStore.t('người', 'users') }}</span>
            </div>
          </div>

          <div class="p-2.5 bg-[#141822] rounded space-y-1.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-300">{{ localeStore.t('TB chi tiêu / người nạp:', 'ARPPU:') }}</span>
              <span class="font-bold font-mono tabular-nums text-amber-300 whitespace-nowrap">{{ formatVND(payingStats.arppu) }}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-slate-400">{{ localeStore.t('TB chi tiêu / mỗi user:', 'Avg spend / user:') }}</span>
              <span class="font-bold font-mono tabular-nums text-sky-300 whitespace-nowrap">{{ formatVND(payingStats.avgSpendPerUser ?? 0) }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Card 2 (7/12): Phân Bổ Trạng Thái Đơn Hàng (Tách riêng failed & cancel) -->
    <section class="lg:col-span-7 bg-[#11141c] border border-[#222732] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-5 rounded-lg space-y-4">
      <div class="border-b border-[#1f2533] pb-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <PieChart class="w-4 h-4 text-amber-400" />
          <h2 class="text-base font-bold text-white">
            {{ localeStore.t('Tỷ Lệ Trạng Thái Đơn Hàng', 'Order Status Breakdown') }}
          </h2>
        </div>
        <span class="text-xs font-mono px-2 py-0.5 rounded bg-[#0c0e14] border border-[#262c3d] text-slate-300">
          {{ localeStore.t('Tổng:', 'Total:') }} <strong class="text-white">{{ resolvedOrderStats.total }}</strong>
        </span>
      </div>

      <!-- Thanh tỷ lệ gộp 4 trạng thái -->
      <div class="space-y-3 pt-1">
        <div class="w-full h-3 rounded-full bg-[#1a202c] overflow-hidden flex">
          <div
            v-for="item in orderBreakdown"
            :key="item.key"
            v-show="item.percent > 0"
            :class="[item.barClass, 'h-full transition-all duration-700']"
            :style="{ width: `${item.percent}%` }"
            :title="`${item.label}: ${item.count} (${item.percent}%)`"
          ></div>
        </div>

        <!-- Chi tiết 4 trạng thái tách biệt: success, pending, failed, cancel -->
        <div class="space-y-2">
          <div
            v-for="item in orderBreakdown"
            :key="item.key"
            class="p-2.5 bg-[#0c0e14] border border-[#1f2533] rounded space-y-1.5"
          >
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="flex items-center gap-2 text-slate-200 font-medium min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="item.dotClass"></span>
                <span class="truncate">{{ item.label }}</span>
              </span>
              <div class="flex items-center gap-2 font-mono tabular-nums shrink-0">
                <span class="font-bold" :class="item.textClass">{{ item.count }} {{ localeStore.t('đơn', 'orders') }}</span>
                <span class="text-[11px] text-slate-400 w-14 text-right">({{ item.percent }}%)</span>
              </div>
            </div>
            <div class="w-full h-1.5 rounded-full bg-[#181d28] overflow-hidden">
              <div
                :class="[item.barClass, 'h-full rounded-full transition-all duration-700']"
                :style="{ width: `${item.percent}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
