import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios'
import type { ApiResponse, HeaderPaginationMeta, PagedListWithHeaders } from '../types/api'
import type { UserBanInfo } from '../types/auth'
import { getApiBaseUrl } from '../utils/env'
import { clearStoredAuth, getStoredAuthToken, isSsoExchangeInProgress } from '../utils/authStorage'

export const lastBanInfo = {
  value: null as UserBanInfo | null
}

// Trong npm run dev (không có VITE_API_BASE_URL), đi qua Vite Proxy để tránh CORS trên mọi cổng local
const resolveAxiosBaseUrl = (): string => {
  const custom = (import.meta.env.VITE_API_BASE_URL || '').trim()
  if (custom) return getApiBaseUrl()
  if (import.meta.env.DEV) return ''
  return getApiBaseUrl()
}

const api = axios.create({
  baseURL: resolveAxiosBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
})

const parseHeaderInt = (val: unknown, fallback: number): number => {
  const n = Number(val)
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback
}

const extractPaginationFromHeaders = (
  headers: Record<string, any> | undefined,
  fallbackCount: number,
  params?: Record<string, any>
): HeaderPaginationMeta => {
  const totalCount = parseHeaderInt(headers?.['x-total-count'], fallbackCount)
  const page = Math.max(1, parseHeaderInt(headers?.['x-page'], Number(params?.page) || 1))
  const limit = Math.max(1, parseHeaderInt(headers?.['x-limit'], Number(params?.limit) || Math.max(fallbackCount, 1)))
  const computedPages = Math.max(1, Math.ceil(totalCount / limit))
  const totalPages = Math.max(1, parseHeaderInt(headers?.['x-total-pages'], computedPages))
  return { totalCount, page, limit, totalPages }
}

interface ExtendedAxiosConfig extends AxiosRequestConfig {
  _withPaginationHeaders?: boolean
  _skipAuthHeader?: boolean
  _skipUnauthorizedEvent?: boolean
  _sentAuthToken?: string | null
}

// Tự động gắn Bearer Token (trừ các public auth endpoints như sso-exchange / login)
api.interceptors.request.use((config) => {
  const cfg = config as ExtendedAxiosConfig
  if (cfg._skipAuthHeader) {
    cfg._sentAuthToken = null
    if (config.headers && 'Authorization' in config.headers) {
      delete (config.headers as Record<string, any>).Authorization
    }
    return config
  }

  const token = getStoredAuthToken()
  cfg._sentAuthToken = token || null
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Xử lý response & Intercept lỗi 401, 403 (BANNED / Forbidden), 429, 5xx (TraceId)
api.interceptors.response.use(
  (response: AxiosResponse<ApiResponse<any>>) => {
    const cfg = response.config as AxiosRequestConfig & { _withPaginationHeaders?: boolean }
    if (cfg?._withPaginationHeaders) {
      const body = response.data
      const items = Array.isArray(body?.data) ? body.data : []
      return {
        ...body,
        _pagination: extractPaginationFromHeaders(response.headers as any, items.length, cfg.params)
      } as any
    }
    return response.data as any
  },
  async (error) => {
    if (error.response) {
      const { status, data } = error.response
      const errorCode = (data && typeof data === 'object' ? (data.errorCode || data.code || data.data?.errorCode) : null) || null
      const traceId = (data && typeof data === 'object' ? (data.traceId || data.data?.traceId) : null) || null

      // XỬ LÝ ĐẶC BIỆT KHI BỊ BAN: HTTP 403 Forbidden (AUTH_BANNED hoặc có banInfo)
      const resolvedBanInfo = data?.banInfo || data?.data?.banInfo
      if (status === 403 && (resolvedBanInfo || errorCode === 'AUTH_BANNED')) {
        if (resolvedBanInfo) {
          lastBanInfo.value = resolvedBanInfo
        }
        window.dispatchEvent(new CustomEvent('ter:account-banned', { detail: resolvedBanInfo || { reason: data?.message } }))
      } else if (status === 403 && errorCode !== 'AUTH_UNVERIFIED' && errorCode !== 'ADMIN_CANNOT_BAN_ADMIN') {
        window.dispatchEvent(new CustomEvent('ter:forbidden', { detail: { errorCode, message: data?.message } }))
      }

      // Hết hạn, sai token hoặc bị thu hồi phiên (SESSION_REVOKED): HTTP 401
      if (status === 401) {
        const reqCfg = error.config as ExtendedAxiosConfig | undefined
        const skipHandling = Boolean(reqCfg?._skipUnauthorizedEvent || reqCfg?._skipAuthHeader)

        if (!skipHandling) {
          const sentToken = reqCfg?._sentAuthToken || null
          let currentStoredToken = getStoredAuthToken()

          // Nếu 1 tab khác đang thực hiện SSO exchange (xoay WebSessionId), chờ ngắn để nhận token mới trước khi kết luận 401
          if (currentStoredToken && sentToken && currentStoredToken === sentToken && isSsoExchangeInProgress()) {
            await new Promise((resolve) => setTimeout(resolve, 450))
            currentStoredToken = getStoredAuthToken()
          }

          // CHỐT CHẶN RACE CONDITION:
          // Nếu localStorage hiện đang giữ token mới hơn khác với token đã gửi ở request bị 401 này,
          // tuyệt đối KHÔNG xóa token mới và KHÔNG đá người dùng sang /login?reason=session_revoked.
          const isStaleToken401 = Boolean(currentStoredToken && sentToken && currentStoredToken !== sentToken)
          if (!isStaleToken401 && currentStoredToken) {
            clearStoredAuth()
            window.dispatchEvent(
              new CustomEvent('ter:unauthorized', {
                detail: {
                  errorCode: errorCode || 'SESSION_REVOKED',
                  message: (data && typeof data === 'object' ? data.message : '') || ''
                }
              })
            )
          }
        }
      }

      if (data && typeof data === 'object') {
        return Promise.reject({
          ...data,
          status,
          errorCode,
          traceId
        })
      }

      const fallbackMsg =
        status === 429
          ? 'Too many requests. Please try again shortly.'
          : typeof data === 'string' && data.trim()
            ? data
            : error.message

      return Promise.reject({
        message: fallbackMsg,
        status,
        errorCode,
        traceId
      })
    }
    return Promise.reject(error)
  }
)

export const getPagedListWithHeaders = async <T>(
  url: string,
  params?: Record<string, any>
): Promise<ApiResponse<PagedListWithHeaders<T>>> => {
  const res = (await api.get(url, {
    params,
    _withPaginationHeaders: true
  } as AxiosRequestConfig & { _withPaginationHeaders: boolean })) as unknown as ApiResponse<T[]> & {
    _pagination?: HeaderPaginationMeta
  }

  const items = Array.isArray(res?.data) ? res.data : []
  const pagination: HeaderPaginationMeta = res?._pagination || {
    totalCount: items.length,
    page: Number(params?.page) || 1,
    limit: Number(params?.limit) || Math.max(items.length, 1),
    totalPages: 1
  }

  return {
    success: res?.success ?? true,
    message: res?.message || '',
    errors: res?.errors ?? null,
    errorCode: res?.errorCode ?? null,
    traceId: res?.traceId ?? null,
    data: {
      items,
      pagination
    }
  }
}

export default api
