export type ItemRarity = 'standard' | 'rare' | 'epic' | 'legendary' | 'anomalous'
export type ItemCategory = 'outfit'

export interface StoreItem {
  id: string
  itemKey: string
  name: string
  category: string
  rarity: ItemRarity
  price: number
  description: string
  features: string[]
  owned?: boolean
  imagePlaceholderText?: string
  imageUrl?: string
  imageUrls?: string[]
  status?: 'active' | 'hidden'
  sortOrder?: number
  version?: number
  salesCount?: number
  revenue?: number
  createdAt?: string
  updatedAt?: string | null
}

export interface BundlePack {
  id: string
  itemKey: string
  title: string
  subtitle?: string
  tag: string
  tagType?: 'trending' | 'prime' | 'weapons' | 'accessories' | 'sale'
  discountPercent?: number
  originalPriceVnd?: number
  priceVnd: number
  imagePlaceholder: string
  imageUrl?: string
  owned?: boolean
  lore: string
  perks: string[]
}

export interface CheckoutPayload {
  id?: string
  itemKey: string
  name: string
  rawName?: string
  price: number
  description?: string
  rawDescription?: string
  imagePlaceholderText?: string
  imageUrl?: string
  version?: number | null
  updatedAt?: string | null
}

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'cancel'

export interface VerifySkinForCheckoutRequest {
  expectedPrice?: number
  expectedVersion?: number | null
  expectedUpdatedAt?: string | null
}

export interface VerifySkinForCheckoutResponse {
  canPurchase: boolean
  message: string
}

export interface CreatePayOSLinkRequest {
  itemKey: string
  amount: number
  expectedVersion?: number | null
  expectedUpdatedAt?: string | null
}

export interface PendingPaymentConflictData {
  orderCode: number
  checkoutUrl: string
  expiryTime?: string | null
}

export interface PayOSCreateLinkResponse {
  id?: string
  orderCode: number
  checkoutUrl: string
  qrCode?: string | null
  amount: number
  description?: string
  bin?: string | null
  accountNumber?: string | null
  accountName?: string | null
  status?: PaymentStatus
  createdAt?: string
  expiryTime?: string | null
  paidAt?: string | null
  note?: string | null
}

export interface PaymentResponse {
  id?: string
  orderCode: number
  userId?: string
  username?: string
  userEmail?: string
  itemKey?: string
  itemName?: string
  amount: number
  paymentGateway?: string
  description?: string
  checkoutUrl: string
  qrCode?: string | null
  bin?: string | null
  accountNumber?: string | null
  accountName?: string | null
  transactionRef?: string | null
  status: PaymentStatus
  createdAt: string
  expiryTime?: string | null
  paidAt?: string | null
  note?: string | null
}

export type PaymentOrderResponse = PaymentResponse

export interface ActivePendingPaymentsResponse {
  serverTime?: string
  items: PaymentOrderResponse[]
}
