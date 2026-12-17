import type { Locale } from '../stores/locale'
import type { ApiError } from '../types/api'

export const API_ERROR_CODES = {
  AUTH_BANNED: 'AUTH_BANNED',
  AUTH_UNVERIFIED: 'AUTH_UNVERIFIED',
  SESSION_REVOKED: 'SESSION_REVOKED',
  ALREADY_ONLINE: 'ALREADY_ONLINE',
  ADMIN_CANNOT_BAN_SELF: 'ADMIN_CANNOT_BAN_SELF',
  ADMIN_CANNOT_BAN_ADMIN: 'ADMIN_CANNOT_BAN_ADMIN',
  SKIN_DEFAULT_PROTECTED: 'SKIN_DEFAULT_PROTECTED',
  SKIN_HAS_SALES: 'SKIN_HAS_SALES',
  SKIN_INVALID_STATUS: 'SKIN_INVALID_STATUS',
  SKIN_INVALID_PRICE: 'SKIN_INVALID_PRICE',
  PAYMENT_PENDING_EXISTS: 'PAYMENT_PENDING_EXISTS',
  ORDER_ALREADY_TERMINAL: 'ORDER_ALREADY_TERMINAL',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  AI_SERVICE_ERROR: 'AI_SERVICE_ERROR',
  NEWS_INVALID_STATUS: 'NEWS_INVALID_STATUS',
  RECONCILIATION_NOT_FOUND: 'RECONCILIATION_NOT_FOUND',
  RECONCILIATION_ALREADY_RESOLVED: 'RECONCILIATION_ALREADY_RESOLVED',
  RECONCILIATION_INVALID_TYPE: 'RECONCILIATION_INVALID_TYPE',
  TICKET_NOT_FOUND: 'TICKET_NOT_FOUND',
  TICKET_ALREADY_USED: 'TICKET_ALREADY_USED',
  TICKET_REVOKED: 'TICKET_REVOKED',
  SKIN_NOT_AVAILABLE: 'SKIN_NOT_AVAILABLE',
  ITEM_ALREADY_OWNED: 'ITEM_ALREADY_OWNED',
  TICKET_ALREADY_TERMINAL: 'TICKET_ALREADY_TERMINAL',
  TICKET_INVALID_QUANTITY: 'TICKET_INVALID_QUANTITY',
  TICKET_BULK_INVALID: 'TICKET_BULK_INVALID',
  TICKET_BATCH_NOT_FOUND: 'TICKET_BATCH_NOT_FOUND',
  TICKET_BATCH_NO_REVOCABLE: 'TICKET_BATCH_NO_REVOCABLE',
  USER_NOT_FOUND: 'USER_NOT_FOUND'
} as const

export const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export const ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const
export const MAX_UPLOAD_IMAGE_BYTES = 10 * 1024 * 1024

export const validateUploadImageFile = (file: File, locale: Locale): string | null => {
  const nameLower = (file.name || '').toLowerCase()
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some(ext => nameLower.endsWith(ext))
  const hasValidMime = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes((file.type || '').toLowerCase())

  if (!hasValidExt || !hasValidMime) {
    return locale === 'vi'
      ? 'Định dạng tệp không hợp lệ. Chỉ chấp nhận PNG, JPG, JPEG hoặc WEBP.'
      : 'Invalid file format. Only PNG, JPG, JPEG, or WEBP images are allowed.'
  }

  if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
    return locale === 'vi'
      ? 'Kích thước ảnh vượt quá giới hạn tối đa 10MB.'
      : 'Image size exceeds the 10MB maximum limit.'
  }

  return null
}

const ERROR_MESSAGES: Record<string, { vi: string; en: string }> = {
  [API_ERROR_CODES.AUTH_BANNED]: {
    vi: 'Tài khoản này đang bị đình chỉ truy cập.',
    en: 'This account is currently suspended.'
  },
  [API_ERROR_CODES.AUTH_UNVERIFIED]: {
    vi: 'Tài khoản chưa xác thực email. Vui lòng hoàn tất xác minh OTP.',
    en: 'Account email is not verified. Please complete OTP verification.'
  },
  [API_ERROR_CODES.SESSION_REVOKED]: {
    vi: 'Phiên đăng nhập của bạn đã hết hạn hoặc bị thu hồi. Vui lòng đăng nhập lại.',
    en: 'Your session has expired or been revoked. Please sign in again.'
  },
  [API_ERROR_CODES.ALREADY_ONLINE]: {
    vi: 'Tài khoản này đang hoạt động trên một trình duyệt web khác. Vui lòng đăng xuất phiên cũ hoặc chờ 90 giây trước khi thử lại.',
    en: 'This account is currently active on another web browser. Please log out there or wait 90 seconds before retrying.'
  },
  [API_ERROR_CODES.ADMIN_CANNOT_BAN_SELF]: {
    vi: 'Quản trị viên không thể tự khóa tài khoản của chính mình.',
    en: 'Administrators cannot ban their own account.'
  },
  [API_ERROR_CODES.ADMIN_CANNOT_BAN_ADMIN]: {
    vi: 'Không thể khóa tài khoản quản trị viên khác.',
    en: 'Cannot ban another administrator account.'
  },
  [API_ERROR_CODES.SKIN_DEFAULT_PROTECTED]: {
    vi: 'Không thể xóa trang phục mặc định "kane".',
    en: 'Cannot delete the default "kane" character skin.'
  },
  [API_ERROR_CODES.SKIN_HAS_SALES]: {
    vi: 'Trang phục này đã phát sinh lượt mua nên không thể xóa cứng. Vui lòng chuyển sang trạng thái Tạm ẩn (hidden).',
    en: 'This skin already has sales and cannot be hard-deleted. Please switch its status to hidden instead.'
  },
  [API_ERROR_CODES.SKIN_INVALID_STATUS]: {
    vi: 'Trạng thái trang phục chỉ chấp nhận "active" hoặc "hidden".',
    en: 'Skin status must be either "active" or "hidden".'
  },
  [API_ERROR_CODES.SKIN_INVALID_PRICE]: {
    vi: 'Giá bán trang phục phải nằm trong khoảng từ 2.000 ₫ đến 100.000.000 ₫.',
    en: 'Skin price must be between 2,000 VND and 100,000,000 VND.'
  },
  [API_ERROR_CODES.PAYMENT_PENDING_EXISTS]: {
    vi: 'Bạn đang có một đơn hàng chờ thanh toán cho trang phục này.',
    en: 'You already have an active pending payment for this skin.'
  },
  [API_ERROR_CODES.ORDER_ALREADY_TERMINAL]: {
    vi: 'Đơn hàng này đã kết thúc (đã thanh toán, thất bại hoặc đã hủy) nên không thể hủy thêm.',
    en: 'This order is already in a terminal state (paid, failed, or cancelled) and cannot be cancelled.'
  },
  [API_ERROR_CODES.NEWS_INVALID_STATUS]: {
    vi: 'Trạng thái bài viết chỉ chấp nhận "published" hoặc "draft".',
    en: 'News status must be either "published" or "draft".'
  },
  [API_ERROR_CODES.TICKET_NOT_FOUND]: {
    vi: 'Mã quà tặng không tồn tại. Vui lòng kiểm tra lại định dạng XXXX-XXXX.',
    en: 'Gift code not found. Please double-check the XXXX-XXXX code.'
  },
  [API_ERROR_CODES.TICKET_ALREADY_USED]: {
    vi: 'Mã quà tặng này đã được sử dụng trước đó.',
    en: 'This gift code has already been redeemed.'
  },
  [API_ERROR_CODES.TICKET_REVOKED]: {
    vi: 'Mã quà tặng này đã bị quản trị viên thu hồi và không còn hiệu lực.',
    en: 'This gift code has been revoked by an administrator and is no longer valid.'
  },
  [API_ERROR_CODES.SKIN_NOT_AVAILABLE]: {
    vi: 'Trang phục đã chọn không tồn tại, đang tạm ẩn hoặc là trang phục mặc định không thể đổi.',
    en: 'Selected skin does not exist, is hidden, or is the default skin.'
  },
  [API_ERROR_CODES.ITEM_ALREADY_OWNED]: {
    vi: 'Tài khoản đã sở hữu trang phục này trong tủ đồ.',
    en: 'This account already owns the selected skin.'
  },
  [API_ERROR_CODES.TICKET_ALREADY_TERMINAL]: {
    vi: 'Mã quà tặng đã ở trạng thái cuối (Đã đổi hoặc Đã thu hồi) nên không thể thu hồi nữa.',
    en: 'This ticket is already terminal (Redeemed or Revoked) and cannot be revoked.'
  },
  [API_ERROR_CODES.TICKET_INVALID_QUANTITY]: {
    vi: 'Số lượng mã tạo mỗi lần phải từ 1 đến 500.',
    en: 'Ticket generation quantity must be between 1 and 500.'
  },
  [API_ERROR_CODES.TICKET_BULK_INVALID]: {
    vi: 'Danh sách mã chọn thu hồi không hợp lệ (cần từ 1 đến 500 mã mỗi lần).',
    en: 'Invalid ticket selection (must contain between 1 and 500 ticket IDs).'
  },
  [API_ERROR_CODES.TICKET_BATCH_NOT_FOUND]: {
    vi: 'Không tìm thấy lô mã quà tặng nào khớp với Batch ID đã nhập.',
    en: 'No ticket batch found matching the provided Batch ID.'
  },
  [API_ERROR_CODES.TICKET_BATCH_NO_REVOCABLE]: {
    vi: 'Toàn bộ mã trong lô này đã được sử dụng (REDEEMED) hoặc đã thu hồi trước đó nên không còn mã nào có thể thu hồi.',
    en: 'All tickets in this batch have already been redeemed or revoked; none are revocable.'
  },
  [API_ERROR_CODES.RECONCILIATION_NOT_FOUND]: {
    vi: 'Không tìm thấy bản ghi đối soát này.',
    en: 'Reconciliation record not found.'
  },
  [API_ERROR_CODES.RECONCILIATION_ALREADY_RESOLVED]: {
    vi: 'Bản ghi đối soát này đã được quản trị viên khác xử lý.',
    en: 'This reconciliation record has already been resolved by another administrator.'
  },
  [API_ERROR_CODES.RECONCILIATION_INVALID_TYPE]: {
    vi: 'Phương án xử lý chỉ chấp nhận GRANT_SKIN hoặc REFUNDED.',
    en: 'Resolution type must be either GRANT_SKIN or REFUNDED.'
  },
  [API_ERROR_CODES.USER_NOT_FOUND]: {
    vi: 'Không tìm thấy tài khoản người dùng tương ứng.',
    en: 'Target user account was not found.'
  },
  [API_ERROR_CODES.AI_SERVICE_ERROR]: {
    vi: 'Dịch vụ Pangea AI hiện đang tạm gián đoạn. Vui lòng thử lại sau.',
    en: 'Pangea AI service is temporarily unavailable. Please try again later.'
  },
  [API_ERROR_CODES.INTERNAL_SERVER_ERROR]: {
    vi: 'Đã xảy ra lỗi hệ thống nội bộ. Vui lòng thử lại sau hoặc gửi mã TraceId cho kỹ thuật.',
    en: 'An unexpected internal server error occurred. Please try again or share the TraceId with support.'
  }
}

export const getErrorCode = (err: unknown): string | null => {
  if (!err || typeof err !== 'object') return null
  const e = err as ApiError
  const code = e.errorCode || e.code || e.data?.errorCode
  return typeof code === 'string' && code.trim() ? code.trim().toUpperCase() : null
}

export const getErrorTraceId = (err: unknown): string | null => {
  if (!err || typeof err !== 'object') return null
  const e = err as ApiError
  const tid = e.traceId || e.data?.traceId
  return typeof tid === 'string' && tid.trim() ? tid.trim() : null
}

export const getApiErrorMessage = (
  err: unknown,
  locale: Locale,
  fallbackVi: string = 'Đã xảy ra lỗi. Vui lòng thử lại.',
  fallbackEn: string = 'An error occurred. Please try again.'
): string => {
  const e = (err && typeof err === 'object' ? err : {}) as ApiError
  const status = e.status
  const errorCode = getErrorCode(err)
  const traceId = getErrorTraceId(err)

  if (status === 429) {
    return locale === 'vi'
      ? 'Bạn thao tác quá nhanh (429 Too Many Requests). Vui lòng đợi 1 phút rồi thử lại.'
      : 'Too many requests (429). Please wait 1 minute and try again.'
  }

  let baseMsg = ''
  if (errorCode && ERROR_MESSAGES[errorCode]) {
    baseMsg = locale === 'vi' ? ERROR_MESSAGES[errorCode].vi : ERROR_MESSAGES[errorCode].en
  } else if (Array.isArray(e.errors) && e.errors.length > 0 && e.errors.every(item => typeof item === 'string')) {
    baseMsg = e.errors.join('; ')
  } else if (typeof e.message === 'string' && e.message.trim() && status !== 500 && status !== 502 && status !== 503) {
    baseMsg = e.message.trim()
  } else if (status === 500 || status === 502 || status === 503) {
    baseMsg =
      locale === 'vi'
        ? ERROR_MESSAGES[API_ERROR_CODES.INTERNAL_SERVER_ERROR].vi
        : ERROR_MESSAGES[API_ERROR_CODES.INTERNAL_SERVER_ERROR].en
  } else {
    baseMsg = locale === 'vi' ? fallbackVi : fallbackEn
  }

  if (traceId && (status === 500 || status === 502 || status === 503 || errorCode === API_ERROR_CODES.INTERNAL_SERVER_ERROR || errorCode === API_ERROR_CODES.AI_SERVICE_ERROR)) {
    return `${baseMsg} (TraceId: ${traceId})`
  }

  return baseMsg
}

