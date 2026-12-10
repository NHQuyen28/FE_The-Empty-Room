<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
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
  ExternalLink
} from 'lucide-vue-next'
import type { AdminOrder, PaymentStatus } from '../../types/admin'
import { formatVND, formatDate } from '../../utils/formatters'
import {
  getAdminOrderStatus,
  canAdminCancelOrder,
  getRemainingMs,
  isOrderExpired,
  formatCountdownMMSS
} from '../../utils/paymentStatus'
import DataLoading from '../common/DataLoading.vue'
import { useLocaleStore } from '../../stores/locale'

const localeStore = useLocaleStore()

export type AdminOrderStatusFilter = 'all' | 'success' | 'pending' | 'failed'

export interface OrderStatusCounts {
  all: number
  success: number
  pending: number
  failed: number
}

const props = withDefaults(
  defineProps<{
    orders: AdminOrder[]
    isLoading?: boolean
    selectedStatus?: AdminOrderStatusFilter
    statusCounts?: OrderStatusCounts | null
  }>(),
  {
    isLoading: false,
    selectedStatus: 'all',
    statusCounts: null
  }
)

const emit = defineEmits<{
  (e: 'viewDetail', order: AdminOrder): void
  (e: 'cancelOrder', orderId: string): void
  (e: 'statusChange', status: AdminOrderStatusFilter): void
}>()

// Bộ lọc & Tìm kiếm
const searchQuery = ref('')
const localSelectedStatus = ref<AdminOrderStatusFilter>(props.selectedStatus)
const currentPage = ref(1)
const itemsPerPage = 8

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

const canCancel = (order: AdminOrder): boolean => canAdminCancelOrder(order, nowTick.value)

const getPendingExpiryLabel = (order: AdminOrder): string | null => {
  if (getOrderStatus(order) !== 'pending' || !order.expiryTime) return null
  if (isOrderExpired(order.expiryTime, nowTick.value)) {
    return localeStore.t('Đã quá hạn 5p', 'Expired (5m)')
  }
  const rem = getRemainingMs(order.expiryTime, nowTick.value)
  if (rem === null) return null
  return `${localeStore.t('Còn', 'Left')} ${formatCountdownMMSS(rem)}`
}

// Lọc danh sách
const filteredOrders = computed(() => {
  return props.orders.filter(order => {
    // Lọc theo trạng thái (tab 'failed' gom cả 'failed' và 'cancel')
    if (activeStatus.value !== 'all') {
      const st = getOrderStatus(order)
      if (activeStatus.value === 'failed') {
        if (st !== 'failed' && st !== 'cancel') return false
      } else if (st !== activeStatus.value) {
        return false
      }
    }

    // Lọc theo từ khóa tìm kiếm
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim()
      const matchOrderCode = order.orderCode.toString().includes(q)
      const matchId = order.id.toLowerCase().includes(q)
      const matchUsername = order.username.toLowerCase().includes(q)
      const matchEmail = order.userEmail.toLowerCase().includes(q)
      const matchItemName = order.itemName.toLowerCase().includes(q)
      const matchRef = order.transactionRef?.toLowerCase().includes(q) || false
      const matchNote = order.note?.toLowerCase().includes(q) || false

      return matchOrderCode || matchId || matchUsername || matchEmail || matchItemName || matchRef || matchNote
    }

    return true
  })
})

// Phân trang
const totalPages = computed(() => Math.ceil(filteredOrders.value.length / itemsPerPage) || 1)
const paginatedOrders = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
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
    failed: props.orders.filter(o => {
      const st = getOrderStatus(o)
      return st === 'failed' || st === 'cancel'
    }).length
  }
})

// Chuyển trang an toàn
const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

// Reset về trang 1 khi đổi bộ lọc
const handleStatusChange = (status: AdminOrderStatusFilter) => {
  localSelectedStatus.value = status
  currentPage.value = 1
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
          @click="handleStatusChange('failed')"
          :class="[
            'px-3.5 py-1.5 text-xs font-mono font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer',
            activeStatus === 'failed'
              ? 'bg-red-500 text-white font-bold shadow-md shadow-red-500/20'
              : 'bg-[#181d28] text-zinc-400 hover:text-white hover:bg-[#202736] border border-[#262c3b]'
          ]"
        >
          <XCircle class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('THẤT BẠI', 'FAILED') }}</span>
          <span :class="['px-1.5 py-0.2 rounded-full text-[10px]', activeStatus === 'failed' ? 'bg-black/30 text-white' : 'bg-red-950 text-red-300']">
            {{ counts.failed }}
          </span>
        </button>
      </div>

      <!-- Search Box -->
      <div class="relative w-full lg:w-80">
        <Search class="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="localeStore.t('Tìm mã đơn, tên, item, PayOS...', 'Search order code, username, item, PayOS...')"
          class="w-full bg-[#181d28] border border-[#262c3b] rounded text-sm text-zinc-200 pl-9 pr-3.5 py-1.5 focus:border-amber-400 focus:outline-none placeholder-zinc-500 font-sans"
        />
        <button
          v-if="searchQuery"
          @click="searchQuery = ''"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 text-xs px-1"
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
            <!-- Mã đơn PayOS -->
            <td class="py-3.5 px-4">
              <span class="font-mono font-bold text-amber-400">#{{ order.orderCode }}</span>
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

            <!-- Trạng thái -->
            <td class="py-3.5 px-4 text-center">
              <div class="flex flex-col items-center gap-1">
                <!-- Success -->
                <span
                  v-if="getOrderStatus(order) === 'success'"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-emerald-950/80 text-emerald-300 border border-emerald-600/50"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>{{ localeStore.t('Thành Công', 'Success') }}</span>
                </span>

                <!-- Pending -->
                <template v-else-if="getOrderStatus(order) === 'pending'">
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-sky-950/80 text-sky-300 border border-sky-500/50"
                    :class="{ 'animate-pulse': !isOrderExpired(order.expiryTime, nowTick) }"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
                    <span>{{ localeStore.t('Đang Chờ', 'Pending') }}</span>
                  </span>
                  <span
                    v-if="getPendingExpiryLabel(order)"
                    class="text-[10px] font-mono"
                    :class="isOrderExpired(order.expiryTime, nowTick) ? 'text-red-400' : 'text-amber-300/90'"
                  >
                    {{ getPendingExpiryLabel(order) }}
                  </span>
                </template>

                <!-- Failed (Hết hạn 5 phút / PayOS lỗi / Người chơi hủy trên PayOS) -->
                <span
                  v-else-if="getOrderStatus(order) === 'failed'"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-red-950/75 text-red-300 border border-red-600/60"
                  :title="order.note || localeStore.t('Giao dịch thất bại hoặc quá hạn 5 phút', 'Transaction failed or expired after 5 minutes')"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                  <span>{{ localeStore.t('Thất Bại', 'Failed') }}</span>
                </span>

                <!-- Cancel (Admin hủy thủ công - màu đỏ, gom cùng nhóm thất bại) -->
                <span
                  v-else
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-red-950/75 text-red-300 border border-red-600/60"
                  :title="order.note || localeStore.t('Đơn hàng bị quản trị viên hủy thủ công', 'Order manually cancelled by admin')"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-red-400"></span>
                  <span>{{ localeStore.t('Admin Hủy', 'Admin Cancelled') }}</span>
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
        {{ localeStore.t('Hiển thị', 'Showing') }} {{ paginatedOrders.length }} / {{ filteredOrders.length }} {{ localeStore.t('giao dịch', 'orders') }}
        <span v-if="filteredOrders.length !== orders.length">({{ localeStore.t('lọc từ', 'filtered from') }} {{ orders.length }} {{ localeStore.t('tổng đơn', 'total') }})</span>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="goToPage(currentPage - 1)"
          :disabled="currentPage === 1"
          class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:bg-[#222732] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-zinc-300"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>

        <span class="px-2">{{ localeStore.t('Trang', 'Page') }} {{ currentPage }} / {{ totalPages }}</span>

        <button
          @click="goToPage(currentPage + 1)"
          :disabled="currentPage === totalPages"
          class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:bg-[#222732] disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-zinc-300"
        >
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>
