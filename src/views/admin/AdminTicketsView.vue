<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import {
  Ticket,
  Plus,
  Search,
  RefreshCw,
  Copy,
  Check,
  Ban,
  Layers,
  Download,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-vue-next'
import type {
  AdminTicketItem,
  AdminTicketSummary,
  GenerateTicketsResponse
} from '../../types/ticket'
import { adminService } from '../../services/adminService'
import { useLocaleStore } from '../../stores/locale'
import { formatDate } from '../../utils/formatters'
import { API_ERROR_CODES, getApiErrorMessage, getErrorCode } from '../../utils/apiErrors'
import DataLoading from '../../components/common/DataLoading.vue'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal.vue'

const localeStore = useLocaleStore()

// List & Pagination State
const tickets = ref<AdminTicketItem[]>([])
const summary = ref<AdminTicketSummary>({
  available: 0,
  claimed: 0,
  redeemed: 0,
  revoked: 0,
  total: 0
})
const statusFilter = ref<'all' | 'AVAILABLE' | 'CLAIMED' | 'REDEEMED' | 'REVOKED'>('all')
const searchQuery = ref('')
const currentPage = ref(1)
const pageLimit = 20
const totalItems = ref(0)
const totalPages = ref(1)
const isLoading = ref(true)
const isRefreshing = ref(false)

// Copy feedback
const copiedKey = ref<string | null>(null)
const copyText = async (text: string, key: string) => {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 1800)
  } catch {
    showToast(localeStore.t('Không thể sao chép vào bộ nhớ tạm.', 'Failed to copy to clipboard.'), 'error')
  }
}

// Toast Notification
const toastMessage = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null
const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 4500)
}

// Fetch tickets
const loadTickets = async () => {
  isLoading.value = true
  selectedTicketIds.value = []
  try {
    const res = await adminService.getTickets({
      status: statusFilter.value,
      search: searchQuery.value.trim() || undefined,
      page: currentPage.value,
      limit: pageLimit
    })
    if (res.data) {
      tickets.value = res.data.items || []
      totalItems.value = res.data.totalItems ?? tickets.value.length
      totalPages.value = Math.max(1, res.data.totalPages ?? 1)
      if (res.data.summary) {
        summary.value = res.data.summary
      }
    }
  } catch (err) {
    console.error('Lỗi khi tải danh sách Reward Tickets:', err)
    tickets.value = []
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể tải danh sách mã quà tặng.', 'Failed to load reward tickets.'),
      'error'
    )
  } finally {
    isLoading.value = false
  }
}

const refreshData = async () => {
  isRefreshing.value = true
  try {
    await loadTickets()
  } finally {
    isRefreshing.value = false
  }
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    currentPage.value = 1
    loadTickets()
  }, 350)
})

watch(statusFilter, () => {
  currentPage.value = 1
  loadTickets()
})

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    loadTickets()
  }
}

onMounted(() => {
  loadTickets()
})

// Generate Modal
const isGenerateModalOpen = ref(false)
const generateForm = ref({
  quantity: 10,
  note: ''
})
const generateError = ref('')
const isGenerating = ref(false)
const generatedBatch = ref<GenerateTicketsResponse | null>(null)

const openGenerateModal = () => {
  generateForm.value = { quantity: 10, note: '' }
  generateError.value = ''
  isGenerateModalOpen.value = true
}

const submitGenerate = async () => {
  const qty = Math.trunc(Number(generateForm.value.quantity))
  if (!Number.isFinite(qty) || qty < 1 || qty > 500) {
    generateError.value = localeStore.t(
      'Số lượng mã cần tạo phải nằm trong khoảng 1 – 500.',
      'Quantity must be between 1 and 500.'
    )
    return
  }
  if (generateForm.value.note.trim().length > 200) {
    generateError.value = localeStore.t('Ghi chú tối đa 200 ký tự.', 'Note must be 200 characters or less.')
    return
  }

  generateError.value = ''
  isGenerating.value = true
  try {
    const res = await adminService.generateTickets({
      quantity: qty,
      note: generateForm.value.note.trim() || null
    })
    isGenerateModalOpen.value = false
    if (res.data) {
      generatedBatch.value = res.data
    }
    showToast(
      localeStore.t(`Đã phát hành thành công ${qty} mã quà tặng!`, `Successfully generated ${qty} reward tickets!`),
      'success'
    )
    currentPage.value = 1
    await loadTickets()
  } catch (err) {
    generateError.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể tạo lô mã quà tặng. Vui lòng thử lại.',
      'Failed to generate reward tickets. Please try again.'
    )
  } finally {
    isGenerating.value = false
  }
}

const downloadGeneratedCodes = (ext: 'txt' | 'csv') => {
  if (!generatedBatch.value) return
  const batch = generatedBatch.value
  let content = ''
  if (ext === 'csv') {
    const header = 'Code,BatchId,Note\n'
    const safeNote = `"${(batch.note || '').replace(/"/g, '""')}"`
    content = '\uFEFF' + header + batch.codes.map(c => `${c},${batch.batchId},${safeNote}`).join('\n')
  } else {
    content = batch.codes.join('\n')
  }
  const blob = new Blob([content], { type: ext === 'csv' ? 'text/csv;charset=utf-8;' : 'text/plain;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `tickets-${batch.batchId}.${ext}`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// Revoke Modal (Single)
const ticketPendingRevoke = ref<AdminTicketItem | null>(null)
const isRevoking = ref(false)

const canRevoke = (t: AdminTicketItem) => {
  const st = String(t.status || '').toUpperCase()
  return st === 'AVAILABLE' || st === 'CLAIMED'
}

// Multi-select Bulk Revoke State
const selectedTicketIds = ref<string[]>([])
const isBulkRevokeModalOpen = ref(false)
const bulkRevokeReason = ref('')
const bulkRevokeError = ref('')
const isBulkRevoking = ref(false)

const revocableTicketsOnPage = computed(() => tickets.value.filter(canRevoke))

const isTicketSelected = (id: string) => selectedTicketIds.value.includes(id)

const isAllRevocableSelected = computed(() => {
  const revocable = revocableTicketsOnPage.value
  if (revocable.length === 0) return false
  return revocable.every(t => selectedTicketIds.value.includes(t.id))
})

const isSomeRevocableSelected = computed(() => {
  return selectedTicketIds.value.length > 0 && !isAllRevocableSelected.value
})

const selectedTicketsOnPage = computed(() =>
  tickets.value.filter(t => selectedTicketIds.value.includes(t.id))
)

const toggleSelectTicket = (item: AdminTicketItem) => {
  if (!canRevoke(item)) return
  if (selectedTicketIds.value.includes(item.id)) {
    selectedTicketIds.value = selectedTicketIds.value.filter(id => id !== item.id)
  } else {
    selectedTicketIds.value = [...selectedTicketIds.value, item.id]
  }
}

const toggleSelectAllOnPage = () => {
  const revocableIds = revocableTicketsOnPage.value.map(t => t.id)
  if (revocableIds.length === 0) return
  if (isAllRevocableSelected.value) {
    selectedTicketIds.value = []
  } else {
    selectedTicketIds.value = revocableIds.slice(0, 500)
  }
}

const clearSelection = () => {
  selectedTicketIds.value = []
}

const openBulkRevokeModal = () => {
  if (selectedTicketIds.value.length === 0) return
  bulkRevokeReason.value = ''
  bulkRevokeError.value = ''
  isBulkRevokeModalOpen.value = true
}

const confirmBulkRevoke = async () => {
  if (isBulkRevoking.value) return
  const uniqueIds = Array.from(new Set(selectedTicketIds.value.filter(Boolean)))
  if (uniqueIds.length === 0 || uniqueIds.length > 500) {
    bulkRevokeError.value = localeStore.t(
      'Danh sách mã chọn thu hồi phải từ 1 đến 500 mã mỗi lần.',
      'Please select between 1 and 500 tickets to revoke.'
    )
    return
  }
  if (bulkRevokeReason.value.trim().length > 200) {
    bulkRevokeError.value = localeStore.t('Lý do tối đa 200 ký tự.', 'Reason must be 200 characters or less.')
    return
  }

  bulkRevokeError.value = ''
  isBulkRevoking.value = true
  try {
    const res = await adminService.revokeTicketsBulk({
      ticketIds: uniqueIds,
      reason: bulkRevokeReason.value.trim() || null
    })
    const data = res.data
    const revoked = data?.revokedCount ?? 0
    const skipped = data?.skippedCount ?? 0
    const skippedRedeemed = data?.skippedRedeemedCount ?? 0
    const skippedAlreadyRevoked = data?.skippedAlreadyRevokedCount ?? 0

    let summaryText = localeStore.t(
      `Đã thu hồi thành công ${revoked}/${data?.requestedCount ?? uniqueIds.length} mã quà tặng.`,
      `Successfully revoked ${revoked}/${data?.requestedCount ?? uniqueIds.length} reward ticket(s).`
    )
    if (skipped > 0) {
      const detailParts: string[] = []
      if (skippedRedeemed > 0) {
        detailParts.push(localeStore.t(`${skippedRedeemed} đã sử dụng`, `${skippedRedeemed} redeemed`))
      }
      if (skippedAlreadyRevoked > 0) {
        detailParts.push(localeStore.t(`${skippedAlreadyRevoked} đã thu hồi trước đó`, `${skippedAlreadyRevoked} already revoked`))
      }
      summaryText +=
        detailParts.length > 0
          ? localeStore.t(
              ` Bỏ qua ${skipped} mã (${detailParts.join(', ')}).`,
              ` Skipped ${skipped} (${detailParts.join(', ')}).`
            )
          : localeStore.t(` Bỏ qua ${skipped} mã không khả dụng.`, ` Skipped ${skipped} non-revocable ticket(s).`)
    }

    isBulkRevokeModalOpen.value = false
    clearSelection()
    showToast(summaryText, revoked > 0 ? 'success' : 'info')
    await loadTickets()
  } catch (err) {
    bulkRevokeError.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể thu hồi các mã đã chọn. Vui lòng thử lại.',
      'Failed to bulk revoke selected tickets. Please try again.'
    )
  } finally {
    isBulkRevoking.value = false
  }
}

// Batch Revoke State (by batchId)
const isBatchRevokeModalOpen = ref(false)
const batchRevokeId = ref('')
const batchRevokeReason = ref('')
const batchRevokeError = ref('')
const isBatchRevoking = ref(false)

const availableBatchesOnPage = computed(() => {
  const map = new Map<string, { batchId: string; note: string; revocableVisible: number; totalVisible: number }>()
  for (const item of tickets.value) {
    const bid = (item.batchId || '').trim()
    if (!bid) continue
    const existing = map.get(bid)
    if (existing) {
      existing.totalVisible += 1
      if (canRevoke(item)) existing.revocableVisible += 1
      if (!existing.note && item.note) existing.note = item.note
    } else {
      map.set(bid, {
        batchId: bid,
        note: item.note || '',
        revocableVisible: canRevoke(item) ? 1 : 0,
        totalVisible: 1
      })
    }
  }
  return Array.from(map.values())
})

const openBatchRevokeModal = (prefillBatchId?: string) => {
  batchRevokeId.value = (prefillBatchId || '').trim()
  batchRevokeReason.value = ''
  batchRevokeError.value = ''
  isBatchRevokeModalOpen.value = true
}

const confirmBatchRevoke = async () => {
  if (isBatchRevoking.value) return
  const cleanBatchId = batchRevokeId.value.trim()
  if (!cleanBatchId) {
    batchRevokeError.value = localeStore.t(
      'Vui lòng nhập hoặc chọn Batch ID cần thu hồi.',
      'Please enter or select a Batch ID to revoke.'
    )
    return
  }
  if (batchRevokeReason.value.trim().length > 200) {
    batchRevokeError.value = localeStore.t('Lý do tối đa 200 ký tự.', 'Reason must be 200 characters or less.')
    return
  }

  batchRevokeError.value = ''
  isBatchRevoking.value = true
  try {
    const res = await adminService.revokeTicketsBatch({
      batchId: cleanBatchId,
      reason: batchRevokeReason.value.trim() || null
    })
    const data = res.data
    const revoked = data?.revokedCount ?? 0
    const totalInBatch = data?.totalInBatch ?? revoked
    const skippedRedeemed = data?.skippedRedeemedCount ?? 0
    const skippedAlreadyRevoked = data?.skippedAlreadyRevokedCount ?? 0

    let summaryText = localeStore.t(
      `Đã thu hồi ${revoked}/${totalInBatch} mã trong lô ${data?.batchId || cleanBatchId}.`,
      `Revoked ${revoked}/${totalInBatch} ticket(s) in batch ${data?.batchId || cleanBatchId}.`
    )
    const skippedParts: string[] = []
    if (skippedRedeemed > 0) {
      skippedParts.push(localeStore.t(`${skippedRedeemed} đã sử dụng (giữ nguyên)`, `${skippedRedeemed} redeemed (untouched)`))
    }
    if (skippedAlreadyRevoked > 0) {
      skippedParts.push(localeStore.t(`${skippedAlreadyRevoked} đã thu hồi trước đó`, `${skippedAlreadyRevoked} already revoked`))
    }
    if (skippedParts.length > 0) {
      summaryText += ` (${skippedParts.join(', ')}).`
    }

    isBatchRevokeModalOpen.value = false
    clearSelection()
    showToast(summaryText, 'success')
    await loadTickets()
  } catch (err: any) {
    const code = getErrorCode(err)
    const status = err?.status ?? err?.response?.status
    if (code === API_ERROR_CODES.TICKET_BATCH_NO_REVOCABLE || status === 409) {
      batchRevokeError.value = getApiErrorMessage(
        err,
        localeStore.locale,
        'Toàn bộ mã trong lô này đã được sử dụng (REDEEMED) hoặc đã thu hồi trước đó.',
        'All tickets in this batch have already been redeemed or revoked.'
      )
      await loadTickets()
    } else if (code === API_ERROR_CODES.TICKET_BATCH_NOT_FOUND || status === 404) {
      batchRevokeError.value = getApiErrorMessage(
        err,
        localeStore.locale,
        `Không tìm thấy lô mã '${cleanBatchId}'. Vui lòng kiểm tra lại Batch ID.`,
        `Ticket batch '${cleanBatchId}' was not found. Please check the Batch ID.`
      )
    } else {
      batchRevokeError.value = getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể thu hồi lô mã quà tặng. Vui lòng thử lại.',
        'Failed to revoke ticket batch. Please try again.'
      )
    }
  } finally {
    isBatchRevoking.value = false
  }
}

const confirmRevokeTicket = async () => {
  const target = ticketPendingRevoke.value
  if (!target || isRevoking.value) return
  isRevoking.value = true
  try {
    await adminService.revokeTicket(target.id)
    showToast(
      localeStore.t(`Đã thu hồi mã quà tặng ${target.code}.`, `Revoked reward ticket ${target.code}.`),
      'info'
    )
    ticketPendingRevoke.value = null
    await loadTickets()
  } catch (err) {
    const code = getErrorCode(err)
    if (code === API_ERROR_CODES.TICKET_ALREADY_TERMINAL) {
      showToast(
        localeStore.t(
          'Mã này đã được đổi hoặc thu hồi trước đó — đang làm mới bảng.',
          'This ticket was already redeemed or revoked — refreshing list.'
        ),
        'error'
      )
      ticketPendingRevoke.value = null
      await loadTickets()
    } else {
      showToast(
        getApiErrorMessage(err, localeStore.locale, 'Không thể thu hồi mã quà tặng.', 'Failed to revoke ticket.'),
        'error'
      )
    }
  } finally {
    isRevoking.value = false
  }
}

const getStatusBadge = (status: string) => {
  switch (String(status || '').toUpperCase()) {
    case 'AVAILABLE':
      return {
        label: localeStore.t('Sẵn sàng', 'Available'),
        cls: 'bg-sky-950/70 text-sky-300 border-sky-600/50',
        dot: 'bg-sky-400'
      }
    case 'CLAIMED':
      return {
        label: localeStore.t('Đã nhặt', 'Claimed'),
        cls: 'bg-amber-950/70 text-amber-300 border-amber-600/50',
        dot: 'bg-amber-400'
      }
    case 'REDEEMED':
      return {
        label: localeStore.t('Đã sử dụng', 'Redeemed'),
        cls: 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50',
        dot: 'bg-emerald-400'
      }
    case 'REVOKED':
      return {
        label: localeStore.t('Đã thu hồi', 'Revoked'),
        cls: 'bg-rose-950/70 text-rose-300 border-rose-600/50',
        dot: 'bg-rose-400'
      }
    default:
      return {
        label: status,
        cls: 'bg-zinc-800 text-zinc-300 border-zinc-700',
        dot: 'bg-zinc-400'
      }
  }
}

const summaryCards = computed(() => [
  {
    key: 'total',
    label: localeStore.t('TỔNG MÃ PHÁT HÀNH', 'TOTAL TICKETS'),
    value: summary.value.total,
    color: 'text-white',
    accent: 'border-[#222732]'
  },
  {
    key: 'available',
    label: localeStore.t('CHƯA NHẶT (AVAILABLE)', 'AVAILABLE'),
    value: summary.value.available,
    color: 'text-sky-400',
    accent: 'border-sky-500/25'
  },
  {
    key: 'claimed',
    label: localeStore.t('ĐANG GIỮ (CLAIMED)', 'CLAIMED'),
    value: summary.value.claimed,
    color: 'text-amber-400',
    accent: 'border-amber-500/25'
  },
  {
    key: 'redeemed',
    label: localeStore.t('ĐÃ ĐỔI SKIN (REDEEMED)', 'REDEEMED'),
    value: summary.value.redeemed,
    color: 'text-emerald-400',
    accent: 'border-emerald-500/25'
  },
  {
    key: 'revoked',
    label: localeStore.t('ĐÃ THU HỒI (REVOKED)', 'REVOKED'),
    value: summary.value.revoked,
    color: 'text-rose-400',
    accent: 'border-rose-500/25'
  }
])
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
      <div>
        <h1 class="text-xl sm:text-2xl font-bold tracking-wider text-white uppercase flex items-center gap-2.5">
          <Ticket class="w-6 h-6 text-amber-400" />
          <span>{{ localeStore.t('KHO MÃ QUÀ TẶNG (REWARD TICKETS)', 'REWARD TICKETS VAULT') }}</span>
        </h1>
        <p class="text-xs font-mono text-zinc-400 mt-1">
          {{ localeStore.t('Vé quà tặng dùng chung — người chơi tự chọn đổi bất kỳ nhân vật nào đang mở bán trong Cửa hàng.', 'Universal reward tickets — players can redeem any active character skin in the Store.') }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          @click="refreshData"
          :disabled="isRefreshing"
          class="flex items-center gap-2 px-3 py-1.5 bg-[#171b26] hover:bg-[#222736] border border-[#262c3d] text-slate-200 text-xs font-medium rounded transition disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRefreshing }" />
          <span>{{ isRefreshing ? localeStore.t('Đang đồng bộ...', 'Syncing...') : localeStore.t('Làm mới', 'Refresh') }}</span>
        </button>

        <button
          @click="openBatchRevokeModal()"
          class="px-3 py-1.5 rounded bg-rose-950/60 hover:bg-rose-900/70 border border-rose-600/40 text-rose-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
        >
          <Layers class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Thu Hồi Theo Lô', 'Revoke Batch') }}</span>
        </button>

        <button
          @click="openGenerateModal"
          class="px-3.5 py-1.5 rounded bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 hover:bg-amber-300 transition shadow-md shadow-amber-400/20 cursor-pointer"
        >
          <Plus class="w-4 h-4" />
          <span>{{ localeStore.t('Tạo Lô Mã Mới', 'Generate Batch') }}</span>
        </button>
      </div>
    </div>

    <!-- 5 Summary Cards -->
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      <div
        v-for="card in summaryCards"
        :key="card.key"
        :class="['bg-[#11141c] border rounded-lg p-4 space-y-1.5 shadow-md', card.accent]"
      >
        <div class="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {{ card.label }}
        </div>
        <div :class="['text-2xl font-mono font-bold', card.color]">
          {{ card.value }}
        </div>
      </div>
    </div>

    <!-- Table Container -->
    <div class="bg-[#11141c] border border-[#222732] rounded-lg shadow-lg shadow-black/40 overflow-hidden flex flex-col">
      <!-- Filter Bar -->
      <div class="p-4 sm:p-5 border-b border-[#222732] flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <!-- Status Filter Tabs -->
        <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
          <button
            v-for="st in (['all', 'AVAILABLE', 'CLAIMED', 'REDEEMED', 'REVOKED'] as const)"
            :key="st"
            @click="statusFilter = st"
            :class="[
              'px-3 py-1.5 rounded transition cursor-pointer font-medium',
              statusFilter === st
                ? 'bg-amber-400 text-black font-bold shadow-md shadow-amber-400/20'
                : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
            ]"
          >
            {{
              st === 'all' ? localeStore.t('TẤT CẢ', 'ALL') :
              st === 'AVAILABLE' ? localeStore.t('SẴN SÀNG', 'AVAILABLE') :
              st === 'CLAIMED' ? localeStore.t('ĐÃ NHẶT', 'CLAIMED') :
              st === 'REDEEMED' ? localeStore.t('ĐÃ DÙNG', 'REDEEMED') :
              localeStore.t('ĐÃ THU HỒI', 'REVOKED')
            }}
          </button>
        </div>

        <!-- Search Box -->
        <div class="relative w-full lg:w-80">
          <Search class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="localeStore.t('Tìm mã XXXX-XXXX, batchId, username...', 'Search code XXXX-XXXX, batchId, username...')"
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

      <!-- Bulk Action Bar (hiện khi đã chọn >= 1 mã có thể thu hồi) -->
      <div
        v-if="selectedTicketIds.length > 0"
        class="px-4 sm:px-5 py-2.5 bg-rose-950/35 border-b border-rose-500/35 flex flex-wrap items-center justify-between gap-3 text-xs font-mono"
      >
        <div class="flex items-center gap-2 text-rose-200">
          <span class="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-300 font-bold">
            {{ selectedTicketIds.length }}
          </span>
          <span>
            {{
              localeStore.t(
                `Đã chọn ${selectedTicketIds.length} mã có thể thu hồi`,
                `${selectedTicketIds.length} revocable ticket(s) selected`
              )
            }}
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="clearSelection"
            class="px-3 py-1.5 rounded bg-[#181d28] hover:bg-[#262c3b] border border-[#262c3b] text-zinc-300 hover:text-white transition cursor-pointer"
          >
            {{ localeStore.t('Bỏ chọn', 'Clear Selection') }}
          </button>

          <button
            type="button"
            @click="openBulkRevokeModal"
            class="px-3.5 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold transition shadow-md shadow-rose-900/40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Ban class="w-3.5 h-3.5" />
            <span>
              {{
                localeStore.t(
                  `Thu hồi đã chọn (${selectedTicketIds.length})`,
                  `Revoke Selected (${selectedTicketIds.length})`
                )
              }}
            </span>
          </button>
        </div>
      </div>

      <!-- Data Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-zinc-300 border-collapse">
          <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
            <tr>
              <th class="py-3.5 pl-4 pr-2 w-10">
                <input
                  type="checkbox"
                  :checked="isAllRevocableSelected"
                  :indeterminate.prop="isSomeRevocableSelected"
                  :disabled="isLoading || revocableTicketsOnPage.length === 0"
                  @change="toggleSelectAllOnPage"
                  class="w-4 h-4 rounded border-[#333c4f] bg-[#181d28] accent-amber-400 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  :title="localeStore.t('Chọn tất cả mã có thể thu hồi trên trang hiện tại', 'Select all revocable tickets on this page')"
                />
              </th>
              <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Mã Gift Code', 'Ticket Code') }}</th>
              <th class="py-3.5 px-3 font-semibold text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Nhân Vật Đã Đổi', 'Redeemed Skin') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Người Nhặt (Claimed)', 'Claimed By') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Người Dùng (Redeemed)', 'Redeemed By') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Lô / Ghi Chú', 'Batch / Note') }}</th>
              <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Thao Tác', 'Actions') }}</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-[#1c2230]">
            <tr v-if="isLoading">
              <td colspan="8" class="py-12">
                <DataLoading
                  mode="admin"
                  size="md"
                  :text="localeStore.t('Đang đồng bộ kho mã quà tặng...', 'Syncing reward tickets vault...')"
                  :sub-text="localeStore.t('Truy xuất trạng thái phát hành và lịch sử đổi mã...', 'Fetching issued codes and redemption history...')"
                  min-height="160px"
                />
              </td>
            </tr>

            <template v-else>
              <tr
                v-for="item in tickets"
                :key="item.id"
                :class="[
                  'hover:bg-[#151922] transition-colors',
                  isTicketSelected(item.id) ? 'bg-rose-950/15' : ''
                ]"
              >
                <!-- Row Select Checkbox (ONLY enabled for AVAILABLE / CLAIMED) -->
                <td class="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    :checked="isTicketSelected(item.id)"
                    :disabled="!canRevoke(item)"
                    @change="toggleSelectTicket(item)"
                    class="w-4 h-4 rounded border-[#333c4f] bg-[#181d28] accent-amber-400 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
                    :title="
                      canRevoke(item)
                        ? localeStore.t('Chọn mã này để thu hồi hàng loạt', 'Select ticket for bulk revoke')
                        : localeStore.t('Mã đã sử dụng hoặc đã thu hồi không thể chọn', 'Redeemed or already revoked tickets cannot be selected')
                    "
                  />
                </td>

                <!-- Code + Copy -->
                <td class="py-3 px-4 whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <span class="font-mono font-bold text-amber-400 tracking-wider text-sm">{{ item.code }}</span>
                    <button
                      type="button"
                      @click="copyText(item.code, item.id)"
                      class="p-1 rounded bg-[#181d28] hover:bg-[#262c3b] text-zinc-400 hover:text-white transition cursor-pointer"
                      :title="localeStore.t('Sao chép mã', 'Copy code')"
                    >
                      <Check v-if="copiedKey === item.id" class="w-3.5 h-3.5 text-emerald-400" />
                      <Copy v-else class="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div class="text-[10px] font-mono text-zinc-500 mt-0.5">
                    {{ formatDate(item.createdAt, '--') }}
                  </div>
                </td>

                <!-- Status -->
                <td class="py-3 px-3 text-center whitespace-nowrap">
                  <span
                    :class="[
                      'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold border',
                      getStatusBadge(item.status).cls
                    ]"
                  >
                    <span :class="['w-1.5 h-1.5 rounded-full', getStatusBadge(item.status).dot]"></span>
                    <span>{{ getStatusBadge(item.status).label }}</span>
                  </span>
                </td>

                <!-- Redeemed Skin -->
                <td class="py-3 px-3 whitespace-nowrap font-mono">
                  <span v-if="item.redeemedItemKey" class="inline-flex items-center px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 font-semibold text-[11px]">
                    {{ item.redeemedItemKey }}
                  </span>
                  <span v-else class="text-zinc-600">--</span>
                </td>

                <!-- Claimed Info -->
                <td class="py-3 px-3 whitespace-nowrap">
                  <template v-if="item.claimedByUsername || item.claimedByUserId">
                    <router-link
                      v-if="item.claimedByUserId"
                      :to="`/admin/users/${item.claimedByUserId}`"
                      class="font-semibold text-white hover:text-amber-400 hover:underline"
                    >
                      {{ item.claimedByUsername || item.claimedByUserId }}
                    </router-link>
                    <span v-else class="font-semibold text-white">{{ item.claimedByUsername }}</span>
                    <div class="text-[10px] font-mono text-zinc-500">{{ formatDate(item.claimedAt, '--') }}</div>
                  </template>
                  <span v-else class="text-zinc-600 font-mono">--</span>
                </td>

                <!-- Redeemed Info -->
                <td class="py-3 px-3 whitespace-nowrap">
                  <template v-if="item.redeemedByUsername || item.redeemedByUserId">
                    <router-link
                      v-if="item.redeemedByUserId"
                      :to="`/admin/users/${item.redeemedByUserId}`"
                      class="font-semibold text-emerald-300 hover:text-amber-400 hover:underline"
                    >
                      {{ item.redeemedByUsername || item.redeemedByUserId }}
                    </router-link>
                    <span v-else class="font-semibold text-emerald-300">{{ item.redeemedByUsername }}</span>
                    <div class="text-[10px] font-mono text-zinc-500">{{ formatDate(item.redeemedAt, '--') }}</div>
                  </template>
                  <span v-else class="text-zinc-600 font-mono">--</span>
                </td>

                <!-- Batch & Note -->
                <td class="py-3 px-3 max-w-[230px]">
                  <div v-if="item.batchId" class="flex items-center gap-1.5">
                    <span class="font-mono text-[10px] text-zinc-400 truncate" :title="item.batchId">
                      {{ item.batchId }}
                    </span>
                    <button
                      type="button"
                      @click="openBatchRevokeModal(item.batchId)"
                      class="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-950/50 hover:bg-rose-900/70 border border-rose-600/30 text-rose-300 text-[10px] font-mono transition cursor-pointer"
                      :title="localeStore.t(`Thu hồi toàn bộ mã chưa dùng của lô ${item.batchId}`, `Revoke all unused tickets in batch ${item.batchId}`)"
                    >
                      <Layers class="w-2.5 h-2.5" />
                      <span>{{ localeStore.t('Thu hồi lô', 'Batch') }}</span>
                    </button>
                  </div>
                  <div v-if="item.note" class="text-[11px] text-zinc-300 truncate mt-0.5" :title="item.note">
                    {{ item.note }}
                  </div>
                  <span v-if="!item.batchId && !item.note" class="text-zinc-600 font-mono">--</span>
                </td>

                <!-- Actions: Revoke ONLY for AVAILABLE / CLAIMED (NO hard delete) -->
                <td class="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    v-if="canRevoke(item)"
                    type="button"
                    @click="ticketPendingRevoke = item"
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/60 hover:bg-rose-900/70 border border-rose-600/40 text-rose-300 text-[11px] font-mono font-semibold transition cursor-pointer"
                    :title="localeStore.t('Thu hồi mã quà tặng này', 'Revoke this reward ticket')"
                  >
                    <Ban class="w-3.5 h-3.5" />
                    <span>{{ localeStore.t('Thu hồi', 'Revoke') }}</span>
                  </button>
                  <span v-else class="text-[10px] font-mono text-zinc-600">
                    {{ localeStore.t('Không khả dụng', 'Locked') }}
                  </span>
                </td>
              </tr>

              <tr v-if="tickets.length === 0">
                <td colspan="8" class="py-12 text-center text-zinc-500 font-mono text-sm">
                  <AlertTriangle class="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                  {{ localeStore.t('Chưa có mã quà tặng nào khớp bộ lọc.', 'No reward tickets match the current filter.') }}
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- Pagination Footer -->
      <div class="p-4 border-t border-[#222732] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 font-mono bg-[#141822]">
        <div>
          {{ localeStore.t('Hiển thị', 'Showing') }} <strong class="text-white">{{ tickets.length }}</strong> {{ localeStore.t('trên tổng số', 'of') }} <strong class="text-amber-400">{{ totalItems }}</strong> {{ localeStore.t('mã', 'tickets') }}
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

    <!-- Modal 1: Generate Batch Modal -->
    <div
      v-if="isGenerateModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-lg w-full shadow-2xl overflow-hidden">
        <div class="p-4 sm:p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
          <h3 class="font-bold text-white text-base flex items-center gap-2">
            <Ticket class="w-5 h-5 text-amber-400" />
            <span>{{ localeStore.t('TẠO LÔ MÃ QUÀ TẶNG MỚI', 'GENERATE NEW TICKET BATCH') }}</span>
          </h3>
          <button
            type="button"
            @click="isGenerateModalOpen = false"
            class="p-1 text-zinc-400 hover:text-white rounded cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitGenerate" class="p-5 space-y-4 text-xs">
          <div v-if="generateError" class="p-3 bg-red-950/60 border border-red-700/50 rounded text-red-300 flex items-center gap-2">
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ generateError }}</span>
          </div>

          <!-- Quantity -->
          <div>
            <label class="block font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Số Lượng Mã (1 – 500) *', 'Quantity (1 – 500) *') }}
            </label>
            <input
              v-model.number="generateForm.quantity"
              type="number"
              min="1"
              max="500"
              required
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-amber-400 font-mono font-bold focus:border-amber-400 focus:outline-none"
            />
            <p class="text-[11px] text-zinc-500 font-mono mt-1.5">
              {{ localeStore.t('Mọi mã tạo ra dùng được cho tất cả nhân vật đang mở bán trong Cửa hàng (trừ nhân vật mặc định "kane").', 'All generated codes can be redeemed for any active skin in the Store (excluding default character "kane").') }}
            </p>
          </div>

          <!-- Note -->
          <div>
            <label class="block font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Ghi Chú Đợt Phát Hành (tối đa 200 ký tự)', 'Batch Note (max 200 chars)') }}
            </label>
            <textarea
              v-model="generateForm.note"
              rows="2"
              maxlength="200"
              :placeholder="localeStore.t('VD: Sự kiện minigame Discord tháng 12...', 'e.g. Discord giveaway event...')"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 focus:border-amber-400 focus:outline-none resize-none"
            ></textarea>
            <div class="text-right text-[10px] font-mono text-zinc-500 mt-0.5">
              {{ generateForm.note.length }} / 200
            </div>
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-[#222732]">
            <button
              type="button"
              @click="isGenerateModalOpen = false"
              :disabled="isGenerating"
              class="px-4 py-2 rounded font-mono text-zinc-300 bg-[#1c2230] hover:bg-[#262c3b] transition cursor-pointer"
            >
              {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
            </button>
            <button
              type="submit"
              :disabled="isGenerating"
              class="px-5 py-2 rounded font-mono font-bold bg-amber-400 hover:bg-amber-300 text-black transition cursor-pointer disabled:opacity-50"
            >
              {{ isGenerating ? localeStore.t('Đang phát hành...', 'Generating...') : localeStore.t('Phát Hành Ngay', 'Generate Now') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal 2: Generated Batch Result Modal -->
    <div
      v-if="generatedBatch"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div class="bg-[#11141c] border border-emerald-500/40 rounded-lg max-w-xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div class="p-4 sm:p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
          <div>
            <h3 class="font-bold text-emerald-400 text-base flex items-center gap-2">
              <CheckCircle class="w-5 h-5" />
              <span>{{ localeStore.t(`ĐÃ TẠO ${generatedBatch.quantity} MÃ THÀNH CÔNG`, `GENERATED ${generatedBatch.quantity} CODES`) }}</span>
            </h3>
            <p class="text-[11px] font-mono text-zinc-400 mt-0.5">
              Batch ID: <strong class="text-amber-300">{{ generatedBatch.batchId }}</strong>
              <span> • {{ localeStore.t('Áp dụng cho mọi nhân vật đang mở bán', 'Redeemable for any active Store skin') }}</span>
            </p>
          </div>
          <button
            type="button"
            @click="generatedBatch = null"
            class="p-1 text-zinc-400 hover:text-white rounded cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="p-5 overflow-y-auto space-y-3">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              @click="copyText(generatedBatch.codes.join('\n'), 'batch-all')"
              class="px-3 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-black font-mono font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Check v-if="copiedKey === 'batch-all'" class="w-3.5 h-3.5" />
              <Copy v-else class="w-3.5 h-3.5" />
              <span>{{ copiedKey === 'batch-all' ? localeStore.t('Đã chép tất cả!', 'Copied all!') : localeStore.t('Sao chép tất cả', 'Copy All Codes') }}</span>
            </button>

            <button
              type="button"
              @click="downloadGeneratedCodes('csv')"
              class="px-3 py-1.5 rounded bg-[#181d28] hover:bg-[#262c3b] border border-[#262c3b] text-zinc-200 font-mono text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download class="w-3.5 h-3.5 text-emerald-400" />
              <span>{{ localeStore.t('Tải CSV', 'Download CSV') }}</span>
            </button>

            <button
              type="button"
              @click="downloadGeneratedCodes('txt')"
              class="px-3 py-1.5 rounded bg-[#181d28] hover:bg-[#262c3b] border border-[#262c3b] text-zinc-200 font-mono text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Download class="w-3.5 h-3.5 text-sky-400" />
              <span>{{ localeStore.t('Tải TXT', 'Download TXT') }}</span>
            </button>
          </div>

          <div class="bg-[#0c0e14] border border-[#222732] rounded-lg p-3 max-h-64 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
            <div
              v-for="code in generatedBatch.codes"
              :key="code"
              class="px-2.5 py-1.5 rounded bg-[#141822] border border-[#1f2533] text-amber-300 font-bold flex items-center justify-between gap-1"
            >
              <span>{{ code }}</span>
              <button
                type="button"
                @click="copyText(code, 'gen-' + code)"
                class="text-zinc-500 hover:text-white cursor-pointer"
              >
                <Check v-if="copiedKey === 'gen-' + code" class="w-3 h-3 text-emerald-400" />
                <Copy v-else class="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        <div class="p-4 border-t border-[#222732] bg-[#141822] flex justify-end">
          <button
            type="button"
            @click="generatedBatch = null"
            class="px-4 py-2 rounded font-mono text-xs font-bold bg-[#1c2230] hover:bg-[#262c3b] text-white cursor-pointer"
          >
            {{ localeStore.t('Hoàn tất', 'Done') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal 3: Confirm Single Revoke -->
    <AdminConfirmModal
      :is-open="!!ticketPendingRevoke"
      :is-loading="isRevoking"
      :title="localeStore.t('Xác nhận thu hồi mã quà tặng', 'Confirm Ticket Revocation')"
      :message="localeStore.t(
        `Bạn có chắc chắn muốn thu hồi mã '${ticketPendingRevoke?.code || ''}'? Sau khi thu hồi, người chơi sẽ không thể sử dụng mã này nữa.`,
        `Are you sure you want to revoke ticket '${ticketPendingRevoke?.code || ''}'? Players will no longer be able to redeem it.`
      )"
      :confirm-text="localeStore.t('Thu Hồi Mã', 'Revoke Ticket')"
      @close="ticketPendingRevoke = null"
      @confirm="confirmRevokeTicket"
    />

    <!-- Modal 4: Confirm Bulk Revoke (Multi-select) -->
    <div
      v-if="isBulkRevokeModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div class="bg-[#11141c] border border-rose-500/40 rounded-lg max-w-lg w-full shadow-2xl overflow-hidden">
        <div class="p-4 sm:p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
          <h3 class="font-bold text-rose-300 text-base flex items-center gap-2">
            <Ban class="w-5 h-5 text-rose-400" />
            <span>{{ localeStore.t(`XÁC NHẬN THU HỒI ${selectedTicketIds.length} MÃ ĐÃ CHỌN`, `CONFIRM BULK REVOKE (${selectedTicketIds.length})`) }}</span>
          </h3>
          <button
            type="button"
            :disabled="isBulkRevoking"
            @click="isBulkRevokeModalOpen = false"
            class="p-1 text-zinc-400 hover:text-white rounded cursor-pointer disabled:opacity-40"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="confirmBulkRevoke" class="p-5 space-y-4 text-xs">
          <div v-if="bulkRevokeError" class="p-3 bg-red-950/60 border border-red-700/50 rounded text-red-300 flex items-center gap-2">
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ bulkRevokeError }}</span>
          </div>

          <div class="p-3 rounded bg-amber-950/40 border border-amber-500/35 text-amber-200 font-mono text-[11px] leading-relaxed flex items-start gap-2">
            <AlertTriangle class="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              {{
                localeStore.t(
                  'Chỉ thu hồi các mã Sẵn sàng (AVAILABLE) và Đã nhặt (CLAIMED). Các mã Đã sử dụng (REDEEMED) sẽ không bị ảnh hưởng.',
                  'Only AVAILABLE and CLAIMED tickets will be revoked. REDEEMED tickets will remain untouched.'
                )
              }}
            </span>
          </div>

          <!-- Danh sách tóm tắt các mã đang chọn -->
          <div class="space-y-1.5">
            <div class="font-mono uppercase text-[10px] text-zinc-400">
              {{ localeStore.t('Các mã đã chọn:', 'Selected ticket codes:') }}
            </div>
            <div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2.5 rounded bg-[#0c0e14] border border-[#222732] font-mono text-[11px]">
              <span
                v-for="t in selectedTicketsOnPage.slice(0, 12)"
                :key="t.id"
                class="px-2 py-0.5 rounded bg-[#181d28] border border-[#262c3b] text-amber-300 font-bold"
              >
                {{ t.code }}
              </span>
              <span
                v-if="selectedTicketIds.length > 12"
                class="px-2 py-0.5 rounded bg-[#181d28] text-zinc-400"
              >
                +{{ selectedTicketIds.length - 12 }} {{ localeStore.t('mã khác', 'more') }}
              </span>
            </div>
          </div>

          <!-- Lý do (Tùy chọn) -->
          <div>
            <label class="block font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Lý Do Thu Hồi (Tùy chọn, tối đa 200 ký tự)', 'Revocation Reason (Optional, max 200 chars)') }}
            </label>
            <input
              v-model="bulkRevokeReason"
              type="text"
              maxlength="200"
              :placeholder="localeStore.t('VD: Hủy mã phát dư sự kiện...', 'e.g. Revoking excess event codes...')"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-[#222732]">
            <button
              type="button"
              :disabled="isBulkRevoking"
              @click="isBulkRevokeModalOpen = false"
              class="px-4 py-2 rounded font-mono text-zinc-300 bg-[#1c2230] hover:bg-[#262c3b] transition cursor-pointer disabled:opacity-50"
            >
              {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
            </button>
            <button
              type="submit"
              :disabled="isBulkRevoking"
              class="px-5 py-2 rounded font-mono font-bold bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Ban class="w-3.5 h-3.5" />
              <span>
                {{
                  isBulkRevoking
                    ? localeStore.t('Đang thu hồi...', 'Revoking...')
                    : localeStore.t(`Xác Nhận Thu Hồi (${selectedTicketIds.length})`, `Confirm Revoke (${selectedTicketIds.length})`)
                }}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal 5: Batch Revoke Modal (by batchId) -->
    <div
      v-if="isBatchRevokeModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div class="bg-[#11141c] border border-rose-500/40 rounded-lg max-w-lg w-full shadow-2xl overflow-hidden">
        <div class="p-4 sm:p-5 border-b border-[#222732] flex items-center justify-between bg-[#151922]">
          <h3 class="font-bold text-rose-300 text-base flex items-center gap-2">
            <Layers class="w-5 h-5 text-rose-400" />
            <span>{{ localeStore.t('THU HỒI TOÀN BỘ MÃ THEO LÔ (BATCH)', 'REVOKE TICKET BATCH') }}</span>
          </h3>
          <button
            type="button"
            :disabled="isBatchRevoking"
            @click="isBatchRevokeModalOpen = false"
            class="p-1 text-zinc-400 hover:text-white rounded cursor-pointer disabled:opacity-40"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="confirmBatchRevoke" class="p-5 space-y-4 text-xs">
          <div v-if="batchRevokeError" class="p-3 bg-red-950/60 border border-red-700/50 rounded text-red-300 flex items-center gap-2">
            <AlertCircle class="w-4 h-4 shrink-0" />
            <span>{{ batchRevokeError }}</span>
          </div>

          <!-- Chọn nhanh Batch từ trang hiện tại -->
          <div v-if="availableBatchesOnPage.length > 0" class="space-y-1.5">
            <div class="font-mono uppercase text-[10px] text-zinc-400">
              {{ localeStore.t('Chọn nhanh từ các lô đang hiển thị:', 'Quick-pick from visible batches:') }}
            </div>
            <div class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              <button
                v-for="b in availableBatchesOnPage"
                :key="b.batchId"
                type="button"
                @click="batchRevokeId = b.batchId"
                :class="[
                  'px-2.5 py-1 rounded border font-mono text-[11px] transition cursor-pointer flex items-center gap-1.5',
                  batchRevokeId === b.batchId
                    ? 'bg-amber-400/20 border-amber-400 text-amber-300 font-bold'
                    : 'bg-[#181d28] border-[#262c3b] text-zinc-300 hover:border-zinc-500'
                ]"
                :title="b.note || b.batchId"
              >
                <span>{{ b.batchId }}</span>
                <span class="text-[10px] text-zinc-500">({{ b.revocableVisible }}/{{ b.totalVisible }})</span>
              </button>
            </div>
          </div>

          <!-- Nhập trực tiếp Batch ID -->
          <div>
            <label class="block font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Mã Lô (Batch ID) *', 'Batch ID *') }}
            </label>
            <input
              v-model="batchRevokeId"
              type="text"
              required
              :placeholder="localeStore.t('VD: BATCH-20261217073136-52X9', 'e.g. BATCH-20261217073136-52X9')"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-amber-300 font-mono font-bold focus:border-amber-400 focus:outline-none placeholder-zinc-600"
            />
          </div>

          <!-- Lý do (Tùy chọn) -->
          <div>
            <label class="block font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Lý Do Thu Hồi (Tùy chọn, tối đa 200 ký tự)', 'Revocation Reason (Optional, max 200 chars)') }}
            </label>
            <input
              v-model="batchRevokeReason"
              type="text"
              maxlength="200"
              :placeholder="localeStore.t('VD: Đóng đợt phát mã sự kiện...', 'e.g. Closing event giveaway batch...')"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div class="p-3 rounded bg-amber-950/40 border border-amber-500/35 text-amber-200 font-mono text-[11px] leading-relaxed flex items-start gap-2">
            <AlertTriangle class="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              {{
                localeStore.t(
                  'Chỉ thu hồi các mã Sẵn sàng (AVAILABLE) và Đã nhặt (CLAIMED) thuộc lô này. Các mã Đã sử dụng (REDEEMED) sẽ không bị ảnh hưởng.',
                  'Only AVAILABLE and CLAIMED tickets in this batch will be revoked. REDEEMED tickets will remain untouched.'
                )
              }}
            </span>
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-3 border-t border-[#222732]">
            <button
              type="button"
              :disabled="isBatchRevoking"
              @click="isBatchRevokeModalOpen = false"
              class="px-4 py-2 rounded font-mono text-zinc-300 bg-[#1c2230] hover:bg-[#262c3b] transition cursor-pointer disabled:opacity-50"
            >
              {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
            </button>
            <button
              type="submit"
              :disabled="isBatchRevoking || !batchRevokeId.trim()"
              class="px-5 py-2 rounded font-mono font-bold bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Layers class="w-3.5 h-3.5" />
              <span>
                {{
                  isBatchRevoking
                    ? localeStore.t('Đang thu hồi lô...', 'Revoking batch...')
                    : localeStore.t('Xác Nhận Thu Hồi Cả Lô', 'Confirm Batch Revoke')
                }}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

