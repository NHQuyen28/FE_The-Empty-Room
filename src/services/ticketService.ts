import api from './api'
import type { ApiResponse } from '../types/api'
import type {
  ClaimTicketResponse,
  MyTicketItem,
  MyTicketKeyResponse,
  RedeemTicketRequest,
  RedeemTicketResponse,
  SendTicketToFriendRequest,
  SendTicketToFriendResponse,
  TicketTransfersResponse
} from '../types/ticket'

let myTicketsEndpointUnsupported = false

export const ticketService = {
  // Kiểm tra mã quà tặng chưa sử dụng của user hiện tại (tương thích Unity Client)
  getMyKey() {
    return api.get<any, ApiResponse<MyTicketKeyResponse>>('/api/tickets/my-key')
  },

  // Danh sách vé CLAIMED chưa sử dụng của user hiện tại (fallback tự động sang /my-key nếu BE chưa triển khai)
  async getMyTickets(): Promise<MyTicketItem[]> {
    if (!myTicketsEndpointUnsupported) {
      try {
        const res = await api.get<any, ApiResponse<MyTicketItem[]>>('/api/tickets/my-tickets')
        if (Array.isArray(res?.data)) {
          return res.data
        }
      } catch (err: any) {
        const status = err?.status ?? err?.response?.status
        if (status === 404 || status === 405) {
          myTicketsEndpointUnsupported = true
        } else {
          throw err
        }
      }
    }

    const fallback = await this.getMyKey()
    if (fallback?.data?.hasKey && fallback.data.code) {
      return [
        {
          ticketId: '',
          code: fallback.data.code,
          claimedAt: fallback.data.claimedAt || null,
          giftedByUsername: fallback.data.giftedByUsername || null,
          giftedAt: fallback.data.giftedAt || null
        }
      ]
    }
    return []
  },

  // Nhập mã XXXX-XXXX đổi trang phục Store
  redeemTicket(payload: RedeemTicketRequest) {
    return api.post<any, ApiResponse<RedeemTicketResponse>>('/api/tickets/redeem', payload)
  },

  // Tặng vé đang giữ cho bạn bè đã kết bạn
  sendTicketToFriend(payload: SendTicketToFriendRequest) {
    return api.post<any, ApiResponse<SendTicketToFriendResponse>>('/api/tickets/send-to-friend', payload)
  },

  // Lịch sử tặng & nhận vé với bạn bè
  getTicketTransfers(params: { type?: 'all' | 'sent' | 'received'; page?: number; limit?: number } = {}) {
    const query: Record<string, any> = {
      type: params.type || 'all',
      page: params.page || 1,
      limit: Math.min(50, Math.max(1, params.limit || 20))
    }
    return api.get<any, ApiResponse<TicketTransfersResponse>>('/api/tickets/transfers', {
      params: query
    })
  },

  // Nhận mã quà tặng FIFO (chủ yếu cho luồng trong game, giữ sẵn contract)
  claimTicket() {
    return api.post<any, ApiResponse<ClaimTicketResponse>>('/api/tickets/claim')
  }
}

