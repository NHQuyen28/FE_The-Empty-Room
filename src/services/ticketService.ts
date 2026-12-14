import api from './api'
import type { ApiResponse } from '../types/api'
import type {
  ClaimTicketResponse,
  MyTicketKeyResponse,
  RedeemTicketRequest,
  RedeemTicketResponse
} from '../types/ticket'

export const ticketService = {
  // Kiểm tra mã quà tặng chưa sử dụng của user hiện tại
  getMyKey() {
    return api.get<any, ApiResponse<MyTicketKeyResponse>>('/api/tickets/my-key')
  },

  // Nhập mã XXXX-XXXX đổi trang phục Store
  redeemTicket(payload: RedeemTicketRequest) {
    return api.post<any, ApiResponse<RedeemTicketResponse>>('/api/tickets/redeem', payload)
  },

  // Nhận mã quà tặng FIFO (chủ yếu cho luồng trong game, giữ sẵn contract)
  claimTicket() {
    return api.post<any, ApiResponse<ClaimTicketResponse>>('/api/tickets/claim')
  }
}

