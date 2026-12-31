import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: string
  variant: ToastVariant
  title?: string
  message: string
  durationMs: number
  createdAt: number
}

const MAX_VISIBLE_TOASTS = 4

export const useToastStore = defineStore('toast', () => {
  const items = ref<ToastItem[]>([])
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  const dismiss = (id: string) => {
    const timer = timers.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.delete(id)
    }
    items.value = items.value.filter((t) => t.id !== id)
  }

  const clear = () => {
    timers.forEach((timer) => clearTimeout(timer))
    timers.clear()
    items.value = []
  }

  const push = (payload: {
    variant?: ToastVariant
    title?: string
    message: string
    durationMs?: number
  }): string => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const durationMs = Math.max(1800, payload.durationMs ?? 4500)
    const entry: ToastItem = {
      id,
      variant: payload.variant ?? 'info',
      title: payload.title,
      message: payload.message,
      durationMs,
      createdAt: Date.now()
    }

    // Giữ tối đa MAX_VISIBLE_TOASTS thông báo xếp chồng gọn gàng
    if (items.value.length >= MAX_VISIBLE_TOASTS) {
      const oldest = items.value[0]
      if (oldest) dismiss(oldest.id)
    }

    items.value = [...items.value, entry]
    const timer = setTimeout(() => dismiss(id), durationMs)
    timers.set(id, timer)
    return id
  }

  const success = (message: string, title?: string, durationMs?: number) =>
    push({ variant: 'success', title, message, durationMs })

  const error = (message: string, title?: string, durationMs?: number) =>
    push({ variant: 'error', title, message, durationMs: durationMs ?? 5500 })

  const warning = (message: string, title?: string, durationMs?: number) =>
    push({ variant: 'warning', title, message, durationMs })

  const info = (message: string, title?: string, durationMs?: number) =>
    push({ variant: 'info', title, message, durationMs })

  return {
    items,
    push,
    dismiss,
    clear,
    success,
    error,
    warning,
    info
  }
})

