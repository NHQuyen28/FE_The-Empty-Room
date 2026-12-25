import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { FriendItem, FriendRequestItem } from '../types/friend'
import type { MyTicketItem } from '../types/ticket'
import { friendService } from '../services/friendService'
import { ticketService } from '../services/ticketService'
import { useAuthStore } from './auth'
import { isLocalhost } from '../utils/env'

export const useFriendsStore = defineStore('friends', () => {
  const authStore = useAuthStore()

  const friends = ref<FriendItem[]>([])
  const friendsFetchedAtMs = ref<number>(Date.now())
  const incomingRequests = ref<FriendRequestItem[]>([])
  const outgoingRequests = ref<FriendRequestItem[]>([])
  const incomingCount = ref(0)
  const myTickets = ref<MyTicketItem[]>([])

  const isLoadingFriends = ref(false)
  const isLoadingRequests = ref(false)
  const isLoadingTickets = ref(false)

  const isRealAuthenticated = () =>
    authStore.isAuthenticated && !(isLocalhost() && authStore.token === 'demo-localhost-token')

  const fetchRequestsSummary = async () => {
    if (!isRealAuthenticated()) {
      incomingRequests.value = []
      outgoingRequests.value = []
      incomingCount.value = 0
      return
    }

    isLoadingRequests.value = true
    try {
      const res = await friendService.getRequests()
      if (res.data) {
        incomingRequests.value = res.data.incoming || []
        outgoingRequests.value = res.data.outgoing || []
        incomingCount.value =
          typeof res.data.incomingCount === 'number'
            ? res.data.incomingCount
            : incomingRequests.value.length
      }
    } catch {
      // Giữ nguyên state hiện tại nếu tạm lỗi mạng hoặc BE chưa bật endpoint
    } finally {
      isLoadingRequests.value = false
    }
  }

  const fetchFriends = async (
    params: { search?: string; page?: number; limit?: number; silent?: boolean } = {}
  ) => {
    if (!isRealAuthenticated()) {
      friends.value = []
      return { items: [] as FriendItem[], page: 1, limit: 20, totalItems: 0, totalPages: 1 }
    }

    const silent = Boolean(params.silent)
    if (!silent) {
      isLoadingFriends.value = true
    }
    try {
      const res = await friendService.getFriends({
        search: params.search,
        page: params.page,
        limit: params.limit
      })
      const raw = res.data
      friendsFetchedAtMs.value = Date.now()
      if (Array.isArray(raw)) {
        friends.value = raw
        return {
          items: raw,
          page: 1,
          limit: raw.length || 20,
          totalItems: raw.length,
          totalPages: 1
        }
      }
      if (raw) {
        friends.value = raw.items || []
        return {
          items: friends.value,
          page: raw.page || 1,
          limit: raw.limit || 20,
          totalItems: raw.totalItems ?? friends.value.length,
          totalPages: Math.max(1, raw.totalPages || 1)
        }
      }
      friends.value = []
      return { items: [] as FriendItem[], page: 1, limit: 20, totalItems: 0, totalPages: 1 }
    } finally {
      if (!silent) {
        isLoadingFriends.value = false
      }
    }
  }

  const fetchMyTickets = async (): Promise<MyTicketItem[]> => {
    if (!isRealAuthenticated()) {
      myTickets.value = []
      return []
    }

    isLoadingTickets.value = true
    try {
      const list = await ticketService.getMyTickets()
      myTickets.value = list
      return list
    } catch {
      myTickets.value = []
      return []
    } finally {
      isLoadingTickets.value = false
    }
  }

  const clearState = () => {
    friends.value = []
    incomingRequests.value = []
    outgoingRequests.value = []
    incomingCount.value = 0
    myTickets.value = []
  }

  return {
    friends,
    friendsFetchedAtMs,
    incomingRequests,
    outgoingRequests,
    incomingCount,
    myTickets,
    isLoadingFriends,
    isLoadingRequests,
    isLoadingTickets,
    fetchRequestsSummary,
    fetchFriends,
    fetchMyTickets,
    clearState
  }
})

