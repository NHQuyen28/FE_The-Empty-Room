import type { ItemRarity } from '../types/store'
import type { NewsCategory } from '../types/news'
import { useLocaleStore } from '../stores/locale'

export const formatVND = (val: number): string => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val)
}

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh'

const parseUtcDate = (dateStr?: string | Date | null): Date | null => {
  if (!dateStr) return null
  if (dateStr instanceof Date) {
    return isNaN(dateStr.getTime()) ? null : dateStr
  }
  const raw = String(dateStr).trim()
  if (!raw) return null
  // ISO timestamp without timezone suffix from .NET UTC DateTime -> treat as UTC
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(raw) ? `${raw}Z` : raw
  const d = new Date(normalized)
  return isNaN(d.getTime()) ? null : d
}

const getVnDateParts = (d: Date) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: VN_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(d)

  const map: Record<string, string> = {}
  for (const p of parts) {
    map[p.type] = p.value
  }
  return map
}

const getDefaultDateFallback = (fallback?: string): string => {
  if (fallback !== undefined) return fallback
  try {
    return useLocaleStore().t('Mới gia nhập', 'Recently joined')
  } catch {
    return '--'
  }
}

export const formatDate = (dateStr?: string | Date | null, fallback?: string): string => {
  if (!dateStr) return getDefaultDateFallback(fallback)
  try {
    const d = parseUtcDate(dateStr)
    if (!d) return String(dateStr)
    const p = getVnDateParts(d)
    return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`
  } catch {
    return String(dateStr)
  }
}

export const formatDateTimeSeconds = (dateStr?: string | Date | null, fallback: string = '--'): string => {
  if (!dateStr) return fallback
  try {
    const d = parseUtcDate(dateStr)
    if (!d) return String(dateStr)
    const p = getVnDateParts(d)
    return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}:${p.second}`
  } catch {
    return String(dateStr)
  }
}

export const formatDateOnly = (dateStr?: string | Date | null, fallback?: string): string => {
  if (!dateStr) return getDefaultDateFallback(fallback)
  try {
    const d = parseUtcDate(dateStr)
    if (!d) return String(dateStr)
    const p = getVnDateParts(d)
    return `${p.day}/${p.month}/${p.year}`
  } catch {
    return String(dateStr)
  }
}

export interface PresenceInput {
  isOnline?: boolean
  lastSeenAt?: string | null
  lastSeenSecondsAgo?: number | null
}

/**
 * Định dạng trạng thái Online / lần cuối trực tuyến song ngữ VI/EN.
 * Ưu tiên lastSeenSecondsAgo từ Server (cộng thêm số giây trôi qua kể từ lúc fetch)
 * để không bao giờ bị lệch nếu đồng hồ máy tính client sai giờ.
 */
export const formatLastSeen = (
  presence: PresenceInput | null | undefined,
  locale: 'vi' | 'en',
  elapsedSinceFetchSec: number = 0
): string => {
  const isVi = locale === 'vi'
  if (!presence) {
    return isVi ? 'Ngoại tuyến' : 'Offline'
  }
  if (presence.isOnline) {
    return isVi ? 'Đang trực tuyến' : 'Online'
  }

  let totalSeconds: number | null = null
  if (typeof presence.lastSeenSecondsAgo === 'number' && Number.isFinite(presence.lastSeenSecondsAgo)) {
    totalSeconds = Math.max(0, Math.floor(presence.lastSeenSecondsAgo + Math.max(0, elapsedSinceFetchSec)))
  } else if (presence.lastSeenAt) {
    const parsed = parseUtcDate(presence.lastSeenAt)
    if (parsed) {
      totalSeconds = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000))
    }
  }

  if (totalSeconds === null) {
    return isVi ? 'Ngoại tuyến' : 'Offline'
  }

  if (totalSeconds < 60) {
    return isVi ? 'Hoạt động vừa xong' : 'Active just now'
  }

  const minutes = Math.floor(totalSeconds / 60)
  if (minutes < 60) {
    return isVi ? `Hoạt động ${minutes} phút trước` : `Last seen ${minutes}m ago`
  }

  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return isVi ? `Hoạt động ${hours} giờ trước` : `Last seen ${hours}h ago`
  }

  const days = Math.floor(hours / 24)
  if (days < 30) {
    return isVi ? `Hoạt động ${days} ngày trước` : `Last seen ${days}d ago`
  }

  const months = Math.floor(days / 30)
  if (months < 12) {
    return isVi ? `Hoạt động ${months} tháng trước` : `Last seen ${months}mo ago`
  }

  if (presence.lastSeenAt) {
    const dateOnly = formatDateOnly(presence.lastSeenAt, '')
    if (dateOnly) {
      return isVi ? `Hoạt động ${dateOnly}` : `Last seen ${dateOnly}`
    }
  }
  return isVi ? `Hoạt động ${months} tháng trước` : `Last seen ${months}mo ago`
}

export const getRarityBadge = (rarity: ItemRarity) => {
  const { t } = useLocaleStore()
  switch (rarity) {
    case 'anomalous':
      return { label: t('DỊ THƯỜNG', 'ANOMALOUS'), bg: 'bg-purple-900/80 text-purple-200 border-purple-500' }
    case 'legendary':
      return { label: t('HUYỀN THOẠI', 'LEGENDARY'), bg: 'bg-amber-900/80 text-amber-200 border-amber-500' }
    case 'epic':
      return { label: t('SỬ THI', 'EPIC'), bg: 'bg-blue-900/80 text-blue-200 border-blue-500' }
    case 'rare':
      return { label: t('QUÝ HIẾM', 'RARE'), bg: 'bg-emerald-900/80 text-emerald-200 border-emerald-500' }
    default:
      return { label: t('TIÊU CHUẨN', 'STANDARD'), bg: 'bg-zinc-800 text-zinc-300 border-zinc-600' }
  }
}

export const getNewsCategoryBadge = (cat: NewsCategory | string) => {
  const { t } = useLocaleStore()
  switch (cat) {
    case 'patch':
      return { label: t('BẢN CẬP NHẬT', 'PATCH NOTES'), bg: 'bg-emerald-950 text-emerald-300 border-emerald-500' }
    case 'devlog':
    default:
      return { label: t('NHẬT KÝ PHÁT TRIỂN', 'DEVLOG'), bg: 'bg-blue-950 text-blue-300 border-blue-500' }
  }
}

