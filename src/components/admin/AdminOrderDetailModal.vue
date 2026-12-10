<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import {
  X,
  CreditCard,
  CheckCircle2,
  Clock,
  XCircle,
  Ban,
  ExternalLink,
  Calendar,
  User,
  ShoppingBag
} from 'lucide-vue-next'
import type { AdminOrder, PaymentStatus } from '../../types/admin'
import { formatVND, formatDate } from '../../utils/formatters'
import {
  getAdminOrderStatus,
  canAdminCancelOrder,
  getRemainingMs,
  isOrderExpired,
  formatCountdownMMSS
} from '../../utils/paymentStatus'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

const props = defineProps<{
  isOpen: boolean
  order: AdminOrder | null
  allowCancel?: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'cancel', orderId: string): void
}>()

const nowTick = ref(Date.now())
let tickTimer: ReturnType<typeof setInterval> | null = null

const stopTick = () => {
  if (tickTimer) {
    clearInterval(tickTimer)
    tickTimer = null
  }
}

watch(
  () => [props.isOpen, props.order?.id, props.order?.expiryTime] as const,
  ([open]) => {
    stopTick()
    if (open) {
      nowTick.value = Date.now()
      tickTimer = setInterval(() => {
        nowTick.value = Date.now()
      }, 1000)
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  stopTick()
})

const orderStatus = computed<PaymentStatus>(() => getAdminOrderStatus(props.order))

const canCancelThisOrder = computed(() => {
  if (props.allowCancel === false) return false
  return canAdminCancelOrder(props.order, nowTick.value)
})

const pendingCountdownText = computed(() => {
  if (orderStatus.value !== 'pending' || !props.order?.expiryTime) return null
  if (isOrderExpired(props.order.expiryTime, nowTick.value)) {
    return localeStore.t('Đã hết hạn (quá 5 phút)', 'Expired (over 5 min)')
  }
  const rem = getRemainingMs(props.order.expiryTime, nowTick.value)
  return rem !== null ? `${localeStore.t('Còn lại', 'Remaining')} ${formatCountdownMMSS(rem)}` : null
})

// Chỉ hiển thị hộp lý do đối với đơn thất bại / bị hủy; bỏ qua note dạng chuỗi EMVCo QR thô nếu có ở dữ liệu cũ
const isRawQrPayload = (text: string) => /^000201/.test(text.trim())

const resolvedOrderReason = computed(() => {
  const rawNote = props.order?.note?.trim() || ''
  if (rawNote && !isRawQrPayload(rawNote)) return rawNote
  if (orderStatus.value === 'failed') {
    return localeStore.t(
      'Giao dịch thất bại hoặc quá thời hạn thanh toán (5 phút).',
      'Transaction failed or exceeded the 5-minute payment window.'
    )
  }
  if (orderStatus.value === 'cancel') {
    return localeStore.t(
      'Đơn hàng đã bị quản trị viên hủy thủ công.',
      'Order was manually cancelled by an administrator.'
    )
  }
  return ''
})

const shouldShowReasonBox = computed(
  () => orderStatus.value === 'failed' || orderStatus.value === 'cancel'
)
</script>

<template>
  <div
    v-if="isOpen && order"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
  >
    <div
      class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-xl w-full shadow-2xl shadow-black overflow-hidden flex flex-col max-h-[90vh]"
    >
      <!-- Modal Header -->
      <div class="p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
        <div class="flex items-center gap-3">
          <div class="p-2 rounded bg-amber-400/10 border border-amber-400/20 text-amber-400">
            <CreditCard class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-bold text-base text-white flex items-center gap-2">
              <span>{{ localeStore.t('HÓA ĐƠN GIAO DỊCH', 'TRANSACTION INVOICE') }}</span>
              <span class="font-mono text-amber-400 text-sm">#{{ order.orderCode }}</span>
            </h3>
          </div>
        </div>

        <button
          @click="emit('close')"
          class="p-1.5 text-zinc-400 hover:text-white hover:bg-[#202736] rounded transition-colors"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Modal Body -->
      <div class="p-6 overflow-y-auto space-y-5 text-sm">
        <!-- Section: Item Details (Đặt trên Thông tin người mua) -->
        <div class="bg-[#151922] p-4 rounded border border-[#1f2533] space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="text-xs uppercase font-mono text-zinc-400 font-semibold flex items-center gap-1.5">
              <ShoppingBag class="w-3.5 h-3.5 text-amber-400" />
              <span>{{ localeStore.t('Chi Tiết Mặt Hàng', 'Item Details') }}</span>
            </h4>
            <!-- Trạng thái thanh toán gọn -->
            <span
              :class="[
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-mono font-semibold border',
                orderStatus === 'success'
                  ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-300'
                  : orderStatus === 'pending'
                    ? 'bg-sky-950/60 border-sky-500/50 text-sky-300'
                    : 'bg-red-950/70 border-red-600/60 text-red-300'
              ]"
            >
              <CheckCircle2 v-if="orderStatus === 'success'" class="w-3.5 h-3.5 text-emerald-400" />
              <Clock v-else-if="orderStatus === 'pending'" class="w-3.5 h-3.5 text-sky-400" />
              <XCircle v-else-if="orderStatus === 'failed'" class="w-3.5 h-3.5 text-red-400" />
              <Ban v-else class="w-3.5 h-3.5 text-red-400" />
              <span>
                {{
                  orderStatus === 'success'
                    ? localeStore.t('Thành công', 'Success')
                    : orderStatus === 'pending'
                      ? localeStore.t('Đang chờ', 'Pending')
                      : orderStatus === 'failed'
                        ? localeStore.t('Thất bại', 'Failed')
                        : localeStore.t('Admin hủy', 'Admin Cancelled')
                }}
              </span>
            </span>
          </div>

          <div class="flex items-center justify-between pt-2 border-t border-[#222732]">
            <div>
              <div class="font-bold text-white text-sm">{{ order.itemName || order.itemKey || '--' }}</div>
              <div class="text-[11px] font-mono text-zinc-400 mt-0.5">{{ localeStore.t('Mã vật phẩm:', 'Item Key:') }} {{ order.itemKey || '--' }}</div>
            </div>
            <div class="text-right">
              <span class="text-[10px] uppercase font-mono text-zinc-500 block">{{ localeStore.t('Tổng tiền', 'Total') }}</span>
              <span class="font-mono font-bold text-base text-amber-400">{{ formatVND(order.amount) }}</span>
            </div>
          </div>
        </div>

        <!-- Section: Customer Info -->
        <div class="bg-[#151922] p-4 rounded border border-[#1f2533]">
          <h4 class="text-xs uppercase font-mono text-zinc-400 font-semibold mb-3 flex items-center gap-1.5">
            <User class="w-3.5 h-3.5 text-amber-400" />
            <span>{{ localeStore.t('Thông Tin Người Mua', 'Customer Information') }}</span>
          </h4>
          <div class="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span class="text-zinc-500 block">{{ localeStore.t('Tên người chơi:', 'Username:') }}</span>
              <router-link
                v-if="order.userId"
                :to="`/admin/users/${order.userId}`"
                class="font-medium text-white hover:text-amber-400 hover:underline flex items-center gap-1 mt-0.5"
              >
                <span>{{ order.username || '--' }}</span>
                <ExternalLink class="w-3 h-3 text-zinc-500" />
              </router-link>
              <span v-else class="font-medium text-zinc-300 mt-0.5 block">{{ order.username || '--' }}</span>
            </div>
            <div>
              <span class="text-zinc-500 block">{{ localeStore.t('Email liên kết:', 'Email:') }}</span>
              <span class="font-mono text-zinc-200 mt-0.5 block">{{ order.userEmail || '--' }}</span>
            </div>
            <div>
              <span class="text-zinc-500 block">{{ localeStore.t('Mã người dùng:', 'User ID:') }}</span>
              <span class="font-mono text-amber-400 mt-0.5 block">{{ order.userId || '--' }}</span>
            </div>
            <div>
              <span class="text-zinc-500 block">{{ localeStore.t('Cổng thanh toán:', 'Payment Gateway:') }}</span>
              <span class="font-mono text-sky-400 mt-0.5 block font-semibold">{{ order.paymentGateway || 'PayOS' }}</span>
            </div>
          </div>
        </div>

        <!-- Section: Transaction Logs & Timestamps -->
        <div class="bg-[#151922] p-4 rounded border border-[#1f2533] space-y-2.5">
          <h4 class="text-xs uppercase font-mono text-zinc-400 font-semibold mb-2 flex items-center gap-1.5">
            <Calendar class="w-3.5 h-3.5 text-amber-400" />
            <span>{{ localeStore.t('Nhật Ký Thời Gian Giao Dịch', 'Transaction Timeline') }}</span>
          </h4>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <span class="text-zinc-500">{{ localeStore.t('Khởi tạo đơn:', 'Created at:') }}</span>
              <span class="font-mono text-zinc-300 ml-1.5">{{ formatDate(order.createdAt, '--') }}</span>
            </div>
            <div>
              <span class="text-zinc-500">{{ localeStore.t('Thời điểm thanh toán:', 'Paid at:') }}</span>
              <span class="font-mono text-emerald-400 ml-1.5">{{ order.paidAt ? formatDate(order.paidAt) : localeStore.t('Chưa thanh toán', 'Unpaid') }}</span>
            </div>
            <div v-if="order.expiryTime" class="sm:col-span-2 flex flex-wrap items-center gap-2">
              <span class="text-zinc-500">{{ localeStore.t('Thời hạn thanh toán (5 phút):', 'Payment expiry (5m):') }}</span>
              <span class="font-mono text-zinc-200">{{ formatDate(order.expiryTime, '--') }}</span>
              <span
                v-if="pendingCountdownText"
                class="px-2 py-0.5 rounded font-mono text-[11px] border"
                :class="
                  isOrderExpired(order.expiryTime, nowTick)
                    ? 'bg-red-950/60 border-red-600/50 text-red-300'
                    : 'bg-amber-950/60 border-amber-500/50 text-amber-300'
                "
              >
                {{ pendingCountdownText }}
              </span>
            </div>
          </div>

          <div
            v-if="shouldShowReasonBox && resolvedOrderReason"
            class="mt-2 p-3 rounded border text-xs flex items-start gap-2 bg-red-950/35 border-red-600/40 text-red-200"
          >
            <XCircle v-if="orderStatus === 'failed'" class="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <Ban v-else class="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div class="min-w-0">
              <span class="font-mono uppercase text-[10px] font-bold block tracking-wider text-red-300">
                {{
                  orderStatus === 'failed'
                    ? localeStore.t('Lý do thất bại:', 'Failure reason:')
                    : localeStore.t('Lý do hủy đơn:', 'Cancellation reason:')
                }}
              </span>
              <p class="mt-0.5 leading-relaxed break-words">{{ resolvedOrderReason }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Modal Footer Actions -->
      <div class="p-4 border-t border-[#222732] bg-[#141822] flex items-center justify-between">
        <div class="flex items-center gap-2">
          <!-- Button Hủy đơn CHỈ hiện khi pending VÀ chưa quá expiryTime -->
          <button
            v-if="canCancelThisOrder"
            @click="emit('cancel', order.id)"
            class="px-3.5 py-2 rounded text-xs font-mono font-semibold bg-red-950/70 border border-red-600/50 text-red-300 hover:bg-red-900/50 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Ban class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('Hủy Đơn Này', 'Cancel Order') }}</span>
          </button>
        </div>

        <button
          @click="emit('close')"
          class="px-4 py-2 rounded text-xs font-mono font-medium bg-[#1c2230] text-zinc-300 hover:text-white hover:bg-[#262c3b] transition-colors"
        >
          {{ localeStore.t('Đóng Hóa Đơn', 'Close') }}
        </button>
      </div>
    </div>
  </div>
</template>
