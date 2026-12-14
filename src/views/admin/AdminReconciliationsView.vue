<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import {
  AlertTriangle,
  Search,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  Gift,
  Undo2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-vue-next'
import type { PaymentReconciliation, ReconciliationResolutionType } from '../../types/admin'
import { adminService } from '../../services/adminService'
import { useAdminStore } from '../../stores/admin'
import { useLocaleStore } from '../../stores/locale'
import { formatVND, formatDate } from '../../utils/formatters'
import { API_ERROR_CODES, getApiErrorMessage, getErrorCode } from '../../utils/apiErrors'
import DataLoading from '../../components/common/DataLoading.vue'

const adminStore = useAdminStore()
const localeStore = useLocaleStore()

// List & Filter State
const items = ref<PaymentReconciliation[]>([])
const pendingReviewCount = ref(0)
const filterTab = ref<'pending' | 'resolved' | 'all'>('pending')
const searchQuery = ref('')
const currentPage = ref(1)
const pageLimit = 20
const totalItems = ref(0)
const totalPages = ref(1)
const isLoading = ref(true)
const isRefreshing = ref(false)

// Copy helper
const copiedKey = ref<string | null>(null)
const copyText = async (text: string, key: string) => {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 1800)
  } catch {
    showToast(localeStore.t('Không thể sao chép.', 'Failed to copy.'), 'error')
  }
}

// Toast
const toastMessage = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null
const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 4500)
}

const loadReconciliations = async () => {
  isLoading.value = true
  try {
    const needsManualReview =
      filterTab.value === 'pending' ? true : filterTab.value === 'resolved' ? false : null

    const res = await adminService.getReconciliations({
      needsManualReview,
      search: searchQuery.value.trim() || undefined,
      page: currentPage.value,
      limit: pageLimit
    })
    if (res.data) {
      items.value = res.data.items || []
      totalItems.value = res.data.totalItems ?? items.value.length
      totalPages.value = Math.max(1, res.data.totalPages ?? 1)
      pendingReviewCount.value = Number(res.data.pendingReviewCount ?? 0)
      adminStore.pendingReconciliationCount = pendingReviewCount.value
    }
  } catch (err) {
    console.error('Lỗi khi tải danh sách đối soát Late-PAID:', err)
    items.value = []
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể tải danh sách đối soát.', 'Failed to load payment reconciliations.'),
      'error'
    )
  } finally {
    isLoading.value = false
  }
}

const refreshData = async () => {
  isRefreshing.value = true
  try {
    await loadReconciliations()
  } finally {
    isRefreshing.value = false
  }
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    currentPage.value = 1
    loadReconciliations()
  }, 350)
})

watch(filterTab, () => {
  currentPage.value = 1
  loadReconciliations()
})

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    loadReconciliations()
  }
}

onMounted(() => {
  loadReconciliations()
})

// Resolve Modal State
const activeRecord = ref<PaymentReconciliation | null>(null)
const resolutionType = ref<ReconciliationResolutionType>('GRANT_SKIN')
const resolutionNote = ref('')
const resolveError = ref('')
const itemAlreadyOwnedConflict = ref(false)
const isResolving = ref(false)

const openResolveModal = (record: PaymentReconciliation) => {
  activeRecord.value = record
  resolutionType.value = 'GRANT_SKIN'
  resolutionNote.value = ''
  resolveError.value = ''
  itemAlreadyOwnedConflict.value = false
}

const closeResolveModal = () => {
  if (!isResolving.value) {
    activeRecord.value = null
    resolveError.value = ''
    itemAlreadyOwnedConflict.value = false
  }
}

const switchToRefunded = () => {
  resolutionType.value = 'REFUNDED'
  itemAlreadyOwnedConflict.value = false
  resolveError.value = ''
  if (!resolutionNote.value.trim()) {
    resolutionNote.value = localeStore.t(
      'Người chơi đã sở hữu trang phục này trước đó, thực hiện hoàn tiền thủ công.',
      'Player already owns this skin; processed manual refund.'
    )
  }
}

const submitResolve = async () => {
  const rec = activeRecord.value
  if (!rec || isResolving.value) return

  const trimmedNote = resolutionNote.value.trim()
  if (trimmedNote.length < 3 || trimmedNote.length > 500) {
    resolveError.value = localeStore.t(
      'Ghi chú xử lý bắt buộc từ 3 đến 500 ký tự để lưu vết kiểm toán.',
      'Resolution note must be between 3 and 500 characters for audit logging.'
    )
    return
  }

  resolveError.value = ''
  itemAlreadyOwnedConflict.value = false
  isResolving.value = true
  try {
    await adminService.resolveReconciliation(rec.id, {
      resolutionType: resolutionType.value,
      note: trimmedNote
    })
    showToast(
      resolutionType.value === 'GRANT_SKIN'
        ? localeStore.t(
            `Đã cấp bù skin "${rec.itemKey}" cho đơn #${rec.orderCode}.`,
            `Granted skin "${rec.itemKey}" for order #${rec.orderCode}.`
          )
        : localeStore.t(
            `Đã xác nhận hoàn tiền cho đơn #${rec.orderCode}.`,
            `Marked order #${rec.orderCode} as refunded.`
          ),
      'success'
    )
    activeRecord.value = null
    await loadReconciliations()
  } catch (err) {
    const code = getErrorCode(err)
    if (code === API_ERROR_CODES.ITEM_ALREADY_OWNED) {
      itemAlreadyOwnedConflict.value = true
      resolveError.value = localeStore.t(
        'Người chơi đã sở hữu trang phục này trong kho đồ (409 ITEM_ALREADY_OWNED). Không thể cấp trùng — hãy chuyển sang phương án Hoàn tiền (REFUNDED).',
        'Player already owns this skin (409 ITEM_ALREADY_OWNED). Cannot grant duplicate — switch to REFUNDED instead.'
      )
    } else if (code === API_ERROR_CODES.RECONCILIATION_ALREADY_RESOLVED) {
      showToast(
        localeStore.t('Bản ghi đối soát này đã được xử lý bởi Admin khác.', 'This reconciliation record was already resolved by another Admin.'),
        'info'
      )
      activeRecord.value = null
      await loadReconciliations()
    } else {
      resolveError.value = getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể xử lý bản ghi đối soát. Vui lòng thử lại.',
        'Failed to resolve reconciliation record. Please try again.'
      )
    }
  } finally {
    isResolving.value = false
  }
}
</script>

<template>
  <div class="space-y-6 max-w-7xl mx-auto font-sans">
    <!-- Toast Notification -->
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
        <AlertCircle v-else class="w-5 h-5 shrink-0" :class="toastMessage.type === 'error' ? 'text-red-400' : 'text-sky-400'" />
        <span>{{ toastMessage.text }}</span>
      </div>
    </transition>

    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222732]">
      <h1 class="text-xl sm:text-2xl font-bold tracking-wider text-white uppercase flex items-center gap-2.5">
        <AlertTriangle class="w-6 h-6 text-amber-400" />
        <span>{{ localeStore.t('ĐỐI SOÁT GIAO DỊCH LATE-PAID', 'LATE-PAID RECONCILIATIONS') }}</span>
      </h1>

      <button
        @click="refreshData"
        :disabled="isRefreshing"
        class="flex items-center gap-2 px-3 py-1.5 bg-[#171b26] hover:bg-[#222736] border border-[#262c3d] text-slate-200 text-xs font-medium rounded transition disabled:opacity-50 cursor-pointer self-start sm:self-auto"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRefreshing }" />
        <span>{{ isRefreshing ? localeStore.t('Đang đồng bộ...', 'Syncing...') : localeStore.t('Làm mới danh sách', 'Refresh') }}</span>
      </button>
    </div>

    <!-- High-priority Alert Banner when pendingReviewCount > 0 -->
    <div
      v-if="pendingReviewCount > 0"
      class="p-4 rounded-lg bg-rose-950/50 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div class="flex items-start gap-3">
        <AlertTriangle class="w-5 h-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
        <div class="space-y-0.5 text-xs">
          <div class="font-bold text-rose-300 font-mono uppercase">
            {{ localeStore.t(`CÓ ${pendingReviewCount} GIAO DỊCH LATE-PAID CẦN ĐỐI SOÁT THỦ CÔNG`, `${pendingReviewCount} LATE-PAID TRANSACTIONS REQUIRE MANUAL REVIEW`) }}
          </div>
          <p class="text-rose-200/80 leading-relaxed">
            {{
              localeStore.t(
                'Người chơi đã chuyển khoản PayOS sau khi đơn hết hạn 5 phút. Vui lòng kiểm tra sao kê và chọn Cấp bù Skin (GRANT_SKIN) hoặc Đánh dấu đã hoàn tiền (REFUNDED).',
                'Players completed PayOS transfer after the 5-minute window expired. Please verify bank records and either Grant Skin (GRANT_SKIN) or mark Refunded (REFUNDED).'
              )
            }}
          </p>
        </div>
      </div>

      <button
        v-if="filterTab !== 'pending'"
        @click="filterTab = 'pending'"
        class="px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-400 text-white font-mono font-bold text-xs shrink-0 cursor-pointer"
      >
        {{ localeStore.t('Xem đơn chờ xử lý', 'View Pending') }}
      </button>
    </div>

    <!-- Main Card -->
    <div class="bg-[#11141c] border border-[#222732] rounded-lg shadow-lg shadow-black/40 overflow-hidden flex flex-col">
      <!-- Controls Header -->
      <div class="p-4 sm:p-5 border-b border-[#222732] flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <!-- Tabs -->
        <div class="flex flex-wrap items-center gap-2 text-xs font-mono">
          <button
            @click="filterTab = 'pending'"
            :class="[
              'px-3.5 py-1.5 rounded transition flex items-center gap-1.5 cursor-pointer',
              filterTab === 'pending'
                ? 'bg-rose-500 text-white font-bold shadow-md shadow-rose-500/20'
                : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
            ]"
          >
            <span>{{ localeStore.t('CHỜ XỬ LÝ', 'PENDING REVIEW') }}</span>
            <span
              v-if="pendingReviewCount > 0"
              :class="['px-1.5 py-0.2 rounded-full text-[10px]', filterTab === 'pending' ? 'bg-black/30 text-white' : 'bg-rose-950 text-rose-300']"
            >
              {{ pendingReviewCount }}
            </span>
          </button>

          <button
            @click="filterTab = 'resolved'"
            :class="[
              'px-3.5 py-1.5 rounded transition cursor-pointer',
              filterTab === 'resolved'
                ? 'bg-emerald-500 text-black font-bold shadow-md shadow-emerald-500/20'
                : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
            ]"
          >
            {{ localeStore.t('ĐÃ XỬ LÝ', 'RESOLVED') }}
          </button>

          <button
            @click="filterTab = 'all'"
            :class="[
              'px-3.5 py-1.5 rounded transition cursor-pointer',
              filterTab === 'all'
                ? 'bg-amber-400 text-black font-bold shadow-md shadow-amber-400/20'
                : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
            ]"
          >
            {{ localeStore.t('TẤT CẢ', 'ALL') }}
          </button>
        </div>

        <!-- Search -->
        <div class="relative w-full lg:w-80">
          <Search class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="localeStore.t('Tìm mã đơn, User ID, itemKey...', 'Search orderCode, User ID, itemKey...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded text-sm text-zinc-200 pl-9 pr-8 py-1.5 focus:border-amber-400 focus:outline-none placeholder-zinc-500"
          />
          <button
            v-if="searchQuery"
            @click="searchQuery = ''"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-zinc-300 border-collapse">
          <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
            <tr>
              <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Mã Đơn & Thời Gian', 'Order & Time') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Người Chơi', 'Player') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Vật Phẩm & Số Tiền', 'Item & Amount') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Tóm Tắt Webhook', 'Webhook Summary') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Trạng Thái / Kết Quả', 'Status / Resolution') }}</th>
              <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Thao Tác', 'Actions') }}</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-[#1c2230]">
            <tr v-if="isLoading">
              <td colspan="6" class="py-12">
                <DataLoading
                  mode="admin"
                  size="md"
                  :text="localeStore.t('Đang tải dữ liệu đối soát PayOS...', 'Loading PayOS reconciliation records...')"
                  :sub-text="localeStore.t('Kiểm tra các đơn thanh toán muộn cần xử lý thủ công...', 'Checking late-paid transactions requiring review...')"
                  min-height="160px"
                />
              </td>
            </tr>

            <template v-else>
              <tr
                v-for="rec in items"
                :key="rec.id"
                class="hover:bg-[#151922] transition-colors"
              >
                <!-- Order Code -->
                <td class="py-3.5 px-4 whitespace-nowrap">
                  <div class="flex items-center gap-1.5">
                    <span class="font-mono font-bold text-amber-400 text-sm">#{{ rec.orderCode }}</span>
                    <button
                      type="button"
                      @click="copyText(String(rec.orderCode), 'ord-' + rec.id)"
                      class="p-1 rounded bg-[#181d28] hover:bg-[#262c3b] text-zinc-400 hover:text-white transition cursor-pointer"
                      :title="localeStore.t('Sao chép mã đơn', 'Copy order code')"
                    >
                      <Check v-if="copiedKey === 'ord-' + rec.id" class="w-3 h-3 text-emerald-400" />
                      <Copy v-else class="w-3 h-3" />
                    </button>
                  </div>
                  <div class="text-[10px] font-mono text-zinc-500 mt-0.5">
                    {{ formatDate(rec.createdAt, '--') }}
                  </div>
                </td>

                <!-- Player -->
                <td class="py-3.5 px-3 whitespace-nowrap">
                  <div class="flex items-center gap-1.5">
                    <router-link
                      :to="`/admin/users/${rec.userId}`"
                      class="font-mono text-sky-300 hover:text-amber-400 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{{ rec.userId }}</span>
                      <ExternalLink class="w-3 h-3" />
                    </router-link>
                    <button
                      type="button"
                      @click="copyText(rec.userId, 'usr-' + rec.id)"
                      class="p-1 rounded bg-[#181d28] hover:bg-[#262c3b] text-zinc-400 hover:text-white transition cursor-pointer"
                    >
                      <Check v-if="copiedKey === 'usr-' + rec.id" class="w-3 h-3 text-emerald-400" />
                      <Copy v-else class="w-3 h-3" />
                    </button>
                  </div>
                </td>

                <!-- Item & Amount -->
                <td class="py-3.5 px-3 whitespace-nowrap">
                  <div class="font-mono font-bold text-white">{{ rec.itemKey }}</div>
                  <div class="font-mono text-emerald-400 font-bold text-xs mt-0.5">{{ formatVND(rec.amount) }}</div>
                </td>

                <!-- Webhook summary -->
                <td class="py-3.5 px-3 max-w-xs">
                  <span class="inline-block px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[10px] font-mono text-amber-300 mb-1">
                    {{ rec.rawStatus || 'LATE_PAID' }}
                  </span>
                  <p class="text-[11px] text-zinc-400 font-mono line-clamp-2 break-all" :title="rec.webhookPayloadSummary">
                    {{ rec.webhookPayloadSummary || '--' }}
                  </p>
                </td>

                <!-- Status / Resolution -->
                <td class="py-3.5 px-3 max-w-xs">
                  <template v-if="rec.needsManualReview">
                    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-rose-950/70 text-rose-300 border border-rose-600/50">
                      <span class="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse"></span>
                      <span>{{ localeStore.t('Chờ xử lý', 'Pending Review') }}</span>
                    </span>
                  </template>
                  <template v-else>
                    <span
                      :class="[
                        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold border',
                        rec.resolutionType === 'GRANT_SKIN'
                          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50'
                          : 'bg-sky-950/70 text-sky-300 border-sky-600/50'
                      ]"
                    >
                      <Gift v-if="rec.resolutionType === 'GRANT_SKIN'" class="w-3 h-3" />
                      <Undo2 v-else class="w-3 h-3" />
                      <span>
                        {{
                          rec.resolutionType === 'GRANT_SKIN'
                            ? localeStore.t('Đã cấp bù Skin', 'Skin Granted')
                            : localeStore.t('Đã hoàn tiền', 'Refunded')
                        }}
                      </span>
                    </span>
                    <div v-if="rec.resolvedByAdminUsername || rec.resolvedAt" class="text-[10px] font-mono text-zinc-500 mt-1">
                      {{ rec.resolvedByAdminUsername || rec.resolvedByAdminId }} • {{ formatDate(rec.resolvedAt, '--') }}
                    </div>
                    <div v-if="rec.resolutionNote" class="text-[11px] text-zinc-300 mt-0.5 line-clamp-2" :title="rec.resolutionNote">
                      {{ rec.resolutionNote }}
                    </div>
                  </template>
                </td>

                <!-- Action -->
                <td class="py-3.5 px-4 text-right whitespace-nowrap">
                  <button
                    v-if="rec.needsManualReview"
                    type="button"
                    @click="openResolveModal(rec)"
                    class="px-3 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-black font-mono font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                  >
                    <ShieldCheck class="w-3.5 h-3.5" />
                    <span>{{ localeStore.t('Xử lý', 'Resolve') }}</span>
                  </button>
                  <span v-else class="text-[10px] font-mono text-emerald-400/80">
                    {{ localeStore.t('Hoàn tất', 'Completed') }}
                  </span>
                </td>
              </tr>

              <tr v-if="items.length === 0">
                <td colspan="6" class="py-12 text-center text-zinc-500 font-mono text-sm">
                  <ShieldCheck class="w-8 h-8 text-emerald-500/60 mx-auto mb-2" />
                  {{
                    filterTab === 'pending'
                      ? localeStore.t('Không có giao dịch Late-PAID nào đang chờ xử lý.', 'No pending late-paid reconciliations.')
                      : localeStore.t('Không tìm thấy bản ghi đối soát nào phù hợp.', 'No reconciliation records found.')
                  }}
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- Pagination Footer -->
      <div class="p-4 border-t border-[#222732] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 font-mono bg-[#141822]">
        <div>
          {{ localeStore.t('Hiển thị', 'Showing') }} <strong class="text-white">{{ items.length }}</strong> {{ localeStore.t('trên tổng số', 'of') }} <strong class="text-amber-400">{{ totalItems }}</strong> {{ localeStore.t('bản ghi', 'records') }}
        </div>

        <div class="flex items-center gap-2 select-none">
          <button
            @click="goToPage(currentPage - 1)"
            :disabled="currentPage === 1"
            class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:border-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition text-zinc-300 cursor-pointer"
          >
            <ChevronLeft class="w-4 h-4" />
          </button>
          <span class="px-2.5 py-1 bg-[#11141c] border border-[#222732] rounded text-white font-bold">
            {{ localeStore.t('Trang', 'Page') }} {{ currentPage }} / {{ totalPages }}
          </span>
          <button
            @click="goToPage(currentPage + 1)"
            :disabled="currentPage === totalPages"
            class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:border-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition text-zinc-300 cursor-pointer"
          >
            <ChevronRight class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- Resolve Modal -->
    <div
      v-if="activeRecord"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-lg w-full shadow-2xl overflow-hidden">
        <div class="p-4 sm:p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
          <div>
            <h3 class="font-bold text-white text-base flex items-center gap-2">
              <ShieldCheck class="w-5 h-5 text-amber-400" />
              <span>{{ localeStore.t('XỬ LÝ ĐỐI SOÁT LATE-PAID', 'RESOLVE LATE-PAID RECORD') }}</span>
            </h3>
            <p class="text-[11px] font-mono text-zinc-400 mt-0.5">
              #{{ activeRecord.orderCode }} • {{ activeRecord.itemKey }} • {{ formatVND(activeRecord.amount) }}
            </p>
          </div>
          <button
            type="button"
            @click="closeResolveModal"
            class="p-1 text-zinc-400 hover:text-white rounded cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitResolve" class="p-5 space-y-4 text-xs">
          <!-- Error Alert + 1-click switch to REFUNDED on 409 ITEM_ALREADY_OWNED -->
          <div v-if="resolveError" class="p-3 bg-red-950/60 border border-red-700/50 rounded text-red-200 space-y-2.5">
            <div class="flex items-start gap-2">
              <AlertCircle class="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span class="leading-relaxed">{{ resolveError }}</span>
            </div>
            <button
              v-if="itemAlreadyOwnedConflict"
              type="button"
              @click="switchToRefunded"
              class="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-black font-mono font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Undo2 class="w-3.5 h-3.5" />
              <span>{{ localeStore.t('Chuyển sang Đã hoàn tiền (REFUNDED)', 'Switch to REFUNDED') }}</span>
            </button>
          </div>

          <!-- Context Summary -->
          <div class="p-3 bg-[#0c0e14] border border-[#1f2533] rounded-lg grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div>
              <span class="text-zinc-500 block">User ID:</span>
              <span class="text-sky-300 break-all">{{ activeRecord.userId }}</span>
            </div>
            <div>
              <span class="text-zinc-500 block">{{ localeStore.t('Vật phẩm:', 'Item Key:') }}</span>
              <span class="text-amber-300 font-bold">{{ activeRecord.itemKey }}</span>
            </div>
          </div>

          <!-- Resolution Type Choice -->
          <div class="space-y-2">
            <label class="block font-mono uppercase text-zinc-400">
              {{ localeStore.t('Phương Án Xử Lý *', 'Resolution Action *') }}
            </label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                :class="[
                  'p-3 rounded-lg border cursor-pointer transition flex items-start gap-2.5',
                  resolutionType === 'GRANT_SKIN'
                    ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200'
                    : 'bg-[#181d28] border-[#262c3b] text-zinc-400 hover:text-zinc-200'
                ]"
              >
                <input
                  v-model="resolutionType"
                  type="radio"
                  value="GRANT_SKIN"
                  class="mt-0.5 accent-emerald-400"
                />
                <div>
                  <div class="font-bold font-mono text-xs flex items-center gap-1">
                    <Gift class="w-3.5 h-3.5" />
                    <span>GRANT_SKIN</span>
                  </div>
                  <p class="text-[11px] opacity-80 mt-0.5">
                    {{ localeStore.t('Cấp bù trang phục vào kho đồ người chơi.', 'Grant the skin into the player\'s inventory.') }}
                  </p>
                </div>
              </label>

              <label
                :class="[
                  'p-3 rounded-lg border cursor-pointer transition flex items-start gap-2.5',
                  resolutionType === 'REFUNDED'
                    ? 'bg-sky-950/40 border-sky-500 text-sky-200'
                    : 'bg-[#181d28] border-[#262c3b] text-zinc-400 hover:text-zinc-200'
                ]"
              >
                <input
                  v-model="resolutionType"
                  type="radio"
                  value="REFUNDED"
                  class="mt-0.5 accent-sky-400"
                />
                <div>
                  <div class="font-bold font-mono text-xs flex items-center gap-1">
                    <Undo2 class="w-3.5 h-3.5" />
                    <span>REFUNDED</span>
                  </div>
                  <p class="text-[11px] opacity-80 mt-0.5">
                    {{ localeStore.t('Đã hoàn tiền thủ công qua ngân hàng/PayOS.', 'Manually refunded via bank/PayOS.') }}
                  </p>
                </div>
              </label>
            </div>
          </div>

          <!-- Note -->
          <div>
            <label class="block font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Ghi Chú Đối Soát (3 – 500 ký tự) *', 'Resolution Note (3 – 500 chars) *') }}
            </label>
            <textarea
              v-model="resolutionNote"
              rows="3"
              minlength="3"
              maxlength="500"
              required
              :placeholder="localeStore.t('Ghi rõ mã giao dịch ngân hàng hoặc lý do xử lý...', 'Include bank transaction ref or resolution reason...')"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 focus:border-amber-400 focus:outline-none resize-none"
            ></textarea>
            <div class="text-right text-[10px] font-mono text-zinc-500 mt-0.5">
              {{ resolutionNote.trim().length }} / 500
            </div>
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-[#222732]">
            <button
              type="button"
              @click="closeResolveModal"
              :disabled="isResolving"
              class="px-4 py-2 rounded font-mono text-zinc-300 bg-[#1c2230] hover:bg-[#262c3b] transition cursor-pointer"
            >
              {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
            </button>
            <button
              type="submit"
              :disabled="isResolving"
              class="px-5 py-2 rounded font-mono font-bold bg-amber-400 hover:bg-amber-300 text-black transition cursor-pointer disabled:opacity-50"
            >
              {{ isResolving ? localeStore.t('Đang lưu...', 'Resolving...') : localeStore.t('Xác Nhận Xử Lý', 'Confirm Resolution') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

