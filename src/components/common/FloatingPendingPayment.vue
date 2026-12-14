<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  QrCode,
  Minus,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  X
} from 'lucide-vue-next'
import StorePayOSModal from '../store/StorePayOSModal.vue'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { useStoreStore } from '../../stores/store'
import { usePendingPaymentStore } from '../../stores/pendingPayment'
import { formatVND } from '../../utils/formatters'
import { formatCountdownMMSS } from '../../utils/paymentStatus'
import { isLocalhost } from '../../utils/env'

const route = useRoute()
const authStore = useAuthStore()
const localeStore = useLocaleStore()
const storeStore = useStoreStore()
const pendingStore = usePendingPaymentStore()

const EXCLUDED_AUTH_PATHS = [
  '/login',
  '/register',
  '/verify-email',
  '/verify-otp',
  '/reset-password',
  '/forgot-password'
]

const isExcludedRoute = computed(() => {
  const path = route.path
  if (path.startsWith('/admin')) return true
  return EXCLUDED_AUTH_PATHS.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
})

const isRealAuthenticated = computed(
  () =>
    authStore.isAuthenticated &&
    !(isLocalhost() && authStore.token === 'demo-localhost-token')
)

// Chỉ hiện Floating Widget khi thỏa đủ cả 4 điều kiện bắt buộc
const showFloatingWidget = computed(() => {
  return (
    isRealAuthenticated.value &&
    !isExcludedRoute.value &&
    pendingStore.hasActivePending &&
    !pendingStore.isAnyPaymentModalOpen
  )
})

const activeOrder = computed(() => pendingStore.primaryOrder)
const totalPendingCount = computed(() => pendingStore.validPendingOrders.length)
const currentOrderIndex = computed(() => {
  if (!activeOrder.value) return 0
  const idx = pendingStore.validPendingOrders.findIndex(
    (o) => o.orderCode === activeOrder.value?.orderCode
  )
  return idx >= 0 ? idx + 1 : 1
})

const formattedCountdown = computed(() => formatCountdownMMSS(pendingStore.primaryRemainingMs))
const isCountdownUrgent = computed(
  () => pendingStore.primaryRemainingMs > 0 && pendingStore.primaryRemainingMs <= 60_000
)

const displayItemName = computed(() => {
  const order = activeOrder.value
  if (!order) return ''
  const key = (order.itemKey || '').trim().toLowerCase()
  const matched = storeStore.skins.find((s) => (s.itemKey || '').trim().toLowerCase() === key)
  return order.itemName || matched?.name || order.itemKey || `#${order.orderCode}`
})

const handleResumePayment = () => {
  if (!activeOrder.value) return
  void pendingStore.openResumeModal(activeOrder.value)
}
</script>

<template>
  <!-- 1. FLOATING PENDING PAYMENT WIDGET (Góc dưới bên phải - chỉ Public Portal) -->
  <div
    v-if="showFloatingWidget && activeOrder"
    class="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[45] font-terminal select-none"
    role="region"
    :aria-label="localeStore.t('Đơn hàng đang chờ thanh toán', 'Pending Payment')"
  >
    <!-- TRẠNG THÁI THU GỌN (COMPACT PILL) -->
    <button
      v-if="pendingStore.isMinimized"
      type="button"
      @click="pendingStore.setMinimized(false)"
      class="flex items-center gap-2.5 px-3.5 py-2.5 bg-backrooms-surface/95 backdrop-blur border-2 border-backrooms-yellow/80 hover:border-backrooms-yellow text-white shadow-2xl transition cursor-pointer group"
      :title="localeStore.t('Mở thông báo đơn hàng đang chờ thanh toán', 'Expand pending payment notification')"
    >
      <span class="relative flex h-2.5 w-2.5 shrink-0">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
        <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
      </span>

      <QrCode class="w-4 h-4 text-backrooms-yellow shrink-0 group-hover:scale-105 transition-transform" />

      <span
        class="font-mono text-xs font-extrabold tracking-widest tabular-nums"
        :class="isCountdownUrgent ? 'text-red-400 animate-pulse' : 'text-backrooms-yellow'"
      >
        {{ formattedCountdown }}
      </span>

      <span
        v-if="totalPendingCount > 1"
        class="px-1.5 py-0.5 bg-amber-500 text-black text-[10px] font-mono font-extrabold leading-none"
      >
        {{ totalPendingCount }}
      </span>
    </button>

    <!-- TRẠNG THÁI MỞ RỘNG (COMPACT RETRO CARD) -->
    <div
      v-else
      class="w-[min(340px,calc(100vw-2rem))] bg-backrooms-surface/95 backdrop-blur border-2 border-backrooms-yellow/70 shadow-2xl overflow-hidden"
    >
      <!-- Thanh tiêu đề -->
      <div class="px-3 py-2 bg-backrooms-dark border-b border-backrooms-border flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="relative flex h-2.5 w-2.5 shrink-0">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
          </span>
          <span class="text-[11px] font-mono font-bold uppercase tracking-wider text-backrooms-yellow truncate">
            {{ localeStore.t('Đơn hàng đang chờ thanh toán', 'Pending Payment') }}
          </span>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <!-- Bộ chuyển đơn nếu có > 1 đơn pending -->
          <div
            v-if="totalPendingCount > 1"
            class="flex items-center gap-0.5 mr-1 px-1 py-0.5 bg-black/60 border border-backrooms-border text-[10px] font-mono text-gray-300"
          >
            <button
              type="button"
              @click="pendingStore.cycleOrder(-1)"
              class="p-0.5 hover:text-backrooms-yellow transition cursor-pointer"
              :title="localeStore.t('Đơn trước', 'Previous order')"
            >
              <ChevronLeft class="w-3 h-3" />
            </button>
            <span class="px-1 tabular-nums text-backrooms-yellow font-bold">
              {{ currentOrderIndex }}/{{ totalPendingCount }}
            </span>
            <button
              type="button"
              @click="pendingStore.cycleOrder(1)"
              class="p-0.5 hover:text-backrooms-yellow transition cursor-pointer"
              :title="localeStore.t('Đơn tiếp theo', 'Next order')"
            >
              <ChevronRight class="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            @click="pendingStore.setMinimized(true)"
            class="p-1 border border-backrooms-border bg-black/50 text-gray-400 hover:text-white hover:border-backrooms-yellow transition cursor-pointer"
            :title="localeStore.t('Thu gọn thông báo', 'Minimize notification')"
          >
            <Minus class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <!-- Nội dung đơn hàng -->
      <div class="p-3 space-y-2.5 font-mono text-xs">
        <div class="flex items-start justify-between gap-2.5">
          <div class="min-w-0 space-y-0.5">
            <div class="text-white font-bold text-xs sm:text-sm truncate" :title="displayItemName">
              {{ displayItemName }}
            </div>
            <div class="flex items-center gap-2 text-[11px]">
              <span class="text-emerald-400 font-bold tabular-nums">
                {{ formatVND(activeOrder.amount || 0) }}
              </span>
              <span class="text-gray-500">•</span>
              <span class="text-gray-400 truncate">#{{ activeOrder.orderCode }}</span>
            </div>
          </div>

          <!-- Đồng hồ đếm ngược thời gian thực -->
          <div
            class="shrink-0 flex items-center gap-1 px-2 py-1 border text-xs font-extrabold tracking-wider tabular-nums"
            :class="
              isCountdownUrgent
                ? 'bg-red-950/70 border-red-500/70 text-red-300 animate-pulse'
                : 'bg-black/60 border-amber-500/50 text-amber-300'
            "
            :title="localeStore.t('Thời gian còn lại của mã QR', 'Remaining QR validity time')"
          >
            <Clock class="w-3 h-3 shrink-0" />
            <span>{{ formattedCountdown }}</span>
          </div>
        </div>

        <!-- Nút chính: Quay lại thanh toán -->
        <button
          type="button"
          @click="handleResumePayment"
          class="w-full py-2 px-3 bg-backrooms-yellow hover:bg-white text-black font-bold text-[11px] uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-2 shadow"
        >
          <QrCode class="w-3.5 h-3.5 shrink-0" />
          <span>{{ localeStore.t('Quay lại thanh toán', 'Resume Payment') }}</span>
        </button>
      </div>
    </div>
  </div>

  <!-- 2. GLOBAL PAYMENT SUCCESS TOAST (Khi thanh toán thành công lúc đang đọc trang khác) -->
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0 -translate-y-2"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 -translate-y-2"
  >
    <div
      v-if="pendingStore.successToast && !isExcludedRoute"
      class="fixed top-16 right-4 sm:right-5 z-[60] max-w-[calc(100vw-2rem)] sm:max-w-sm bg-emerald-950/95 backdrop-blur border-2 border-emerald-500/80 shadow-2xl p-3.5 font-mono text-xs text-emerald-100 flex items-start gap-3"
      role="status"
      aria-live="polite"
    >
      <CheckCircle2 class="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
      <div class="min-w-0 flex-1 space-y-1">
        <div class="font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
          {{ localeStore.t('THANH TOÁN THÀNH CÔNG!', 'PAYMENT SUCCESSFUL!') }}
        </div>
        <p class="text-emerald-100/95 leading-relaxed text-[11px]">
          {{
            localeStore.t(
              `Đã mở khóa nhân vật "${pendingStore.successToast.itemName}" vào tủ đồ của bạn.`,
              `Unlocked "${pendingStore.successToast.itemName}" in your inventory.`
            )
          }}
        </p>
      </div>
      <button
        type="button"
        @click="pendingStore.dismissSuccessToast()"
        class="p-0.5 text-emerald-300/70 hover:text-white transition cursor-pointer shrink-0"
        :title="localeStore.t('Đóng thông báo', 'Dismiss')"
      >
        <X class="w-4 h-4" />
      </button>
    </div>
  </Transition>

  <!-- 3. GLOBAL PAYOS QR MODAL (Tái sử dụng 100% StorePayOSModal khi mở từ Floating Widget / Profile) -->
  <StorePayOSModal
    :is-open="pendingStore.isGlobalModalOpen"
    :checkout-item="pendingStore.globalCheckoutItem"
    :checkout-order-code="pendingStore.globalModalOrder?.orderCode || 0"
    :checkout-url="pendingStore.globalModalOrder?.checkoutUrl || ''"
    :qr-code="pendingStore.globalModalOrder?.qrCode || ''"
    :payment-status="pendingStore.globalModalStatus"
    :expiry-time="pendingStore.globalModalOrder?.expiryTime || null"
    :payment-note="pendingStore.globalModalNote"
    :is-retrying="pendingStore.isGlobalRetrying"
    :bin="pendingStore.globalModalOrder?.bin || ''"
    :account-number="pendingStore.globalModalOrder?.accountNumber || ''"
    :account-name="pendingStore.globalModalOrder?.accountName || ''"
    :description="pendingStore.globalModalOrder?.description || ''"
    @close="pendingStore.closeGlobalModal()"
    @success="pendingStore.handleGlobalModalSuccess"
    @failed="pendingStore.handleGlobalModalFailed"
    @cancel="pendingStore.handleGlobalModalCancelled"
    @retry="pendingStore.retryGlobalModalOrder()"
  />
</template>

