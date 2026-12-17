export type RewardTicketStatus = 'AVAILABLE' | 'CLAIMED' | 'REDEEMED' | 'REVOKED'

export interface ClaimTicketResponse {
  status: 'CLAIMED' | 'HAS_UNUSED_KEY' | 'OUT_OF_STOCK' | string
  code?: string | null
}

export interface MyTicketKeyResponse {
  hasKey: boolean
  status: 'HAS_UNUSED_KEY' | 'NO_KEY' | string
  code?: string | null
  claimedAt?: string | null
}

export interface RedeemTicketRequest {
  code: string
  itemKey: string
}

export interface RedeemTicketResponse {
  code: string
  itemKey: string
  redeemedAt: string
  ownedItemKeys: string[]
}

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

