<script setup lang="ts">
import { ref, computed, onMounted, watch, defineAsyncComponent } from 'vue'
import {
  CreditCard,
  ShoppingCart,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  EyeOff
} from 'lucide-vue-next'
import type {
  AdminOrder,
  AdminStoreItem,
  StoreStatsSummary,
  StoreItemPayload
} from '../../types/admin'

import AdminStoreStatsCards from '../../components/admin/AdminStoreStatsCards.vue'
import AdminOrderTable, {
  type AdminOrderStatusFilter,
  type OrderStatusCounts
} from '../../components/admin/AdminOrderTable.vue'
import AdminStoreItemTable from '../../components/admin/AdminStoreItemTable.vue'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal.vue'
import { adminService } from '../../services/adminService'
import { isLocalhost } from '../../utils/env'
import {
  normalizePaymentStatus,
  canAdminCancelOrder
} from '../../utils/paymentStatus'
import { API_ERROR_CODES, getApiErrorMessage, getErrorCode } from '../../utils/apiErrors'
import { sampleAdminOrders, sampleAdminStoreItems } from '../../data/samples'
import { useLocaleStore } from '../../stores/locale'

const AdminOrderDetailModal = defineAsyncComponent(() => import('../../components/admin/AdminOrderDetailModal.vue'))
const AdminStoreItemModal = defineAsyncComponent(() => import('../../components/admin/AdminStoreItemModal.vue'))
const AdminStoreItemDetailModal = defineAsyncComponent(() => import('../../components/admin/AdminStoreItemDetailModal.vue'))

const localeStore = useLocaleStore()

// Quản lý Tab chính: Chỉ 2 Tab (Đơn hàng & Skin trang phục)
const currentTab = ref<'orders' | 'items'>('orders')

// Dữ liệu phản ứng 100% từ Backend API
const orders = ref<AdminOrder[]>([])
const allOrdersSnapshot = ref<AdminOrder[]>([])
const selectedOrderStatus = ref<AdminOrderStatusFilter>('all')
const orderSearchQuery = ref('')
const orderPage = ref(1)
const orderLimit = 10
const orderTotalItems = ref(0)
const orderTotalPages = ref(1)
const storeItems = ref<AdminStoreItem[]>([])
const skinStatusFilter = ref<'all' | 'active' | 'hidden'>('all')
const skinSearchQuery = ref('')
const skinPage = ref(1)
const skinLimit = 12
const skinTotalItems = ref(0)
const skinTotalPages = ref(1)
const serverStoreStats = ref<StoreStatsSummary | null>(null)
const isLoading = ref(true)
const isLoadingOrders = ref(false)
const isLoadingSkins = ref(false)
const isRefreshing = ref(false)

const isOrdersServerPaginated = computed(() => true)

const normalizeOrderItem = (o: any): AdminOrder => {
  const normalized = normalizePaymentStatus(o.paymentStatus || o.status)
  return {
    ...o,
    paymentStatus: normalized,
    status: normalized
  }
}

const filterSampleByStatus = (list: AdminOrder[], status: AdminOrderStatusFilter): AdminOrder[] => {
  if (status === 'all') return list
  return list.filter(o => o.paymentStatus === status)
}

const fetchOrdersByStatus = async (status: AdminOrderStatusFilter = selectedOrderStatus.value) => {
  isLoadingOrders.value = true
  try {
    const search = orderSearchQuery.value.trim() || undefined
    const params: { page: number; limit: number; status?: string; search?: string } = {
      page: orderPage.value,
      limit: orderLimit,
      search
    }
    if (status !== 'all') {
      params.status = status
    }
    const ordersRes = await adminService.getStoreOrders(params)
    const normalizedList = (ordersRes.data?.items || []).map(normalizeOrderItem)
    orderTotalItems.value = ordersRes.data?.totalItems ?? normalizedList.length
    orderTotalPages.value = Math.max(1, ordersRes.data?.totalPages ?? 1)

    if (isLocalhost() && normalizedList.length === 0 && allOrdersSnapshot.value.length === 0 && !search) {
      const sampleNormalized = sampleAdminOrders.map(normalizeOrderItem)
      allOrdersSnapshot.value = sampleNormalized
      orders.value = filterSampleByStatus(sampleNormalized, status)
      orderTotalItems.value = orders.value.length
      orderTotalPages.value = 1
      return
    }

    orders.value = normalizedList
  } catch (err) {
    console.error('Lỗi khi tải danh sách đơn hàng từ máy chủ:', err)
    if (isLocalhost()) {
      const sampleNormalized = sampleAdminOrders.map(normalizeOrderItem)
      if (allOrdersSnapshot.value.length === 0) {
        allOrdersSnapshot.value = sampleNormalized
      }
      orders.value = filterSampleByStatus(sampleNormalized, status)
      orderTotalItems.value = orders.value.length
      orderTotalPages.value = 1
    } else {
      orders.value = []
      orderTotalItems.value = 0
      orderTotalPages.value = 1
    }
  } finally {
    isLoadingOrders.value = false
  }
}

let orderSearchDebounce: ReturnType<typeof setTimeout> | null = null
watch(orderSearchQuery, () => {
  if (orderSearchDebounce) clearTimeout(orderSearchDebounce)
  orderSearchDebounce = setTimeout(() => {
    orderPage.value = 1
    void fetchOrdersByStatus(selectedOrderStatus.value)
  }, 350)
})

const handleOrderPageChange = (page: number) => {
  orderPage.value = page
  void fetchOrdersByStatus(selectedOrderStatus.value)
}

const fetchAdminSkinsList = async () => {
  isLoadingSkins.value = true
  try {
    const res = await adminService.getAdminSkins({
      status: skinStatusFilter.value,
      search: skinSearchQuery.value.trim() || undefined,
      page: skinPage.value,
      limit: skinLimit
    })
    storeItems.value = res.data?.items || []
    skinTotalItems.value = res.data?.pagination?.totalCount ?? storeItems.value.length
    skinTotalPages.value = Math.max(1, res.data?.pagination?.totalPages ?? 1)
    if (isLocalhost() && storeItems.value.length === 0 && !skinSearchQuery.value.trim() && skinStatusFilter.value === 'all') {
      storeItems.value = [...sampleAdminStoreItems]
      skinTotalItems.value = storeItems.value.length
      skinTotalPages.value = 1
    }
  } catch (err) {
    console.error('Lỗi khi tải kho trang phục Admin từ máy chủ:', err)
    if (isLocalhost()) {
      storeItems.value = [...sampleAdminStoreItems]
      skinTotalItems.value = storeItems.value.length
      skinTotalPages.value = 1
    } else {
      storeItems.value = []
      skinTotalItems.value = 0
      skinTotalPages.value = 1
      showToast(
        getApiErrorMessage(err, localeStore.locale, 'Không thể tải danh sách trang phục.', 'Failed to load character skins.'),
        'error'
      )
    }
  } finally {
    isLoadingSkins.value = false
  }
}

let skinSearchDebounce: ReturnType<typeof setTimeout> | null = null
watch(skinSearchQuery, () => {
  if (skinSearchDebounce) clearTimeout(skinSearchDebounce)
  skinSearchDebounce = setTimeout(() => {
    skinPage.value = 1
    fetchAdminSkinsList()
  }, 350)
})

watch(skinStatusFilter, () => {
  skinPage.value = 1
  fetchAdminSkinsList()
})

const handleSkinPageChange = (page: number) => {
  skinPage.value = page
  fetchAdminSkinsList()
}

const loadStoreData = async () => {
  isLoading.value = true
  try {
    const [allOrdersRes, statsRes] = await Promise.all([
      adminService.getStoreOrders({ page: 1, limit: 100 }),
      adminService.getStoreStats().catch(() => null),
      fetchOrdersByStatus(selectedOrderStatus.value),
      fetchAdminSkinsList()
    ])
    if (statsRes?.data) {
      serverStoreStats.value = statsRes.data
    }
    const allNormalized = (allOrdersRes.data?.items || []).map(normalizeOrderItem)
    allOrdersSnapshot.value = allNormalized

    if (isLocalhost() && allOrdersSnapshot.value.length === 0) {
      const sampleNormalized = sampleAdminOrders.map(normalizeOrderItem)
      allOrdersSnapshot.value = sampleNormalized
      orders.value = filterSampleByStatus(sampleNormalized, selectedOrderStatus.value)
    }
  } catch (err) {
    console.error('Lỗi khi tải dữ liệu cửa hàng từ máy chủ:', err)
    if (isLocalhost()) {
      const sampleNormalized = sampleAdminOrders.map(normalizeOrderItem)
      allOrdersSnapshot.value = sampleNormalized
      orders.value = filterSampleByStatus(sampleNormalized, selectedOrderStatus.value)
    } else {
      allOrdersSnapshot.value = []
      orders.value = []
    }
  } finally {
    isLoading.value = false
  }
}

const handleOrderStatusFilterChange = async (status: AdminOrderStatusFilter) => {
  selectedOrderStatus.value = status
  orderPage.value = 1
  await fetchOrdersByStatus(status)
}

onMounted(() => {
  loadStoreData()
})

const refreshData = async () => {
  isRefreshing.value = true
  try {
    await loadStoreData()
  } finally {
    isRefreshing.value = false
  }
}

// Toast thông báo Admin
const toastMessage = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
let toastTimer: any = null

const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 4000)
}

// Thống kê động (tính trên toàn bộ đơn hàng để không bị lệch khi đổi tab lọc)
const storeStats = computed<StoreStatsSummary>(() => {
  const source = allOrdersSnapshot.value.length > 0 ? allOrdersSnapshot.value : orders.value
  const successOrders = source.filter(o => o.paymentStatus === 'success')
  const pendingOrders = source.filter(o => o.paymentStatus === 'pending')
  const failedOrders = source.filter(o => o.paymentStatus === 'failed')
  const cancelledOrders = source.filter(o => o.paymentStatus === 'cancel')
  const activeItems = storeItems.value.filter(i => i.status === 'active').length

  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000
  const sumWithinDays = (days: number) => {
    const cutoff = now - days * dayMs
    return successOrders.reduce((sum, o) => {
      const t = new Date(o.paidAt || o.createdAt).getTime()
      return !isNaN(t) && t >= cutoff ? sum + o.amount : sum
    }, 0)
  }

  return {
    totalRevenue: serverStoreStats.value?.totalRevenue ?? successOrders.reduce((sum, o) => sum + o.amount, 0),
    revenue7d: sumWithinDays(7),
    revenue30d: sumWithinDays(30),
    successOrdersCount: successOrders.length,
    pendingOrdersCount: pendingOrders.length,
    failedOrdersCount: failedOrders.length,
    cancelledOrdersCount: cancelledOrders.length,
    activeProductsCount: serverStoreStats.value?.activeSkinsCount ?? activeItems
  }
})

const orderStatusCounts = computed<OrderStatusCounts>(() => {
  const source = allOrdersSnapshot.value
  const base: OrderStatusCounts = {
    all: source.length,
    success: source.filter(o => o.paymentStatus === 'success').length,
    pending: source.filter(o => o.paymentStatus === 'pending').length,
    cancel: source.filter(o => o.paymentStatus === 'cancel').length,
    failed: source.filter(o => o.paymentStatus === 'failed').length
  }
  if (selectedOrderStatus.value !== 'all' && !orderSearchQuery.value.trim()) {
    base[selectedOrderStatus.value] = orderTotalItems.value
  }
  return base
})

// ==========================================
// Quản lý Modal & Thao Tác Đơn Hàng (Orders)
// ==========================================
const isDetailModalOpen = ref(false)
const selectedOrderForDetail = ref<AdminOrder | null>(null)
const orderPendingCancel = ref<AdminOrder | null>(null)
const cancelOrderNote = ref('')
const isCancellingOrder = ref(false)

const handleViewOrderDetail = (order: AdminOrder) => {
  selectedOrderForDetail.value = order
  isDetailModalOpen.value = true
}

const requestCancelOrder = (orderId: string) => {
  const target =
    orders.value.find(o => o.id === orderId) ||
    allOrdersSnapshot.value.find(o => o.id === orderId) ||
    null
  if (!target) return
  if (!canAdminCancelOrder(target)) {
    showToast(
      localeStore.t(
        'Đơn hàng đã hết hạn hoặc không còn ở trạng thái chờ xử lý.',
        'Order has expired or is no longer pending.'
      ),
      'error'
    )
    void loadStoreData()
    return
  }
  cancelOrderNote.value = ''
  orderPendingCancel.value = target
}

const closeCancelConfirm = () => {
  if (!isCancellingOrder.value) {
    orderPendingCancel.value = null
    cancelOrderNote.value = ''
  }
}

const confirmCancelOrder = async () => {
  const target = orderPendingCancel.value
  if (!target) return

  isCancellingOrder.value = true
  try {
    const trimmedNote = cancelOrderNote.value.trim()
    await adminService.cancelStoreOrder(target.id, trimmedNote || undefined)
    target.paymentStatus = 'cancel'
    target.status = 'cancel'
    target.note = trimmedNote || localeStore.t('Đơn hàng bị hủy thủ công bởi Quản trị viên.', 'Manually cancelled by Admin.')
    showToast(
      localeStore.t(
        `Đã hủy giao dịch #${target.orderCode} (${target.id})`,
        `Cancelled order #${target.orderCode} (${target.id})`
      ),
      'info'
    )
    orderPendingCancel.value = null
    cancelOrderNote.value = ''
    if (isDetailModalOpen.value) {
      isDetailModalOpen.value = false
    }
    await loadStoreData()
  } catch (err: any) {
    console.error('Lỗi khi hủy đơn hàng qua API:', err)
    const status = err?.status || err?.response?.status
    const code = getErrorCode(err)
    if (status === 404) {
      showToast(
        localeStore.t(
          'Không tìm thấy đơn hàng này trong hệ thống (404).',
          'Order not found in the system (404).'
        ),
        'error'
      )
    } else if (status === 409 || code === API_ERROR_CODES.ORDER_ALREADY_TERMINAL) {
      showToast(
        localeStore.t(
          'Đơn hàng đã chuyển sang trạng thái kết thúc (đã thanh toán, hết hạn hoặc đã hủy trước đó) — không thể hủy.',
          'Order is already in a terminal state (paid, expired, or cancelled) and cannot be cancelled.'
        ),
        'error'
      )
    } else {
      showToast(
        getApiErrorMessage(
          err,
          localeStore.locale,
          'Không thể hủy đơn hàng. Vui lòng thử lại.',
          'Failed to cancel order. Please try again.'
        ),
        'error'
      )
    }
    orderPendingCancel.value = null
    cancelOrderNote.value = ''
    if (isDetailModalOpen.value) {
      isDetailModalOpen.value = false
    }
    await loadStoreData()
  } finally {
    isCancellingOrder.value = false
  }
}

// ==========================================
// Quản lý Skin Trang Phục (Character Skins)
// ==========================================
const isItemModalOpen = ref(false)
const selectedItemForEdit = ref<AdminStoreItem | null>(null)
const isSavingSkin = ref(false)
const isItemDetailModalOpen = ref(false)
const selectedItemForDetail = ref<AdminStoreItem | null>(null)
const togglingSkinIds = ref<Set<string>>(new Set())

const handleViewItemDetail = (item: AdminStoreItem) => {
  selectedItemForDetail.value = item
  isItemDetailModalOpen.value = true
}

const handleCreateItem = () => {
  selectedItemForEdit.value = null
  isItemModalOpen.value = true
}

const handleEditItem = (item: AdminStoreItem) => {
  selectedItemForEdit.value = item
  isItemModalOpen.value = true
}

const handleSaveItem = async (payload: StoreItemPayload) => {
  if (isSavingSkin.value) return
  isSavingSkin.value = true
  const normalizedKey = payload.itemKey.trim().toLowerCase()
  const normalizedImages = (payload.imageUrls && payload.imageUrls.length > 0
    ? payload.imageUrls
    : payload.imageUrl
      ? [payload.imageUrl]
      : []
  ).map(u => u.trim()).filter(Boolean).slice(0, 4)
  const defaultImageUrl = normalizedImages[0] || ''

  try {
    if (payload.id) {
      // Chỉnh sửa item đã có
      const updateBody: StoreItemPayload = {
        ...payload,
        itemKey: normalizedKey,
        imageUrl: defaultImageUrl,
        imageUrls: normalizedImages
      }

      await adminService.updateSkin(payload.id, updateBody)
      showToast(localeStore.t(`Đã cập nhật trang phục "${payload.name}"`, `Updated skin "${payload.name}"`))
      isItemModalOpen.value = false
      await Promise.all([fetchAdminSkinsList(), adminService.getStoreStats().then(r => { if (r.data) serverStoreStats.value = r.data }).catch(() => {})])
    } else {
      // Thêm skin mới
      const newItem: Partial<AdminStoreItem> = {
        itemKey: normalizedKey,
        name: payload.name,
        category: 'outfit',
        rarity: payload.rarity,
        price: payload.price,
        description: payload.description,
        imageUrl: defaultImageUrl,
        imageUrls: normalizedImages,
        imagePlaceholderText: payload.name.slice(0, 15),
        features: ['Thay đổi ngoại hình nhân vật', 'Hiệu ứng âm thanh bước chân riêng biệt'],
        status: payload.status,
        sortOrder: payload.sortOrder ?? 0
      }

      await adminService.createSkin(newItem)
      showToast(
        localeStore.t(
          `Đã thêm mới trang phục "${payload.name}" vào cửa hàng!`,
          `Added new skin "${payload.name}" to store!`
        )
      )
      isItemModalOpen.value = false
      await Promise.all([fetchAdminSkinsList(), adminService.getStoreStats().then(r => { if (r.data) serverStoreStats.value = r.data }).catch(() => {})])
    }
  } catch (err: any) {
    console.error('Lỗi khi lưu skin qua API:', err)
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        payload.id
          ? 'Không thể cập nhật trang phục. Vui lòng kiểm tra lại dữ liệu.'
          : 'Không thể tạo trang phục mới. Vui lòng kiểm tra mã vật phẩm hoặc hình ảnh.',
        payload.id
          ? 'Failed to update skin. Please check your input and try again.'
          : 'Failed to create new skin. Please check item key or images.'
      ),
      'error'
    )
  } finally {
    isSavingSkin.value = false
  }
}

const handleToggleItemStatus = async (itemId: string) => {
  if (togglingSkinIds.value.has(itemId)) return
  const item = storeItems.value.find(i => i.id === itemId)
  if (!item) return

  togglingSkinIds.value.add(itemId)
  const prevStatus = item.status
  const nextStatus = prevStatus === 'active' ? 'hidden' : 'active'
  item.status = nextStatus
  try {
    const res = await adminService.updateSkinStatus(itemId, nextStatus)
    if (res.data?.version !== undefined) {
      item.version = res.data.version
    }
    showToast(
      item.status === 'active'
        ? localeStore.t(`Đã mở bán trang phục "${item.name}"`, `Published skin "${item.name}"`)
        : localeStore.t(`Đã tạm ẩn trang phục "${item.name}" khỏi cửa hàng`, `Hid skin "${item.name}" from store`),
      'info'
    )
    void adminService.getStoreStats().then(r => { if (r.data) serverStoreStats.value = r.data }).catch(() => {})
  } catch (err: any) {
    item.status = prevStatus
    console.error('Lỗi khi cập nhật trạng thái skin qua API:', err)
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể cập nhật trạng thái trang phục. Vui lòng thử lại.',
        'Failed to update skin status. Please try again.'
      ),
      'error'
    )
  } finally {
    togglingSkinIds.value.delete(itemId)
  }
}

const itemPendingDelete = ref<AdminStoreItem | null>(null)
const isDeletingSkin = ref(false)
const skinHasSalesConflictItem = ref<AdminStoreItem | null>(null)
const isSwitchingToHidden = ref(false)

const handleDeleteItem = (itemId: string) => {
  const item = storeItems.value.find(i => i.id === itemId)
  if (!item) return
  if (item.itemKey?.toLowerCase() === 'kane') {
    showToast(
      localeStore.t(
        'Nhân vật mặc định "kane" được bảo vệ và không thể xóa.',
        'Default character "kane" is protected and cannot be deleted.'
      ),
      'error'
    )
    return
  }
  itemPendingDelete.value = item
}

const confirmDeleteItem = async () => {
  const item = itemPendingDelete.value
  if (!item || isDeletingSkin.value) return
  isDeletingSkin.value = true
  try {
    await adminService.deleteSkin(item.id)
    showToast(localeStore.t(`Đã xóa trang phục "${item.name}"`, `Deleted skin "${item.name}"`), 'info')
    itemPendingDelete.value = null
    await Promise.all([fetchAdminSkinsList(), adminService.getStoreStats().then(r => { if (r.data) serverStoreStats.value = r.data }).catch(() => {})])
  } catch (err: any) {
    console.error('Lỗi khi xóa skin qua API:', err)
    const code = getErrorCode(err)
    const status = err?.status || err?.response?.status
    if (status === 409 || code === API_ERROR_CODES.SKIN_HAS_SALES) {
      itemPendingDelete.value = null
      skinHasSalesConflictItem.value = item
      return
    }
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể xóa trang phục. Vui lòng thử lại.',
        'Failed to delete skin. Please try again.'
      ),
      'error'
    )
  } finally {
    isDeletingSkin.value = false
  }
}

const confirmSwitchConflictSkinToHidden = async () => {
  const item = skinHasSalesConflictItem.value
  if (!item) return
  isSwitchingToHidden.value = true
  try {
    await adminService.updateSkinStatus(item.id, 'hidden')
    showToast(
      localeStore.t(
        `Đã chuyển trang phục "${item.name}" sang trạng thái TẠM ẨN.`,
        `Switched skin "${item.name}" to HIDDEN.`
      ),
      'info'
    )
    skinHasSalesConflictItem.value = null
    await fetchAdminSkinsList()
  } catch (err) {
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể chuyển trạng thái trang phục.',
        'Failed to update skin status.'
      ),
      'error'
    )
  } finally {
    isSwitchingToHidden.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Toast Notification Banner -->
    <transition
      enter-active-class="transform ease-out duration-300 transition"
      enter-from-class="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
      enter-to-class="translate-y-0 opacity-100 sm:translate-x-0"
      leave-active-class="transition ease-in duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="toastMessage"
        :class="[
          'fixed bottom-6 right-6 z-[80] p-4 rounded-lg border shadow-xl flex items-center gap-3 font-mono text-xs max-w-md',
          toastMessage.type === 'success' ? 'bg-emerald-950 border-emerald-500 text-emerald-200' :
          toastMessage.type === 'error' ? 'bg-red-950 border-red-500 text-red-200' :
          'bg-sky-950 border-sky-500 text-sky-200'
        ]"
      >
        <CheckCircle v-if="toastMessage.type === 'success'" class="w-5 h-5 text-emerald-400 shrink-0" />
        <AlertCircle
          v-else
          class="w-5 h-5 shrink-0"
          :class="toastMessage.type === 'error' ? 'text-red-400' : 'text-sky-400'"
        />
        <span>{{ toastMessage.text }}</span>
      </div>
    </transition>

    <!-- Page Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#222732]">
      <h1 class="text-2xl font-bold tracking-wider text-white uppercase flex items-center gap-2.5">
        <component :is="currentTab === 'orders' ? CreditCard : ShoppingCart" class="w-6 h-6 text-amber-400" />
        <span>
          {{
            currentTab === 'orders'
              ? localeStore.t('QUẢN LÝ ĐƠN HÀNG & GIAO DỊCH', 'ORDERS & TRANSACTIONS')
              : localeStore.t('QUẢN LÝ CỬA HÀNG', 'STORE MANAGEMENT')
          }}
        </span>
      </h1>

      <!-- Navigation Tabs + Refresh Button -->
      <div class="flex flex-wrap items-center gap-2.5">
        <button
          @click="refreshData"
          :disabled="isRefreshing"
          class="flex items-center gap-2 px-3 py-1.5 bg-[#171b26] hover:bg-[#222736] border border-[#262c3d] text-slate-200 text-xs font-medium rounded transition disabled:opacity-50 cursor-pointer shadow-sm"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRefreshing }" />
          <span>{{ isRefreshing ? localeStore.t('Đang đồng bộ...', 'Syncing...') : localeStore.t('Làm mới dữ liệu', 'Refresh') }}</span>
        </button>

        <div class="flex items-center bg-[#11141c] border border-[#222732] rounded-lg p-1">
          <!-- Tab 1: Đơn Hàng -->
          <button
            @click="currentTab = 'orders'"
            :class="[
              'px-3.5 py-1.5 rounded text-xs font-mono font-medium transition-colors flex items-center gap-1.5 cursor-pointer',
              currentTab === 'orders'
                ? 'bg-amber-400 text-black font-bold shadow-md shadow-amber-400/20'
                : 'text-zinc-400 hover:text-white'
            ]"
          >
            <CreditCard class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('ĐƠN HÀNG', 'ORDERS') }}</span>
            <span
              v-if="storeStats.pendingOrdersCount > 0"
              :class="[
                'px-1.5 py-0.2 rounded-full text-[10px]',
                currentTab === 'orders' ? 'bg-black/30 text-black' : 'bg-amber-950 text-amber-300 animate-pulse'
              ]"
            >
              {{ storeStats.pendingOrdersCount }}
            </span>
          </button>

          <!-- Tab 2: Cửa Hàng -->
          <button
            @click="currentTab = 'items'"
            :class="[
              'px-3.5 py-1.5 rounded text-xs font-mono font-medium transition-colors flex items-center gap-1.5 cursor-pointer',
              currentTab === 'items'
                ? 'bg-amber-400 text-black font-bold shadow-md shadow-amber-400/20'
                : 'text-zinc-400 hover:text-white'
            ]"
          >
            <ShoppingCart class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('CỬA HÀNG', 'STORE') }}</span>
            <span class="text-[10px] opacity-70">({{ skinTotalItems || storeItems.length }})</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 4 KPI Summary Cards (Chỉ hiển thị ở tab Đơn Hàng) -->
    <AdminStoreStatsCards v-if="currentTab === 'orders'" :stats="storeStats" />

    <!-- Main Content Tab Switcher -->
    <div class="mt-6">
      <!-- TAB 1: ĐƠN HÀNG & GIAO DỊCH -->
      <div v-if="currentTab === 'orders'">
        <AdminOrderTable
          :orders="orders"
          :is-loading="isLoading || isLoadingOrders"
          :selected-status="selectedOrderStatus"
          :status-counts="orderStatusCounts"
          :server-pagination="isOrdersServerPaginated"
          :current-page="orderPage"
          :total-pages="orderTotalPages"
          :total-items="orderTotalItems"
          v-model:search-query="orderSearchQuery"
          @update:current-page="handleOrderPageChange"
          @statusChange="handleOrderStatusFilterChange"
          @viewDetail="handleViewOrderDetail"
          @cancelOrder="requestCancelOrder"
        />
      </div>

      <!-- TAB 2: SKIN TRANG PHỤC NHÂN VẬT -->
      <div v-else-if="currentTab === 'items'">
        <AdminStoreItemTable
          :items="storeItems"
          :is-loading="isLoading || isLoadingSkins"
          :server-pagination="true"
          :current-page="skinPage"
          :total-pages="skinTotalPages"
          :total-items="skinTotalItems"
          v-model:search-query="skinSearchQuery"
          v-model:status-filter="skinStatusFilter"
          @update:current-page="handleSkinPageChange"
          @createItem="handleCreateItem"
          @viewDetail="handleViewItemDetail"
          @editItem="handleEditItem"
          @toggleStatus="handleToggleItemStatus"
          @deleteItem="handleDeleteItem"
        />
      </div>
    </div>

    <!-- Modals -->
    <!-- 1. Hóa Đơn Chi Tiết -->
    <AdminOrderDetailModal
      :isOpen="isDetailModalOpen"
      :order="selectedOrderForDetail"
      @close="isDetailModalOpen = false"
      @cancel="requestCancelOrder"
    />

    <!-- 2. Modal Xác Nhận Hủy Đơn Pending -->
    <div
      v-if="orderPendingCancel"
      class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-md w-full p-5 space-y-4 shadow-2xl">
        <div class="space-y-1.5">
          <h3 class="text-base font-bold text-white">{{ localeStore.t('Xác nhận hủy đơn hàng', 'Confirm Order Cancellation') }}</h3>
          <p class="text-xs text-zinc-400 leading-relaxed">
            {{ localeStore.t('Bạn có chắc chắn muốn hủy giao dịch đang chờ', 'Are you sure you want to cancel pending order') }} <strong class="text-amber-400 font-mono">#{{ orderPendingCancel.orderCode }}</strong> {{ localeStore.t('của người chơi', 'for user') }} <strong class="text-white">{{ orderPendingCancel.username }}</strong>? {{ localeStore.t('Hành động này không thể hoàn tác.', 'This action cannot be undone.') }}
          </p>
        </div>

        <div class="space-y-1.5">
          <label class="block text-[11px] font-mono uppercase text-zinc-400">
            {{ localeStore.t('Ghi chú lý do hủy (tùy chọn):', 'Cancellation reason note (optional):') }}
          </label>
          <input
            v-model="cancelOrderNote"
            type="text"
            maxlength="200"
            :placeholder="localeStore.t('VD: Khách hàng yêu cầu hủy đơn...', 'e.g. Customer requested cancellation...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded px-3 py-2 text-xs text-zinc-200 focus:border-amber-400 focus:outline-none placeholder-zinc-500"
          />
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-[#222732]">
          <button
            type="button"
            @click="closeCancelConfirm"
            :disabled="isCancellingOrder"
            class="px-4 py-2 rounded text-xs font-mono font-medium bg-[#1c2230] text-zinc-300 hover:text-white hover:bg-[#262c3b] transition cursor-pointer disabled:opacity-50"
          >
            {{ localeStore.t('Đóng', 'Close') }}
          </button>
          <button
            type="button"
            @click="confirmCancelOrder"
            :disabled="isCancellingOrder"
            class="px-4 py-2 rounded text-xs font-mono font-bold bg-red-600 hover:bg-red-500 text-white transition cursor-pointer disabled:opacity-50"
          >
            {{ isCancellingOrder ? localeStore.t('Đang hủy...', 'Cancelling...') : localeStore.t('Xác nhận hủy đơn', 'Confirm Cancel') }}
          </button>
        </div>
      </div>
    </div>

    <!-- 2. Thêm / Sửa Skin Trang Phục -->
    <AdminStoreItemModal
      :isOpen="isItemModalOpen"
      :item="selectedItemForEdit"
      :is-saving="isSavingSkin"
      @close="!isSavingSkin && (isItemModalOpen = false)"
      @save="handleSaveItem"
    />

    <!-- 2b. Xem Chi Tiết Skin Trang Phục (Không có phần thanh toán) -->
    <AdminStoreItemDetailModal
      :isOpen="isItemDetailModalOpen"
      :item="selectedItemForDetail"
      @close="isItemDetailModalOpen = false"
      @edit="handleEditItem"
    />

    <!-- 3. Xác Nhận Xóa Skin -->
    <AdminConfirmModal
      :is-open="!!itemPendingDelete"
      :is-loading="isDeletingSkin"
      :title="localeStore.t('Xác nhận xóa trang phục', 'Confirm Delete Skin')"
      :message="localeStore.t(
        `Bạn có chắc chắn muốn xóa trang phục '${itemPendingDelete?.name || ''}'? Hành động này không thể hoàn tác.`,
        `Are you sure you want to delete skin '${itemPendingDelete?.name || ''}'? This action cannot be undone.`
      )"
      @close="!isDeletingSkin && (itemPendingDelete = null)"
      @confirm="confirmDeleteItem"
    />

    <!-- 4. Modal 409 SKIN_HAS_SALES: Gợi ý chuyển sang TẠM ẨN thay vì xóa cứng -->
    <div
      v-if="skinHasSalesConflictItem"
      class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div class="bg-[#11141c] border border-amber-500/40 rounded-lg max-w-md w-full p-5 space-y-4 shadow-2xl">
        <div class="space-y-1.5">
          <h3 class="text-base font-bold text-amber-400 flex items-center gap-2">
            <AlertCircle class="w-5 h-5 shrink-0" />
            <span>{{ localeStore.t('Không thể xóa trang phục đã có giao dịch', 'Cannot Delete Skin With Sales') }}</span>
          </h3>
          <p class="text-xs text-zinc-300 leading-relaxed">
            {{
              localeStore.t(
                `Trang phục "${skinHasSalesConflictItem.name}" (${skinHasSalesConflictItem.itemKey}) đã có lịch sử người chơi mua/sở hữu nên hệ thống bảo vệ dữ liệu không cho phép xóa cứng. Bạn có muốn chuyển trang phục này sang trạng thái TẠM ẨN (hidden) để ngừng bán trên Store không?`,
                `Skin "${skinHasSalesConflictItem.name}" (${skinHasSalesConflictItem.itemKey}) already has sales history and cannot be permanently deleted. Would you like to switch it to HIDDEN to stop selling it in the Store?`
              )
            }}
          </p>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-[#222732]">
          <button
            type="button"
            @click="skinHasSalesConflictItem = null"
            :disabled="isSwitchingToHidden"
            class="px-4 py-2 rounded text-xs font-mono font-medium bg-[#1c2230] text-zinc-300 hover:text-white hover:bg-[#262c3b] transition cursor-pointer disabled:opacity-50"
          >
            {{ localeStore.t('Để sau', 'Cancel') }}
          </button>
          <button
            type="button"
            @click="confirmSwitchConflictSkinToHidden"
            :disabled="isSwitchingToHidden || skinHasSalesConflictItem.status === 'hidden'"
            class="px-4 py-2 rounded text-xs font-mono font-bold bg-amber-400 hover:bg-amber-300 text-black transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <EyeOff class="w-3.5 h-3.5" />
            <span>
              {{
                skinHasSalesConflictItem.status === 'hidden'
                  ? localeStore.t('Đã ở trạng thái Tạm ẩn', 'Already Hidden')
                  : isSwitchingToHidden
                    ? localeStore.t('Đang xử lý...', 'Switching...')
                    : localeStore.t('Chuyển sang Tạm ẩn', 'Switch to Hidden')
              }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
