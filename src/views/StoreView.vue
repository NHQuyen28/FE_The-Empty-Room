<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Shield, Eye, CreditCard, ShoppingBag, RefreshCw } from 'lucide-vue-next'
import BentoSkeleton from '../components/common/BentoSkeleton.vue'
import StoreCatalogSection from '../components/store/StoreCatalogSection.vue'
import StoreInspectorModal, { type InspectorData } from '../components/store/StoreInspectorModal.vue'
import StoreConfirmModal from '../components/store/StoreConfirmModal.vue'
import StorePayOSModal from '../components/store/StorePayOSModal.vue'
import RedeemTicketModal from '../components/store/RedeemTicketModal.vue'
import { runViewTransition } from '../utils/viewTransition'
import { usePointerGlow } from '../composables/usePointerGlow'

import type { StoreItem, CheckoutPayload, PaymentResponse, PaymentStatus, PendingPaymentConflictData } from '../types/store'
import type { MyTicketItem } from '../types/ticket'
import { useAuthStore } from '../stores/auth'
import { useStoreStore } from '../stores/store'
import { useLocaleStore } from '../stores/locale'
import { usePendingPaymentStore } from '../stores/pendingPayment'
import { useFriendsStore } from '../stores/friends'
import { ticketService } from '../services/ticketService'
import { localizeStoreItem } from '../data/samples/translations'
import { formatVND } from '../utils/formatters'
import { PAYMENT_EXPIRY_FALLBACK_MS, normalizePaymentStatus } from '../utils/paymentStatus'
import { getSkinDefaultImage, handleSkinImageError } from '../utils/skinImages'
import { API_ERROR_CODES, getApiErrorMessage, getErrorCode } from '../utils/apiErrors'
import TerminalAlert from '../components/common/TerminalAlert.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const storeStore = useStoreStore()
const localeStore = useLocaleStore()
const pendingPaymentStore = usePendingPaymentStore()
const friendsStore = useFriendsStore()
const { onPointerMove, onPointerLeave } = usePointerGlow()

// Dữ liệu Store từ Backend API hoặc dữ liệu mẫu Localhost (dịch theo VN/EN)
const catalogItems = ref<StoreItem[]>([])
const localizedCatalogItems = computed(() =>
  catalogItems.value.map(item => localizeStoreItem(item, localeStore.locale))
)
const isLoadingSkins = ref(true)
const storeError = ref('')
const paymentError = ref('')
const paymentNeedsRefresh = ref(false)

// Reward Ticket State (chỉ lưu quyền sở hữu vé theo ticketId, không lưu/hiện code)
const myTickets = ref<MyTicketItem[]>([])
const isRedeemModalOpen = ref(false)
const redeemInitialItemKey = ref('')

const loadMyTicketKey = async () => {
  if (!authStore.isAuthenticated) {
    myTickets.value = []
    return
  }
  try {
    myTickets.value = await ticketService.getMyTickets()
  } catch {
    myTickets.value = []
  }
}

const handleOpenRedeemModal = (itemKey?: string) => {
  if (!authStore.isAuthenticated) {
    router.push({ path: '/login', query: { redirect: '/store' } })
    return
  }
  redeemInitialItemKey.value = itemKey || ''
  isRedeemModalOpen.value = true
}

const handleTicketRedeemed = async () => {
  await Promise.all([loadSkins(), loadMyTicketKey(), friendsStore.fetchMyTickets()])
}

// Trang phục tâm điểm nổi bật: luôn lấy trang phục mới nhất
const getItemCreatedTimestamp = (item: StoreItem): number => {
  const anyItem = item as StoreItem & { createdAt?: string }
  if (anyItem.createdAt) {
    const t = Date.parse(anyItem.createdAt)
    if (!Number.isNaN(t)) return t
  }
  // MongoDB ObjectId 24 ký tự hex chứa unix timestamp (giây) ở 8 ký tự đầu
  if (item.id && /^[0-9a-fA-F]{24}$/.test(item.id)) {
    return parseInt(item.id.slice(0, 8), 16) * 1000
  }
  return 0
}

const featuredSkin = computed(() => {
  const items = localizedCatalogItems.value
  if (items.length === 0) return null

  let newest = items[items.length - 1]
  let newestTs = getItemCreatedTimestamp(newest)

  for (let i = items.length - 2; i >= 0; i--) {
    const ts = getItemCreatedTimestamp(items[i])
    if (ts > newestTs) {
      newestTs = ts
      newest = items[i]
    }
  }
  return newest
})

const getOwnedItemKeySet = () => {
  const userKeys = authStore.user?.ownedItemKeys || []
  let globalKeys: string[] = []
  try {
    globalKeys = JSON.parse(localStorage.getItem('ter_purchased_keys') || '[]')
  } catch {
    globalKeys = []
  }
  return new Set(
    [...userKeys, ...globalKeys]
      .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
      .map(k => k.trim().toLowerCase())
  )
}

const isSkinOwned = (itemKey?: string) => {
  if (!itemKey) return false
  const normalized = itemKey.trim().toLowerCase()
  if (catalogItems.value.some(i => i.itemKey?.trim().toLowerCase() === normalized && i.owned)) return true
  return getOwnedItemKeySet().has(normalized)
}

const syncOwnedState = () => {
  const allOwned = getOwnedItemKeySet()

  catalogItems.value.forEach(item => {
    if (allOwned.has((item.itemKey || '').trim().toLowerCase())) {
      item.owned = true
    }
  })
}

const loadSkins = async () => {
  isLoadingSkins.value = true
  storeError.value = ''
  try {
    const [fetched] = await Promise.all([
      storeStore.fetchSkins(),
      authStore.isAuthenticated ? authStore.fetchProfile().catch(() => null) : Promise.resolve(null)
    ])
    catalogItems.value = fetched || []
  } catch (err: any) {
    storeError.value =
      err?.message ||
      localeStore.t(
        'Không thể tải danh sách trang phục từ máy chủ.',
        'Unable to load character skins from the server.'
      )
    catalogItems.value = []
  } finally {
    isLoadingSkins.value = false
    syncOwnedState()
  }
}

const getSingleQueryValue = (val: unknown): string => {
  const first = Array.isArray(val) ? val[0] : val
  return typeof first === 'string' ? first.trim() : ''
}

const handlePayOSReturnQuery = async (rawQuery: Record<string, unknown>) => {
  const paymentParam = getSingleQueryValue(rawQuery.payment).toLowerCase()
  const statusParam = getSingleQueryValue(rawQuery.status).toUpperCase()
  const cancelParam = getSingleQueryValue(rawQuery.cancel).toLowerCase()
  const orderCodeRaw = getSingleQueryValue(rawQuery.orderCode)
  const queryItemKey = getSingleQueryValue(rawQuery.itemKey)

  const hasCallbackParams = Boolean(paymentParam || statusParam || cancelParam || orderCodeRaw)
  if (!hasCallbackParams) return

  // Xóa query callback khỏi URL để reload trang không mở lại modal
  void router.replace({ path: '/store' })

  const isCancelledCallback =
    paymentParam === 'cancel' ||
    paymentParam === 'failed' ||
    cancelParam === 'true' ||
    statusParam === 'CANCELLED' ||
    statusParam === 'FAILED'

  const orderCode = Number(orderCodeRaw)
  if (!orderCode || Number.isNaN(orderCode)) {
    if (isCancelledCallback) {
      paymentError.value = localeStore.t(
        'Giao dịch thanh toán đã thất bại hoặc bị hủy trên cổng PayOS.',
        'Payment transaction failed or was cancelled on PayOS.'
      )
    }
    return
  }

  try {
    const order = await storeStore.checkOrderStatus(orderCode)
    const resolvedItemKey = order.itemKey || queryItemKey
    const matchedSkin = localizedCatalogItems.value.find(
      item => item.itemKey?.trim().toLowerCase() === resolvedItemKey.trim().toLowerCase()
    )

    checkoutItem.value = matchedSkin
      ? {
          id: matchedSkin.id,
          itemKey: matchedSkin.itemKey,
          name: matchedSkin.name,
          price: matchedSkin.price,
          description: matchedSkin.description,
          imagePlaceholderText: matchedSkin.imagePlaceholderText,
          imageUrl: getSkinDefaultImage(matchedSkin)
        }
      : {
          itemKey: resolvedItemKey,
          name: order.itemName || resolvedItemKey,
          price: order.amount || 0
        }

    checkoutOrderCode.value = order.orderCode || orderCode
    checkoutUrl.value = order.checkoutUrl || ''
    checkoutQrCode.value = order.qrCode || ''
    checkoutBin.value = order.bin || ''
    checkoutAccountNumber.value = order.accountNumber || ''
    checkoutAccountName.value = order.accountName || ''
    checkoutDescription.value = order.description || ''
    checkoutExpiryTime.value =
      order.expiryTime || new Date(Date.now() + PAYMENT_EXPIRY_FALLBACK_MS).toISOString()
    paymentNote.value = order.note || ''

    const normalizedStatus = normalizePaymentStatus(order.status)
    if (normalizedStatus === 'success') {
      paymentStatus.value = 'success'
      isPaymentModalOpen.value = true
      handlePaymentSuccess()
    } else if (normalizedStatus === 'failed') {
      paymentStatus.value = 'failed'
      paymentNote.value =
        order.note ||
        (isCancelledCallback
          ? localeStore.t(
              'Bạn đã hủy giao dịch trên cổng thanh toán PayOS.',
              'You cancelled the transaction on the PayOS payment gateway.'
            )
          : '')
      isPaymentModalOpen.value = true
    } else if (normalizedStatus === 'cancel') {
      paymentStatus.value = 'cancel'
      paymentNote.value = order.note || ''
      isPaymentModalOpen.value = true
    } else if (isCancelledCallback) {
      // BE GET /api/payments/cancel không mutate DB ngay -> giữ pending để polling phản ánh đúng trạng thái thực từ BE
      paymentStatus.value = 'pending'
      paymentNote.value =
        order.note ||
        localeStore.t(
          'Bạn vừa quay lại từ cổng thanh toán PayOS. Đang đồng bộ trạng thái đơn hàng thực tế...',
          'Returned from PayOS payment gateway. Syncing live order status from server...'
        )
      isPaymentModalOpen.value = true
    } else {
      // Webhook có thể đang xử lý chậm 1-2 giây -> mở modal để polling tự cập nhật
      paymentStatus.value = 'pending'
      isPaymentModalOpen.value = true
    }
  } catch (err: any) {
    paymentError.value =
      err?.message ||
      localeStore.t(
        'Không thể xác minh trạng thái đơn hàng từ máy chủ. Vui lòng kiểm tra lại tủ đồ của bạn.',
        'Unable to verify order status from the server. Please check your inventory.'
      )
  }
}

onMounted(async () => {
  const initialQuery = { ...route.query }
  await Promise.all([loadSkins(), loadMyTicketKey()])
  await handlePayOSReturnQuery(initialQuery)
})

// Inspector Modal state (reactive to locale & live auto-translation)
const activeInspectorKey = ref<string | null>(null)

const activeInspector = computed<InspectorData | null>(() => {
  if (!activeInspectorKey.value) return null
  const normalizedTarget = activeInspectorKey.value.trim().toLowerCase()
  const rawItem = catalogItems.value.find(
    i => (i.itemKey || '').trim().toLowerCase() === normalizedTarget || i.id === activeInspectorKey.value
  )
  const item = localizedCatalogItems.value.find(
    i => (i.itemKey || '').trim().toLowerCase() === normalizedTarget || i.id === activeInspectorKey.value
  )
  if (!item) return null
  return {
    title: item.name,
    subtitle: item.itemKey,
    price: item.price,
    description: item.description,
    rawTitle: rawItem?.name,
    rawDescription: rawItem?.description,
    imageNote: item.imagePlaceholderText || item.name,
    imageUrl: getSkinDefaultImage(item),
    imageUrls: item.imageUrls,
    owned: isSkinOwned(item.itemKey),
    version: rawItem?.version ?? item.version ?? null,
    updatedAt: rawItem?.updatedAt || rawItem?.createdAt || item.updatedAt || item.createdAt || null
  }
})

const openItemInspector = (item: StoreItem) => {
  runViewTransition(() => {
    activeInspectorKey.value = item.itemKey || item.id
  })
}

const closeInspector = () => {
  runViewTransition(() => {
    activeInspectorKey.value = null
  })
}

// 1. Modal Xác Nhận Thông Tin Đơn Hàng (Order Confirmation Modal)
const isConfirmModalOpen = ref(false)
const pendingItem = ref<CheckoutPayload | null>(null)
const confirmError = ref('')
const confirmNeedsRefresh = ref(false)

const enrichCheckoutPayload = (payload: CheckoutPayload): CheckoutPayload => {
  const normalizedKey = (payload.itemKey || '').trim().toLowerCase()
  const rawMatch = catalogItems.value.find(
    i => (i.itemKey || '').trim().toLowerCase() === normalizedKey
  )
  return {
    ...payload,
    rawName: payload.rawName || rawMatch?.name || payload.name,
    rawDescription: payload.rawDescription ?? rawMatch?.description ?? payload.description,
    version: payload.version ?? rawMatch?.version ?? null,
    updatedAt: payload.updatedAt ?? rawMatch?.updatedAt ?? rawMatch?.createdAt ?? null
  }
}

const handleRequestBuy = (payload: CheckoutPayload) => {
  paymentError.value = ''
  paymentNeedsRefresh.value = false
  confirmError.value = ''
  confirmNeedsRefresh.value = false
  if (!authStore.isAuthenticated) {
    router.push({ path: '/login', query: { redirect: '/store' } })
    return
  }
  if (isSkinOwned(payload.itemKey)) {
    paymentError.value = localeStore.t(
      `Bạn đã sở hữu "${payload.name}" trong tủ đồ. Không thể thanh toán lại trang phục này.`,
      `You already own "${payload.name}" in your inventory. Duplicate purchase is not allowed.`
    )
    return
  }
  pendingItem.value = enrichCheckoutPayload(payload)
  isConfirmModalOpen.value = true
}

const closeConfirmModal = () => {
  if (isCreatingPayment.value) return
  isConfirmModalOpen.value = false
  pendingItem.value = null
  confirmError.value = ''
  confirmNeedsRefresh.value = false
}

const handleRefreshStore = async () => {
  isConfirmModalOpen.value = false
  pendingItem.value = null
  confirmError.value = ''
  confirmNeedsRefresh.value = false
  paymentError.value = ''
  paymentNeedsRefresh.value = false
  await loadSkins()
}

const verifySkinBeforeCheckout = async (
  payload: CheckoutPayload
): Promise<{ ok: true } | { ok: false; message: string; needsRefresh: boolean }> => {
  const defaultChangedMessage = localeStore.t(
    'Thông tin hoặc trạng thái trang phục đã thay đổi. Vui lòng tải lại cửa hàng trước khi thanh toán.',
    'Skin information or availability has changed. Please reload the store before proceeding with payment.'
  )

  // 1. Ưu tiên gọi API chuyên dụng POST /api/store/skins/{itemKey}/verify (kèm OCC expectedVersion)
  try {
    const verifyRes = await storeStore.verifySkinForCheckout(payload.itemKey, {
      expectedPrice: payload.price,
      expectedVersion: payload.version ?? null,
      expectedUpdatedAt: payload.updatedAt ?? null
    })
    if (verifyRes && verifyRes.canPurchase === false) {
      return {
        ok: false,
        message: verifyRes.message || defaultChangedMessage,
        needsRefresh: true
      }
    }
    return { ok: true }
  } catch (verifyErr: any) {
    const httpStatus = verifyErr?.status ?? verifyErr?.response?.status
    // Nếu BE chưa triển khai endpoint /verify (404 / 405), fallback kiểm tra trực tiếp bằng GET /api/store/skins/{itemKey}
    if (httpStatus !== 404 && httpStatus !== 405) {
      if (httpStatus === 409) {
        return {
          ok: false,
          message: verifyErr?.message || defaultChangedMessage,
          needsRefresh: true
        }
      }
      // Không chặn nếu lỗi mạng tạm thời chưa xác định -> để bước createPayOSLink quyết định
    }
  }

  // 2. Fallback: kiểm tra trực tiếp DB thông qua GET /api/store/skins/{itemKey} (BE không cache endpoint này)
  try {
    const latestSkin = await storeStore.getSkinByKey(payload.itemKey)
    if (!latestSkin) {
      return { ok: false, message: defaultChangedMessage, needsRefresh: true }
    }

    const latestStatus = (latestSkin.status || 'active').toLowerCase().trim()
    if (latestStatus !== 'active') {
      return { ok: false, message: defaultChangedMessage, needsRefresh: true }
    }

    if (latestSkin.owned) {
      return {
        ok: false,
        message: localeStore.t(
          'Bạn đã sở hữu trang phục này trong tủ đồ. Vui lòng tải lại cửa hàng.',
          'You already own this skin in your inventory. Please reload the store.'
        ),
        needsRefresh: true
      }
    }

    const priceChanged = Number(latestSkin.price) !== Number(payload.price)
    const nameChanged =
      Boolean(payload.rawName) &&
      latestSkin.name.trim() !== (payload.rawName || '').trim()
    const descChanged =
      payload.rawDescription !== undefined &&
      (latestSkin.description || '').trim() !== (payload.rawDescription || '').trim()

    let updatedAtChanged = false
    const serverUpdatedRaw = latestSkin.updatedAt || latestSkin.createdAt
    if (payload.updatedAt && serverUpdatedRaw) {
      const prevTs = new Date(payload.updatedAt).getTime()
      const currTs = new Date(serverUpdatedRaw).getTime()
      if (!Number.isNaN(prevTs) && !Number.isNaN(currTs) && Math.abs(currTs - prevTs) > 1000) {
        updatedAtChanged = true
      }
    }

    if (priceChanged || nameChanged || descChanged || updatedAtChanged) {
      return { ok: false, message: defaultChangedMessage, needsRefresh: true }
    }

    return { ok: true }
  } catch (lookupErr: any) {
    const lookupStatus = lookupErr?.status ?? lookupErr?.response?.status
    if (lookupStatus === 404) {
      return { ok: false, message: defaultChangedMessage, needsRefresh: true }
    }
    return { ok: true }
  }
}

// 2. Modal Cổng Thanh Toán QR Code (Payment Gateway Modal)
const isPaymentModalOpen = ref(false)
const checkoutItem = ref<CheckoutPayload | null>(null)
const checkoutOrderCode = ref(0)
const checkoutUrl = ref('')
const checkoutQrCode = ref('')
const checkoutBin = ref('')
const checkoutAccountNumber = ref('')
const checkoutAccountName = ref('')
const checkoutDescription = ref('')
const checkoutExpiryTime = ref<string | null>(null)
const paymentNote = ref<string | null>(null)
const paymentStatus = ref<PaymentStatus>('pending')
const isCreatingPayment = ref(false)

const handleConfirmOrder = async (payload: CheckoutPayload, options: { fromRetry?: boolean } = {}) => {
  if (isCreatingPayment.value) return
  const enriched = enrichCheckoutPayload(payload)
  paymentError.value = ''
  paymentNeedsRefresh.value = false
  confirmError.value = ''
  confirmNeedsRefresh.value = false

  if (isSkinOwned(enriched.itemKey)) {
    const msg = localeStore.t(
      `Bạn đã sở hữu "${enriched.name}" trong tủ đồ. Không thể tạo giao dịch thanh toán.`,
      `You already own "${enriched.name}" in your inventory. Cannot create payment order.`
    )
    if (options.fromRetry) {
      isPaymentModalOpen.value = false
      paymentError.value = msg
      paymentNeedsRefresh.value = true
    } else {
      confirmError.value = msg
      confirmNeedsRefresh.value = true
    }
    return
  }

  isCreatingPayment.value = true
  try {
    // Kiểm tra lại trạng thái / thay đổi skin trước khi tạo giao dịch PayOS
    const verifyResult = await verifySkinBeforeCheckout(enriched)
    if (!verifyResult.ok) {
      if (options.fromRetry) {
        isPaymentModalOpen.value = false
        paymentError.value = verifyResult.message
        paymentNeedsRefresh.value = verifyResult.needsRefresh
      } else {
        confirmError.value = verifyResult.message
        confirmNeedsRefresh.value = verifyResult.needsRefresh
      }
      return
    }

    const res = await storeStore.createPayOSLink({
      itemKey: enriched.itemKey,
      amount: enriched.price,
      expectedVersion: enriched.version ?? null,
      expectedUpdatedAt: enriched.updatedAt ?? null
    })

    isConfirmModalOpen.value = false
    pendingItem.value = null
    checkoutItem.value = enriched
    checkoutOrderCode.value = res.orderCode
    checkoutUrl.value = res.checkoutUrl
    checkoutQrCode.value = res.qrCode || ''
    checkoutBin.value = res.bin || ''
    checkoutAccountNumber.value = res.accountNumber || ''
    checkoutAccountName.value = res.accountName || ''
    checkoutDescription.value = res.description || ''
    checkoutExpiryTime.value =
      res.expiryTime || new Date(Date.now() + PAYMENT_EXPIRY_FALLBACK_MS).toISOString()
    paymentNote.value = res.note || null
    paymentStatus.value = 'pending'
    isPaymentModalOpen.value = true
    pendingPaymentStore.registerPendingOrder({
      orderCode: res.orderCode,
      itemKey: enriched.itemKey,
      itemName: enriched.name,
      amount: res.amount || enriched.price,
      checkoutUrl: res.checkoutUrl,
      qrCode: res.qrCode || '',
      bin: res.bin || '',
      accountNumber: res.accountNumber || '',
      accountName: res.accountName || '',
      description: res.description || '',
      status: 'pending',
      createdAt: res.createdAt || new Date().toISOString(),
      expiryTime: checkoutExpiryTime.value,
      note: res.note || null
    })
  } catch (err: any) {
    console.error('Không thể tạo mã VietQR PayOS:', err)
    const status = err?.status ?? err?.response?.status
    const errCode = getErrorCode(err)

    // Xử lý mượt 409 PAYMENT_PENDING_EXISTS: tự động mở lại đơn hàng pending đang tồn tại
    if (errCode === API_ERROR_CODES.PAYMENT_PENDING_EXISTS && err?.data?.orderCode) {
      const pendingConflict = err.data as PendingPaymentConflictData
      let existingOrder: PaymentResponse | null = null
      try {
        existingOrder = await storeStore.checkOrderStatus(pendingConflict.orderCode)
      } catch {
        existingOrder = null
      }

      isConfirmModalOpen.value = false
      pendingItem.value = null
      checkoutItem.value = enriched
      checkoutOrderCode.value = existingOrder?.orderCode || pendingConflict.orderCode
      checkoutUrl.value = existingOrder?.checkoutUrl || pendingConflict.checkoutUrl || ''
      checkoutQrCode.value = existingOrder?.qrCode || ''
      checkoutBin.value = existingOrder?.bin || ''
      checkoutAccountNumber.value = existingOrder?.accountNumber || ''
      checkoutAccountName.value = existingOrder?.accountName || ''
      checkoutDescription.value = existingOrder?.description || ''
      checkoutExpiryTime.value =
        existingOrder?.expiryTime ||
        pendingConflict.expiryTime ||
        new Date(Date.now() + PAYMENT_EXPIRY_FALLBACK_MS).toISOString()
      paymentNote.value =
        existingOrder?.note ||
        localeStore.t(
          'Bạn đã có một đơn thanh toán đang chờ cho trang phục này. Vui lòng tiếp tục quét mã bên dưới.',
          'You already have an active pending order for this skin. Please continue using the QR code below.'
        )
      paymentStatus.value = existingOrder ? normalizePaymentStatus(existingOrder.status) : 'pending'
      isPaymentModalOpen.value = true
      if (paymentStatus.value === 'pending') {
        pendingPaymentStore.registerPendingOrder({
          orderCode: checkoutOrderCode.value,
          itemKey: enriched.itemKey,
          itemName: enriched.name,
          amount: existingOrder?.amount || enriched.price,
          checkoutUrl: checkoutUrl.value,
          qrCode: checkoutQrCode.value,
          bin: checkoutBin.value,
          accountNumber: checkoutAccountNumber.value,
          accountName: checkoutAccountName.value,
          description: checkoutDescription.value,
          status: 'pending',
          createdAt: existingOrder?.createdAt || new Date().toISOString(),
          expiryTime: checkoutExpiryTime.value,
          note: existingOrder?.note || null
        })
      }
      if (paymentStatus.value === 'success') {
        handlePaymentSuccess()
      }
      return
    }

    const isConflict = status === 409
    const errMsg = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể kết nối cổng thanh toán PayOS. Vui lòng kiểm tra lại cấu hình hệ thống.',
      'Unable to connect to PayOS payment gateway. Please try again later.'
    )

    if (options.fromRetry) {
      isPaymentModalOpen.value = false
      paymentError.value = errMsg
      paymentNeedsRefresh.value = isConflict
    } else {
      confirmError.value = errMsg
      confirmNeedsRefresh.value = isConflict
    }
  } finally {
    isCreatingPayment.value = false
  }
}

const closePaymentModal = () => {
  const closedWhilePending = paymentStatus.value === 'pending' && checkoutOrderCode.value > 0
  isPaymentModalOpen.value = false
  checkoutItem.value = null
  checkoutExpiryTime.value = null
  paymentNote.value = null
  if (closedWhilePending) {
    pendingPaymentStore.setMinimized(false)
    void pendingPaymentStore.fetchActivePendingOrders()
  }
}

const handlePaymentSuccess = (order?: PaymentResponse) => {
  paymentStatus.value = 'success'
  paymentNote.value = null
  if (checkoutOrderCode.value) {
    pendingPaymentStore.markOrderTerminal(checkoutOrderCode.value, 'success', order)
  }
  if (checkoutItem.value) {
    const key = checkoutItem.value.itemKey
    const normalized = key.trim().toLowerCase()
    const targetCatalog = catalogItems.value.find(i => i.itemKey?.trim().toLowerCase() === normalized)
    if (targetCatalog) {
      targetCatalog.owned = true
    }
    authStore.addPurchasedItem(key)
    authStore.fetchProfile().catch(() => {})
  }
}

const handlePaymentFailed = (order?: PaymentResponse, fallbackNote?: string) => {
  paymentStatus.value = 'failed'
  paymentNote.value = order?.note || fallbackNote || null
  if (checkoutOrderCode.value) {
    pendingPaymentStore.markOrderTerminal(checkoutOrderCode.value, 'failed', order)
  }
}

const handlePaymentCancelled = (order?: PaymentResponse, fallbackNote?: string) => {
  paymentStatus.value = 'cancel'
  paymentNote.value = order?.note || fallbackNote || null
  if (checkoutOrderCode.value) {
    pendingPaymentStore.markOrderTerminal(checkoutOrderCode.value, 'cancel', order)
  }
}

watch(isPaymentModalOpen, (open) => {
  pendingPaymentStore.setStoreModalOpen(open)
})

watch(
  () => pendingPaymentStore.lastCompletedPayment,
  (completed) => {
    if (!completed) return
    syncOwnedState()
  }
)

onUnmounted(() => {
  pendingPaymentStore.setStoreModalOpen(false)
})

const handleRetryPayment = async () => {
  if (!checkoutItem.value || isCreatingPayment.value) return
  await handleConfirmOrder({ ...checkoutItem.value }, { fromRetry: true })
}
</script>

<template>
  <div class="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mx-auto space-y-12 font-terminal py-4 pb-16">
    <!-- Thông báo lỗi nếu có -->
    <div v-if="paymentError || storeError" class="pt-2 space-y-3">
      <div v-if="paymentError" class="space-y-2">
        <TerminalAlert type="error" :message="paymentError" />
        <div v-if="paymentNeedsRefresh" class="flex justify-end">
          <button
            type="button"
            @click="handleRefreshStore"
            class="px-4 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold font-mono text-xs uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 shadow"
          >
            <RefreshCw class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('TẢI LẠI CỬA HÀNG', 'RELOAD STORE') }}</span>
          </button>
        </div>
      </div>
      <TerminalAlert v-if="storeError" type="error" :message="storeError" />
    </div>

    <!-- Trạng thái Đang Tải (Bencho / BoardUI Store Skeleton) -->
    <BentoSkeleton v-if="isLoadingSkins" variant="store" />

    <!-- Trạng thái Trống -->
    <div
      v-else-if="catalogItems.length === 0"
      class="border-2 border-backrooms-border bg-backrooms-surface p-12 text-center space-y-3 font-mono"
    >
      <ShoppingBag class="w-10 h-10 text-backrooms-yellow/40 mx-auto" />
      <p class="text-sm sm:text-base font-bold text-gray-300 uppercase tracking-wider">
        {{ localeStore.t('CHƯA CÓ TRANG PHỤC NÀO ĐƯỢC MỞ BÁN', 'NO SKINS AVAILABLE YET') }}
      </p>
    </div>

    <template v-else>
      <!-- FEATURED SKIN SPOTLIGHT HERO (Tactical Bento Spotlight — đồng bộ hệ Backrooms, không blur SaaS) -->
      <section
        v-if="featuredSkin"
        class="pointer-glow-card border border-backrooms-yellow/45 bg-backrooms-surface shadow-[inset_0_1px_0_rgba(250,239,168,0.14)] overflow-hidden group"
        @mousemove="onPointerMove"
        @mouseleave="onPointerLeave"
      >
        <div class="grid grid-cols-1 lg:grid-cols-12 items-stretch relative z-10">
          <!-- Cột Trái (7/12): Thông Tin Trang Phục Nổi Bật -->
          <div class="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-backrooms-border">
            <div class="space-y-4">
              <div class="flex flex-wrap items-center gap-2.5">
                <span class="px-2.5 py-1 bg-backrooms-yellow text-black text-xs font-bold font-mono uppercase tracking-wider inline-block">
                  {{ localeStore.t('TRANG PHỤC TÂM ĐIỂM MÙA GIẢI', 'SEASON FEATURED SKIN') }}
                </span>
                <span class="px-2 py-0.5 bg-backrooms-dark border border-backrooms-border text-[11px] font-mono text-gray-400 uppercase tracking-wider">
                  KEY: {{ featuredSkin.itemKey }}
                </span>
              </div>

              <h1 class="text-3xl sm:text-4xl lg:text-5xl font-bold font-classic text-white tracking-wide group-hover:text-backrooms-yellow transition-colors">
                {{ featuredSkin.name }}
              </h1>

              <p class="text-sm sm:text-base text-gray-300 leading-relaxed font-sans max-w-2xl">
                {{ featuredSkin.description }}
              </p>
            </div>

            <!-- Thanh Giá & Hành Động -->
            <div class="pt-5 border-t border-backrooms-border/70 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span class="text-[10px] font-mono uppercase tracking-widest text-gray-400 block">
                  {{ localeStore.t('GIÁ NIÊM YẾT', 'LISTED PRICE') }}
                </span>
                <div class="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-backrooms-yellow">
                  {{ formatVND(featuredSkin.price) }}
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2.5">
                <button
                  v-if="!featuredSkin.owned"
                  @click="handleRequestBuy({
                    id: featuredSkin.id,
                    itemKey: featuredSkin.itemKey,
                    name: featuredSkin.name,
                    price: featuredSkin.price,
                    description: featuredSkin.description,
                    imagePlaceholderText: featuredSkin.imagePlaceholderText,
                    imageUrl: getSkinDefaultImage(featuredSkin),
                    version: featuredSkin.version ?? null,
                    updatedAt: featuredSkin.updatedAt || featuredSkin.createdAt || null
                  })"
                  class="tactile-btn px-6 py-2.5 bg-backrooms-yellow hover:bg-white text-black font-bold font-mono text-sm uppercase tracking-wider shadow flex items-center gap-2 cursor-pointer"
                >
                  <CreditCard class="w-4 h-4" />
                  <span>{{ localeStore.t('Sở Hữu Ngay', 'Purchase Now') }}</span>
                </button>
                <div v-else class="px-5 py-2.5 bg-emerald-950/80 border border-emerald-500/80 text-emerald-300 text-sm font-mono font-bold flex items-center gap-2">
                  <Shield class="w-4 h-4" />
                  <span>{{ localeStore.t('ĐÃ CÓ TRONG TỦ ĐỒ', 'IN INVENTORY') }}</span>
                </div>

                <button
                  @click="openItemInspector(featuredSkin)"
                  class="tactile-btn px-4 py-2.5 bg-backrooms-dark hover:border-backrooms-yellow border border-backrooms-border text-gray-200 hover:text-white text-sm font-mono cursor-pointer flex items-center gap-1.5"
                >
                  <Eye class="w-4 h-4 text-backrooms-yellow" />
                  <span>{{ localeStore.t('Chi Tiết', 'Details') }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Cột Phải (5/12): Khung Trưng Bày Ảnh 3:4 -->
          <div class="lg:col-span-5 bg-backrooms-dark/90 p-6 flex items-center justify-center">
            <div
              @click="openItemInspector(featuredSkin)"
              class="w-60 sm:w-72 aspect-[3/4] bg-black border border-backrooms-yellow/45 overflow-hidden shrink-0 shadow-2xl relative group-hover:border-backrooms-yellow transition-colors cursor-pointer"
            >
              <img
                v-if="getSkinDefaultImage(featuredSkin)"
                :src="getSkinDefaultImage(featuredSkin)"
                :alt="featuredSkin.name"
                class="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                @error="handleSkinImageError"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION CATALOG: TẤT CẢ SKIN TRANG PHỤC NHÂN VẬT -->
      <StoreCatalogSection 
        :catalog-items="localizedCatalogItems"
        :ticket-count="myTickets.length"
        @inspect="openItemInspector"
        @buy="handleRequestBuy"
        @open-redeem="handleOpenRedeemModal"
      />
    </template>

    <!-- Modal Đổi Nhân Vật Bằng Vé (Reward Ticket) -->
    <RedeemTicketModal
      :is-open="isRedeemModalOpen"
      :skins="catalogItems"
      :my-tickets="myTickets"
      :initial-item-key="redeemInitialItemKey"
      @close="isRedeemModalOpen = false"
      @redeemed="handleTicketRedeemed"
    />

    <!-- Modal 1: Inspector Chi Tiết Skin -->
    <StoreInspectorModal 
      :inspector="activeInspector"
      @close="closeInspector"
      @buy="handleRequestBuy"
    />

    <!-- Modal 2: Xác Nhận Thông Tin Đơn Hàng Trước Khi Thanh Toán -->
    <StoreConfirmModal
      :is-open="isConfirmModalOpen"
      :item="pendingItem"
      :is-submitting="isCreatingPayment"
      :error-message="confirmError"
      :needs-refresh="confirmNeedsRefresh"
      @close="closeConfirmModal"
      @confirm="handleConfirmOrder"
      @refresh="handleRefreshStore"
    />

    <!-- Modal 3: Cổng Thanh Toán Mã QR Chuyển Khoản -->
    <StorePayOSModal 
      :is-open="isPaymentModalOpen"
      :checkout-item="checkoutItem"
      :checkout-order-code="checkoutOrderCode"
      :checkout-url="checkoutUrl"
      :qr-code="checkoutQrCode"
      :payment-status="paymentStatus"
      :expiry-time="checkoutExpiryTime"
      :payment-note="paymentNote"
      :is-retrying="isCreatingPayment"
      :bin="checkoutBin"
      :account-number="checkoutAccountNumber"
      :account-name="checkoutAccountName"
      :description="checkoutDescription"
      @close="closePaymentModal"
      @success="handlePaymentSuccess"
      @failed="handlePaymentFailed"
      @cancel="handlePaymentCancelled"
      @retry="handleRetryPayment"
    />
  </div>
</template>
