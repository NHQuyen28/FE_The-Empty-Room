<script setup lang="ts">
import { ref, computed } from 'vue'
import { DollarSign, CheckCircle2, Clock, XCircle, PackageCheck } from 'lucide-vue-next'
import type { StoreStatsSummary } from '../../types/admin'
import { formatVND } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'

const props = defineProps<{
  stats: StoreStatsSummary
}>()

const localeStore = useLocaleStore()
const revenueRange = ref<'7d' | '30d' | 'total'>('total')

const displayedRevenue = computed(() => {
  if (revenueRange.value === '7d') return props.stats.revenue7d ?? 0
  if (revenueRange.value === '30d') return props.stats.revenue30d ?? 0
  return props.stats.totalRevenue
})
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
    <!-- Card 1: Tổng Doanh Thu -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg relative overflow-hidden flex flex-col justify-between hover:border-amber-500/40 transition-colors shadow-lg shadow-black/40">
      <div class="flex items-start justify-between gap-2">
        <div class="space-y-2">
          <span class="text-xs uppercase font-mono tracking-wider text-zinc-400 block">
            {{ localeStore.t('Tổng Doanh Thu', 'Total Revenue') }}
          </span>
          <div class="text-2xl font-bold font-mono text-amber-400 tracking-tight">
            {{ formatVND(displayedRevenue) }}
          </div>
          <div class="flex items-center gap-1 text-[10px] font-mono">
            <button
              type="button"
              @click="revenueRange = '7d'"
              class="px-1.5 py-0.5 rounded border transition cursor-pointer"
              :class="revenueRange === '7d' ? 'bg-amber-400 text-black border-amber-400 font-bold' : 'bg-[#181d28] text-zinc-400 border-[#262c3b] hover:text-white'"
            >
              {{ localeStore.t('7 ngày', '7d') }}
            </button>
            <button
              type="button"
              @click="revenueRange = '30d'"
              class="px-1.5 py-0.5 rounded border transition cursor-pointer"
              :class="revenueRange === '30d' ? 'bg-amber-400 text-black border-amber-400 font-bold' : 'bg-[#181d28] text-zinc-400 border-[#262c3b] hover:text-white'"
            >
              {{ localeStore.t('30 ngày', '30d') }}
            </button>
            <button
              type="button"
              @click="revenueRange = 'total'"
              class="px-1.5 py-0.5 rounded border transition cursor-pointer"
              :class="revenueRange === 'total' ? 'bg-amber-400 text-black border-amber-400 font-bold' : 'bg-[#181d28] text-zinc-400 border-[#262c3b] hover:text-white'"
            >
              {{ localeStore.t('Tổng', 'Total') }}
            </button>
          </div>
        </div>
        <div class="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0">
          <DollarSign class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Card 2: Đơn Hàng Thành Công -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg relative overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 transition-colors shadow-lg shadow-black/40">
      <div class="flex items-start justify-between">
        <div>
          <span class="text-xs uppercase font-mono tracking-wider text-zinc-400 block mb-1">
            {{ localeStore.t('Đơn Thành Công', 'Successful Orders') }}
          </span>
          <div class="text-2xl font-bold font-mono text-emerald-400 tracking-tight">
            {{ stats.successOrdersCount }}
            <span class="text-xs font-normal text-zinc-400 ml-1">{{ localeStore.t('hoàn tất', 'completed') }}</span>
          </div>
        </div>
        <div class="p-2.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
          <CheckCircle2 class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Card 3: Đơn Chờ Xử Lý -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg relative overflow-hidden flex flex-col justify-between hover:border-sky-500/40 transition-colors shadow-lg shadow-black/40">
      <div class="flex items-start justify-between">
        <div>
          <span class="text-xs uppercase font-mono tracking-wider text-zinc-400 block mb-1">
            {{ localeStore.t('Đơn Đang Chờ', 'Pending Orders') }}
          </span>
          <div class="text-2xl font-bold font-mono text-sky-300 tracking-tight">
            {{ stats.pendingOrdersCount }}
            <span class="text-xs font-normal text-zinc-400 ml-1">{{ localeStore.t('đang chờ', 'pending') }}</span>
          </div>
        </div>
        <div class="p-2.5 rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-400">
          <Clock class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Card 4: Đơn Thất Bại & Đã Hủy (Hiển thị rõ phân tách) -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg relative overflow-hidden flex flex-col justify-between hover:border-red-500/40 transition-colors shadow-lg shadow-black/40">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="text-xs uppercase font-mono tracking-wider text-zinc-400 block mb-1">
            {{ localeStore.t('Thất Bại / Đã Hủy', 'Failed / Cancelled') }}
          </span>
          <div class="text-2xl font-bold font-mono text-red-400 tracking-tight">
            {{ (stats.failedOrdersCount ?? 0) + (stats.cancelledOrdersCount ?? 0) }}
            <span class="text-xs font-normal text-zinc-400 ml-1">{{ localeStore.t('đơn', 'orders') }}</span>
          </div>
          <div class="text-[10px] font-mono text-zinc-400 mt-1">
            <span class="text-red-300">{{ stats.failedOrdersCount ?? 0 }} {{ localeStore.t('hết hạn/lỗi', 'failed') }}</span>
            <span class="mx-1 text-zinc-600">•</span>
            <span class="text-amber-300">{{ stats.cancelledOrdersCount ?? 0 }} {{ localeStore.t('đã hủy', 'cancelled') }}</span>
          </div>
        </div>
        <div class="p-2.5 rounded-md bg-red-500/10 border border-red-500/20 text-red-400 shrink-0">
          <XCircle class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Card 5: Tổng Mặt Hàng Đang Bán -->
    <div class="bg-[#11141c] border border-[#222732] p-5 rounded-lg relative overflow-hidden flex flex-col justify-between hover:border-amber-500/40 transition-colors shadow-lg shadow-black/40">
      <div class="flex items-start justify-between">
        <div>
          <span class="text-xs uppercase font-mono tracking-wider text-zinc-400 block mb-1">
            {{ localeStore.t('Skin Đang Mở Bán', 'Active Skins') }}
          </span>
          <div class="text-2xl font-bold font-mono text-amber-300 tracking-tight">
            {{ stats.activeProductsCount }}
            <span class="text-xs font-normal text-zinc-400 ml-1">{{ localeStore.t('trang phục', 'skins') }}</span>
          </div>
        </div>
        <div class="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400">
          <PackageCheck class="w-5 h-5" />
        </div>
      </div>
    </div>
  </div>
</template>

