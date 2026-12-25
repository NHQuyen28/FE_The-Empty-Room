import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  AuthResponse,
  AuthUser,
  LoginRequest,
  RegisterRequest,
  VerifyOtpRequest,
  VerifyOtpResponse,
  UpdateProfileRequest,
  ChangePasswordRequest,
  UserBanInfo
} from '../types/auth'
import { authService } from '../services/authService'
import { isLocalhost } from '../utils/env'
import {
  AUTH_SYNC_CHANNEL_NAME,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  broadcastAuthSync,
  clearSsoExchangeMark,
  clearStoredAuth,
  getLastAuthHeartbeatAt,
  getOrCreateWebDeviceId,
  getStoredAuthToken,
  getStoredAuthUser,
  hasPendingSsoCodeInLocation,
  isSsoExchangeInProgress,
  markSsoExchangeStart,
  setStoredAuth,
  setStoredAuthUser,
  touchAuthHeartbeat,
  type AuthSyncMessage
} from '../utils/authStorage'

export const useAuthStore = defineStore('auth', () => {
  const storedToken = getStoredAuthToken()
  const storedUser = getStoredAuthUser()

  const token = ref<string | null>(storedToken && storedUser ? storedToken : null)
  const user = ref<AuthUser | null>(storedToken && storedUser ? storedUser : null)
  const banInfo = ref<UserBanInfo | null>(null)
  const isInitializing = ref(false)
  const isSsoExchanging = ref(false)

  const isAuthenticated = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(
    () =>
      user.value?.role?.toLowerCase() === 'admin' &&
      (user.value?.status?.toUpperCase() || 'ACTIVE') === 'ACTIVE'
  )

  const HEARTBEAT_INTERVAL_MS = 30_000
  const HEARTBEAT_DEDUP_MS = 20_000
  const STALE_SESSION_VERIFY_MS = 60_000

  let heartbeatTimer: ReturnType<typeof setInterval> | null = null
  let bootVerifyDone = false
  let bootVerifyPromise: Promise<boolean> | null = null
  let listenersAttached = false
  let syncChannel: BroadcastChannel | null = null

  // Chống gọi đổi cùng một mã SSO 1 lần 2 lần (Strict/double-mount/redirect)
  const inflightSsoExchanges = new Map<string, Promise<AuthResponse | null>>()
  const consumedSsoCodes = new Set<string>()

  const isDemoSession = () => isLocalhost() && token.value === 'demo-localhost-token'

  const clearLocalSessionState = (options?: { broadcast?: boolean }) => {
    stopHeartbeat()
    user.value = null
    token.value = null
    banInfo.value = null
    clearStoredAuth()
    if (options?.broadcast) {
      broadcastAuthSync({ type: 'auth-cleared' })
    }
  }

  const sendWebHeartbeat = async (options?: { force?: boolean; silent?: boolean }): Promise<boolean> => {
    if (!token.value || isDemoSession()) {
      return false
    }
    if (isSsoExchanging.value || isSsoExchangeInProgress() || hasPendingSsoCodeInLocation()) {
      return true
    }

    if (!options?.force) {
      const elapsed = Date.now() - getLastAuthHeartbeatAt()
      if (elapsed >= 0 && elapsed < HEARTBEAT_DEDUP_MS) {
        return true
      }
    }

    try {
      await authService.heartbeat({ silent: options?.silent })
      touchAuthHeartbeat()
      return true
    } catch (err: any) {
      if (err?.status === 401 && options?.silent) {
        // Chỉ xóa nếu token trong storage không phải token mới vừa được tab khác đổi qua SSO
        const latestToken = getStoredAuthToken()
        if (!latestToken || latestToken === token.value) {
          clearLocalSessionState()
          return false
        }
        token.value = latestToken
        user.value = getStoredAuthUser()
        return Boolean(token.value && user.value)
      }
      // Non-silent 401 is handled globally by the axios interceptor via ter:unauthorized.
      // Temporary network / 5xx errors keep local session intact.
      return Boolean(token.value && user.value)
    }
  }

  const stopHeartbeat = () => {
    if (heartbeatTimer !== null) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
  }

  const startHeartbeat = () => {
    stopHeartbeat()
    if (
      typeof window === 'undefined' ||
      !token.value ||
      isDemoSession() ||
      isSsoExchanging.value ||
      hasPendingSsoCodeInLocation()
    ) {
      return
    }
    heartbeatTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return
      }
      void sendWebHeartbeat()
    }, HEARTBEAT_INTERVAL_MS)
  }

  /**
   * Kiểm tra phiên đã lưu trong localStorage khi mở lại trình duyệt:
   * - Nếu mới đóng/mở lại (< 60s): giữ phiên ngay, chạy heartbeat nền để gia hạn TTL 90s trên BE -> không bị lỗi "Phiên đăng nhập trùng".
   * - Nếu đã đóng trình duyệt lâu (> 60s): xác minh thầm lặng với BE; nếu đã hết hạn 90s thì dọn sạch phiên cục bộ trước khi vào /login.
   */
  const verifySessionOnBoot = async (): Promise<boolean> => {
    if (isSsoExchanging.value || hasPendingSsoCodeInLocation()) {
      return isAuthenticated.value
    }
    if (bootVerifyDone) {
      return isAuthenticated.value
    }
    if (bootVerifyPromise) {
      return bootVerifyPromise
    }

    bootVerifyPromise = (async () => {
      try {
        if (!token.value || !user.value) {
          return false
        }
        if (isDemoSession()) {
          return true
        }

        const lastBeat = getLastAuthHeartbeatAt()
        const ageMs = lastBeat > 0 ? Date.now() - lastBeat : Number.POSITIVE_INFINITY

        if (ageMs > STALE_SESSION_VERIFY_MS) {
          isInitializing.value = true
          try {
            const alive = await sendWebHeartbeat({ force: true, silent: true })
            if (alive) {
              startHeartbeat()
            }
            return alive
          } finally {
            isInitializing.value = false
          }
        }

        // Mở lại trình duyệt nhanh (< 60s) hoặc F5: gia hạn ngay ở nền để BE giữ sống phiên
        startHeartbeat()
        if (ageMs >= 10_000) {
          void sendWebHeartbeat({ force: true, silent: true })
        }
        return true
      } finally {
        bootVerifyDone = true
        bootVerifyPromise = null
      }
    })()

    return bootVerifyPromise
  }

  const applyCrossTabSync = (nextToken: string | null, nextUser: AuthUser | null) => {
    const hadAuth = Boolean(token.value && user.value)
    if (!nextToken || !nextUser) {
      stopHeartbeat()
      token.value = null
      user.value = null
      banInfo.value = null
      if (hadAuth) {
        window.dispatchEvent(new CustomEvent('ter:session-synced-logout'))
      }
      return
    }

    const tokenChanged = token.value !== nextToken
    const userChanged = user.value?.id !== nextUser.id
    token.value = nextToken
    user.value = nextUser
    banInfo.value = null
    bootVerifyDone = true
    startHeartbeat()
    if (tokenChanged || userChanged) {
      window.dispatchEvent(new CustomEvent('ter:session-synced-login', { detail: { userChanged } }))
    }
  }

  const attachBrowserListeners = () => {
    if (typeof window === 'undefined' || listenersAttached) return
    listenersAttached = true

    // Khi quay lại tab từ nền (tránh Chrome throttle setInterval làm hết TTL 90s)
    document.addEventListener('visibilitychange', () => {
      if (
        document.visibilityState === 'visible' &&
        token.value &&
        !isDemoSession() &&
        !isSsoExchanging.value &&
        !isSsoExchangeInProgress()
      ) {
        // Đồng bộ lại token mới nhất từ localStorage phòng trường hợp tab khác vừa đổi SSO
        const latestToken = getStoredAuthToken()
        const latestUser = getStoredAuthUser()
        if (latestToken && latestUser && latestToken !== token.value) {
          token.value = latestToken
          user.value = latestUser
        }
        const elapsed = Date.now() - getLastAuthHeartbeatAt()
        if (elapsed >= 25_000) {
          void sendWebHeartbeat({ force: true })
        }
      }
    })

    // Đồng bộ đăng nhập / xoay token SSO / đăng xuất giữa các tab qua storage event
    window.addEventListener('storage', (event: StorageEvent) => {
      if (event.key !== AUTH_TOKEN_KEY && event.key !== AUTH_USER_KEY && event.key !== null) {
        return
      }
      applyCrossTabSync(getStoredAuthToken(), getStoredAuthUser())
    })

    // Đồng bộ tức thì qua BroadcastChannel (nhanh hơn storage event trên một số trình duyệt)
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        syncChannel = new BroadcastChannel(AUTH_SYNC_CHANNEL_NAME)
        syncChannel.onmessage = (event: MessageEvent<AuthSyncMessage>) => {
          const msg = event.data
          if (!msg || typeof msg !== 'object') return
          if (msg.type === 'auth-cleared') {
            applyCrossTabSync(null, null)
          } else if (msg.type === 'auth-updated' && msg.token && msg.user) {
            applyCrossTabSync(msg.token, msg.user)
          }
        }
      } catch {
        syncChannel = null
      }
    }
  }

  attachBrowserListeners()
  if (token.value && user.value && !hasPendingSsoCodeInLocation()) {
    startHeartbeat()
  }

  const setAuth = (authUser: AuthUser, authToken: string) => {
    user.value = authUser
    token.value = authToken
    banInfo.value = null
    bootVerifyDone = true

    setStoredAuth(authUser, authToken)
    broadcastAuthSync({ type: 'auth-updated', token: authToken, user: authUser })
    startHeartbeat()
  }

  // Đăng ký tài khoản
  const register = async (payload: RegisterRequest) => {
    const res = await authService.register(payload)
    return res.data
  }

  // Xác thực OTP
  const verifyOtp = async (payload: VerifyOtpRequest): Promise<VerifyOtpResponse> => {
    const res = await authService.verifyOtp({
      ...payload,
      platform: payload.platform ?? 'web'
    })
    const data = res.data
    // Nếu là luồng đăng ký, BE trả về kèm JWT token và User để auto login
    if (data.token && data.user) {
      setAuth(data.user, data.token)
    }
    return data
  }

  // Đăng nhập
  const login = async (payload: LoginRequest) => {
    try {
      const res = await authService.login({
        ...payload,
        platform: payload.platform ?? 'web',
        deviceId: payload.deviceId ?? getOrCreateWebDeviceId()
      })
      if (res.data?.token && res.data?.user) {
        setAuth(res.data.user, res.data.token)
      }
      return res.data
    } catch (err: any) {
      const resolvedBanInfo = err?.banInfo || err?.data?.banInfo
      if (resolvedBanInfo) {
        banInfo.value = resolvedBanInfo
      }
      throw err
    }
  }

  // Đăng nhập tự động qua mã SSO 1 lần từ Unity game (nguyên tử, chống gọi lặp, không gửi token cũ)
  const loginWithSsoCode = async (code: string): Promise<AuthResponse | null> => {
    const cleanCode = (code || '').trim()
    if (!cleanCode) return null

    // Nếu cùng 1 code đang được đổi dở hoặc đã đổi thành công trước đó -> tái sử dụng kết quả, không gọi lần 2
    if (consumedSsoCodes.has(cleanCode)) {
      return token.value && user.value ? { token: token.value, user: user.value } : null
    }
    const inflight = inflightSsoExchanges.get(cleanCode)
    if (inflight) {
      return inflight
    }

    const exchangePromise = (async (): Promise<AuthResponse | null> => {
      isSsoExchanging.value = true
      stopHeartbeat()
      markSsoExchangeStart()
      try {
        const res = await authService.exchangeSsoCode(cleanCode)
        if (res.data?.token && res.data?.user) {
          consumedSsoCodes.add(cleanCode)
          isSsoExchanging.value = false
          clearSsoExchangeMark()
          setAuth(res.data.user, res.data.token)
          return res.data
        }
        return null
      } catch (err: any) {
        const resolvedBanInfo = err?.banInfo || err?.data?.banInfo
        if (resolvedBanInfo) {
          banInfo.value = resolvedBanInfo
        }
        throw err
      } finally {
        isSsoExchanging.value = false
        clearSsoExchangeMark()
        inflightSsoExchanges.delete(cleanCode)
        if (token.value && user.value) {
          startHeartbeat()
        }
      }
    })()

    inflightSsoExchanges.set(cleanCode, exchangePromise)
    return exchangePromise
  }

  // Tải lại thông tin cá nhân từ máy chủ
  const fetchProfile = async () => {
    if (!token.value) return null
    if (isDemoSession()) {
      return user.value
    }
    const requestToken = token.value
    try {
      const res = await authService.getProfile()
      if (res.data) {
        user.value = {
          ...user.value,
          ...res.data
        }
        setStoredAuthUser(user.value)
      }
      return res.data
    } catch (err: any) {
      // Chỉ đăng xuất nếu token hiện tại vẫn là token bị 401 (không xóa token mới từ SSO)
      if (err?.status === 401 && (!getStoredAuthToken() || getStoredAuthToken() === requestToken)) {
        await logout({ skipApi: true })
      }
      throw err
    }
  }

  // Cập nhật thông tin hồ sơ
  const updateProfile = async (payload: UpdateProfileRequest) => {
    const res = await authService.updateProfile(payload)
    if (res.data) {
      user.value = {
        ...user.value,
        ...res.data
      }
      setStoredAuthUser(user.value)
    }
    return res.data
  }

  // Đổi mật khẩu
  const changePassword = async (payload: ChangePasswordRequest) => {
    return await authService.changePassword(payload)
  }

  // Thêm nhanh vật phẩm đã mua vào store nội bộ (khi thanh toán thành công)
  const addPurchasedItem = (itemKey: string) => {
    if (user.value) {
      if (!user.value.ownedItemKeys) {
        user.value.ownedItemKeys = []
      }
      if (!user.value.ownedItemKeys.includes(itemKey)) {
        user.value.ownedItemKeys.push(itemKey)
      }
      setStoredAuthUser(user.value)
    }
  }

  const logout = async (options?: { skipApi?: boolean }) => {
    stopHeartbeat()
    try {
      if (!options?.skipApi && token.value && !isDemoSession()) {
        await authService.logout()
      }
    } catch {
      // Vẫn xóa phiên cục bộ nếu token hết hạn hoặc mất kết nối
    } finally {
      clearLocalSessionState({ broadcast: !options?.skipApi })
    }
  }

  const deleteAccount = () => {
    return logout({ skipApi: true })
  }

  return {
    user,
    token,
    banInfo,
    isInitializing,
    isSsoExchanging,
    isAuthenticated,
    isAdmin,
    setAuth,
    verifySessionOnBoot,
    register,
    verifyOtp,
    login,
    loginWithSsoCode,
    fetchProfile,
    updateProfile,
    changePassword,
    addPurchasedItem,
    deleteAccount,
    logout
  }
})
