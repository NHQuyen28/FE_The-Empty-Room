<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import QRCode from 'qrcode'
import { 
  QrCode, 
  CheckCircle2, 
  ExternalLink, 
  CreditCard,
  Copy,
  Check,
  Clock,
  XCircle,
  Ban,
  RefreshCw,
  AlertTriangle
} from 'lucide-vue-next'
import RetroModal from '../common/RetroModal.vue'
import { formatVND } from '../../utils/formatters'
import {
  PAYMENT_EXPIRY_FALLBACK_MS,
  formatCountdownMMSS,
  normalizePaymentStatus,
  isUserInitiatedCancelNote
} from '../../utils/paymentStatus'
import { API_ERROR_CODES, getApiErrorMessage, getErrorCode } from '../../utils/apiErrors'
import { useLocaleStore } from '../../stores/locale'
import type { CheckoutPayload, PaymentResponse, PaymentStatus } from '../../types/store'
import { storeService } from '../../services/storeService'

const router = useRouter()
const localeStore = useLocaleStore()

const props = defineProps<{
  isOpen: boolean
  checkoutItem: CheckoutPayload | null
  checkoutOrderCode: number
  checkoutUrl?: string
  qrCode?: string
  paymentStatus: PaymentStatus
  expiryTime?: string | null
  paymentNote?: string | null
  isRetrying?: boolean
  bin?: string
  accountNumber?: string
  accountName?: string
  description?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'success', order?: PaymentResponse): void
  (e: 'failed', order?: PaymentResponse, fallbackNote?: string): void
  (e: 'cancel', order?: PaymentResponse, fallbackNote?: string): void
  (e: 'retry'): void
}>()

const localQrDataUrl = ref('')
const vietqrCardFailed = ref(false)
const copiedField = ref<string | null>(null)
const remainingMs = ref<number>(PAYMENT_EXPIRY_FALLBACK_MS)
const isVerifyingExpiry = ref(false)

// Xác nhận khi người chơi bấm tắt (X / click ngoài) hoặc bấm Hủy giao dịch lúc đang có mã QR pending
const isCancelConfirmOpen = ref(false)
const isCancellingByUser = ref(false)
const cancelErrorMessage = ref('')
const cancelEndpointUnsupported = ref(false)

const isUserCancelledState = computed(() => isUserInitiatedCancelNote(props.paymentNote))

const handleModalCloseRequest = () => {
  if (isCancellingByUser.value) return
  if (props.paymentStatus === 'pending' && props.checkoutOrderCode) {
    cancelErrorMessage.value = ''
    cancelEndpointUnsupported.value = false
    isCancelConfirmOpen.value = true
    return
  }
  emit('close')
}

const openCancelConfirm = () => {
  if (isCancellingByUser.value) return
  cancelErrorMessage.value = ''
  cancelEndpointUnsupported.value = false
  isCancelConfirmOpen.value = true
}

const closeWithoutCancelling = () => {
  if (isCancellingByUser.value) return
  isCancelConfirmOpen.value = false
  cancelErrorMessage.value = ''
  cancelEndpointUnsupported.value = false
  emit('close')
}

const confirmCancelOrderByUser = async () => {
  if (!props.checkoutOrderCode || isCancellingByUser.value) return
  isCancellingByUser.value = true
  cancelErrorMessage.value = ''
  cancelEndpointUnsupported.value = false

  const userCancelReason = 'Người chơi chủ động hủy giao dịch trên màn hình QR.'
  try {
    const res = await storeService.cancelMyOrder(props.checkoutOrderCode, userCancelReason)
    stopTimers()
    isCancelConfirmOpen.value = false
    emit('cancel', res.data || undefined, res.data?.note || userCancelReason)
  } catch (err: any) {
    const status = err?.status || err?.response?.status
    const code = getErrorCode(err)

    // Nếu đơn vừa kịp thanh toán/hết hạn trước 1 giây -> đồng bộ trạng thái thật từ BE
    if (status === 409 || code === API_ERROR_CODES.ORDER_ALREADY_TERMINAL) {
      const latest = await checkOrderStatusOnce(props.checkoutOrderCode)
      if (latest && applyTerminalStatus(latest)) {
        isCancelConfirmOpen.value = false
        return
      }
      cancelErrorMessage.value = getApiErrorMessage(
        err,
        localeStore.locale,
        'Đơn hàng đã chuyển sang trạng thái kết thúc.',
        'Order is already in a terminal state.'
      )
      return
    }

    // Trường hợp BE chưa deploy endpoint POST /api/payments/{orderCode}/cancel (404/405)
    if (status === 404 || status === 405) {
      cancelEndpointUnsupported.value = true
      cancelErrorMessage.value = localeStore.t(
        'Máy chủ Backend chưa kích hoạt API tự hủy đơn (POST /api/payments/{orderCode}/cancel). Bạn có thể đóng tạm cửa sổ QR — đơn sẽ tự chuyển Hết hạn sau 5 phút nếu không chuyển khoản, hoặc hủy trực tiếp trên trang PayOS.',
        'Backend has not enabled self-cancel API (POST /api/payments/{orderCode}/cancel) yet. You can close this window temporarily — the order will auto-expire in 5 minutes if unpaid, or cancel directly on PayOS.'
      )
      return
    }

    cancelErrorMessage.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể hủy đơn hàng ngay lúc này. Vui lòng thử lại.',
      'Unable to cancel this order right now. Please try again.'
    )
  } finally {
    isCancellingByUser.value = false
  }
}

let pollingTimer: ReturnType<typeof setInterval> | null = null
let countdownTimer: ReturnType<typeof setInterval> | null = null
let expiryRetryTimeout: ReturnType<typeof setTimeout> | null = null
let resolvedExpiryMs = 0
let hasTriggeredExpiryCheck = false
let isCheckingStatus = false

const BANK_NAMES: Record<string, string> = {
  '970406': 'VIB (Ngân hàng Quốc Tế)',
  '970436': 'Vietcombank',
  '970422': 'MBBank',
  '970407': 'Techcombank',
  '970415': 'VietinBank',
  '970418': 'BIDV',
  '970423': 'TPBank',
  '970432': 'VPBank',
  '970416': 'ACB',
  '970405': 'Agribank'
}

// Bóc tách thông tin từ chuỗi EMVCo VietQR của PayOS
interface ParsedVietQR {
  bin: string
  accountNumber: string
  description: string
  amount: number
}

function parseVietQR(qrString: string): ParsedVietQR {
  const result: ParsedVietQR = {
    bin: '970406', // Default VIB
    accountNumber: '604704060122687', // Default tài khoản nhận PayOS
    description: '',
    amount: 0
  }
  if (!qrString || typeof qrString !== 'string') return result

  try {
    let index = 0
    const tags: Record<string, string> = {}
    while (index < qrString.length) {
      const id = qrString.substring(index, index + 2)
      const len = parseInt(qrString.substring(index + 2, index + 4), 10)
      if (isNaN(len) || len <= 0) break
      const val = qrString.substring(index + 4, index + 4 + len)
      tags[id] = val
      index += 4 + len
    }

    // Tag 38: Merchant Account Information
    if (tags['38']) {
      let subIdx = 0
      const tag38 = tags['38']
      while (subIdx < tag38.length) {
        const subId = tag38.substring(subIdx, subIdx + 2)
        const subLen = parseInt(tag38.substring(subIdx + 2, subIdx + 4), 10)
        if (isNaN(subLen) || subLen <= 0) break
        const subVal = tag38.substring(subIdx + 4, subIdx + 4 + subLen)
        if (subId === '01') {
          let nestedIdx = 0
          while (nestedIdx < subVal.length) {
            const nId = subVal.substring(nestedIdx, nestedIdx + 2)
            const nLen = parseInt(subVal.substring(nestedIdx + 2, nestedIdx + 4), 10)
            if (isNaN(nLen) || nLen <= 0) break
            const nVal = subVal.substring(nestedIdx + 4, nestedIdx + 4 + nLen)
            if (nId === '00' && nVal) result.bin = nVal
            if (nId === '01' && nVal) result.accountNumber = nVal
            nestedIdx += 4 + nLen
          }
        }
        subIdx += 4 + subLen
      }
    }

    // Tag 54: Amount
    if (tags['54']) {
      result.amount = parseFloat(tags['54']) || 0
    }

    // Tag 62: Additional Data (Subtag 08 = Reference / Content)
    if (tags['62']) {
      let subIdx = 0
      const tag62 = tags['62']
      while (subIdx < tag62.length) {
        const subId = tag62.substring(subIdx, subIdx + 2)
        const subLen = parseInt(tag62.substring(subIdx + 2, subIdx + 4), 10)
        if (isNaN(subLen) || subLen <= 0) break
        const subVal = tag62.substring(subIdx + 4, subIdx + 4 + subLen)
        if (subId === '08') result.description = subVal
        subIdx += 4 + subLen
      }
    }
  } catch (err) {
    console.warn('Lỗi khi phân tích mã VietQR:', err)
  }

  return result
}

const parsedQR = computed(() => {
  return parseVietQR(props.qrCode || '')
})

// Ưu tiên 100% dữ liệu chính thức từ Backend trả về, fallback sang parse QR
const activeBin = computed(() => {
  return props.bin || parsedQR.value.bin || '970406'
})

const activeAccountNumber = computed(() => {
  return props.accountNumber || parsedQR.value.accountNumber || '604704060122687'
})

const accountHolderName = computed(() => {
  return props.accountName || 'TRẦN THANH TRÍ'
})

const bankName = computed(() => {
  return BANK_NAMES[activeBin.value] || 'VIB'
})

const transferContent = computed(() => {
  return props.description || parsedQR.value.description || `TER${props.checkoutOrderCode}`
})

// URL hình ảnh VietQR theo template compact2 chuẩn quốc gia (giống ảnh mẫu người dùng gửi)
const vietqrCardUrl = computed(() => {
  if (!props.qrCode) return ''
  // Nếu BE đã gửi sẵn URL ảnh
  if (props.qrCode.startsWith('http://') || props.qrCode.startsWith('https://')) {
    return props.qrCode
  }
  const bin = activeBin.value
  const acc = activeAccountNumber.value
  const amt = props.checkoutItem?.price || parsedQR.value.amount || 0
  const des = encodeURIComponent(transferContent.value)
  const name = encodeURIComponent(accountHolderName.value)
  return `https://img.vietqr.io/image/${bin}-${acc}-compact2.png?amount=${amt}&addInfo=${des}&accountName=${name}`
})

// Tạo mã QR cục bộ siêu nét để dự phòng khi mạng offline
watch(
  () => props.qrCode,
  async (code) => {
    vietqrCardFailed.value = false
    if (!code) {
      localQrDataUrl.value = ''
      return
    }
    if (code.startsWith('data:image')) {
      localQrDataUrl.value = code
      return
    }
    try {
      localQrDataUrl.value = await QRCode.toDataURL(code, {
        width: 360,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#000000ff',
          light: '#ffffffff'
        }
      })
    } catch {
      localQrDataUrl.value = ''
    }
  },
  { immediate: true }
)

const copyToClipboard = async (text: string, field: string) => {
  try {
    await navigator.clipboard.writeText(text)
    copiedField.value = field
    setTimeout(() => {
      if (copiedField.value === field) {
        copiedField.value = null
      }
    }, 2000)
  } catch (err) {
    console.error('Không thể sao chép:', err)
  }
}

// Mở trực tiếp trang checkout PayOS
const openPayOSGateway = () => {
  if (props.checkoutUrl) {
    window.open(props.checkoutUrl, '_blank')
  }
}

const handleGoToInventory = () => {
  emit('close')
  router.push('/profile')
}

const formattedCountdown = computed(() => formatCountdownMMSS(remainingMs.value))
const isCountdownUrgent = computed(() => remainingMs.value > 0 && remainingMs.value <= 60_000)

const stopTimers = () => {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
  if (expiryRetryTimeout) {
    clearTimeout(expiryRetryTimeout)
    expiryRetryTimeout = null
  }
  isVerifyingExpiry.value = false
}

const applyTerminalStatus = (order?: PaymentResponse, forceFailedNote?: string): boolean => {
  if (!order) return false
  const status = normalizePaymentStatus(order.status)
  if (status === 'success') {
    stopTimers()
    emit('success', order)
    return true
  }
  if (status === 'failed') {
    stopTimers()
    emit('failed', order, order.note || forceFailedNote)
    return true
  }
  if (status === 'cancel') {
    stopTimers()
    emit('cancel', order, order.note || undefined)
    return true
  }
  return false
}

const checkOrderStatusOnce = async (orderCode: number): Promise<PaymentResponse | null> => {
  if (!orderCode || isCheckingStatus) return null
  isCheckingStatus = true
  try {
    const res = await storeService.getOrderStatus(orderCode)
    return res.data || null
  } catch {
    return null
  } finally {
    isCheckingStatus = false
  }
}

const handleCountdownExpired = async () => {
  if (hasTriggeredExpiryCheck || props.paymentStatus !== 'pending') return
  hasTriggeredExpiryCheck = true

  // Dừng interval thường, thực hiện 1 lần gọi cuối để đồng bộ trạng thái với BE
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }

  const orderCode = props.checkoutOrderCode
  const expiredFallbackNote = localeStore.t(
    'Phiên thanh toán đã hết hạn sau 5 phút. Vui lòng tạo đơn hàng mới để tiếp tục.',
    'Payment session expired after 5 minutes. Please create a new order to try again.'
  )

  isVerifyingExpiry.value = true
  const order = await checkOrderStatusOnce(orderCode)
  if (props.paymentStatus !== 'pending' || !props.isOpen) {
    isVerifyingExpiry.value = false
    return
  }

  if (order && applyTerminalStatus(order, expiredFallbackNote)) {
    return
  }

  // Trường hợp lệch đồng hồ nhẹ 1-2s giữa client và server -> kiểm tra lại 1 lần cuối sau 1.5s
  expiryRetryTimeout = setTimeout(async () => {
    expiryRetryTimeout = null
    if (props.paymentStatus !== 'pending' || !props.isOpen) {
      isVerifyingExpiry.value = false
      return
    }
    const finalOrder = await checkOrderStatusOnce(orderCode)
    isVerifyingExpiry.value = false
    if (finalOrder && applyTerminalStatus(finalOrder, expiredFallbackNote)) {
      return
    }
    stopTimers()
    emit('failed', finalOrder || undefined, finalOrder?.note || expiredFallbackNote)
  }, 1500)
}

const updateRemainingTime = () => {
  if (!resolvedExpiryMs) {
    remainingMs.value = 0
    return
  }
  const diff = Math.max(0, resolvedExpiryMs - Date.now())
  remainingMs.value = diff
  if (diff <= 0) {
    void handleCountdownExpired()
  }
}

const startCountdown = () => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
  hasTriggeredExpiryCheck = false
  isVerifyingExpiry.value = false

  const parsedExpiry = props.expiryTime ? new Date(props.expiryTime).getTime() : NaN
  resolvedExpiryMs = !Number.isNaN(parsedExpiry)
    ? parsedExpiry
    : Date.now() + PAYMENT_EXPIRY_FALLBACK_MS

  updateRemainingTime()
  if (remainingMs.value > 0) {
    countdownTimer = setInterval(updateRemainingTime, 500)
  }
}

const startPolling = () => {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
  if (!props.checkoutOrderCode) return

  pollingTimer = setInterval(async () => {
    if (!props.isOpen || props.paymentStatus !== 'pending') {
      stopTimers()
      return
    }
    const order = await checkOrderStatusOnce(props.checkoutOrderCode)
    if (!order || props.paymentStatus !== 'pending') return

    // Đồng bộ lại expiryTime từ BE nếu response trả về
    if (order.expiryTime) {
      const serverExpiry = new Date(order.expiryTime).getTime()
      if (!Number.isNaN(serverExpiry)) {
        resolvedExpiryMs = serverExpiry
      }
    }

    applyTerminalStatus(order)
  }, 2500)
}

const handleWindowMessage = async (event: MessageEvent) => {
  if (!props.isOpen || props.paymentStatus !== 'pending' || !props.checkoutOrderCode) return
  const payload = event.data
  if (!payload || typeof payload !== 'object') return

  const unityPayment = typeof payload.unityPayment === 'string'
    ? payload.unityPayment.toLowerCase().trim()
    : ''

  if (unityPayment === 'cancel' || unityPayment === 'failed') {
    // BE GET /api/payments/cancel không mutate DB -> chỉ đồng bộ trạng thái thật qua polling
    const order = await checkOrderStatusOnce(props.checkoutOrderCode)
    if (order) {
      applyTerminalStatus(order)
    }
  } else if (unityPayment === 'success' || unityPayment === 'return') {
    const order = await checkOrderStatusOnce(props.checkoutOrderCode)
    if (order) {
      applyTerminalStatus(order)
    }
  }
}

const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible' && props.isOpen && props.paymentStatus === 'pending') {
    updateRemainingTime()
  }
}

watch(
  () => [props.isOpen, props.paymentStatus, props.checkoutOrderCode, props.expiryTime] as const,
  ([open, status, orderCode]) => {
    stopTimers()
    isCancelConfirmOpen.value = false
    cancelErrorMessage.value = ''
    cancelEndpointUnsupported.value = false
    window.removeEventListener('message', handleWindowMessage)
    document.removeEventListener('visibilitychange', handleVisibilityChange)

    if (open && status === 'pending' && orderCode) {
      window.addEventListener('message', handleWindowMessage)
      document.addEventListener('visibilitychange', handleVisibilityChange)
      startCountdown()
      startPolling()
    }
  },
  { immediate: true }
)

onUnmounted(() => {
  stopTimers()
  window.removeEventListener('message', handleWindowMessage)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<template>
  <RetroModal 
    :is-open="isOpen && !!checkoutItem" 
    :title="localeStore.t('CỔNG THANH TOÁN VIETQR PAYOS', 'VIETQR PAYOS PAYMENT GATEWAY')"
    :subtitle="localeStore.t('Quét mã VietQR chuẩn ngân hàng hoặc thanh toán trực tiếp qua cổng PayOS', 'Scan the VietQR code or pay directly via PayOS')"
    max-width="max-w-[94vw] sm:max-w-lg md:max-w-xl"
    :disable-crt="true"
    @close="handleModalCloseRequest"
  >
    <div v-if="checkoutItem" class="space-y-4 text-xs font-mono">
      <!-- KHI ĐƠN HÀNG ĐANG CHỜ THANH TOÁN -->
      <div v-if="paymentStatus === 'pending'" class="space-y-4">
        <!-- THANH ĐẾM NGƯỢC 5 PHÚT THEO EXPIRY TIME TỪ BACKEND -->
        <div
          class="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded border transition-colors"
          :class="
            isCountdownUrgent
              ? 'bg-red-950/50 border-red-500/60 text-red-200'
              : 'bg-amber-950/35 border-amber-500/40 text-amber-200'
          "
        >
          <div class="flex items-center gap-2 min-w-0">
            <Clock
              class="w-4 h-4 shrink-0"
              :class="isCountdownUrgent ? 'text-red-400 animate-pulse' : 'text-amber-400'"
            />
            <span class="text-[11px] uppercase tracking-wider font-bold truncate">
              {{
                isVerifyingExpiry
                  ? localeStore.t('Đang đồng bộ trạng thái đơn hàng...', 'Syncing final order status...')
                  : localeStore.t('Thời gian còn lại để thanh toán:', 'Payment expires in:')
              }}
            </span>
          </div>
          <span
            class="px-2.5 py-0.5 rounded font-mono text-sm font-extrabold tracking-widest shrink-0 border"
            :class="
              isCountdownUrgent
                ? 'bg-red-950 border-red-500/70 text-red-300 animate-pulse'
                : 'bg-black/60 border-amber-500/50 text-amber-300'
            "
          >
            {{ formattedCountdown }}
          </span>
        </div>

        <!-- THẺ KHUNG VIETQR CHUẨN NGÂN HÀNG (GIỐNG ẢNH MẪU USER) -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-center bg-black/60 p-3 sm:p-4 rounded border border-backrooms-border">
          
          <!-- CỘT TRÁI: KHUNG THẺ VIETQR ĐỒNG BỘ MẪU VIETQR/NAPAS 247 -->
          <div class="flex flex-col items-center justify-center">
            <div class="w-full max-w-[200px] sm:max-w-[220px] bg-white rounded-lg shadow-2xl p-2.5 border border-gray-200 text-black text-center select-none overflow-hidden">
              
              <!-- Case 1: Load ảnh template VietQR chính thức -->
              <div v-if="!vietqrCardFailed && vietqrCardUrl" class="w-full flex items-center justify-center">
                <img 
                  :src="vietqrCardUrl" 
                  alt="VietQR Card" 
                  class="w-full h-auto object-contain rounded"
                  @error="vietqrCardFailed = true"
                />
              </div>

              <!-- Case 2: Dự phòng nếu mạng chặn vietqr.io (Render thẻ HTML chuẩn VietQR) -->
              <div v-else class="space-y-2 py-1">
                <!-- Header: VietQR Logo -->
                <div class="flex items-center justify-center gap-1.5 border-b border-gray-100 pb-1.5">
                  <span class="text-rose-600 font-extrabold text-lg tracking-tighter">Viet</span>
                  <span class="text-blue-900 font-extrabold text-lg tracking-wider">QR</span>
                </div>

                <!-- Mã QR nét chuẩn EMVCo -->
                <div class="w-44 h-44 mx-auto flex items-center justify-center bg-white p-1">
                  <img 
                    v-if="localQrDataUrl" 
                    :src="localQrDataUrl" 
                    alt="VietQR Code" 
                    class="w-full h-full object-contain"
                  />
                  <QrCode v-else class="w-24 h-24 text-gray-400 animate-pulse" />
                </div>

                <!-- Footer: Napas 247 | VIB -->
                <div class="border-t border-gray-100 pt-1.5">
                  <div class="text-[11px] font-bold text-blue-950 flex items-center justify-center gap-1">
                    <span class="text-blue-600 font-extrabold">napas</span>
                    <span class="text-emerald-600 font-extrabold">247</span>
                    <span class="text-gray-400">|</span>
                    <span class="text-amber-600 font-black tracking-wider">{{ bankName }}</span>
                  </div>
                  <div class="mt-1">
                    <div class="font-bold text-[12px] text-gray-900 tracking-wide uppercase">{{ accountHolderName }}</div>
                    <div class="font-mono text-[12px] text-gray-800 font-bold tracking-widest">{{ activeAccountNumber }}</div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <!-- CỘT PHẢI: BẢNG CHI TIẾT CHUYỂN KHOẢN KÈM NÚT SAO CHÉP -->
          <div class="space-y-2.5">
            <div class="border-b border-backrooms-border pb-2">
              <span class="text-[10px] text-gray-400 uppercase tracking-wider block">{{ localeStore.t('MẶT HÀNG THANH TOÁN:', 'PAYMENT ITEM:') }}</span>
              <span class="text-backrooms-yellow font-bold text-sm block truncate">{{ checkoutItem.name }}</span>
              <span class="text-emerald-400 font-bold text-base block font-mono">{{ formatVND(checkoutItem.price) }}</span>
            </div>

            <!-- Bảng thông tin thanh toán chi tiết -->
            <div class="space-y-1.5 bg-black/40 p-2.5 rounded border border-backrooms-border/80">
              <!-- Ngân hàng -->
              <div class="flex items-center justify-between py-1 border-b border-backrooms-border/50 text-[11px]">
                <span class="text-gray-400">{{ localeStore.t('Ngân hàng:', 'Bank:') }}</span>
                <span class="text-white font-bold">{{ bankName }}</span>
              </div>

              <!-- Chủ tài khoản -->
              <div class="flex items-center justify-between py-1 border-b border-backrooms-border/50 text-[11px]">
                <span class="text-gray-400">{{ localeStore.t('Chủ tài khoản:', 'Account holder:') }}</span>
                <span class="text-amber-300 font-bold uppercase">{{ accountHolderName }}</span>
              </div>

              <!-- Số tài khoản + Nút Copy -->
              <div class="flex items-center justify-between py-1 border-b border-backrooms-border/50 text-[11px]">
                <span class="text-gray-400">{{ localeStore.t('Số tài khoản:', 'Account number:') }}</span>
                <div class="flex items-center gap-1.5">
                  <span class="text-white font-mono font-bold tracking-wider">{{ activeAccountNumber }}</span>
                  <button 
                    type="button"
                    @click="copyToClipboard(activeAccountNumber, 'acc')"
                    class="p-1 hover:bg-backrooms-yellow/20 text-gray-400 hover:text-backrooms-yellow rounded transition cursor-pointer"
                    :title="localeStore.t('Sao chép số tài khoản', 'Copy account number')"
                  >
                    <Check v-if="copiedField === 'acc'" class="w-3.5 h-3.5 text-emerald-400" />
                    <Copy v-else class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <!-- Số tiền + Nút Copy -->
              <div class="flex items-center justify-between py-1 border-b border-backrooms-border/50 text-[11px]">
                <span class="text-gray-400">{{ localeStore.t('Số tiền:', 'Amount:') }}</span>
                <div class="flex items-center gap-1.5">
                  <span class="text-emerald-400 font-mono font-bold">{{ formatVND(checkoutItem.price) }}</span>
                  <button 
                    type="button"
                    @click="copyToClipboard(checkoutItem.price.toString(), 'amount')"
                    class="p-1 hover:bg-backrooms-yellow/20 text-gray-400 hover:text-backrooms-yellow rounded transition cursor-pointer"
                    :title="localeStore.t('Sao chép số tiền', 'Copy amount')"
                  >
                    <Check v-if="copiedField === 'amount'" class="w-3.5 h-3.5 text-emerald-400" />
                    <Copy v-else class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <!-- Nội dung chuyển khoản + Nút Copy -->
              <div class="flex items-center justify-between py-1 text-[11px]">
                <span class="text-gray-400">{{ localeStore.t('Nội dung CK:', 'Transfer note:') }}</span>
                <div class="flex items-center gap-1.5">
                  <span class="text-backrooms-yellow font-mono font-bold bg-black/60 px-1.5 py-0.5 rounded border border-backrooms-yellow/40">
                    {{ transferContent }}
                  </span>
                  <button 
                    type="button"
                    @click="copyToClipboard(transferContent, 'desc')"
                    class="p-1 hover:bg-backrooms-yellow/20 text-gray-400 hover:text-backrooms-yellow rounded transition cursor-pointer"
                    :title="localeStore.t('Sao chép nội dung chuyển khoản', 'Copy transfer note')"
                  >
                    <Check v-if="copiedField === 'desc'" class="w-3.5 h-3.5 text-emerald-400" />
                    <Copy v-else class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- NÚT CHUYỂN TRỰC TIẾP SANG PAYOS GATEWAY & NÚT HỦY GIAO DỊCH -->
        <div class="pt-1 space-y-2">
          <button
            type="button"
            @click="openPayOSGateway"
            class="w-full py-3 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-400 text-black font-extrabold uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-lg flex items-center justify-center gap-2 border border-amber-300 text-xs rounded"
          >
            <CreditCard class="w-4 h-4 text-black shrink-0" />
            <span>{{ localeStore.t('KHÔNG THANH TOÁN ĐƯỢC TRÊN QR? THỬ THANH TOÁN TRÊN PAYOS', 'CANNOT PAY VIA QR? TRY PAYOS GATEWAY') }}</span>
            <ExternalLink class="w-4 h-4 text-black shrink-0" />
          </button>

          <button
            type="button"
            @click="openCancelConfirm"
            class="w-full py-2 border border-red-500/40 bg-red-950/30 hover:bg-red-950/60 hover:border-red-400 text-red-300 font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-2 text-[11px] rounded"
          >
            <Ban class="w-3.5 h-3.5 shrink-0" />
            <span>{{ localeStore.t('HỦY GIAO DỊCH NÀY', 'CANCEL THIS PAYMENT') }}</span>
          </button>
        </div>

        <!-- HỘP THOẠI XÁC NHẬN KHI BẤM TẮT (X) HOẶC HỦY GIAO DỊCH -->
        <div
          v-if="isCancelConfirmOpen"
          class="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs"
          @click.self="!isCancellingByUser && (isCancelConfirmOpen = false)"
        >
          <div class="bg-[#0d0f14] border-2 border-red-500/60 rounded max-w-md w-full p-5 space-y-4 shadow-2xl text-xs font-mono">
            <div class="flex items-start gap-3">
              <div class="p-2 rounded bg-red-950/80 border border-red-500/50 text-red-400 shrink-0">
                <AlertTriangle class="w-5 h-5" />
              </div>
              <div class="space-y-1.5 min-w-0">
                <h4 class="text-sm font-bold text-white uppercase tracking-wide">
                  {{ localeStore.t('XÁC NHẬN HỦY THANH TOÁN?', 'CONFIRM CANCEL PAYMENT?') }}
                </h4>
                <p class="text-gray-300 leading-relaxed">
                  {{
                    localeStore.t(
                      `Đơn hàng #TER-${checkoutOrderCode} đang chờ thanh toán. Nếu bạn xác nhận hủy, mã QR này sẽ bị vô hiệu hóa ngay trên hệ thống và đồng bộ trạng thái "Khách Đã Hủy" bên quản trị.`,
                      `Order #TER-${checkoutOrderCode} is currently awaiting payment. If you confirm cancellation, this QR code will be invalidated and synced as "User Cancelled" to the Admin console.`
                    )
                  }}
                </p>
              </div>
            </div>

            <div v-if="cancelErrorMessage" class="p-2.5 rounded bg-red-950/60 border border-red-500/40 text-red-200 text-[11px] leading-relaxed">
              {{ cancelErrorMessage }}
            </div>

            <div class="flex flex-col gap-2 pt-2 border-t border-backrooms-border/70">
              <button
                v-if="!cancelEndpointUnsupported"
                type="button"
                :disabled="isCancellingByUser"
                @click="confirmCancelOrderByUser"
                class="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-wider transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 rounded"
              >
                <Ban class="w-3.5 h-3.5" />
                <span>
                  {{
                    isCancellingByUser
                      ? localeStore.t('ĐANG HỦY ĐƠN HÀNG...', 'CANCELLING ORDER...')
                      : localeStore.t('XÁC NHẬN HỦY ĐƠN HÀNG', 'CONFIRM CANCEL ORDER')
                  }}
                </span>
              </button>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  :disabled="isCancellingByUser"
                  @click="isCancelConfirmOpen = false"
                  class="py-2 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase tracking-wider transition cursor-pointer disabled:opacity-50 rounded"
                >
                  {{ localeStore.t('TIẾP TỤC THANH TOÁN', 'CONTINUE PAYMENT') }}
                </button>
                <button
                  type="button"
                  :disabled="isCancellingByUser"
                  @click="closeWithoutCancelling"
                  class="py-2 border border-backrooms-border bg-backrooms-surface hover:border-gray-400 text-gray-300 hover:text-white font-bold uppercase tracking-wider transition cursor-pointer disabled:opacity-50 rounded"
                >
                  {{ localeStore.t('ĐÓNG TẠM (GIỮ ĐƠN)', 'CLOSE (KEEP PENDING)') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- KHI THANH TOÁN THÀNH CÔNG -->
      <div v-else-if="paymentStatus === 'success'" class="text-center space-y-4 py-4 sm:py-5">
        <div class="w-14 h-14 mx-auto rounded-full bg-emerald-950 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 shadow-xl animate-bounce">
          <CheckCircle2 class="w-9 h-9" />
        </div>
        <div class="space-y-1">
          <h3 class="text-lg sm:text-xl font-bold text-white font-classic tracking-wider">
            {{ localeStore.t('THANH TOÁN THÀNH CÔNG!', 'PAYMENT SUCCESSFUL!') }}
          </h3>
          <p class="text-xs text-gray-300 leading-relaxed">
            {{ localeStore.t('Trang phục', 'Character skin') }}
            <strong class="text-backrooms-yellow">{{ checkoutItem.name }}</strong>
            {{ localeStore.t('đã được kích hoạt và đồng bộ an toàn vào tài khoản của bạn.', 'has been activated and synced to your account.') }}
          </p>
          <span class="text-[10px] text-emerald-400 block pt-1 font-mono">
            {{ localeStore.t('MÃ GIAO DỊCH PAYOS:', 'PAYOS ORDER CODE:') }} #TER-{{ checkoutOrderCode }}
          </span>
        </div>

        <div class="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button 
            type="button"
            @click="handleGoToInventory"
            class="w-full sm:w-auto px-5 py-2.5 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase tracking-wider transition cursor-pointer shadow-lg"
          >
            {{ localeStore.t('VÀO TÚI ĐỒ XEM TRANG PHỤC', 'VIEW IN INVENTORY') }}
          </button>

          <button 
            type="button"
            @click="emit('close')"
            class="w-full sm:w-auto px-5 py-2.5 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow font-bold uppercase tracking-wider transition cursor-pointer"
          >
            {{ localeStore.t('TIẾP TỤC MUA SẮM', 'CONTINUE SHOPPING') }}
          </button>
        </div>
      </div>

      <!-- KHI GIAO DỊCH THẤT BẠI / HẾT HẠN 5 PHÚT -->
      <div v-else-if="paymentStatus === 'failed'" class="text-center space-y-4 py-4 sm:py-5">
        <div class="w-14 h-14 mx-auto rounded-full bg-red-950 border-2 border-red-500 flex items-center justify-center text-red-400 shadow-xl">
          <XCircle class="w-9 h-9" />
        </div>
        <div class="space-y-1.5">
          <h3 class="text-lg sm:text-xl font-bold text-red-300 font-classic tracking-wider">
            {{ localeStore.t('GIAO DỊCH THẤT BẠI / ĐÃ HẾT HẠN', 'PAYMENT FAILED / EXPIRED') }}
          </h3>
          <p class="text-xs text-gray-300 leading-relaxed max-w-md mx-auto">
            {{
              paymentNote ||
              localeStore.t(
                'Phiên thanh toán đã hết hạn sau 5 phút hoặc bị hủy trên cổng PayOS. Vui lòng tạo đơn mới để thanh toán lại.',
                'The payment session expired after 5 minutes or failed on PayOS. Please retry to create a new order.'
              )
            }}
          </p>
          <span v-if="checkoutOrderCode" class="text-[10px] text-red-400/90 block pt-1 font-mono">
            {{ localeStore.t('MÃ ĐƠN HÀNG:', 'ORDER CODE:') }} #TER-{{ checkoutOrderCode }}
          </span>
        </div>

        <div class="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            :disabled="isRetrying"
            @click="emit('retry')"
            class="w-full sm:w-auto px-5 py-2.5 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase tracking-wider transition cursor-pointer shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isRetrying }" />
            <span>
              {{
                isRetrying
                  ? localeStore.t('ĐANG TẠO ĐƠN MỚI...', 'CREATING NEW ORDER...')
                  : localeStore.t('THỬ THANH TOÁN LẠI', 'RETRY PAYMENT')
              }}
            </span>
          </button>

          <button
            type="button"
            :disabled="isRetrying"
            @click="emit('close')"
            class="w-full sm:w-auto px-5 py-2.5 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow font-bold uppercase tracking-wider transition cursor-pointer disabled:opacity-60"
          >
            {{ localeStore.t('ĐÓNG', 'CLOSE') }}
          </button>
        </div>
      </div>

      <!-- KHI ĐƠN HÀNG ĐÃ BỊ HỦY (BỞI NGƯỜI CHƠI HOẶC QUẢN TRỊ VIÊN) -->
      <div v-else class="text-center space-y-4 py-4 sm:py-5">
        <div class="w-14 h-14 mx-auto rounded-full bg-orange-950 border-2 border-orange-500 flex items-center justify-center text-orange-400 shadow-xl">
          <Ban class="w-9 h-9" />
        </div>
        <div class="space-y-1.5">
          <h3 class="text-lg sm:text-xl font-bold text-orange-300 font-classic tracking-wider">
            {{
              isUserCancelledState
                ? localeStore.t('ĐƠN HÀNG ĐÃ ĐƯỢC HỦY', 'ORDER CANCELLED')
                : localeStore.t('ĐƠN HÀNG ĐÃ BỊ QUẢN TRỊ VIÊN HỦY', 'ORDER CANCELLED BY ADMIN')
            }}
          </h3>
          <p class="text-xs text-gray-300 leading-relaxed max-w-md mx-auto">
            {{
              paymentNote ||
              (isUserCancelledState
                ? localeStore.t(
                    'Bạn đã hủy giao dịch này. Vui lòng không chuyển khoản theo mã QR cũ.',
                    'You cancelled this transaction. Please do not transfer funds using the old QR code.'
                  )
                : localeStore.t(
                    'Đơn hàng này đã bị quản trị viên hủy trong quá trình xử lý. Vui lòng không chuyển khoản theo mã QR cũ.',
                    'This order was manually cancelled by an administrator. Please do not transfer funds using the old QR code.'
                  ))
            }}
          </p>
          <span v-if="checkoutOrderCode" class="text-[10px] text-orange-400/90 block pt-1 font-mono">
            {{ localeStore.t('MÃ ĐƠN HÀNG:', 'ORDER CODE:') }} #TER-{{ checkoutOrderCode }}
          </span>
        </div>

        <div class="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            v-if="isUserCancelledState"
            type="button"
            :disabled="isRetrying"
            @click="emit('retry')"
            class="w-full sm:w-auto px-5 py-2.5 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase tracking-wider transition cursor-pointer shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isRetrying }" />
            <span>
              {{
                isRetrying
                  ? localeStore.t('ĐANG TẠO ĐƠN MỚI...', 'CREATING NEW ORDER...')
                  : localeStore.t('MUA LẠI TRANG PHỤC NÀY', 'BUY AGAIN')
              }}
            </span>
          </button>

          <button
            type="button"
            :disabled="isRetrying"
            @click="emit('close')"
            class="w-full sm:w-auto px-5 py-2.5 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow font-bold uppercase tracking-wider transition cursor-pointer disabled:opacity-60"
          >
            {{ localeStore.t('QUAY LẠI CỬA HÀNG', 'BACK TO STORE') }}
          </button>
        </div>
      </div>
    </div>
  </RetroModal>
</template>
