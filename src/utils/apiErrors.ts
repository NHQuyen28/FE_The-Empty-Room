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
  NO_AVAILABLE_TICKET: 'NO_AVAILABLE_TICKET',
  TICKET_ALREADY_USED: 'TICKET_ALREADY_USED',
  TICKET_REVOKED: 'TICKET_REVOKED',
  SKIN_NOT_AVAILABLE: 'SKIN_NOT_AVAILABLE',
  ITEM_ALREADY_OWNED: 'ITEM_ALREADY_OWNED',
  TICKET_ALREADY_TERMINAL: 'TICKET_ALREADY_TERMINAL',
  TICKET_INVALID_QUANTITY: 'TICKET_INVALID_QUANTITY',
  TICKET_BULK_INVALID: 'TICKET_BULK_INVALID',
  TICKET_BATCH_NOT_FOUND: 'TICKET_BATCH_NOT_FOUND',
  TICKET_BATCH_NO_REVOCABLE: 'TICKET_BATCH_NO_REVOCABLE',
  FRIEND_SELF_REQUEST: 'FRIEND_SELF_REQUEST',
  USER_NOT_AVAILABLE: 'USER_NOT_AVAILABLE',
  ALREADY_FRIENDS: 'ALREADY_FRIENDS',
  FRIEND_REQUEST_ALREADY_SENT: 'FRIEND_REQUEST_ALREADY_SENT',
  NOT_FRIENDS: 'NOT_FRIENDS',
  TICKET_SELF_TRANSFER: 'TICKET_SELF_TRANSFER',
  RECIPIENT_NOT_AVAILABLE: 'RECIPIENT_NOT_AVAILABLE',
  TICKET_NOT_OWNED: 'TICKET_NOT_OWNED',
  FRIEND_ALREADY_HAS_TICKET: 'FRIEND_ALREADY_HAS_TICKET',
  QUESTION_INVALID_SETTINGS: 'QUESTION_INVALID_SETTINGS',
  QUESTION_INVALID_STATUS: 'QUESTION_INVALID_STATUS',
  QUESTION_NOT_FOUND: 'QUESTION_NOT_FOUND',
  REFILL_ALREADY_RUNNING: 'REFILL_ALREADY_RUNNING',
  POOL_EMPTY_REFILLING: 'POOL_EMPTY_REFILLING',
  LIVE_ROOM_NOT_FOUND: 'LIVE_ROOM_NOT_FOUND',
  LIVE_ROOM_FORBIDDEN: 'LIVE_ROOM_FORBIDDEN',
  LIVE_ROOM_INVALID: 'LIVE_ROOM_INVALID',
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
    vi: 'Không tìm thấy Vé Đổi Nhân Vật hợp lệ trong tài khoản của bạn.',
    en: 'No valid Reward Ticket found in your account.'
  },
  [API_ERROR_CODES.NO_AVAILABLE_TICKET]: {
    vi: 'Bạn hiện không có Vé Đổi Nhân Vật nào khả dụng. Hãy nhận vé trong game hoặc nhận tặng từ bạn bè.',
    en: 'You currently have no available Reward Tickets. Earn one in-game or receive one from a friend.'
  },
  [API_ERROR_CODES.TICKET_ALREADY_USED]: {
    vi: 'Vé Đổi Nhân Vật này đã được sử dụng trước đó.',
    en: 'This Reward Ticket has already been redeemed.'
  },
  [API_ERROR_CODES.TICKET_REVOKED]: {
    vi: 'Vé Đổi Nhân Vật này đã bị quản trị viên thu hồi và không còn hiệu lực.',
    en: 'This Reward Ticket has been revoked by an administrator and is no longer valid.'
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
  [API_ERROR_CODES.FRIEND_SELF_REQUEST]: {
    vi: 'Bạn không thể gửi lời mời kết bạn cho chính mình.',
    en: 'You cannot send a friend request to yourself.'
  },
  [API_ERROR_CODES.USER_NOT_AVAILABLE]: {
    vi: 'Tài khoản người chơi này hiện không khả dụng để kết bạn.',
    en: 'This player account is currently unavailable for friend requests.'
  },
  [API_ERROR_CODES.ALREADY_FRIENDS]: {
    vi: 'Hai tài khoản đã là bạn bè với nhau.',
    en: 'You are already friends with this player.'
  },
  [API_ERROR_CODES.FRIEND_REQUEST_ALREADY_SENT]: {
    vi: 'Bạn đã gửi lời mời kết bạn cho người chơi này trước đó.',
    en: 'You have already sent a friend request to this player.'
  },
  [API_ERROR_CODES.NOT_FRIENDS]: {
    vi: 'Bạn chỉ có thể tặng Vé Đổi Nhân Vật cho người chơi đã kết bạn.',
    en: 'You can only send Reward Tickets to accepted friends.'
  },
  [API_ERROR_CODES.TICKET_SELF_TRANSFER]: {
    vi: 'Bạn không thể tự tặng Vé Đổi Nhân Vật cho chính mình.',
    en: 'You cannot transfer a Reward Ticket to yourself.'
  },
  [API_ERROR_CODES.RECIPIENT_NOT_AVAILABLE]: {
    vi: 'Tài khoản người nhận hiện không hoạt động hoặc đang bị đình chỉ.',
    en: 'Recipient account is inactive or currently suspended.'
  },
  [API_ERROR_CODES.TICKET_NOT_OWNED]: {
    vi: 'Bạn không sở hữu Vé Đổi Nhân Vật này hoặc vé đã được sử dụng / chuyển tặng.',
    en: 'You do not own this Reward Ticket or it has already been redeemed or transferred.'
  },
  [API_ERROR_CODES.FRIEND_ALREADY_HAS_TICKET]: {
    vi: 'Người bạn này hiện đang giữ 1 Vé Đổi Nhân Vật chưa sử dụng. Mỗi tài khoản chỉ giữ tối đa 1 vé chưa dùng cùng lúc — hãy chờ họ dùng vé cũ trước khi tặng.',
    en: 'This friend already holds an unused Reward Ticket. Each account can hold at most 1 unused ticket at a time — please wait until they redeem it.'
  },
  [API_ERROR_CODES.QUESTION_INVALID_SETTINGS]: {
    vi: 'Cấu hình kho câu hỏi không hợp lệ (Mục tiêu: 3–100, Ngưỡng tự gen: 1 đến nhỏ hơn mục tiêu, Retry: 1–5).',
    en: 'Invalid question pool settings (Target: 3–100, Refill threshold: 1 to target-1, Max retries: 1–5).'
  },
  [API_ERROR_CODES.QUESTION_INVALID_STATUS]: {
    vi: 'Trạng thái câu hỏi chỉ chấp nhận AVAILABLE, USED hoặc DISABLED.',
    en: 'Question status must be AVAILABLE, USED, or DISABLED.'
  },
  [API_ERROR_CODES.QUESTION_NOT_FOUND]: {
    vi: 'Không tìm thấy câu hỏi tương ứng trong kho dữ liệu.',
    en: 'Question was not found in the pool.'
  },
  [API_ERROR_CODES.REFILL_ALREADY_RUNNING]: {
    vi: 'Hiện đang có một tiến trình AI gen bổ sung câu hỏi đang chạy. Vui lòng đợi hoàn tất rồi thử lại.',
    en: 'An AI question refill job is already running. Please wait for it to finish before retrying.'
  },
  [API_ERROR_CODES.POOL_EMPTY_REFILLING]: {
    vi: 'Kho câu hỏi hiện đang tạm trống và hệ thống đang gen bổ sung.',
    en: 'The question pool is temporarily empty and currently refilling.'
  },
  [API_ERROR_CODES.LIVE_ROOM_NOT_FOUND]: {
    vi: 'Phòng chơi không tồn tại hoặc đã kết thúc.',
    en: 'The live room does not exist or has already ended.'
  },
  [API_ERROR_CODES.LIVE_ROOM_FORBIDDEN]: {
    vi: 'Bạn không có quyền thao tác hoặc giám sát phòng chơi này.',
    en: 'You do not have permission to access or monitor this live room.'
  },
  [API_ERROR_CODES.LIVE_ROOM_INVALID]: {
    vi: 'Dữ liệu trạng thái phòng chơi không hợp lệ.',
    en: 'Invalid live room payload.'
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

