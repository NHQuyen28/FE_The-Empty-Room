export interface ApiResponse<T = any> {
  success: boolean
  message: string
  data: T
  errors: string[] | null
  errorCode?: string | null
  traceId?: string | null
}

export interface PagedResponse<T> {
  items: T[]
  page: number
  limit: number
  totalItems: number
  totalPages: number
}

export interface HeaderPaginationMeta {
  totalCount: number
  page: number
  limit: number
  totalPages: number
}

export interface PagedListWithHeaders<T> {
  items: T[]
  pagination: HeaderPaginationMeta
}

export interface ApiError {
  status?: number
  success?: boolean
  message?: string
  errors?: string[] | null
  errorCode?: string | null
  code?: string | null
  traceId?: string | null
  data?: any
  platform?: string | null
  canTakeover?: boolean | null
  requiresOtp?: boolean | null
  maskedEmail?: string | null
  banInfo?: any
  requiresVerification?: boolean | null
  email?: string | null
  username?: string | null
}
