<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  Search,
  Eye,
  XCircle,
  Ban,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Copy,
  Check
} from 'lucide-vue-next'
import type { AdminOrder, PaymentStatus } from '../../types/admin'
import { formatVND, formatDate } from '../../utils/formatters'
import {
  getAdminOrderStatus,
  getAdminOrderStatusMeta,
  canAdminCancelOrder,
  isOrderExpired
} from '../../utils/paymentStatus'
import DataLoading from '../common/DataLoading.vue'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

export type AdminOrderStatusFilter = 'all' | 'success' | 'pending' | 'cancel' | 'failed'

export interface OrderStatusCounts {
  all: number
  success: number
  pending: number
  cancel: number
  failed: number
}

const props = withDefaults(
  defineProps<{
    orders: AdminOrder[]
    isLoading?: boolean
    selectedStatus?: AdminOrderStatusFilter
    statusCounts?: OrderStatusCounts | null
    serverPagination?: boolean
    currentPage?: number
    totalPages?: number
    totalItems?: number
    searchQuery?: string
  }>(),
  {
    isLoading: false,
    selectedStatus: 'all',
    statusCounts: null,
    serverPagination: false,
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    searchQuery: ''
  }
)

const emit = defineEmits<{
  (e: 'viewDetail', order: AdminOrder): void
  (e: 'cancelOrder', orderId: string): void
  (e: 'statusChange', status: AdminOrderStatusFilter): void
  (e: 'update:searchQuery', val: string): void
  (e: 'update:currentPage', val: number): void
}>()

// Bộ lọc & Tìm kiếm
const localSearchQuery = ref(props.searchQuery)
const localSelectedStatus = ref<AdminOrderStatusFilter>(props.selectedStatus)
const localPage = ref(1)
const itemsPerPage = 10

watch(() => props.searchQuery, (val) => {
  localSearchQuery.value = val
})

const handleSearchInput = (val: string) => {
  localSearchQuery.value = val
  localPage.value = 1
  emit('update:searchQuery', val)
}

watch(localSearchQuery, () => {
  localPage.value = 1
})

// Copy orderCode tiện đối soát
const copiedOrderId = ref<string | null>(null)
const copyOrderCode = async (order: AdminOrder) => {
  try {
    await navigator.clipboard.writeText(String(order.orderCode))
    copiedOrderId.value = order.id
    setTimeout(() => {
      if (copiedOrderId.value === order.id) copiedOrderId.value = null
    }, 1800)
  } catch {}
}

// Đồng hồ tick mỗi giây để đếm ngược expiryTime và tự ẩn nút Hủy khi quá 5 phút
const nowTick = ref(Date.now())
let tickTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  tickTimer = setInterval(() => {
    nowTick.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (tickTimer) {
    clearInterval(tickTimer)
    tickTimer = null
  }
})

const activeStatus = computed<AdminOrderStatusFilter>(() => props.selectedStatus ?? localSelectedStatus.value)

const getOrderStatus = (order: AdminOrder): PaymentStatus => getAdminOrderStatus(order)

const getOrderStatusMeta = (order: AdminOrder) =>
  getAdminOrderStatusMeta(order, localeStore.locale, nowTick.value)

const canCancel = (order: AdminOrder): boolean => canAdminCancelOrder(order, nowTick.value)

// Lọc danh sách
const filteredOrders = computed(() => {
  if (props.serverPagination) return props.orders
  return props.orders.filter(order => {
    // Lọc tách bạch từng trạng thái (success, pending, cancel, failed)
    if (activeStatus.value !== 'all') {
      const st = getOrderStatus(order)
      if (st !== activeStatus.value) return false
    }

    // Lọc theo từ khóa tìm kiếm
    if (localSearchQuery.value.trim()) {
      const q = localSearchQuery.value.toLowerCase().trim()
      const matchOrderCode = String(order.orderCode ?? '').includes(q)
      const matchId = (order.id || '').toLowerCase().includes(q)
      const matchUsername = (order.username || '').toLowerCase().includes(q)
      const matchEmail = (order.userEmail || '').toLowerCase().includes(q)
      const matchItemName = (order.itemName || '').toLowerCase().includes(q)
      const matchRef = (order.transactionRef || '').toLowerCase().includes(q)
      const matchNote = (order.note || '').toLowerCase().includes(q)

      return matchOrderCode || matchId || matchUsername || matchEmail || matchItemName || matchRef || matchNote
    }

    return true
  })
})

// Phân trang (hỗ trợ cả server-side DB pagination lẫn client-side fallback)
const activePage = computed(() => (props.serverPagination ? props.currentPage : localPage.value))
const activeTotalPages = computed(() =>
  props.serverPagination ? Math.max(1, props.totalPages) : (Math.ceil(filteredOrders.value.length / itemsPerPage) || 1)
)
const activeTotalItems = computed(() =>
  props.serverPagination ? props.totalItems : filteredOrders.value.length
)

const paginatedOrders = computed(() => {
  if (props.serverPagination) return filteredOrders.value
  const start = (localPage.value - 1) * itemsPerPage
  return filteredOrders.value.slice(start, start + itemsPerPage)
})

const counts = computed<OrderStatusCounts>(() => {
  if (props.statusCounts) {
    return props.statusCounts
  }
  return {
    all: props.orders.length,
    success: props.orders.filter(o => getOrderStatus(o) === 'success').length,
    pending: props.orders.filter(o => getOrderStatus(o) === 'pending').length,
    cancel: props.orders.filter(o => getOrderStatus(o) === 'cancel').length,
    failed: props.orders.filter(o => getOrderStatus(o) === 'failed').length
  }
})

// Chuyển trang an toàn
const goToPage = (page: number) => {
  if (page >= 1 && page <= activeTotalPages.value) {
    if (props.serverPagination) {
      emit('update:currentPage', page)
    } else {
      localPage.value = page
    }
  }
}

// Reset về trang 1 khi đổi bộ lọc
const handleStatusChange = (status: AdminOrderStatusFilter) => {
  localSelectedStatus.value = status
  localPage.value = 1
  emit('statusChange', status)
}
</script>

<template>
  <div class="bg-[#11141c] border border-[#222732] rounded-lg shadow-lg shadow-black/40 overflow-hidden flex flex-col">
    <!-- Header Controls: Tabs + Search -->
    <div class="p-4 sm:p-5 border-b border-[#222732] flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
      <!-- Status Tabs -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          @click="handleStatusChange('all')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer',
            activeStatus === 'all'
              ? 'bg-amber-400 text-black font-bold shadow-md shadow-amber-400/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <span>{{ localeStore.t('TẤT CẢ ĐƠN', 'ALL ORDERS') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', activeStatus === 'all' ? 'bg-black/30 text-black' : 'bg-zinc-800 text-zinc-300']">
            {{ counts.all }}
          </span>
        </button>

        <button
          @click="handleStatusChange('success')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer',
            activeStatus === 'success'
              ? 'bg-emerald-500 text-black font-bold shadow-md shadow-emerald-500/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <CheckCircle2 class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('THÀNH CÔNG', 'SUCCESS') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', activeStatus === 'success' ? 'bg-black/30 text-black' : 'bg-emerald-950 text-emerald-300']">
            {{ counts.success }}
          </span>
        </button>

        <button
          @click="handleStatusChange('pending')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer',
            activeStatus === 'pending'
              ? 'bg-sky-400 text-black font-bold shadow-md shadow-sky-400/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <Clock class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('ĐANG CHỜ', 'PENDING') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', activeStatus === 'pending' ? 'bg-black/30 text-black' : 'bg-sky-950 text-sky-300']">
            {{ counts.pending }}
          </span>
        </button>

        <button
          @click="handleStatusChange('cancel')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer',
            activeStatus === 'cancel'
              ? 'bg-amber-500 text-black font-bold shadow-md shadow-amber-500/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <Ban class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('ĐÃ HỦY', 'CANCELLED') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', activeStatus === 'cancel' ? 'bg-black/30 text-black' : 'bg-amber-950 text-amber-300']">
            {{ counts.cancel }}
          </span>
        </button>

        <button
          @click="handleStatusChange('failed')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer',
            activeStatus === 'failed'
              ? 'bg-red-500 text-white font-bold shadow-md shadow-red-500/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <XCircle class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('THẤT BẠI / HẾT HẠN', 'FAILED / EXPIRED') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', activeStatus === 'failed' ? 'bg-black/30 text-white' : 'bg-red-950 text-red-300']">
            {{ counts.failed }}
          </span>
        </button>
      </div>

      <!-- Search Box -->
      <div class="relative w-full lg:w-80">
        <Search class="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          :value="localSearchQuery"
          @input="handleSearchInput(($event.target as HTMLInputElement).value)"
          type="text"
          :placeholder="localeStore.t('Tìm mã đơn, tên, item, PayOS...', 'Search order code, username, item, PayOS...')"
          class="w-full bg-[#181d28] border border-[#262c3b] rounded text-sm text-zinc-200 pl-9 pr-8 py-1.5 focus:border-amber-400 focus:outline-none placeholder-zinc-500 font-sans"
        />
        <button
          v-if="localSearchQuery"
          type="button"
          @click="handleSearchInput('')"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 text-xs px-1 cursor-pointer"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Table Section -->
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm text-zinc-300 border-collapse">
        <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
          <tr>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Mã Đơn', 'Order Code') }}</th>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Khách Hàng', 'Customer') }}</th>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Mặt Hàng Giao Dịch', 'Item') }}</th>
            <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Số Tiền', 'Amount') }}</th>
            <th class="py-3.5 px-4 font-semibold text-center">{{ localeStore.t('Cổng / Kênh', 'Gateway') }}</th>
            <th class="py-3.5 px-4 font-semibold text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
            <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Thời Gian', 'Time') }}</th>
            <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Thao Tác', 'Actions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#1c2230]">
          <!-- TRẠNG THÁI ĐANG TẢI DỮ LIỆU ĐƠN HÀNG -->
          <tr v-if="isLoading">
            <td colspan="8" class="py-12">
              <DataLoading
                mode="admin"
                size="md"
                :text="localeStore.t('Đang đồng bộ danh sách đơn hàng PayOS...', 'Syncing PayOS order list...')"
                :sub-text="localeStore.t('Tra cứu thông tin giao dịch, trạng thái thanh toán và mã hóa đơn...', 'Fetching transaction details, payment status and invoices...')"
                min-height="160px"
              />
            </td>
          </tr>

          <!-- DANH SÁCH ĐƠN HÀNG KHI ĐÃ TẢI XONG -->
          <template v-else>
            <tr
              v-for="order in paginatedOrders"
              :key="order.id"
              class="hover:bg-[#151922] transition-colors group"
            >
            <!-- Mã đơn PayOS + Copy -->
            <td class="py-3.5 px-4 whitespace-nowrap">
              <div class="flex items-center gap-1.5">
                <span class="font-mono font-bold text-amber-400">#{{ order.orderCode }}</span>
                <button
                  type="button"
                  @click="copyOrderCode(order)"
                  class="p-1 rounded bg-[#181d28] hover:bg-[#262c3b] text-zinc-500 hover:text-white transition cursor-pointer"
                  :title="localeStore.t('Sao chép mã đơn', 'Copy order code')"
                >
                  <Check v-if="copiedOrderId === order.id" class="w-3 h-3 text-emerald-400" />
                  <Copy v-else class="w-3 h-3" />
                </button>
              </div>
            </td>

            <!-- Khách hàng -->
            <td class="py-3.5 px-4">
              <div class="font-medium text-white flex items-center gap-1.5">
                <router-link
                  :to="`/admin/users/${order.userId}`"
                  class="hover:text-amber-400 hover:underline flex items-center gap-1"
                >
                  <span>{{ order.username }}</span>
                  <ExternalLink class="w-3 h-3 text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                </router-link>
              </div>
              <div class="text-xs text-zinc-500 font-mono">{{ order.userEmail }}</div>
            </td>

            <!-- Mặt hàng -->
            <td class="py-3.5 px-4">
              <div class="font-medium text-zinc-200 line-clamp-1">{{ order.itemName }}</div>
              <div class="flex items-center gap-1.5 mt-1">
                <span class="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border bg-slate-900 text-amber-300 border-slate-700">
                  {{ localeStore.t('Mã vật phẩm:', 'Item Key:') }}
                </span>
                <span class="text-[11px] font-mono text-zinc-400">
                  {{ order.itemKey }}
                </span>
              </div>
            </td>

            <!-- Số tiền -->
            <td class="py-3.5 px-4 text-right">
              <div class="font-mono font-bold text-amber-400 text-sm">
                {{ formatVND(order.amount) }}
              </div>
            </td>

            <!-- Cổng thanh toán -->
            <td class="py-3.5 px-4 text-center">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono font-semibold bg-sky-950/60 text-sky-300 border border-sky-700/40">
                <CreditCard class="w-3 h-3 text-sky-400" />
                <span>{{ order.paymentGateway }}</span>
              </span>
            </td>

            <!-- Trạng thái chi tiết (Badge rõ loại + dòng lý do cụ thể ngay bên dưới) -->
            <td class="py-3.5 px-4 text-center">
              <div class="flex flex-col items-center gap-1 max-w-[180px] mx-auto">
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap"
                  :class="[
                    getOrderStatusMeta(order).badgeClass,
                    getOrderStatus(order) === 'pending' && !isOrderExpired(order.expiryTime, nowTick) ? 'animate-pulse' : ''
                  ]"
                  :title="getOrderStatusMeta(order).subLabel"
                >
                  <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="getOrderStatusMeta(order).dotClass"></span>
                  <span>{{ getOrderStatusMeta(order).label }}</span>
                </span>
                <span
                  class="text-[10px] font-mono leading-tight line-clamp-1 max-w-full"
                  :class="
                    getOrderStatus(order) === 'pending'
                      ? (isOrderExpired(order.expiryTime, nowTick) ? 'text-red-400' : 'text-amber-300/90')
                      : getOrderStatus(order) === 'success'
                        ? 'text-emerald-400/75'
                        : 'text-zinc-400'
                  "
                  :title="getOrderStatusMeta(order).subLabel"
                >
                  {{ getOrderStatusMeta(order).subLabel }}
                </span>
              </div>
            </td>

            <!-- Thời gian -->
            <td class="py-3.5 px-4">
              <div class="text-xs font-mono text-zinc-300">{{ formatDate(order.createdAt, '--') }}</div>
              <div v-if="order.paidAt" class="text-[10px] font-mono text-emerald-400">
                {{ localeStore.t('Thanh toán:', 'Paid:') }} {{ formatDate(order.paidAt, '--') }}
              </div>
              <div v-else-if="order.expiryTime" class="text-[10px] font-mono text-zinc-400">
                {{ localeStore.t('Hết hạn:', 'Expires:') }} {{ formatDate(order.expiryTime, '--') }}
              </div>
            </td>

            <!-- Thao tác -->
            <td class="py-3.5 px-4 text-right">
              <div class="flex items-center justify-end gap-1.5">
                <!-- Nút xem chi tiết -->
                <button
                  @click="emit('viewDetail', order)"
                  :title="localeStore.t('Xem hóa đơn chi tiết', 'View order details')"
                  class="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-[#202736] rounded transition-colors cursor-pointer"
                >
                  <Eye class="w-4 h-4" />
                </button>

                <!-- Nút hủy đơn (CHỈ hiện khi pending VÀ chưa quá expiryTime) -->
                <button
                  v-if="canCancel(order)"
                  @click="emit('cancelOrder', order.id)"
                  :title="localeStore.t('Admin hủy đơn hàng', 'Cancel pending order')"
                  class="p-1.5 text-zinc-400 hover:text-red-400 hover:bg-red-950/30 rounded transition-colors cursor-pointer"
                >
                  <Ban class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>

          <!-- Empty State -->
          <tr v-if="paginatedOrders.length === 0">
            <td colspan="8" class="py-12 text-center text-zinc-500 font-mono text-sm">
              <AlertTriangle class="w-8 h-8 text-zinc-600 mx-auto mb-2" />
              {{ localeStore.t('Không tìm thấy đơn hàng nào phù hợp với điều kiện tìm kiếm.', 'No orders found matching your search criteria.') }}
            </td>
          </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!-- Pagination Footer -->
    <div class="p-4 border-t border-[#222732] flex items-center justify-between text-xs text-zinc-400 font-mono bg-[#141822]">
      <div>
        {{ localeStore.t('Hiển thị', 'Showing') }} {{ paginatedOrders.length }} / {{ activeTotalItems }} {{ localeStore.t('giao dịch', 'orders') }}
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="goToPage(activePage - 1)"
          :disabled="activePage === 1"
          class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:bg-[#222732] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-zinc-300 cursor-pointer"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>

        <span class="px-2">{{ localeStore.t('Trang', 'Page') }} {{ activePage }} / {{ activeTotalPages }}</span>

        <button
          @click="goToPage(activePage + 1)"
          :disabled="activePage === activeTotalPages"
          class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:bg-[#222732] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-zinc-300 cursor-pointer"
        >
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>
