import api from './api'
import type { ApiResponse } from '../types/api'
import type {
  AuthResponse,
  AuthUser,
  PublicUserResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  UpdateProfileRequest,
  VerifyOtpRequest,
  VerifyOtpResponse
} from '../types/auth'

const PUBLIC_AUTH_REQUEST_CONFIG = {
  _skipAuthHeader: true,
  _skipUnauthorizedEvent: true
} as any

export const authService = {
  // Đăng ký
  register(payload: RegisterRequest) {
    return api.post<any, ApiResponse<null>>('/api/auth/register', payload, PUBLIC_AUTH_REQUEST_CONFIG)
  },

  // Xác thực OTP (đa năng: register hoặc reset_password)
  verifyOtp(payload: VerifyOtpRequest) {
    return api.post<any, ApiResponse<VerifyOtpResponse>>('/api/auth/verify-otp', payload, PUBLIC_AUTH_REQUEST_CONFIG)
  },

  // Đăng nhập
  login(payload: LoginRequest) {
    return api.post<any, ApiResponse<AuthResponse>>('/api/auth/login', payload, PUBLIC_AUTH_REQUEST_CONFIG)
  },

  // Đổi mã SSO 1 lần từ Unity game lấy phiên đăng nhập Web (TUYỆT ĐỐI không gửi Bearer token cũ)
  exchangeSsoCode(code: string) {
    return api.post<any, ApiResponse<AuthResponse>>(
      '/api/auth/sso-exchange',
      { code },
      PUBLIC_AUTH_REQUEST_CONFIG
    )
  },

  // Đăng xuất — BE đọc platform & jti trực tiếp từ JWT claim (không gửi body platform thừa)
  logout() {
    return api.post<any, ApiResponse<string | null>>('/api/auth/logout')
  },

  // Heartbeat duy trì trạng thái online — BE đọc platform & jti trực tiếp từ JWT claim
  heartbeat(options?: { silent?: boolean }) {
    return api.post<any, ApiResponse<string | null>>(
      '/api/auth/heartbeat',
      undefined,
      options?.silent ? ({ _skipUnauthorizedEvent: true } as any) : undefined
    )
  },

  // Quên mật khẩu
  forgotPassword(payload: ForgotPasswordRequest) {
    return api.post<any, ApiResponse<string | null>>('/api/auth/forgot-password', payload)
  },

  // Gửi lại OTP xác thực email đăng ký
  resendVerificationOtp(email: string) {
    return api.post<any, ApiResponse<string | null>>('/api/auth/resend-verification-otp', { email })
  },

  // Gửi lại OTP quên mật khẩu
  resendForgotPasswordOtp(email: string) {
    return api.post<any, ApiResponse<string | null>>('/api/auth/resend-forgot-password-otp', { email })
  },

  // Đặt lại mật khẩu
  resetPassword(payload: ResetPasswordRequest) {
    return api.post<any, ApiResponse<string | null>>('/api/auth/reset-password', payload)
  },

  // Lấy thông tin cá nhân hiện tại (canonical: /api/users/me)
  getProfile() {
    return api.get<any, ApiResponse<AuthUser>>('/api/users/me')
  },

  // Lấy hồ sơ user theo ID (chính chủ/Admin nhận full UserResponse; user khác nhận PublicUserResponse)
  getUserById(id: string) {
    return api.get<any, ApiResponse<AuthUser | PublicUserResponse>>(`/api/users/${encodeURIComponent(id)}`)
  },

  // Cập nhật thông tin cá nhân
  updateProfile(payload: UpdateProfileRequest) {
    return api.put<any, ApiResponse<AuthUser>>('/api/users/profile', payload)
  },

  // Đổi mật khẩu (BE tự thu hồi toàn bộ phiên Web & Game sau khi đổi)
  changePassword(payload: ChangePasswordRequest) {
    return api.put<any, ApiResponse<string | null>>('/api/users/change-password', payload)
  }
}
