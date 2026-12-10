<script setup lang="ts">
import { ref, computed, onMounted, defineAsyncComponent } from 'vue'
import {
  CreditCard,
  ShoppingCart,
  CheckCircle,
  AlertCircle,
  RefreshCw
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
import { storeService } from '../../services/storeService'
import { isLocalhost } from '../../utils/env'
import {
  normalizePaymentStatus,
  canAdminCancelOrder
} from '../../utils/paymentStatus'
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
const storeItems = ref<AdminStoreItem[]>([])
const isLoading = ref(true)
const isLoadingOrders = ref(false)
const isRefreshing = ref(false)

const normalizeOrderItem = (o: any): AdminOrder => {
  const normalized = normalizePaymentStatus(o.paymentStatus || o.status)
  return {
    ...o,
    paymentStatus: normalized,
    status: normalized
  }
}

const sortOrdersByCreatedAtDesc = (list: AdminOrder[]): AdminOrder[] => {
  return [...list].sort((a, b) => {
    const ta = new Date(a.createdAt).getTime() || 0
    const tb = new Date(b.createdAt).getTime() || 0
    return tb - ta
  })
}

const filterSampleByStatus = (list: AdminOrder[], status: AdminOrderStatusFilter): AdminOrder[] => {
  if (status === 'all') return list
  if (status === 'failed') {
    return list.filter(o => o.paymentStatus === 'failed' || o.paymentStatus === 'cancel')
  }
  return list.filter(o => o.paymentStatus === status)
}

const fetchOrdersByStatus = async (status: AdminOrderStatusFilter = selectedOrderStatus.value) => {
  isLoadingOrders.value = true
  try {
    let normalizedList: AdminOrder[] = []
    if (status === 'failed') {
      // Tab 'Thất bại' gom cả đơn 'failed' và đơn 'cancel' (Admin hủy)
      const [failedRes, cancelRes] = await Promise.all([
        adminService.getStoreOrders({ limit: 100, status: 'failed' }),
        adminService.getStoreOrders({ limit: 100, status: 'cancel' })
      ])
      const merged = [
        ...(failedRes.data?.items || []).map(normalizeOrderItem),
        ...(cancelRes.data?.items || []).map(normalizeOrderItem)
      ]
      normalizedList = sortOrdersByCreatedAtDesc(merged)
    } else {
      const params: { limit: number; status?: string } = { limit: 100 }
      if (status !== 'all') {
        params.status = status
      }
      const ordersRes = await adminService.getStoreOrders(params)
      normalizedList = (ordersRes.data?.items || []).map(normalizeOrderItem)
    }

    if (isLocalhost() && normalizedList.length === 0 && allOrdersSnapshot.value.length === 0) {
      const sampleNormalized = sampleAdminOrders.map(normalizeOrderItem)
      allOrdersSnapshot.value = sampleNormalized
      orders.value = filterSampleByStatus(sampleNormalized, status)
      return
    }

    orders.value = normalizedList
    if (status === 'all') {
      allOrdersSnapshot.value = normalizedList
    }
  } catch (err) {
    console.error('Lỗi khi tải danh sách đơn hàng từ máy chủ:', err)
    if (isLocalhost()) {
      const sampleNormalized = sampleAdminOrders.map(normalizeOrderItem)
      if (allOrdersSnapshot.value.length === 0) {
        allOrdersSnapshot.value = sampleNormalized
      }
      orders.value = filterSampleByStatus(sampleNormalized, status)
    } else {
      orders.value = []
    }
  } finally {
    isLoadingOrders.value = false
  }
}

const loadStoreData = async () => {
  isLoading.value = true
  try {
    const status = selectedOrderStatus.value
    const [allOrdersRes, skinsRes] = await Promise.all([
      adminService.getStoreOrders({ limit: 100 }),
      storeService.getSkins()
    ])
    const allNormalized = (allOrdersRes.data?.items || []).map(normalizeOrderItem)
    allOrdersSnapshot.value = allNormalized

    if (status === 'all') {
      orders.value = allNormalized
    } else if (status === 'failed') {
      const [failedRes, cancelRes] = await Promise.all([
        adminService.getStoreOrders({ limit: 100, status: 'failed' }),
        adminService.getStoreOrders({ limit: 100, status: 'cancel' })
      ])
      orders.value = sortOrdersByCreatedAtDesc([
        ...(failedRes.data?.items || []).map(normalizeOrderItem),
        ...(cancelRes.data?.items || []).map(normalizeOrderItem)
      ])
    } else {
      const filteredRes = await adminService.getStoreOrders({ limit: 100, status })
      orders.value = (filteredRes.data?.items || []).map(normalizeOrderItem)
    }

    storeItems.value = (skinsRes.data as any) || []
    if (isLocalhost()) {
      if (allOrdersSnapshot.value.length === 0) {
        const sampleNormalized = sampleAdminOrders.map(normalizeOrderItem)
        allOrdersSnapshot.value = sampleNormalized
        orders.value = filterSampleByStatus(sampleNormalized, status)
      }
      if (storeItems.value.length === 0) storeItems.value = [...sampleAdminStoreItems]
    }
  } catch (err) {
    console.error('Lỗi khi tải dữ liệu cửa hàng từ máy chủ:', err)
    if (isLocalhost()) {
      const sampleNormalized = sampleAdminOrders.map(normalizeOrderItem)
      allOrdersSnapshot.value = sampleNormalized
      orders.value = filterSampleByStatus(sampleNormalized, selectedOrderStatus.value)
      storeItems.value = [...sampleAdminStoreItems]
    } else {
      allOrdersSnapshot.value = []
      orders.value = []
      storeItems.value = []
    }
  } finally {
    isLoading.value = false
  }
}

const handleOrderStatusFilterChange = async (status: AdminOrderStatusFilter) => {
  selectedOrderStatus.value = status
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
    totalRevenue: successOrders.reduce((sum, o) => sum + o.amount, 0),
    revenue7d: sumWithinDays(7),
    revenue30d: sumWithinDays(30),
    successOrdersCount: successOrders.length,
    pendingOrdersCount: pendingOrders.length,
    failedOrdersCount: failedOrders.length,
    cancelledOrdersCount: cancelledOrders.length,
    activeProductsCount: activeItems
  }
})

const orderStatusCounts = computed<OrderStatusCounts>(() => {
  const source = allOrdersSnapshot.value
  const base: OrderStatusCounts = {
    all: source.length,
    success: source.filter(o => o.paymentStatus === 'success').length,
    pending: source.filter(o => o.paymentStatus === 'pending').length,
    failed: source.filter(o => o.paymentStatus === 'failed' || o.paymentStatus === 'cancel').length
  }
  if (selectedOrderStatus.value !== 'all') {
    base[selectedOrderStatus.value] = orders.value.length
  }
  return base
})

// ==========================================
// Quản lý Modal & Thao Tác Đơn Hàng (Orders)
// ==========================================
const isDetailModalOpen = ref(false)
const selectedOrderForDetail = ref<AdminOrder | null>(null)
const orderPendingCancel = ref<AdminOrder | null>(null)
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
  orderPendingCancel.value = target
}

const closeCancelConfirm = () => {
  if (!isCancellingOrder.value) {
    orderPendingCancel.value = null
  }
}

const confirmCancelOrder = async () => {
  const target = orderPendingCancel.value
  if (!target) return

  isCancellingOrder.value = true
  try {
    await adminService.cancelStoreOrder(target.id)
    target.paymentStatus = 'cancel'
    target.status = 'cancel'
    target.note = 'Đơn hàng bị hủy thủ công bởi Quản trị viên.'
    showToast(
      localeStore.t(
        `Đã hủy giao dịch #${target.orderCode} (${target.id})`,
        `Cancelled order #${target.orderCode} (${target.id})`
      ),
      'info'
    )
    orderPendingCancel.value = null
    if (isDetailModalOpen.value) {
      isDetailModalOpen.value = false
    }
    await loadStoreData()
  } catch (err: any) {
    console.error('Lỗi khi hủy đơn hàng qua API:', err)
    const isExpiredOrNotFound = err?.status === 404 || err?.response?.status === 404
    showToast(
      isExpiredOrNotFound
        ? localeStore.t(
            'Đơn hàng đã hết hạn hoặc không còn ở trạng thái chờ xử lý.',
            'Order has expired or is no longer pending.'
          )
        : err?.message ||
          localeStore.t(
            'Đơn hàng đã hết hạn hoặc không còn ở trạng thái chờ xử lý.',
            'Order has expired or is no longer pending.'
          ),
      'error'
    )
    orderPendingCancel.value = null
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
const isItemDetailModalOpen = ref(false)
const selectedItemForDetail = ref<AdminStoreItem | null>(null)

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
  const normalizedKey = payload.itemKey.trim().toLowerCase()
  const normalizedImages = (payload.imageUrls && payload.imageUrls.length > 0
    ? payload.imageUrls
    : payload.imageUrl
      ? [payload.imageUrl]
      : []
  ).map(u => u.trim()).filter(Boolean).slice(0, 4)
  const defaultImageUrl = normalizedImages[0] || ''

  if (payload.id) {
    // Chỉnh sửa item đã có
    const updateBody: StoreItemPayload = {
      ...payload,
      itemKey: normalizedKey,
      imageUrl: defaultImageUrl,
      imageUrls: normalizedImages
    }

    try {
      const res = await adminService.updateSkin(payload.id, updateBody)
      const idx = storeItems.value.findIndex(i => i.id === payload.id)
      if (idx !== -1) {
        storeItems.value[idx] = {
          ...storeItems.value[idx],
          ...(res.data || {}),
          name: res.data?.name || payload.name,
          itemKey: res.data?.itemKey || normalizedKey,
          category: 'outfit',
          rarity: payload.rarity,
          price: res.data?.price ?? payload.price,
          description: res.data?.description || payload.description,
          imageUrl: res.data?.imageUrl || defaultImageUrl,
          imageUrls: res.data?.imageUrls || normalizedImages,
          status: res.data?.status || payload.status
        }
      }
      showToast(localeStore.t(`Đã cập nhật trang phục "${payload.name}"`, `Updated skin "${payload.name}"`))
      isItemModalOpen.value = false
    } catch (err: any) {
      console.error('Lỗi khi cập nhật skin qua API:', err)
      showToast(
        err?.message ||
          localeStore.t(
            'Không thể cập nhật trang phục. Vui lòng kiểm tra lại dữ liệu.',
            'Failed to update skin. Please check your input and try again.'
          ),
        'error'
      )
    }
  } else {
    // Thêm skin mới
    const newItem: AdminStoreItem = {
      id: `skin-${Date.now().toString().slice(-4)}`,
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
      salesCount: 0,
      revenue: 0
    }

    try {
      const res = await adminService.createSkin(newItem)
      const createdItem: AdminStoreItem = {
        ...newItem,
        ...(res.data || {}),
        id: res.data?.id || newItem.id
      }
      storeItems.value.unshift(createdItem)
      showToast(
        localeStore.t(
          `Đã thêm mới trang phục "${payload.name}" vào cửa hàng!`,
          `Added new skin "${payload.name}" to store!`
        )
      )
      isItemModalOpen.value = false
    } catch (err: any) {
      console.error('Lỗi khi tạo skin qua API:', err)
      showToast(
        err?.message ||
          localeStore.t(
            'Không thể tạo trang phục mới. Vui lòng kiểm tra mã vật phẩm hoặc hình ảnh.',
            'Failed to create new skin. Please check item key or images.'
          ),
        'error'
      )
    }
  }
}

const handleToggleItemStatus = async (itemId: string) => {
  const item = storeItems.value.find(i => i.id === itemId)
  if (!item) return

  const prevStatus = item.status
  const nextStatus = prevStatus === 'active' ? 'hidden' : 'active'
  item.status = nextStatus
  try {
    await adminService.updateSkinStatus(itemId, nextStatus)
    showToast(
      item.status === 'active'
        ? localeStore.t(`Đã mở bán trang phục "${item.name}"`, `Published skin "${item.name}"`)
        : localeStore.t(`Đã tạm ẩn trang phục "${item.name}" khỏi cửa hàng`, `Hid skin "${item.name}" from store`),
      'info'
    )
  } catch (err: any) {
    item.status = prevStatus
    console.error('Lỗi khi cập nhật trạng thái skin qua API:', err)
    showToast(
      err?.message ||
        localeStore.t(
          'Không thể cập nhật trạng thái trang phục. Vui lòng thử lại.',
          'Failed to update skin status. Please try again.'
        ),
      'error'
    )
  }
}

const itemPendingDelete = ref<AdminStoreItem | null>(null)

const handleDeleteItem = (itemId: string) => {
  const item = storeItems.value.find(i => i.id === itemId)
  if (item) {
    itemPendingDelete.value = item
  }
}

const confirmDeleteItem = async () => {
  const item = itemPendingDelete.value
  if (!item) return
  try {
    await adminService.deleteSkin(item.id)
    storeItems.value = storeItems.value.filter(i => i.id !== item.id)
    showToast(localeStore.t(`Đã xóa trang phục "${item.name}"`, `Deleted skin "${item.name}"`), 'info')
    itemPendingDelete.value = null
  } catch (err: any) {
    console.error('Lỗi khi xóa skin qua API:', err)
    showToast(
      err?.message ||
        localeStore.t(
          'Không thể xóa trang phục. Vui lòng thử lại.',
          'Failed to delete skin. Please try again.'
        ),
      'error'
    )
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
          'fixed bottom-6 right-6 z-50 p-4 rounded-lg border shadow-xl flex items-center gap-3 font-mono text-xs max-w-md',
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
            <span class="text-[10px] opacity-70">({{ storeItems.length }})</span>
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
          @statusChange="handleOrderStatusFilterChange"
          @viewDetail="handleViewOrderDetail"
          @cancelOrder="requestCancelOrder"
        />
      </div>

      <!-- TAB 2: SKIN TRANG PHỤC NHÂN VẬT -->
      <div v-else-if="currentTab === 'items'">
        <AdminStoreItemTable
          :items="storeItems"
          :is-loading="isLoading"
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
      @close="isItemModalOpen = false"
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
      :title="localeStore.t('Xác nhận xóa trang phục', 'Confirm Delete Skin')"
      :message="localeStore.t(
        `Bạn có chắc chắn muốn xóa trang phục '${itemPendingDelete?.name || ''}'? Hành động này không thể hoàn tác.`,
        `Are you sure you want to delete skin '${itemPendingDelete?.name || ''}'? This action cannot be undone.`
      )"
      @close="itemPendingDelete = null"
      @confirm="confirmDeleteItem"
    />
  </div>
</template>
