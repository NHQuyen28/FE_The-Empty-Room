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

