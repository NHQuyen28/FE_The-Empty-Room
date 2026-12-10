import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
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

export const useAuthStore = defineStore('auth', () => {
  // Dọn dữ liệu đăng nhập cũ còn sót ở localStorage và chỉ đọc phiên hiện tại từ sessionStorage
  localStorage.removeItem('ter_auth_token')
  localStorage.removeItem('ter_auth_user')
  const storedToken = sessionStorage.getItem('ter_auth_token')
  const storedUser = sessionStorage.getItem('ter_auth_user')

  let parsedUser: AuthUser | null = null
  if (storedUser) {
    try {
      parsedUser = JSON.parse(storedUser)
    } catch {
      parsedUser = null
      sessionStorage.removeItem('ter_auth_user')
      sessionStorage.removeItem('ter_auth_token')
    }
  }

  const token = ref<string | null>(storedToken && parsedUser ? storedToken : null)
  const user = ref<AuthUser | null>(storedToken && parsedUser ? parsedUser : null)
  const banInfo = ref<UserBanInfo | null>(null)
  const isInitializing = ref(false)

  const isAuthenticated = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => user.value?.role?.toLowerCase() === 'admin')

  const HEARTBEAT_INTERVAL_MS = 30_000
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null

  const sendWebHeartbeat = async () => {
    if (!token.value || (isLocalhost() && token.value === 'demo-localhost-token')) {
      return
    }
    try {
      await authService.heartbeat({ platform: 'web' })
    } catch {
      // 401 is handled globally by the axios interceptor via the ter:unauthorized event.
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
    if (typeof window === 'undefined' || !token.value || (isLocalhost() && token.value === 'demo-localhost-token')) {
      return
    }
    heartbeatTimer = setInterval(() => {
      void sendWebHeartbeat()
    }, HEARTBEAT_INTERVAL_MS)
  }

  if (token.value && user.value) {
    startHeartbeat()
  }

  const setAuth = (authUser: AuthUser, authToken: string) => {
    user.value = authUser
    token.value = authToken
    banInfo.value = null

    sessionStorage.setItem('ter_auth_user', JSON.stringify(authUser))
    sessionStorage.setItem('ter_auth_token', authToken)
    localStorage.removeItem('ter_auth_user')
    localStorage.removeItem('ter_auth_token')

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
        platform: payload.platform ?? 'web'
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

  // Đăng nhập tự động qua mã SSO 1 lần từ Unity game
  const loginWithSsoCode = async (code: string) => {
    try {
      const res = await authService.exchangeSsoCode(code)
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

  // Tải lại thông tin cá nhân từ máy chủ
  const fetchProfile = async () => {
    if (!token.value) return null
    if (isLocalhost() && token.value === 'demo-localhost-token') {
      return user.value
    }
    try {
      const res = await authService.getProfile()
      if (res.data) {
        user.value = {
          ...user.value,
          ...res.data
        }
        if (sessionStorage.getItem('ter_auth_token')) {
          sessionStorage.setItem('ter_auth_user', JSON.stringify(user.value))
        }
      }
      return res.data
    } catch (err: any) {
      if (err?.status === 401) {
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
      sessionStorage.setItem('ter_auth_user', JSON.stringify(user.value))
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
      sessionStorage.setItem('ter_auth_user', JSON.stringify(user.value))
    }
  }

  const logout = async (options?: { skipApi?: boolean }) => {
    stopHeartbeat()
    try {
      if (!options?.skipApi && token.value && !(isLocalhost() && token.value === 'demo-localhost-token')) {
        await authService.logout({ platform: 'web' })
      }
    } catch {
      // Vẫn xóa phiên cục bộ nếu token hết hạn hoặc mất kết nối
    } finally {
      user.value = null
      token.value = null
      banInfo.value = null
      localStorage.removeItem('ter_auth_user')
      localStorage.removeItem('ter_auth_token')
      sessionStorage.removeItem('ter_auth_user')
      sessionStorage.removeItem('ter_auth_token')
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
    isAuthenticated,
    isAdmin,
    setAuth,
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
