import api from './api'
import type { ApiResponse } from '../types/api'
import type {
  StoreItem,
  CreatePayOSLinkRequest,
  PayOSCreateLinkResponse,
  PaymentOrderResponse,
  VerifySkinForCheckoutRequest,
  VerifySkinForCheckoutResponse
} from '../types/store'

export const storeService = {
  // Lấy danh sách skin mở bán
  getSkins(rarity?: string) {
    const params = rarity && rarity !== 'all' ? { rarity } : {}
    return api.get<any, ApiResponse<StoreItem[]>>('/api/store/skins', { params })
  },

  // Lấy chi tiết skin theo itemKey (trực tiếp từ DB, không qua cache)
  getSkinByKey(itemKey: string) {
    return api.get<any, ApiResponse<StoreItem>>(`/api/store/skins/${encodeURIComponent(itemKey)}`)
  },

  // Kiểm tra trạng thái/thay đổi của skin ngay trước khi tạo thanh toán
  verifySkinForCheckout(itemKey: string, payload: VerifySkinForCheckoutRequest) {
    return api.post<any, ApiResponse<VerifySkinForCheckoutResponse>>(
      `/api/store/skins/${encodeURIComponent(itemKey)}/verify`,
      payload
    )
  },

  // Tạo link VietQR PayOS
  createPayOSLink(payload: CreatePayOSLinkRequest) {
    return api.post<any, ApiResponse<PayOSCreateLinkResponse>>('/api/payment/payos/create-link', payload)
  },

  // Polling trạng thái đơn hàng theo orderCode
  getOrderStatus(orderCode: number | string) {
    return api.get<any, ApiResponse<PaymentOrderResponse>>(`/api/payment/order/${orderCode}`)
  }
}
