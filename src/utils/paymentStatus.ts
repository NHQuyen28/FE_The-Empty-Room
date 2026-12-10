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
