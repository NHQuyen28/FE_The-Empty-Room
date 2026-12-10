export interface SkinImageSource {
  imageUrls?: string[]
  imageUrl?: string
}

/**
 * Normalize list of non-empty image URLs for a skin (fallback to imageUrl if imageUrls is missing/empty).
 */
export const getSkinImages = (item?: SkinImageSource | null): string[] => {
  if (!item) return []
  const urls = Array.isArray(item.imageUrls)
    ? item.imageUrls.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean)
    : []
  if (urls.length > 0) return urls
  return item.imageUrl && item.imageUrl.trim() ? [item.imageUrl.trim()] : []
}

/**
 * Always return the first (default) image URL for a skin.
 */
export const getSkinDefaultImage = (item?: SkinImageSource | null): string => {
  const images = getSkinImages(item)
  return images[0] || ''
}

const getApiOrigin = (): string => {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim()
  if (!raw) return ''
  return raw.replace(/\/api\/?$/i, '').replace(/\/+$/, '')
}

/**
 * Build a backend-hosted fallback URL for a relative /images/... path
 * (useful when FE is a static site on Render and the image was uploaded dynamically to BE).
 */
export const resolveBackendImageUrl = (url?: string | null): string => {
  if (!url) return ''
  const trimmed = url.trim()
  if (!trimmed || /^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return ''
  }
  const apiOrigin = getApiOrigin()
  if (!apiOrigin) return ''
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return `${apiOrigin}${normalizedPath}`
}

/**
 * Image @error handler: if a relative /images/... path 404s on the FE host,
 * automatically retry once against the Backend origin (VITE_API_BASE_URL).
 */
export const handleSkinImageError = (event: Event): void => {
  const img = event.target as HTMLImageElement | null
  if (!img || img.dataset.beFallbackTried === '1') return

  const rawSrc = img.getAttribute('src') || ''
  const fallbackUrl = resolveBackendImageUrl(rawSrc)
  if (fallbackUrl && fallbackUrl !== rawSrc) {
    img.dataset.beFallbackTried = '1'
    img.src = fallbackUrl
  }
}
