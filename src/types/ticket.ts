export type RewardTicketStatus = 'AVAILABLE' | 'CLAIMED' | 'REDEEMED' | 'REVOKED'

// =============================================================================
// USER-FACING TICKET DTOs (TUYỆT ĐỐI KHÔNG CHỨA code / ticketCode)
// =============================================================================

export interface ClaimTicketResponse {
  ticketId?: string | null
  status: 'CLAIMED' | 'HAS_UNUSED_KEY' | 'OUT_OF_STOCK' | string
  claimedAt?: string | null
  totalOwnedTickets?: number
}

export interface MyTicketKeyResponse {
  hasKey: boolean
  hasTicket?: boolean
  status: 'HAS_UNUSED_KEY' | 'NO_KEY' | string
  availableCount?: number
  ticketId?: string | null
  claimedAt?: string | null
  giftedByUsername?: string | null
  giftedAt?: string | null
}

export interface MyTicketItem {
  ticketId: string
  status?: RewardTicketStatus | string
  claimedAt?: string | null
  giftedByUserId?: string | null
  giftedByUsername?: string | null
  giftedAt?: string | null
  transferCount?: number
}

export interface MyTicketsResponse {
  availableCount: number
  items: MyTicketItem[]
}

export interface RedeemTicketRequest {
  itemKey: string
  ticketId?: string | null
}

export interface RedeemTicketResponse {
  ticketId: string
  itemKey?: string
  redeemedItemKey?: string
  redeemedAt: string
  remainingTicketCount?: number
  ownedItemKeys?: string[]
}

export interface SendTicketToFriendRequest {
  friendUserId: string
  ticketId?: string | null
  message?: string | null
}

export interface SendTicketToFriendResponse {
  transferId?: string
  ticketId: string
  toUserId: string
  toUsername: string
  message?: string | null
  transferredAt: string
  remainingTicketCount?: number
}

export interface TicketTransferItem {
  id?: string
  transferId?: string
  ticketId: string
  fromUserId?: string
  fromUsername: string
  toUserId?: string
  toUsername: string
  direction?: 'sent' | 'received' | string
  message?: string | null
  transferredAt: string
}

export interface TicketTransfersResponse {
  items: TicketTransferItem[]
  page: number
  limit: number
  totalItems: number
  totalPages: number
}

// =============================================================================
// ADMIN-ONLY TICKET DTOs (Giữ nguyên code & batchId để Admin đối soát / thu hồi)
// =============================================================================

export interface GenerateTicketsRequest {
  quantity: number
  note?: string | null
}

export interface GenerateTicketsResponse {
  quantity: number
  batchId: string
  note?: string | null
  codes: string[]
}

export interface AdminTicketItem {
  id: string
  code: string
  status: RewardTicketStatus | string
  batchId?: string | null
  note?: string | null
  createdByAdminId: string
  createdAt: string
  claimedByUserId?: string | null
  claimedByUsername?: string | null
  claimedAt?: string | null
  redeemedByUserId?: string | null
  redeemedByUsername?: string | null
  redeemedAt?: string | null
  redeemedItemKey?: string | null
  lastGiftedByUserId?: string | null
  lastGiftedByUsername?: string | null
  lastGiftedAt?: string | null
  transferCount?: number
}

export interface AdminTicketSummary {
  available: number
  claimed: number
  redeemed: number
  revoked: number
  total: number
}

export interface AdminTicketsListResponse {
  items: AdminTicketItem[]
  page: number
  limit: number
  totalItems: number
  totalPages: number
  summary: AdminTicketSummary
}

export interface BulkRevokeTicketsRequest {
  ticketIds: string[]
  reason?: string | null
}

export interface BulkRevokeTicketsResponse {
  requestedCount: number
  revokedCount: number
  skippedCount: number
  skippedRedeemedCount?: number
  skippedAlreadyRevokedCount?: number
  notFoundCount?: number
}

export interface BatchRevokeTicketsRequest {
  batchId: string
  reason?: string | null
}

export interface BatchRevokeTicketsResponse {
  batchId: string
  totalInBatch: number
  revokedCount: number
  skippedRedeemedCount?: number
  skippedAlreadyRevokedCount?: number
}
