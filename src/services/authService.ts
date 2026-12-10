import api from './api'
import type { ApiResponse } from '../types/api'
import type {
  AuthResponse,
  AuthUser,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  LogoutRequest,
  RegisterRequest,
  ResetPasswordRequest,
  UpdateProfileRequest,
  VerifyOtpRequest,
  VerifyOtpResponse
} from '../types/auth'

export const authService = {
  // Đăng ký
  register(payload: RegisterRequest) {
    return api.post<any, ApiResponse<{ id: string; username: string; email: string; status: string }>>(
      '/api/auth/register',
      payload
    )
  },

  // Xác thực OTP (đa năng: register hoặc reset_password)
  verifyOtp(payload: VerifyOtpRequest) {
    return api.post<any, ApiResponse<VerifyOtpResponse>>('/api/auth/verify-otp', payload)
  },

  // Đăng nhập
  login(payload: LoginRequest) {
    return api.post<any, ApiResponse<AuthResponse>>('/api/auth/login', payload)
  },

  // Đổi mã SSO 1 lần từ Unity game lấy phiên đăng nhập Web
  exchangeSsoCode(code: string) {
    return api.post<any, ApiResponse<AuthResponse>>('/api/Auth/sso-exchange', { code })
  },

  // Đăng xuất theo platform (mặc định 'web')
  logout(payload: LogoutRequest = { platform: 'web' }) {
    return api.post<any, ApiResponse<null>>('/api/auth/logout', payload)
  },

  // Heartbeat duy trì trạng thái online trên web và kiểm tra phiên còn hiệu lực
  heartbeat(payload: LogoutRequest = { platform: 'web' }) {
    return api.post<any, ApiResponse<null>>('/api/auth/heartbeat', payload)
  },

  // Quên mật khẩu
  forgotPassword(payload: ForgotPasswordRequest) {
    return api.post<any, ApiResponse<null>>('/api/auth/forgot-password', payload)
  },

  // Gửi lại OTP xác thực email đăng ký
  resendVerificationOtp(email: string) {
    return api.post<any, ApiResponse<null>>('/api/auth/resend-verification-otp', { email })
  },

  // Gửi lại OTP quên mật khẩu
  resendForgotPasswordOtp(email: string) {
    return api.post<any, ApiResponse<null>>('/api/auth/resend-forgot-password-otp', { email })
  },

  // Đặt lại mật khẩu
  resetPassword(payload: ResetPasswordRequest) {
    return api.post<any, ApiResponse<null>>('/api/auth/reset-password', payload)
  },

  // Lấy thông tin cá nhân hiện tại
  getProfile() {
    return api.get<any, ApiResponse<AuthUser>>('/api/user/profile')
  },

  // Cập nhật thông tin cá nhân
  updateProfile(payload: UpdateProfileRequest) {
    return api.put<any, ApiResponse<AuthUser>>('/api/user/profile', payload)
  },

  // Đổi mật khẩu
  changePassword(payload: ChangePasswordRequest) {
    return api.put<any, ApiResponse<null>>('/api/user/change-password', payload)
  }
}
