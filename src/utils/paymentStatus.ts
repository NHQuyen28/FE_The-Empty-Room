import type { PaymentStatus } from '../types/store'
import type { AdminOrder } from '../types/admin'

export const PAYMENT_EXPIRY_FALLBACK_MS = 5 * 60 * 1000

/**
 * Chuẩn hóa trạng thái thanh toán về 4 giá trị chuẩn:
 * 'pending' | 'success' | 'failed' | 'cancel'
 */
export const normalizePaymentStatus = (rawStatus?: string | null): PaymentStatus => {
  const s = (rawStatus || '').toLowerCase().trim()
  if (s === 'success' || s === 'paid') return 'success'
  if (s === 'pending') return 'pending'
  if (s === 'cancel' || s === 'cancelled') return 'cancel'
  if (s === 'failed' || s === 'expired' || s === 'error') return 'failed'
  return 'failed'
}

export const getAdminOrderStatus = (order?: Partial<AdminOrder> | null): PaymentStatus => {
  if (!order) return 'failed'
  return normalizePaymentStatus(order.paymentStatus || order.status)
}

export const isTerminalPaymentStatus = (status: PaymentStatus): boolean => {
  return status === 'success' || status === 'failed' || status === 'cancel'
}

export const getRemainingMs = (expiryTime?: string | null, nowMs: number = Date.now()): number | null => {
  if (!expiryTime) return null
  const expiryMs = new Date(expiryTime).getTime()
  if (Number.isNaN(expiryMs)) return null
  return Math.max(0, expiryMs - nowMs)
}

export const isOrderExpired = (expiryTime?: string | null, nowMs: number = Date.now()): boolean => {
  if (!expiryTime) return false
  const expiryMs = new Date(expiryTime).getTime()
  if (Number.isNaN(expiryMs)) return false
  return expiryMs <= nowMs
}

/**
 * Chỉ cho phép Admin hủy đơn khi đang ở trạng thái 'pending'
 * và chưa vượt quá expiryTime.
 */
export const canAdminCancelOrder = (
  order?: Partial<AdminOrder> | null,
  nowMs: number = Date.now()
): boolean => {
  if (!order) return false
  if (getAdminOrderStatus(order) !== 'pending') return false
  return !isOrderExpired(order.expiryTime, nowMs)
}

export const formatCountdownMMSS = (remainingMs: number): string => {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export const isRawQrPayload = (text?: string | null): boolean =>
  Boolean(text && /^000201/.test(text.trim()))

export const getCleanOrderNote = (note?: string | null): string => {
  const trimmed = (note || '').trim()
  if (!trimmed || isRawQrPayload(trimmed)) return ''
  return trimmed
}

export const isUserInitiatedCancelNote = (note?: string | null): boolean => {
  const lower = getCleanOrderNote(note).toLowerCase()
  return (
    lower.includes('người chơi') ||
    lower.includes('khách hàng') ||
    lower.includes('khách hủy') ||
    lower.includes('user cancel') ||
    lower.includes('player cancel') ||
    lower.includes('customer cancel')
  )
}

export interface OrderStatusDisplayMeta {
  status: PaymentStatus
  label: string
  subLabel: string
  badgeClass: string
  dotClass: string
  isUserCancelled: boolean
}

export const getAdminOrderStatusMeta = (
  order: Partial<AdminOrder> | null | undefined,
  locale: 'vi' | 'en',
  nowMs: number = Date.now()
): OrderStatusDisplayMeta => {
  const t = (vi: string, en: string) => (locale === 'vi' ? vi : en)
  const status = getAdminOrderStatus(order)
  const note = getCleanOrderNote(order?.note)
  const noteLower = note.toLowerCase()

  if (status === 'success') {
    return {
      status,
      label: t('Thành Công', 'Success'),
      subLabel: t('Đã thanh toán & cấp skin', 'Paid & skin granted'),
      badgeClass: 'bg-emerald-950/80 text-emerald-300 border border-emerald-600/50',
      dotClass: 'bg-emerald-400',
      isUserCancelled: false
    }
  }

  if (status === 'pending') {
    const expired = isOrderExpired(order?.expiryTime, nowMs)
    if (expired) {
      return {
        status,
        label: t('Quá Hạn 5p', 'Expired (5m)'),
        subLabel: t('Chờ hệ thống đóng đơn', 'Awaiting auto-close'),
        badgeClass: 'bg-amber-950/80 text-amber-300 border border-amber-500/50',
        dotClass: 'bg-amber-400',
        isUserCancelled: false
      }
    }
    const rem = getRemainingMs(order?.expiryTime, nowMs)
    return {
      status,
      label: t('Đang Chờ TT', 'Awaiting Payment'),
      subLabel: rem !== null ? `${t('Còn', 'Left')} ${formatCountdownMMSS(rem)}` : t('Chờ quét QR', 'Waiting for QR'),
      badgeClass: 'bg-sky-950/80 text-sky-300 border border-sky-500/50',
      dotClass: 'bg-sky-400',
      isUserCancelled: false
    }
  }

  if (status === 'cancel') {
    const userCancelled = isUserInitiatedCancelNote(note)
    return {
      status,
      label: userCancelled ? t('Khách Đã Hủy', 'User Cancelled') : t('Admin Đã Hủy', 'Admin Cancelled'),
      subLabel: note || (userCancelled ? t('Người chơi hủy lúc thanh toán', 'Cancelled by player') : t('Admin hủy thủ công', 'Manually cancelled by admin')),
      badgeClass: 'bg-amber-950/80 text-amber-300 border border-amber-500/50',
      dotClass: 'bg-amber-400',
      isUserCancelled: userCancelled
    }
  }

  // status === 'failed'
  const isExpiredNote =
    noteLower.includes('hết hạn') ||
    noteLower.includes('quá hạn') ||
    noteLower.includes('expired') ||
    noteLower.includes('5 phút') ||
    noteLower.includes('timeout')
  const isPayosCancelNote =
    noteLower.includes('hủy') ||
    noteLower.includes('cancel')

  if (isExpiredNote) {
    return {
      status,
      label: t('Hết Hạn 5p', 'Expired (5m)'),
      subLabel: note || t('Quá thời hạn thanh toán', 'Payment window expired'),
      badgeClass: 'bg-red-950/75 text-red-300 border border-red-600/60',
      dotClass: 'bg-red-400',
      isUserCancelled: false
    }
  }

  if (isPayosCancelNote) {
    return {
      status,
      label: t('Hủy Trên PayOS', 'Cancelled on PayOS'),
      subLabel: note || t('Người chơi hủy trên cổng PayOS', 'Cancelled on PayOS gateway'),
      badgeClass: 'bg-orange-950/80 text-orange-300 border border-orange-500/50',
      dotClass: 'bg-orange-400',
      isUserCancelled: true
    }
  }

  return {
    status,
    label: t('Thất Bại', 'Failed'),
    subLabel: note || t('Giao dịch không thành công', 'Payment failed or expired'),
    badgeClass: 'bg-red-950/75 text-red-300 border border-red-600/60',
    dotClass: 'bg-red-400',
    isUserCancelled: false
  }
}
