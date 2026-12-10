export interface ApiResponse<T = any> {
  success: boolean
  message: string
  data: T
  errors: string[] | null
}

export interface PagedResponse<T> {
  items: T[]
  page: number
  limit: number
  totalItems: number
  totalPages: number
}
