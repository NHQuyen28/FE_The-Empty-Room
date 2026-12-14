import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  CheckoutPayload,
  PaymentOrderResponse,
  PaymentResponse,
  PaymentStatus,
  PendingPaymentConflictData
} from '../types/store'
import { storeService } from '../services/storeService'
import { useAuthStore } from './auth'
import { useStoreStore } from './store'
import { isLocalhost } from '../utils/env'
import {
  PAYMENT_EXPIRY_FALLBACK_MS,
  getRemainingMs,
  isOrderExpired,
  normalizePaymentStatus
} from '../utils/paymentStatus'
import { API_ERROR_CODES, getErrorCode } from '../utils/apiErrors'

const MINIMIZED_STORAGE_KEY = 'ter_pending_widget_minimized'
const POLL_INTERVAL_MS = 6_000
const COUNTDOWN_TICK_MS = 1_000
const TOAST_AUTO_HIDE_MS = 6_500

const readMinimizedFlag = (): boolean => {
  if (typeof window === 'undefined') return false
  try {
    return sessionStorage.getItem(MINIMIZED_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

const writeMinimizedFlag = (minimized: boolean): void => {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.setItem(MINIMIZED_STORAGE_KEY, minimized ? 'true' : 'false')
  } catch {
    // Ignore storage errors
  }
}

export interface PaymentSuccessToastState {
  id: number
  orderCode: number
  itemKey?: string
  itemName: string
}

export const usePendingPaymentStore = defineStore('pendingPayment', () => {
  const authStore = useAuthStore()
  const storeStore = useStoreStore()

  const activePendingOrders = ref<PaymentOrderResponse[]>([])
  const selectedOrderCode = ref<number | null>(null)
  const clockOffsetMs = ref(0)
  const nowTickMs = ref(Date.now())
  const isFetching = ref(false)
  const isMinimized = ref<boolean>(readMinimizedFlag())

  // Đồng bộ trạng thái modal ở /store vs modal toàn cục để tránh trùng lặp & polling kép
  const isStoreModalOpen = ref(false)
  const isGlobalModalOpen = ref(false)
  const globalModalOrder = ref<PaymentOrderResponse | null>(null)
  const globalModalStatus = ref<PaymentStatus>('pending')
  const globalModalNote = ref<string | null>(null)
  const isGlobalRetrying = ref(false)

  // Toast chúc mừng khi thanh toán hoàn tất lúc user đang ở trang khác
  const successToast = ref<PaymentSuccessToastState | null>(null)
  const lastCompletedPayment = ref<{ orderCode: number; itemKey?: string; timestamp: number } | null>(null)
  const lastOrderChangedAt = ref(0)

  let countdownTimer: ReturnType<typeof setInterval> | null = null
  let pollTimer: ReturnType<typeof setInterval> | null = null
  let toastTimer: ReturnType<typeof setTimeout> | null = null
  let isCheckingOrder = false
  let visibilityListenerAttached = false
  const finalCheckedCodes = new Set<number>()

  const isRealAuthenticatedUser = () =>
    authStore.isAuthenticated &&
    !(isLocalhost() && authStore.token === 'demo-localhost-token')

  const currentServerNowMs = computed(() => nowTickMs.value + clockOffsetMs.value)

  const validPendingOrders = computed(() =>
    activePendingOrders.value.filter((order) => {
      if (normalizePaymentStatus(order.status) !== 'pending') return false
      // Giữ lại đơn vừa chạm 00:00 trong khoảnh khắc đang kiểm tra lần cuối với BE
      if (finalCheckedCodes.has(order.orderCode) && isOrderExpired(order.expiryTime, currentServerNowMs.value)) {
        return false
      }
      return true
    })
  )

  const primaryOrder = computed<PaymentOrderResponse | null>(() => {
    const list = validPendingOrders.value
    if (list.length === 0) return null
    if (selectedOrderCode.value !== null) {
      const matched = list.find((o) => o.orderCode === selectedOrderCode.value)
      if (matched) return matched
    }
    return list[0]
  })

  const primaryRemainingMs = computed<number>(() => {
    const order = primaryOrder.value
    if (!order) return 0
    const remaining = getRemainingMs(order.expiryTime, currentServerNowMs.value)
    return remaining === null ? 0 : remaining
  })

  const hasActivePending = computed(() => validPendingOrders.value.length > 0)
  const isAnyPaymentModalOpen = computed(() => isStoreModalOpen.value || isGlobalModalOpen.value)

  const globalCheckoutItem = computed<CheckoutPayload | null>(() => {
    const order = globalModalOrder.value
    if (!order) return null
    const key = (order.itemKey || '').trim().toLowerCase()
    const matchedSkin = storeStore.skins.find((s) => (s.itemKey || '').trim().toLowerCase() === key)
    return {
      id: matchedSkin?.id,
      itemKey: order.itemKey || matchedSkin?.itemKey || '',
      name: order.itemName || matchedSkin?.name || order.itemKey || `#${order.orderCode}`,
      price: order.amount || matchedSkin?.price || 0,
      description: matchedSkin?.description,
      imagePlaceholderText: matchedSkin?.imagePlaceholderText,
      imageUrl: matchedSkin?.imageUrl || matchedSkin?.imageUrls?.[0],
      version: matchedSkin?.version ?? null,
      updatedAt: matchedSkin?.updatedAt || matchedSkin?.createdAt || null
    }
  })

  const setMinimized = (minimized: boolean) => {
    isMinimized.value = minimized
    writeMinimizedFlag(minimized)
  }

  const toggleMinimized = () => {
    setMinimized(!isMinimized.value)
  }

  const dismissSuccessToast = () => {
    if (toastTimer !== null) {
      clearTimeout(toastTimer)
      toastTimer = null
    }
    successToast.value = null
  }

  const showSuccessToast = (order: PaymentOrderResponse) => {
    dismissSuccessToast()
    successToast.value = {
      id: Date.now(),
      orderCode: order.orderCode,
      itemKey: order.itemKey,
      itemName: order.itemName || order.itemKey || `#${order.orderCode}`
    }
    toastTimer = setTimeout(() => {
      successToast.value = null
      toastTimer = null
    }, TOAST_AUTO_HIDE_MS)
  }

  const removeOrderByCode = (orderCode: number) => {
    const before = activePendingOrders.value.length
    activePendingOrders.value = activePendingOrders.value.filter((o) => o.orderCode !== orderCode)
    if (selectedOrderCode.value === orderCode) {
      selectedOrderCode.value = activePendingOrders.value[0]?.orderCode ?? null
    }
    if (before !== activePendingOrders.value.length) {
      lastOrderChangedAt.value = Date.now()
      syncTimers()
    }
  }

  const syncOwnedAfterSuccess = (order: PaymentOrderResponse) => {
    const rawKey = (order.itemKey || '').trim()
    if (rawKey) {
      const normalized = rawKey.toLowerCase()
      const matched = storeStore.skins.find((s) => (s.itemKey || '').trim().toLowerCase() === normalized)
      if (matched) {
        matched.owned = true
      }
      authStore.addPurchasedItem(rawKey)
    }
    authStore.fetchProfile().catch(() => {})
    lastCompletedPayment.value = {
      orderCode: order.orderCode,
      itemKey: rawKey || undefined,
      timestamp: Date.now()
    }
  }

  const handleOrderSucceeded = (order: PaymentOrderResponse, options?: { showToast?: boolean }) => {
    removeOrderByCode(order.orderCode)
    syncOwnedAfterSuccess(order)
    if (options?.showToast) {
      showSuccessToast(order)
    }
  }

  const mergeOrderDetails = (
    existing: PaymentOrderResponse,
    incoming?: Partial<PaymentResponse> | null
  ): PaymentOrderResponse => {
    if (!incoming) return existing
    return {
      ...existing,
      ...incoming,
      orderCode: incoming.orderCode || existing.orderCode,
      itemKey: incoming.itemKey || existing.itemKey,
      itemName: incoming.itemName || existing.itemName,
      amount: incoming.amount || existing.amount,
      checkoutUrl: incoming.checkoutUrl || existing.checkoutUrl,
      qrCode: incoming.qrCode ?? existing.qrCode,
      bin: incoming.bin ?? existing.bin,
      accountNumber: incoming.accountNumber ?? existing.accountNumber,
      accountName: incoming.accountName ?? existing.accountName,
      description: incoming.description ?? existing.description,
      expiryTime: incoming.expiryTime ?? existing.expiryTime,
      status: incoming.status ? normalizePaymentStatus(incoming.status) : existing.status
    }
  }

  const checkOrderStatusNow = async (
    orderCode: number,
    options?: { isFinalExpiryCheck?: boolean }
  ): Promise<void> => {
    if (!isRealAuthenticatedUser() || isCheckingOrder) return
    const existing = activePendingOrders.value.find((o) => o.orderCode === orderCode)
    if (!existing) return

    isCheckingOrder = true
    try {
      const res = await storeService.getOrderStatus(orderCode)
      const latest = res?.data
      if (!latest) {
        if (options?.isFinalExpiryCheck) {
          removeOrderByCode(orderCode)
        }
        return
      }

      const merged = mergeOrderDetails(existing, latest)
      const normalized = normalizePaymentStatus(merged.status)

      if (normalized === 'success') {
        handleOrderSucceeded(merged, { showToast: !isAnyPaymentModalOpen.value })
        return
      }

      if (normalized === 'failed' || normalized === 'cancel') {
        removeOrderByCode(orderCode)
        return
      }

      // Vẫn đang pending: cập nhật dữ liệu mới nhất (expiryTime / qrCode / checkoutUrl)
      activePendingOrders.value = activePendingOrders.value.map((o) =>
        o.orderCode === orderCode ? merged : o
      )

      if (options?.isFinalExpiryCheck && isOrderExpired(merged.expiryTime, currentServerNowMs.value)) {
        removeOrderByCode(orderCode)
      }
    } catch (err: any) {
      const httpStatus = err?.status ?? err?.response?.status
      if (httpStatus === 404 || options?.isFinalExpiryCheck) {
        removeOrderByCode(orderCode)
      }
    } finally {
      isCheckingOrder = false
    }
  }

  const handleVisibilityChange = () => {
    if (typeof document === 'undefined') return
    if (document.visibilityState === 'visible') {
      nowTickMs.value = Date.now()
      if (isRealAuthenticatedUser() && !isAnyPaymentModalOpen.value && primaryOrder.value) {
        void checkOrderStatusNow(primaryOrder.value.orderCode)
      }
    }
  }

  const stopAllTimers = () => {
    if (countdownTimer !== null) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
    if (pollTimer !== null) {
      clearInterval(pollTimer)
      pollTimer = null
    }
    if (typeof document !== 'undefined' && visibilityListenerAttached) {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      visibilityListenerAttached = false
    }
  }

  const syncTimers = () => {
    const shouldTick = isRealAuthenticatedUser() && activePendingOrders.value.length > 0
    if (!shouldTick) {
      stopAllTimers()
      return
    }

    if (typeof document !== 'undefined' && !visibilityListenerAttached) {
      document.addEventListener('visibilitychange', handleVisibilityChange)
      visibilityListenerAttached = true
    }

    if (countdownTimer === null) {
      nowTickMs.value = Date.now()
      countdownTimer = setInterval(() => {
        nowTickMs.value = Date.now()
        const serverNow = nowTickMs.value + clockOffsetMs.value
        for (const order of [...activePendingOrders.value]) {
          if (isOrderExpired(order.expiryTime, serverNow) && !finalCheckedCodes.has(order.orderCode)) {
            finalCheckedCodes.add(order.orderCode)
            // Chỉ thực hiện kiểm tra lần cuối ở widget khi modal QR đang đóng
            if (!isAnyPaymentModalOpen.value) {
              void checkOrderStatusNow(order.orderCode, { isFinalExpiryCheck: true })
            }
          }
        }
      }, COUNTDOWN_TICK_MS)
    }

    const shouldPollWidget = !isAnyPaymentModalOpen.value
    if (shouldPollWidget && pollTimer === null) {
      pollTimer = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
          return
        }
        if (isAnyPaymentModalOpen.value || !primaryOrder.value) {
          return
        }
        void checkOrderStatusNow(primaryOrder.value.orderCode)
      }, POLL_INTERVAL_MS)
    } else if (!shouldPollWidget && pollTimer !== null) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  const fetchActivePendingOrders = async (): Promise<PaymentOrderResponse[]> => {
    if (!isRealAuthenticatedUser()) {
      clearPendingState()
      return []
    }

    isFetching.value = true
    try {
      const { items, serverTime } = await storeService.getActivePendingOrders()
      if (serverTime) {
        const parsedServerMs = Date.parse(serverTime)
        if (!Number.isNaN(parsedServerMs)) {
          clockOffsetMs.value = parsedServerMs - Date.now()
        }
      }

      // Giữ lại metadata cục bộ (bin/accountNumber/accountName) nếu đơn đã được đăng ký trước đó
      const existingByCode = new Map(activePendingOrders.value.map((o) => [o.orderCode, o]))
      const mergedList = items.map((item) => {
        const prev = existingByCode.get(item.orderCode)
        return prev ? mergeOrderDetails(prev, item) : { ...item, status: 'pending' as PaymentStatus }
      })

      activePendingOrders.value = mergedList
      if (
        selectedOrderCode.value === null ||
        !mergedList.some((o) => o.orderCode === selectedOrderCode.value)
      ) {
        selectedOrderCode.value = mergedList[0]?.orderCode ?? null
      }

      // Xóa mã khỏi finalCheckedCodes nếu danh sách đã đổi
      const currentCodes = new Set(mergedList.map((o) => o.orderCode))
      for (const code of finalCheckedCodes) {
        if (!currentCodes.has(code)) finalCheckedCodes.delete(code)
      }

      syncTimers()
      return mergedList
    } catch {
      return activePendingOrders.value
    } finally {
      isFetching.value = false
    }
  }

  const registerPendingOrder = (order: PaymentOrderResponse) => {
    if (!order?.orderCode) return
    const normalized: PaymentOrderResponse = {
      ...order,
      status: 'pending',
      expiryTime: order.expiryTime || new Date(Date.now() + PAYMENT_EXPIRY_FALLBACK_MS).toISOString(),
      createdAt: order.createdAt || new Date().toISOString()
    }
    finalCheckedCodes.delete(normalized.orderCode)

    const existingIdx = activePendingOrders.value.findIndex((o) => o.orderCode === normalized.orderCode)
    if (existingIdx >= 0) {
      activePendingOrders.value[existingIdx] = mergeOrderDetails(
        activePendingOrders.value[existingIdx],
        normalized
      )
    } else {
      activePendingOrders.value = [normalized, ...activePendingOrders.value]
    }
    selectedOrderCode.value = normalized.orderCode
    syncTimers()
  }

  const markOrderTerminal = (
    orderCode: number,
    status: 'success' | 'failed' | 'cancel',
    order?: Partial<PaymentResponse> | null
  ) => {
    if (!orderCode) return
    const existing = activePendingOrders.value.find((o) => o.orderCode === orderCode)
    if (status === 'success' && existing) {
      handleOrderSucceeded(mergeOrderDetails(existing, order), { showToast: false })
      return
    }
    removeOrderByCode(orderCode)
  }

  const selectOrder = (orderCode: number) => {
    if (activePendingOrders.value.some((o) => o.orderCode === orderCode)) {
      selectedOrderCode.value = orderCode
    }
  }

  const cycleOrder = (direction: -1 | 1) => {
    const list = validPendingOrders.value
    if (list.length <= 1) return
    const currentIdx = list.findIndex((o) => o.orderCode === primaryOrder.value?.orderCode)
    const baseIdx = currentIdx >= 0 ? currentIdx : 0
    const nextIdx = (baseIdx + direction + list.length) % list.length
    selectedOrderCode.value = list[nextIdx].orderCode
  }

  const setStoreModalOpen = (open: boolean) => {
    isStoreModalOpen.value = open
    syncTimers()
  }

  const openResumeModal = async (order?: PaymentOrderResponse | null) => {
    const target = order || primaryOrder.value
    if (!target) return

    // Đảm bảo đơn có trong danh sách theo dõi nếu mở từ /profile
    if (!activePendingOrders.value.some((o) => o.orderCode === target.orderCode)) {
      registerPendingOrder(target)
    }
    selectedOrderCode.value = target.orderCode
    globalModalOrder.value = { ...target }
    globalModalStatus.value = 'pending'
    globalModalNote.value = target.note || null
    isGlobalModalOpen.value = true
    syncTimers()

    // Nếu thiếu qrCode hoặc checkoutUrl, tự động làm mới 1 lần từ GET /api/payments/{orderCode}/status
    if (!target.qrCode && !target.checkoutUrl) {
      try {
        const res = await storeService.getOrderStatus(target.orderCode)
        if (res?.data && globalModalOrder.value?.orderCode === target.orderCode) {
          const merged = mergeOrderDetails(globalModalOrder.value, res.data)
          globalModalOrder.value = merged
          const status = normalizePaymentStatus(merged.status)
          if (status === 'success') {
            handleGlobalModalSuccess(merged)
          } else if (status === 'failed') {
            handleGlobalModalFailed(merged, merged.note || undefined)
          } else if (status === 'cancel') {
            handleGlobalModalCancelled(merged, merged.note || undefined)
          }
        }
      } catch {
        // StorePayOSModal tự polling tiếp
      }
    }
  }

  const closeGlobalModal = () => {
    const wasPending = globalModalStatus.value === 'pending'
    const currentOrder = globalModalOrder.value

    isGlobalModalOpen.value = false
    globalModalOrder.value = null
    globalModalNote.value = null
    globalModalStatus.value = 'pending'

    if (wasPending && currentOrder && !isOrderExpired(currentOrder.expiryTime, currentServerNowMs.value)) {
      // Tự bung lại widget khi user vừa đóng modal QR mà chưa thanh toán
      setMinimized(false)
      void fetchActivePendingOrders()
    }
    syncTimers()
  }

  const handleGlobalModalSuccess = (order?: PaymentResponse) => {
    globalModalStatus.value = 'success'
    globalModalNote.value = null
    const base = globalModalOrder.value
    if (base) {
      const merged = mergeOrderDetails(base, order)
      handleOrderSucceeded(merged, { showToast: false })
    }
  }

  const handleGlobalModalFailed = (order?: PaymentResponse, fallbackNote?: string) => {
    globalModalStatus.value = 'failed'
    globalModalNote.value = order?.note || fallbackNote || null
    if (globalModalOrder.value) {
      removeOrderByCode(globalModalOrder.value.orderCode)
    }
  }

  const handleGlobalModalCancelled = (order?: PaymentResponse, fallbackNote?: string) => {
    globalModalStatus.value = 'cancel'
    globalModalNote.value = order?.note || fallbackNote || null
    if (globalModalOrder.value) {
      removeOrderByCode(globalModalOrder.value.orderCode)
    }
  }

  const retryGlobalModalOrder = async () => {
    const current = globalModalOrder.value
    if (!current || !current.itemKey || isGlobalRetrying.value) return

    isGlobalRetrying.value = true
    try {
      const res = await storeStore.createPayOSLink({
        itemKey: current.itemKey,
        amount: current.amount
      })
      const freshOrder: PaymentOrderResponse = {
        ...current,
        orderCode: res.orderCode,
        amount: res.amount || current.amount,
        checkoutUrl: res.checkoutUrl,
        qrCode: res.qrCode || '',
        bin: res.bin || '',
        accountNumber: res.accountNumber || '',
        accountName: res.accountName || '',
        description: res.description || '',
        status: 'pending',
        createdAt: res.createdAt || new Date().toISOString(),
        expiryTime: res.expiryTime || new Date(Date.now() + PAYMENT_EXPIRY_FALLBACK_MS).toISOString(),
        note: res.note || null
      }
      globalModalOrder.value = freshOrder
      globalModalStatus.value = 'pending'
      globalModalNote.value = freshOrder.note || null
      registerPendingOrder(freshOrder)
    } catch (err: any) {
      const errCode = getErrorCode(err)
      if (errCode === API_ERROR_CODES.PAYMENT_PENDING_EXISTS && err?.data?.orderCode) {
        const conflict = err.data as PendingPaymentConflictData
        let existingOrder: PaymentResponse | null = null
        try {
          existingOrder = await storeStore.checkOrderStatus(conflict.orderCode)
        } catch {
          existingOrder = null
        }
        const reopened: PaymentOrderResponse = {
          ...current,
          ...(existingOrder || {}),
          orderCode: existingOrder?.orderCode || conflict.orderCode,
          checkoutUrl: existingOrder?.checkoutUrl || conflict.checkoutUrl || '',
          expiryTime:
            existingOrder?.expiryTime ||
            conflict.expiryTime ||
            new Date(Date.now() + PAYMENT_EXPIRY_FALLBACK_MS).toISOString(),
          status: existingOrder ? normalizePaymentStatus(existingOrder.status) : 'pending'
        }
        globalModalOrder.value = reopened
        globalModalStatus.value = reopened.status
        if (reopened.status === 'pending') {
          registerPendingOrder(reopened)
        } else if (reopened.status === 'success') {
          handleGlobalModalSuccess(reopened)
        }
      } else {
        globalModalNote.value = err?.message || null
      }
    } finally {
      isGlobalRetrying.value = false
    }
  }

  const clearPendingState = () => {
    stopAllTimers()
    dismissSuccessToast()
    activePendingOrders.value = []
    selectedOrderCode.value = null
    clockOffsetMs.value = 0
    isStoreModalOpen.value = false
    isGlobalModalOpen.value = false
    globalModalOrder.value = null
    globalModalStatus.value = 'pending'
    globalModalNote.value = null
    isGlobalRetrying.value = false
    finalCheckedCodes.clear()
  }

  return {
    activePendingOrders,
    validPendingOrders,
    primaryOrder,
    primaryRemainingMs,
    hasActivePending,
    isFetching,
    isMinimized,
    isStoreModalOpen,
    isGlobalModalOpen,
    isAnyPaymentModalOpen,
    globalModalOrder,
    globalCheckoutItem,
    globalModalStatus,
    globalModalNote,
    isGlobalRetrying,
    successToast,
    lastCompletedPayment,
    lastOrderChangedAt,
    setMinimized,
    toggleMinimized,
    dismissSuccessToast,
    fetchActivePendingOrders,
    registerPendingOrder,
    markOrderTerminal,
    selectOrder,
    cycleOrder,
    setStoreModalOpen,
    openResumeModal,
    closeGlobalModal,
    handleGlobalModalSuccess,
    handleGlobalModalFailed,
    handleGlobalModalCancelled,
    retryGlobalModalOrder,
    clearPendingState
  }
})
