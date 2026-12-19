import api from './api'
import type { ApiResponse } from '../types/api'
import type {
  FriendItem,
  FriendListResponse,
  FriendRequestsResponse,
  FriendSearchItem,
  SendFriendRequestPayload,
  SendFriendRequestResponse
} from '../types/friend'

export const friendService = {
  // Tìm người chơi theo username (tối thiểu 2 ký tự, không trả PII)
  searchUsers(q: string, limit: number = 10) {
    return api.get<any, ApiResponse<FriendSearchItem[]>>('/api/friends/search', {
      params: { q: q.trim(), limit: Math.min(20, Math.max(1, limit)) }
    })
  },

  // Danh sách bạn bè đã kết bạn (phân trang + tìm nhanh)
  getFriends(params: { search?: string; page?: number; limit?: number } = {}) {
    const query: Record<string, any> = {
      page: params.page || 1,
      limit: Math.min(50, Math.max(1, params.limit || 20))
    }
    if (params.search?.trim()) query.search = params.search.trim()
    return api.get<any, ApiResponse<FriendListResponse | FriendItem[]>>('/api/friends', {
      params: query
    })
  },

  // Danh sách lời mời kết bạn đến & đã gửi
  getRequests() {
    return api.get<any, ApiResponse<FriendRequestsResponse>>('/api/friends/requests')
  },

  // Gửi lời mời kết bạn (hỗ trợ autoAccepted nếu người kia đã gửi trước)
  sendRequest(payload: SendFriendRequestPayload) {
    return api.post<any, ApiResponse<SendFriendRequestResponse>>('/api/friends/requests', payload)
  },

  // Chấp nhận lời mời kết bạn đến
  acceptRequest(friendshipId: string) {
    return api.post<any, ApiResponse<FriendItem>>(
      `/api/friends/requests/${encodeURIComponent(friendshipId)}/accept`
    )
  },

  // Từ chối lời mời kết bạn đến
  rejectRequest(friendshipId: string) {
    return api.post<any, ApiResponse<null>>(
      `/api/friends/requests/${encodeURIComponent(friendshipId)}/reject`
    )
  },

  // Hủy lời mời kết bạn đã gửi
  cancelRequest(friendshipId: string) {
    return api.delete<any, ApiResponse<null>>(
      `/api/friends/requests/${encodeURIComponent(friendshipId)}`
    )
  },

  // Hủy kết bạn
  unfriend(friendUserId: string) {
    return api.delete<any, ApiResponse<null>>(
      `/api/friends/${encodeURIComponent(friendUserId)}`
    )
  }
}

