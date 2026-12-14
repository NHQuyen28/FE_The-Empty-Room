export interface UserBanInfo {
  reason: string
  duration?: '1d' | '3d' | '7d' | '30d' | 'permanent' | string
  durationText?: string
  bannedAt?: string
  bannedUntil?: string | null
  note?: string | null
}

export type LoginPlatform = 'web' | 'game'

export interface AuthUser {
  id: string
  username: string
  displayName?: string
  email: string
  bio?: string
  role: 'user' | 'admin' | string
  status: 'PENDING' | 'ACTIVE' | 'BANNED' | string
  clearanceLevel?: string
  ownedItemKeys: string[]
  totalSpent?: number
  orderCount?: number
  isWebOnline?: boolean
  isGameOnline?: boolean
  banInfo?: UserBanInfo | null
  createdAt?: string
  joinedDate?: string
  lastLogin?: string | null
  token?: string
}

export interface PublicUserResponse {
  id: string
  username: string
  displayName?: string | null
}

export interface LoginRequest {
  usernameOrEmail: string
  password: string
  platform?: LoginPlatform
  deviceId?: string
}

export interface RegisterRequest {
  username: string
  email: string
  password: string
}

export interface VerifyOtpRequest {
  email: string
  otpCode: string
  purpose: 'register' | 'reset_password'
  platform?: LoginPlatform
}

export interface LogoutRequest {
  platform?: LoginPlatform
}

export interface ForgotPasswordRequest {
  email: string
}

export interface ResetPasswordRequest {
  email: string
  resetToken: string
  newPassword: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface UpdateProfileRequest {
  displayName?: string
  bio?: string
}

export interface VerifyOtpResponse {
  token?: string
  user?: AuthUser
  resetToken?: string
  email?: string
  expiresInMinutes?: number
}

export interface AuthResponse {
  token: string
  user: AuthUser
}
