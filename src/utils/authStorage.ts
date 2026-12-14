import type { AuthUser } from '../types/auth'

export const AUTH_TOKEN_KEY = 'ter_auth_token'
export const AUTH_USER_KEY = 'ter_auth_user'
export const AUTH_LAST_HEARTBEAT_KEY = 'ter_auth_last_heartbeat_at'
export const AUTH_DEVICE_ID_KEY = 'ter_web_device_id'

const safeGet = (storage: Storage, key: string): string | null => {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

const safeSet = (storage: Storage, key: string, value: string): void => {
  try {
    storage.setItem(key, value)
  } catch {
    // Ignore quota or storage restriction errors
  }
}

const safeRemove = (storage: Storage, key: string): void => {
  try {
    storage.removeItem(key)
  } catch {
    // Ignore storage restriction errors
  }
}

/**
 * Đọc JWT token từ localStorage (có fallback migrate nhẹ từ sessionStorage cũ nếu đang mở tab cũ).
 */
export function getStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  const localToken = safeGet(localStorage, AUTH_TOKEN_KEY)
  if (localToken) return localToken

  const legacySessionToken = safeGet(sessionStorage, AUTH_TOKEN_KEY)
  if (legacySessionToken) {
    safeSet(localStorage, AUTH_TOKEN_KEY, legacySessionToken)
    safeRemove(sessionStorage, AUTH_TOKEN_KEY)
    return legacySessionToken
  }
  return null
}

/**
 * Đọc thông tin User từ localStorage (có fallback migrate nhẹ từ sessionStorage cũ).
 */
export function getStoredAuthUser(): AuthUser | null {
  if (typeof window === 'undefined') return null
  let raw = safeGet(localStorage, AUTH_USER_KEY)

  if (!raw) {
    const legacyRaw = safeGet(sessionStorage, AUTH_USER_KEY)
    if (legacyRaw) {
      safeSet(localStorage, AUTH_USER_KEY, legacyRaw)
      safeRemove(sessionStorage, AUTH_USER_KEY)
      raw = legacyRaw
    }
  }

  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    clearStoredAuth()
    return null
  }
}

export function setStoredAuth(user: AuthUser, token: string): void {
  if (typeof window === 'undefined') return
  safeSet(localStorage, AUTH_USER_KEY, JSON.stringify(user))
  safeSet(localStorage, AUTH_TOKEN_KEY, token)
  safeSet(localStorage, AUTH_LAST_HEARTBEAT_KEY, String(Date.now()))
  // Dọn key sessionStorage cũ để tránh lệch trạng thái giữa 2 kho lưu trữ
  safeRemove(sessionStorage, AUTH_USER_KEY)
  safeRemove(sessionStorage, AUTH_TOKEN_KEY)
}

export function setStoredAuthUser(user: AuthUser): void {
  if (typeof window === 'undefined') return
  if (!safeGet(localStorage, AUTH_TOKEN_KEY)) return
  safeSet(localStorage, AUTH_USER_KEY, JSON.stringify(user))
}

export function clearStoredAuth(): void {
  if (typeof window === 'undefined') return
  safeRemove(localStorage, AUTH_USER_KEY)
  safeRemove(localStorage, AUTH_TOKEN_KEY)
  safeRemove(localStorage, AUTH_LAST_HEARTBEAT_KEY)
  safeRemove(sessionStorage, AUTH_USER_KEY)
  safeRemove(sessionStorage, AUTH_TOKEN_KEY)
}

export function touchAuthHeartbeat(timestampMs: number = Date.now()): void {
  if (typeof window === 'undefined') return
  safeSet(localStorage, AUTH_LAST_HEARTBEAT_KEY, String(timestampMs))
}

export function getLastAuthHeartbeatAt(): number {
  if (typeof window === 'undefined') return 0
  const raw = safeGet(localStorage, AUTH_LAST_HEARTBEAT_KEY)
  const parsed = raw ? Number(raw) : 0
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

/**
 * Tạo/lấy mã định danh thiết bị ổn định cho trình duyệt này (gửi kèm login request nếu BE hỗ trợ).
 */
export function getOrCreateWebDeviceId(): string {
  if (typeof window === 'undefined') return 'web-unknown'
  const existing = safeGet(localStorage, AUTH_DEVICE_ID_KEY)
  if (existing && existing.trim().length >= 8) {
    return existing.trim()
  }
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  const created = `web-${randomPart}`.slice(0, 128)
  safeSet(localStorage, AUTH_DEVICE_ID_KEY, created)
  return created
}

