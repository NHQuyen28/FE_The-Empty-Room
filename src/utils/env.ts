/**
 * Chỉ bật chế độ dev cục bộ (mock data fallback, demo login, lối tắt & bypass trên localhost)
 * khi ĐỒNG THỜI thỏa mãn:
 * 1. Đang chạy Vite dev server (`npm run dev` -> `import.meta.env.DEV === true`)
 * 2. Bật cờ `VITE_LOCAL_DEV_MODE=true` trong `.env.local` (file đã nằm trong `.gitignore`, không push lên GitHub)
 * 3. Đang truy cập qua hostname localhost / 127.0.0.1 / ::1
 *
 * Trong production build (`npm run build`), `import.meta.env.DEV` luôn là `false`,
 * đảm bảo không bao giờ kích hoạt bypass hoặc mock dev ở môi trường triển khai.
 */
export const isLocalDevMode = (): boolean => {
  if (!import.meta.env.DEV) return false
  if (import.meta.env.VITE_LOCAL_DEV_MODE !== 'true') return false
  if (typeof window === 'undefined') return false
  return ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname)
}

export const DEFAULT_API_BASE_URL = 'https://be-the-empty-room.onrender.com'

export const getApiBaseUrl = (): string => {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim()
  const base = raw || DEFAULT_API_BASE_URL
  return base.replace(/\/api\/?$/i, '').replace(/\/+$/, '')
}

export const getWsBaseUrl = (): string => {
  const httpBase = getApiBaseUrl()
  if (/^https:\/\//i.test(httpBase)) {
    return httpBase.replace(/^https:\/\//i, 'wss://')
  }
  if (/^http:\/\//i.test(httpBase)) {
    return httpBase.replace(/^http:\/\//i, 'ws://')
  }
  return `wss://${httpBase.replace(/^\/+/, '')}`
}

export const isLocalhost = isLocalDevMode
