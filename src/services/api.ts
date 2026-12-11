import axios, { type AxiosResponse } from 'axios'
import type { ApiResponse } from '../types/api'
import type { UserBanInfo } from '../types/auth'
import { getApiBaseUrl } from '../utils/env'

export const lastBanInfo = {
  value: null as UserBanInfo | null
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
})

// Tự động gắn Bearer Token
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('ter_auth_token')
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Xử lý response & Intercept lỗi 401, 403 (BANNED)
api.interceptors.response.use(
  (response: AxiosResponse<ApiResponse<any>>) => {
    return response.data as any
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response

      // XỬ LÝ ĐẶC BIỆT KHI BỊ BAN: HTTP 403 Forbidden (BE trả banInfo ở root hoặc trong data)
      const resolvedBanInfo = data?.banInfo || data?.data?.banInfo
      if (status === 403 && resolvedBanInfo) {
        lastBanInfo.value = resolvedBanInfo
        console.error('Tài khoản đã bị đình chỉ:', resolvedBanInfo)
        window.dispatchEvent(new CustomEvent('ter:account-banned', { detail: resolvedBanInfo }))
      }

      // Hết hạn hoặc sai token: HTTP 401
      if (status === 401) {
        localStorage.removeItem('ter_auth_token')
        localStorage.removeItem('ter_auth_user')
        sessionStorage.removeItem('ter_auth_token')
        sessionStorage.removeItem('ter_auth_user')
        window.dispatchEvent(new CustomEvent('ter:unauthorized'))
      }

      if (data && typeof data === 'object') {
        return Promise.reject({ ...data, status })
      }
      return Promise.reject({
        message: typeof data === 'string' && data.trim() ? data : error.message,
        status
      })
    }
    return Promise.reject(error)
  }
)

export default api
