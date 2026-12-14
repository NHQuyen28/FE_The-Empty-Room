<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import {
  Receipt,
  CheckCircle2,
  Clock,
  XCircle,
  Ban,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  QrCode,
  RefreshCw
} from 'lucide-vue-next'
import DataLoading from '../common/DataLoading.vue'
import { storeService } from '../../services/storeService'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { usePendingPaymentStore } from '../../stores/pendingPayment'
import { formatVND, formatDate } from '../../utils/formatters'
import { normalizePaymentStatus, isOrderExpired } from '../../utils/paymentStatus'
import { isLocalhost } from '../../utils/env'
import type { PaymentOrderResponse } from '../../types/store'

const authStore = useAuthStore()
const localeStore = useLocaleStore()
const pendingPaymentStore = usePendingPaymentStore()

const payments = ref<PaymentOrderResponse[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const page = ref(1)
const limit = 8
const totalItems = ref(0)
const totalPages = ref(1)
const copiedCode = ref<number | null>(null)

const loadPayments = async (targetPage: number = page.value) => {
  if (!authStore.isAuthenticated || (isLocalhost() && authStore.token === 'demo-localhost-token')) {
    payments.value = []
    totalItems.value = 0
    totalPages.value = 1
    isLoading.value = false
    return
  }

  isLoading.value = true
  errorMessage.value = ''
  try {
    const res = await storeService.getMyPayments(targetPage, limit)
    if (res.data) {
      payments.value = res.data.items || []
      page.value = res.data.page || targetPage
      totalItems.value = res.data.totalItems || 0
      totalPages.value = Math.max(1, res.data.totalPages || 1)
    } else {
      payments.value = []
    }
  } catch (err: any) {
    errorMessage.value =
      err?.message ||
      localeStore.t(
        'Không thể tải lịch sử giao dịch từ máy chủ.',
        'Unable to load payment history from server.'
      )
    payments.value = []
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadPayments(1)
})

watch(
  () => [pendingPaymentStore.lastCompletedPayment, pendingPaymentStore.lastOrderChangedAt] as const,
  ([completed, changedAt]) => {
    if (!completed && !changedAt) return
    void loadPayments(page.value)
  }
)

const goToPage = (nextPage: number) => {
  if (nextPage < 1 || nextPage > totalPages.value || isLoading.value) return
  void loadPayments(nextPage)
}

const copyOrderCode = async (orderCode: number) => {
  try {
    await navigator.clipboard.writeText(String(orderCode))
    copiedCode.value = orderCode
    setTimeout(() => {
      if (copiedCode.value === orderCode) copiedCode.value = null
    }, 1800)
  } catch {
    // Ignore clipboard error
  }
}

const canResumePayment = (order: PaymentOrderResponse): boolean => {
  return (
    normalizePaymentStatus(order.status) === 'pending' &&
    Boolean(order.qrCode || order.checkoutUrl) &&
    !isOrderExpired(order.expiryTime)
  )
}

const handleResumeOrder = (order: PaymentOrderResponse) => {
  if (order.qrCode || order.checkoutUrl) {
    void pendingPaymentStore.openResumeModal(order)
  }
}
</script>

<template>
  <div class="p-6 sm:p-8 space-y-5 font-terminal border-t-2 border-backrooms-border">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-backrooms-border pb-4">
      <div class="flex items-center gap-2">
        <Receipt class="w-5 h-5 text-backrooms-yellow" />
        <h2 class="text-base sm:text-lg font-bold text-white uppercase tracking-wider font-classic">
          {{ localeStore.t('LỊCH SỬ GIAO DỊCH & NẠP TIỀN', 'PAYMENT & ORDER HISTORY') }}
        </h2>
        <span class="px-2 py-0.5 bg-backrooms-dark border border-backrooms-border text-xs font-mono text-backrooms-yellow">
          {{ totalItems }}
        </span>
      </div>

      <button
        type="button"
        @click="loadPayments(page)"
        :disabled="isLoading"
        class="flex items-center gap-1.5 px-3 py-1.5 bg-backrooms-surface border border-backrooms-border hover:border-backrooms-yellow text-gray-300 hover:text-backrooms-yellow text-xs font-mono uppercase transition cursor-pointer disabled:opacity-50"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
        <span>{{ localeStore.t('LÀM MỚI', 'REFRESH') }}</span>
      </button>
    </div>

    <!-- Loading -->
    <DataLoading
      v-if="isLoading"
      mode="retro"
      :text="localeStore.t('ĐANG TẢI LỊCH SỬ GIAO DỊCH...', 'LOADING PAYMENT HISTORY...')"
      min-height="180px"
    />

    <!-- Error -->
    <div
      v-else-if="errorMessage"
      class="border border-red-500/70 bg-red-950/30 p-4 text-xs font-mono text-red-300"
    >
      {{ errorMessage }}
    </div>

    <!-- Table -->
    <div v-else-if="payments.length > 0" class="space-y-4">
      <div class="overflow-x-auto border border-backrooms-border bg-black/50">
        <table class="w-full text-left text-xs font-mono text-gray-300 border-collapse">
          <thead class="bg-backrooms-surface border-b border-backrooms-border text-[11px] uppercase text-backrooms-yellow">
            <tr>
              <th class="py-3 px-4">{{ localeStore.t('Mã Đơn', 'Order Code') }}</th>
              <th class="py-3 px-4">{{ localeStore.t('Trang Phục', 'Item') }}</th>
              <th class="py-3 px-4 text-right">{{ localeStore.t('Số Tiền', 'Amount') }}</th>
              <th class="py-3 px-4 text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
              <th class="py-3 px-4">{{ localeStore.t('Thời Gian (UTC+7)', 'Timestamp (UTC+7)') }}</th>
              <th class="py-3 px-4 text-right">{{ localeStore.t('Thao Tác', 'Action') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-backrooms-border/50">
            <tr
              v-for="order in payments"
              :key="order.id || order.orderCode"
              class="hover:bg-backrooms-surface/40 transition"
            >
              <td class="py-3 px-4 whitespace-nowrap">
                <div class="flex items-center gap-1.5">
                  <span class="font-bold text-backrooms-yellow">#{{ order.orderCode }}</span>
                  <button
                    type="button"
                    @click="copyOrderCode(order.orderCode)"
                    class="p-1 text-gray-500 hover:text-backrooms-yellow transition cursor-pointer"
                    :title="localeStore.t('Sao chép mã đơn', 'Copy order code')"
                  >
                    <Check v-if="copiedCode === order.orderCode" class="w-3 h-3 text-emerald-400" />
                    <Copy v-else class="w-3 h-3" />
                  </button>
                </div>
              </td>

              <td class="py-3 px-4">
                <div class="font-bold text-white">{{ order.itemName || order.itemKey || '--' }}</div>
                <div class="text-[10px] text-gray-400">{{ order.itemKey || '' }}</div>
              </td>

              <td class="py-3 px-4 text-right font-bold text-backrooms-fluorescent tabular-nums whitespace-nowrap">
                {{ formatVND(order.amount || 0) }}
              </td>

              <td class="py-3 px-4 text-center whitespace-nowrap">
                <span
                  v-if="normalizePaymentStatus(order.status) === 'success'"
                  class="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-500/70 bg-emerald-950/70 text-emerald-300 text-[11px] font-bold uppercase"
                >
                  <CheckCircle2 class="w-3 h-3" />
                  <span>{{ localeStore.t('Thành công', 'Success') }}</span>
                </span>
                <span
                  v-else-if="normalizePaymentStatus(order.status) === 'pending'"
                  class="inline-flex items-center gap-1 px-2 py-0.5 border border-amber-500/70 bg-amber-950/70 text-amber-300 text-[11px] font-bold uppercase"
                >
                  <Clock class="w-3 h-3" />
                  <span>{{ localeStore.t('Đang chờ', 'Pending') }}</span>
                </span>
                <span
                  v-else-if="normalizePaymentStatus(order.status) === 'cancel'"
                  class="inline-flex items-center gap-1 px-2 py-0.5 border border-orange-500/70 bg-orange-950/70 text-orange-300 text-[11px] font-bold uppercase"
                >
                  <Ban class="w-3 h-3" />
                  <span>{{ localeStore.t('Đã hủy', 'Cancelled') }}</span>
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 px-2 py-0.5 border border-red-500/70 bg-red-950/70 text-red-300 text-[11px] font-bold uppercase"
                >
                  <XCircle class="w-3 h-3" />
                  <span>{{ localeStore.t('Thất bại', 'Failed') }}</span>
                </span>
              </td>

              <td class="py-3 px-4 whitespace-nowrap text-[11px]">
                <div class="text-gray-200">{{ formatDate(order.createdAt, '--') }}</div>
                <div v-if="order.paidAt" class="text-emerald-400 text-[10px]">
                  {{ localeStore.t('Thanh toán:', 'Paid:') }} {{ formatDate(order.paidAt, '--') }}
                </div>
              </td>

              <td class="py-3 px-4 text-right whitespace-nowrap">
                <button
                  v-if="canResumePayment(order)"
                  type="button"
                  @click="handleResumeOrder(order)"
                  class="inline-flex items-center gap-1 px-2.5 py-1 bg-backrooms-yellow hover:bg-white text-black font-bold text-[10px] uppercase transition cursor-pointer"
                >
                  <QrCode class="w-3 h-3" />
                  <span>{{ localeStore.t('Thanh toán tiếp', 'Resume') }}</span>
                </button>
                <span v-else class="text-gray-600">--</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="flex items-center justify-between text-xs font-mono text-gray-400">
        <span>
          {{ localeStore.t('Trang', 'Page') }} {{ page }} / {{ totalPages }} ({{ totalItems }} {{ localeStore.t('đơn', 'orders') }})
        </span>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            @click="goToPage(page - 1)"
            :disabled="page <= 1"
            class="px-2.5 py-1 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft class="w-4 h-4" />
          </button>
          <button
            type="button"
            @click="goToPage(page + 1)"
            :disabled="page >= totalPages"
            class="px-2.5 py-1 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="border border-dashed border-backrooms-border bg-black/40 p-8 text-center space-y-2 font-mono text-xs text-gray-400"
    >
      <Receipt class="w-7 h-7 text-backrooms-yellow/50 mx-auto" />
      <p class="text-gray-300 font-bold uppercase">
        {{ localeStore.t('CHƯA CÓ LỊCH SỬ GIAO DỊCH NÀO', 'NO PAYMENT HISTORY YET') }}
      </p>
    </div>
  </div>
</template>

