import type { ItemRarity } from '../types/store'
import type { NewsCategory } from '../types/news'
import { useLocaleStore } from '../stores/locale'

export const formatVND = (val: number): string => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val)
}

export const formatDate = (dateStr?: string | Date | null, fallback: string = 'Mới gia nhập'): string => {
  if (!dateStr) return fallback
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return String(dateStr)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch {
    return String(dateStr)
  }
}

export const formatDateOnly = (dateStr?: string | Date | null, fallback: string = 'Mới gia nhập'): string => {
  if (!dateStr) return fallback
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return String(dateStr)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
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

