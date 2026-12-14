import api from './api'
import type { ApiResponse, PagedResponse } from '../types/api'
import type {
  StoreItem,
  CreatePayOSLinkRequest,
  PayOSCreateLinkResponse,
  PaymentOrderResponse,
  ActivePendingPaymentsResponse,
  VerifySkinForCheckoutRequest,
  VerifySkinForCheckoutResponse
} from '../types/store'
import { isOrderExpired, normalizePaymentStatus } from '../utils/paymentStatus'

// Ghi nhớ nếu BE chưa triển khai endpoint tối ưu GET /api/payments/pending-active để tránh gọi lặp 404
let pendingActiveEndpointUnsupported = false

export const storeService = {
  // Lấy danh sách skin mở bán công khai (PublicSkinResponse)
  getSkins() {
    return api.get<any, ApiResponse<StoreItem[]>>('/api/store/skins')
  },

  // Lấy chi tiết skin theo itemKey (trực tiếp từ DB, không qua cache)
  getSkinByKey(itemKey: string) {
    return api.get<any, ApiResponse<StoreItem>>(`/api/store/skins/${encodeURIComponent(itemKey)}`)
  },

  // Kiểm tra trạng thái/thay đổi của skin (kèm OCC version) ngay trước khi tạo thanh toán
  verifySkinForCheckout(itemKey: string, payload: VerifySkinForCheckoutRequest) {
    return api.post<any, ApiResponse<VerifySkinForCheckoutResponse>>(
      `/api/store/skins/${encodeURIComponent(itemKey)}/verify`,
      payload
    )
  },

  // Tạo link VietQR PayOS (canonical: /api/payments/checkout)
  createPayOSLink(payload: CreatePayOSLinkRequest) {
    return api.post<any, ApiResponse<PayOSCreateLinkResponse>>('/api/payments/checkout', payload)
  },

  // Polling trạng thái đơn hàng theo orderCode (canonical: /api/payments/{orderCode}/status)
  getOrderStatus(orderCode: number | string) {
    return api.get<any, ApiResponse<PaymentOrderResponse>>(`/api/payments/${orderCode}/status`)
  },

  // Người chơi chủ động hủy đơn hàng đang pending của chính mình (yêu cầu BE mở POST /api/payments/{orderCode}/cancel)
  cancelMyOrder(orderCode: number | string, reason?: string) {
    return api.post<any, ApiResponse<PaymentOrderResponse>>(`/api/payments/${orderCode}/cancel`, {
      reason: reason || 'Người chơi chủ động hủy giao dịch'
    })
  },

  // Lịch sử nạp tiền của người dùng hiện tại (phân trang)
  getMyPayments(page: number = 1, limit: number = 10) {
    return api.get<any, ApiResponse<PagedResponse<PaymentOrderResponse>>>('/api/payments/me', {
      params: { page, limit }
    })
  },

  // Lấy danh sách đơn hàng pending còn hạn của user hiện tại
  // Ưu tiên GET /api/payments/pending-active nếu BE đã mở; tự động fallback sang GET /api/payments/me
  async getActivePendingOrders(): Promise<{ items: PaymentOrderResponse[]; serverTime?: string }> {
    const filterActivePending = (list: PaymentOrderResponse[], nowMs: number) =>
      list
        .filter((order) => {
          if (normalizePaymentStatus(order.status) !== 'pending') return false
          return !isOrderExpired(order.expiryTime, nowMs)
        })
        .sort((a, b) => {
          const timeA = Date.parse(a.createdAt || '') || 0
          const timeB = Date.parse(b.createdAt || '') || 0
          if (timeB !== timeA) return timeB - timeA
          return (b.orderCode || 0) - (a.orderCode || 0)
        })

    if (!pendingActiveEndpointUnsupported) {
      try {
        const res = await api.get<
          any,
          ApiResponse<ActivePendingPaymentsResponse | PaymentOrderResponse[]>
        >('/api/payments/pending-active')
        const raw = res?.data
        if (Array.isArray(raw)) {
          return { items: filterActivePending(raw, Date.now()) }
        }
        if (raw && Array.isArray(raw.items)) {
          const serverMs = raw.serverTime ? Date.parse(raw.serverTime) : NaN
          const refNow = Number.isNaN(serverMs) ? Date.now() : serverMs
          return {
            items: filterActivePending(raw.items, refNow),
            serverTime: raw.serverTime
          }
        }
      } catch (err: any) {
        const status = err?.status ?? err?.response?.status
        if (status === 404 || status === 405) {
          pendingActiveEndpointUnsupported = true
        } else {
          throw err
        }
      }
    }

    const fallbackRes = await this.getMyPayments(1, 10)
    const rawItems = fallbackRes?.data?.items || []
    return {
      items: filterActivePending(rawItems, Date.now())
    }
  }
}
