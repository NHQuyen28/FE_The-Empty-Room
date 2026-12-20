import api from './api'
import type { ApiResponse } from '../types/api'
import type {
  ClaimTicketResponse,
  MyTicketItem,
  MyTicketKeyResponse,
  MyTicketsResponse,
  RedeemTicketRequest,
  RedeemTicketResponse,
  SendTicketToFriendRequest,
  SendTicketToFriendResponse,
  TicketTransfersResponse
} from '../types/ticket'

let myTicketsEndpointUnsupported = false

const sanitizeTicketItem = (raw: any): MyTicketItem => ({
  ticketId: String(raw?.ticketId || raw?.id || ''),
  status: raw?.status || 'CLAIMED',
  claimedAt: raw?.claimedAt || null,
  giftedByUserId: raw?.giftedByUserId || null,
  giftedByUsername: raw?.giftedByUsername || null,
  giftedAt: raw?.giftedAt || null,
  transferCount: typeof raw?.transferCount === 'number' ? raw.transferCount : 0
})

export const ticketService = {
  // Kiểm tra trạng thái vé chưa dùng của user hiện tại (không lộ mã code)
  getMyKey() {
    return api.get<any, ApiResponse<MyTicketKeyResponse>>('/api/tickets/my-key')
  },

  // Lấy danh sách Vé Đổi Nhân Vật (CLAIMED) thuộc sở hữu của user hiện tại — tuyệt đối không đọc/lưu code
  async getMyTickets(): Promise<MyTicketItem[]> {
    if (!myTicketsEndpointUnsupported) {
      try {
        const res = await api.get<any, ApiResponse<MyTicketsResponse | MyTicketItem[]>>(
          '/api/tickets/my-tickets'
        )
        const raw = res?.data
        if (Array.isArray(raw)) {
          return raw.map(sanitizeTicketItem)
        }
        if (raw && Array.isArray(raw.items)) {
          return raw.items.map(sanitizeTicketItem)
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
    const d = fallback?.data
    if (d && (d.hasTicket || d.hasKey)) {
      return [
        sanitizeTicketItem({
          ticketId: d.ticketId || '',
          claimedAt: d.claimedAt || null,
          giftedByUsername: d.giftedByUsername || null,
          giftedAt: d.giftedAt || null
        })
      ]
    }
    return []
  },

  // Đổi nhân vật trực tiếp bằng quyền sở hữu vé (chỉ gửi itemKey & ticketId tùy chọn, không gửi code)
  redeemTicket(payload: RedeemTicketRequest) {
    const body: RedeemTicketRequest = {
      itemKey: payload.itemKey.trim()
    }
    if (payload.ticketId && payload.ticketId.trim()) {
      body.ticketId = payload.ticketId.trim()
    }
    return api.post<any, ApiResponse<RedeemTicketResponse>>('/api/tickets/redeem', body)
  },

  // Tặng trực tiếp Vé Đổi Nhân Vật cho bạn bè đã kết bạn (bằng ticketId, không gửi code)
  sendTicketToFriend(payload: SendTicketToFriendRequest) {
    const body: SendTicketToFriendRequest = {
      friendUserId: payload.friendUserId
    }
    if (payload.ticketId && payload.ticketId.trim()) {
      body.ticketId = payload.ticketId.trim()
    }
    if (payload.message !== undefined) {
      body.message = payload.message
    }
    return api.post<any, ApiResponse<SendTicketToFriendResponse>>('/api/tickets/send-to-friend', body)
  },

  // Lịch sử tặng & nhận vé với bạn bè (không chứa ticketCode)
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

  // Nhận vé FIFO (dùng cho luồng trong game, giữ sẵn contract)
  claimTicket() {
    return api.post<any, ApiResponse<ClaimTicketResponse>>('/api/tickets/claim')
  }
}
