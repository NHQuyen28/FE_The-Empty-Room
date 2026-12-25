export type FriendRelationStatus = 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'FRIEND'

export interface FriendItem {
  friendshipId: string
  userId: string
  username: string
  displayName?: string | null
  friendsSince: string
  isOnline?: boolean
  lastSeenAt?: string | null
  lastSeenSecondsAgo?: number | null
}

export interface FriendListResponse {
  items: FriendItem[]
  page: number
  limit: number
  totalItems: number
  totalPages: number
}

export interface FriendRequestItem {
  friendshipId: string
  userId: string
  username: string
  displayName?: string | null
  createdAt: string
}

export interface FriendRequestsResponse {
  incoming: FriendRequestItem[]
  outgoing: FriendRequestItem[]
  incomingCount: number
}

export interface FriendSearchItem {
  userId: string
  username: string
  displayName?: string | null
  relationStatus: FriendRelationStatus
  friendshipId?: string | null
}

export interface SendFriendRequestPayload {
  targetUserId?: string
  targetUsername?: string
}

export interface SendFriendRequestResponse {
  friendshipId: string
  status: 'PENDING' | 'ACCEPTED' | string
  autoAccepted: boolean
  friendUserId?: string
  friendUsername?: string
}

