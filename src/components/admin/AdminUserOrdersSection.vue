<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  CreditCard,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  Ban,
  Receipt
} from 'lucide-vue-next'
import type { AdminOrder, PaymentStatus } from '../../types/admin'
import { formatVND, formatDate } from '../../utils/formatters'
import {
  getAdminOrderStatus,
  getAdminOrderStatusMeta,
  isOrderExpired
} from '../../utils/paymentStatus'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = withDefaults(
  defineProps<{
    orders?: AdminOrder[]
  }>(),
  {
    orders: () => []
  }
)

const emit = defineEmits<{
  (e: 'viewDetail', order: AdminOrder): void
}>()

const selectedStatus = ref<'all' | 'success' | 'pending' | 'cancel' | 'failed'>('all')
const nowTick = ref(Date.now())
let tickTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  tickTimer = setInterval(() => {
    nowTick.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (tickTimer) {
    clearInterval(tickTimer)
    tickTimer = null
  }
})

const getOrderStatus = (order: AdminOrder): PaymentStatus => getAdminOrderStatus(order)
const getOrderStatusMeta = (order: AdminOrder) => getAdminOrderStatusMeta(order, localeStore.locale, nowTick.value)

const counts = computed(() => ({
  all: props.orders.length,
  success: props.orders.filter(o => getOrderStatus(o) === 'success').length,
  pending: props.orders.filter(o => getOrderStatus(o) === 'pending').length,
  cancel: props.orders.filter(o => getOrderStatus(o) === 'cancel').length,
  failed: props.orders.filter(o => getOrderStatus(o) === 'failed').length
}))

const filteredOrders = computed(() => {
  if (selectedStatus.value === 'all') return props.orders
  return props.orders.filter(o => getOrderStatus(o) === selectedStatus.value)
})
</script>

<template>
  <section class="bg-[#11141c] border border-[#222732] rounded-xl p-5 sm:p-6 shadow-xl space-y-5">
    <!-- Header + Bộ lọc trạng thái -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#1f2533] pb-4">
      <h2 class="text-base font-bold text-white flex items-center gap-2">
        <Receipt class="w-4 h-4 text-amber-400" />
        <span>{{ localeStore.t('Lịch Sử Giao Dịch & Đơn Hàng', 'Order & Payment History') }}</span>
        <span class="text-xs px-2 py-0.5 bg-slate-800 text-slate-300 font-mono rounded">
          {{ orders.length }}
        </span>
      </h2>

      <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
        <button
          type="button"
          @click="selectedStatus = 'all'"
          :class="[
            'px-2.5 py-1 rounded transition cursor-pointer',
            selectedStatus === 'all'
              ? 'bg-amber-400 text-black font-bold'
              : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
          ]"
        >
          {{ localeStore.t('Tất cả', 'All') }} ({{ counts.all }})
        </button>
        <button
          type="button"
          @click="selectedStatus = 'success'"
          :class="[
            'px-2.5 py-1 rounded transition cursor-pointer inline-flex items-center gap-1',
            selectedStatus === 'success'
              ? 'bg-emerald-500 text-black font-bold'
              : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
          ]"
        >
          <CheckCircle2 class="w-3 h-3" />
          <span>{{ localeStore.t('Thành công', 'Success') }} ({{ counts.success }})</span>
        </button>
        <button
          type="button"
          @click="selectedStatus = 'pending'"
          :class="[
            'px-2.5 py-1 rounded transition cursor-pointer inline-flex items-center gap-1',
            selectedStatus === 'pending'
              ? 'bg-sky-400 text-black font-bold'
              : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
          ]"
        >
          <Clock class="w-3 h-3" />
          <span>{{ localeStore.t('Đang chờ', 'Pending') }} ({{ counts.pending }})</span>
        </button>
        <button
          type="button"
          @click="selectedStatus = 'cancel'"
          :class="[
            'px-2.5 py-1 rounded transition cursor-pointer inline-flex items-center gap-1',
            selectedStatus === 'cancel'
              ? 'bg-amber-500 text-black font-bold'
              : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
          ]"
        >
          <Ban class="w-3 h-3" />
          <span>{{ localeStore.t('Đã hủy', 'Cancelled') }} ({{ counts.cancel }})</span>
        </button>
        <button
          type="button"
          @click="selectedStatus = 'failed'"
          :class="[
            'px-2.5 py-1 rounded transition cursor-pointer inline-flex items-center gap-1',
            selectedStatus === 'failed'
              ? 'bg-red-500 text-white font-bold'
              : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
          ]"
        >
          <XCircle class="w-3 h-3" />
          <span>{{ localeStore.t('Thất bại / Hết hạn', 'Failed / Expired') }} ({{ counts.failed }})</span>
        </button>
      </div>
    </div>

    <!-- Bảng lịch sử đơn hàng -->
    <div v-if="filteredOrders.length > 0" class="overflow-x-auto rounded-lg border border-[#1f2533]">
      <table class="w-full text-left text-sm text-zinc-300 border-collapse">
        <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
          <tr>
            <th class="py-3 px-4 font-semibold">{{ localeStore.t('Mã Đơn', 'Order Code') }}</th>
            <th class="py-3 px-4 font-semibold">{{ localeStore.t('Mặt Hàng', 'Item') }}</th>
            <th class="py-3 px-4 font-semibold text-right">{{ localeStore.t('Số Tiền', 'Amount') }}</th>
            <th class="py-3 px-4 font-semibold text-center">{{ localeStore.t('Cổng', 'Gateway') }}</th>
            <th class="py-3 px-4 font-semibold text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
            <th class="py-3 px-4 font-semibold">{{ localeStore.t('Thời Gian / Hạn', 'Time / Expiry') }}</th>
            <th class="py-3 px-4 font-semibold text-right">{{ localeStore.t('Chi Tiết', 'Detail') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#1c2230]">
          <tr
            v-for="order in filteredOrders"
            :key="order.id || order.orderCode"
            class="hover:bg-[#151922] transition-colors"
          >
            <td class="py-3 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
              #{{ order.orderCode }}
            </td>
            <td class="py-3 px-4">
              <div class="font-medium text-zinc-200 line-clamp-1">{{ order.itemName || order.itemKey }}</div>
              <div class="text-[11px] font-mono text-zinc-500">{{ order.itemKey }}</div>
            </td>
            <td class="py-3 px-4 text-right font-mono font-bold text-amber-400 whitespace-nowrap">
              {{ formatVND(order.amount || 0) }}
            </td>
            <td class="py-3 px-4 text-center whitespace-nowrap">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-semibold bg-sky-950/60 text-sky-300 border border-sky-700/40">
                <CreditCard class="w-3 h-3 text-sky-400" />
                <span>{{ order.paymentGateway || 'PayOS' }}</span>
              </span>
            </td>
            <td class="py-3 px-4 text-center">
              <div class="flex flex-col items-center gap-1 max-w-[180px] mx-auto">
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-medium whitespace-nowrap"
                  :class="getOrderStatusMeta(order).badgeClass"
                  :title="getOrderStatusMeta(order).subLabel"
                >
                  <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="getOrderStatusMeta(order).dotClass"></span>
                  <span>{{ getOrderStatusMeta(order).label }}</span>
                </span>
                <span
                  class="text-[10px] font-mono leading-tight line-clamp-1 max-w-full"
                  :class="
                    getOrderStatus(order) === 'pending'
                      ? (isOrderExpired(order.expiryTime, nowTick) ? 'text-red-400' : 'text-amber-300/90')
                      : getOrderStatus(order) === 'success'
                        ? 'text-emerald-400/75'
                        : 'text-zinc-400'
                  "
                  :title="getOrderStatusMeta(order).subLabel"
                >
                  {{ getOrderStatusMeta(order).subLabel }}
                </span>
              </div>
            </td>
            <td class="py-3 px-4 whitespace-nowrap">
              <div class="text-xs font-mono text-zinc-300">{{ formatDate(order.createdAt, '--') }}</div>
              <div v-if="order.paidAt" class="text-[10px] font-mono text-emerald-400">
                {{ localeStore.t('Thanh toán:', 'Paid:') }} {{ formatDate(order.paidAt, '--') }}
              </div>
              <div v-else-if="order.expiryTime" class="text-[10px] font-mono text-zinc-400">
                {{ localeStore.t('Hết hạn:', 'Expires:') }} {{ formatDate(order.expiryTime, '--') }}
              </div>
            </td>
            <td class="py-3 px-4 text-right">
              <button
                type="button"
                @click="emit('viewDetail', order)"
                :title="localeStore.t('Xem chi tiết đơn hàng', 'View order details')"
                class="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-[#202736] rounded transition cursor-pointer"
              >
                <Eye class="w-4 h-4" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="text-center py-10 border border-dashed border-[#222732] rounded-xl bg-[#0c0e14] space-y-2"
    >
      <Receipt class="w-8 h-8 text-slate-500 mx-auto" />
      <p class="text-xs font-mono text-slate-400">
        {{
          orders.length === 0
            ? localeStore.t('Người dùng này chưa có đơn hàng nào.', 'This user has no order history yet.')
            : localeStore.t('Không có đơn hàng nào thuộc trạng thái đã chọn.', 'No orders match the selected status.')
        }}
      </p>
    </div>
  </section>
</template>
