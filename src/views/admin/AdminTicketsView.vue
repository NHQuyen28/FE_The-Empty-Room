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
import type { AdminStoreItem } from '../../types/admin'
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

// Active skins for Generate Modal dropdown (exclude default character 'kane')
const activeSkins = ref<AdminStoreItem[]>([])
const loadActiveSkins = async () => {
  try {
    const res = await adminService.getAdminSkins({ status: 'active', page: 1, limit: 100 })
    activeSkins.value = (res.data?.items || []).filter(
      s => s.status === 'active' && (s.itemKey || '').toLowerCase() !== 'kane'
    )
  } catch {
    activeSkins.value = []
  }
}

onMounted(() => {
  loadTickets()
  loadActiveSkins()
})

// Generate Modal
const isGenerateModalOpen = ref(false)
const generateForm = ref({
  quantity: 10,
  targetItemKey: '',
  note: ''
})
const generateError = ref('')
const isGenerating = ref(false)
const generatedBatch = ref<GenerateTicketsResponse | null>(null)

const openGenerateModal = () => {
  generateForm.value = { quantity: 10, targetItemKey: '', note: '' }
  generateError.value = ''
  isGenerateModalOpen.value = true
  if (activeSkins.value.length === 0) {
    void loadActiveSkins()
  }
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
      targetItemKey: generateForm.value.targetItemKey.trim() || null,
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
    const header = 'Code,BatchId,TargetItemKey,Note\n'
    const safeNote = `"${(batch.note || '').replace(/"/g, '""')}"`
    const target = batch.targetItemKey || 'ANY_ACTIVE_SKIN'
    content = '\uFEFF' + header + batch.codes.map(c => `${c},${batch.batchId},${target},${safeNote}`).join('\n')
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

// Revoke Modal
const ticketPendingRevoke = ref<AdminTicketItem | null>(null)
const isRevoking = ref(false)

const canRevoke = (t: AdminTicketItem) => {
  const st = String(t.status || '').toUpperCase()
  return st === 'AVAILABLE' || st === 'CLAIMED'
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
      <h1 class="text-xl sm:text-2xl font-bold tracking-wider text-white uppercase flex items-center gap-2.5">
        <Ticket class="w-6 h-6 text-amber-400" />
        <span>{{ localeStore.t('KHO MÃ QUÀ TẶNG (REWARD TICKETS)', 'REWARD TICKETS VAULT') }}</span>
      </h1>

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

      <!-- Data Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-zinc-300 border-collapse">
          <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
            <tr>
              <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Mã Gift Code', 'Ticket Code') }}</th>
              <th class="py-3.5 px-3 font-semibold text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Skin Chỉ Định / Đã Đổi', 'Target / Redeemed Skin') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Người Nhặt (Claimed)', 'Claimed By') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Người Dùng (Redeemed)', 'Redeemed By') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Lô / Ghi Chú', 'Batch / Note') }}</th>
              <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Thao Tác', 'Actions') }}</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-[#1c2230]">
            <tr v-if="isLoading">
              <td colspan="7" class="py-12">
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
                class="hover:bg-[#151922] transition-colors"
              >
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

                <!-- Target / Redeemed Skin -->
                <td class="py-3 px-3 whitespace-nowrap font-mono">
                  <div class="text-zinc-200">
                    <span class="text-zinc-500">{{ localeStore.t('Chỉ định:', 'Target:') }}</span>
                    <span class="ml-1" :class="item.targetItemKey ? 'text-amber-300 font-semibold' : 'text-zinc-400'">
                      {{ item.targetItemKey || localeStore.t('Tất cả Skin active', 'Any active skin') }}
                    </span>
                  </div>
                  <div v-if="item.redeemedItemKey" class="text-[11px] text-emerald-400 mt-0.5">
                    {{ localeStore.t('Đã đổi:', 'Redeemed:') }} <strong>{{ item.redeemedItemKey }}</strong>
                  </div>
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
                <td class="py-3 px-3 max-w-[200px]">
                  <div v-if="item.batchId" class="font-mono text-[10px] text-zinc-400 truncate" :title="item.batchId">
                    {{ item.batchId }}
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
                <td colspan="7" class="py-12 text-center text-zinc-500 font-mono text-sm">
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
          </div>

          <!-- Target Skin -->
          <div>
            <label class="block font-mono uppercase text-zinc-400 mb-1.5">
              {{ localeStore.t('Skin Chỉ Định (Tùy chọn)', 'Target Skin (Optional)') }}
            </label>
            <select
              v-model="generateForm.targetItemKey"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded p-2.5 text-zinc-200 focus:border-amber-400 focus:outline-none"
            >
              <option value="">{{ localeStore.t('— Tự do chọn mọi Skin đang mở bán (trừ kane) —', '— Any active skin in Store (excl. kane) —') }}</option>
              <option v-for="skin in activeSkins" :key="skin.id" :value="skin.itemKey">
                {{ skin.name }} ({{ skin.itemKey }})
              </option>
            </select>
            <p class="text-[11px] text-zinc-500 font-mono mt-1">
              {{ localeStore.t('Nhân vật mặc định "kane" đã được loại trừ theo quy tắc hệ thống.', 'Default character "kane" is excluded per system rules.') }}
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
              <span v-if="generatedBatch.targetItemKey"> • Skin: <strong class="text-white">{{ generatedBatch.targetItemKey }}</strong></span>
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

    <!-- Modal 3: Confirm Revoke -->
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
  </div>
</template>

