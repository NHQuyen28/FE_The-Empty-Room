<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import {
  ClipboardList,
  RefreshCw,
  Download,
  Copy,
  Check,
  RotateCcw,
  ExternalLink,
  AlertTriangle,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'
import type { AdminAuditLog } from '../../types/admin'
import { adminService } from '../../services/adminService'
import { useLocaleStore } from '../../stores/locale'
import { formatDateTimeSeconds } from '../../utils/formatters'
import { getApiErrorMessage } from '../../utils/apiErrors'
import DataLoading from '../../components/common/DataLoading.vue'

const localeStore = useLocaleStore()

// Known 14 AdminAuditActions with bilingual labels and contextual target entity type
interface ActionMeta {
  vi: string
  en: string
  badgeCls: string
  targetKind: 'user' | 'skin' | 'order' | 'news' | 'ticket' | 'batch' | 'reconciliation' | 'question'
}

const ACTION_DICTIONARY: Record<string, ActionMeta> = {
  BAN_USER: { vi: 'Khóa tài khoản', en: 'Ban User', badgeCls: 'bg-rose-950/70 text-rose-300 border-rose-600/50', targetKind: 'user' },
  UNBAN_USER: { vi: 'Mở khóa tài khoản', en: 'Unban User', badgeCls: 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50', targetKind: 'user' },
  UPDATE_USER: { vi: 'Cập nhật hồ sơ User', en: 'Update User', badgeCls: 'bg-sky-950/70 text-sky-300 border-sky-600/50', targetKind: 'user' },
  CREATE_SKIN: { vi: 'Tạo trang phục mới', en: 'Create Skin', badgeCls: 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50', targetKind: 'skin' },
  UPDATE_SKIN: { vi: 'Cập nhật trang phục', en: 'Update Skin', badgeCls: 'bg-sky-950/70 text-sky-300 border-sky-600/50', targetKind: 'skin' },
  UPDATE_SKIN_STATUS: { vi: 'Ẩn / Hiện trang phục', en: 'Toggle Skin Status', badgeCls: 'bg-amber-950/70 text-amber-300 border-amber-600/50', targetKind: 'skin' },
  DELETE_SKIN: { vi: 'Xóa trang phục', en: 'Delete Skin', badgeCls: 'bg-rose-950/70 text-rose-300 border-rose-600/50', targetKind: 'skin' },
  CANCEL_ORDER: { vi: 'Hủy đơn hàng Pending', en: 'Cancel Order', badgeCls: 'bg-amber-950/70 text-amber-300 border-amber-600/50', targetKind: 'order' },
  RESOLVE_RECONCILIATION: { vi: 'Xử lý đối soát Late-PAID', en: 'Resolve Reconciliation', badgeCls: 'bg-purple-950/70 text-purple-300 border-purple-600/50', targetKind: 'user' },
  CREATE_NEWS: { vi: 'Tạo bản tin mới', en: 'Create News', badgeCls: 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50', targetKind: 'news' },
  UPDATE_NEWS: { vi: 'Cập nhật bản tin', en: 'Update News', badgeCls: 'bg-sky-950/70 text-sky-300 border-sky-600/50', targetKind: 'news' },
  DELETE_NEWS: { vi: 'Xóa bản tin', en: 'Delete News', badgeCls: 'bg-rose-950/70 text-rose-300 border-rose-600/50', targetKind: 'news' },
  GENERATE_TICKETS: { vi: 'Phát hành lô Ticket', en: 'Generate Tickets', badgeCls: 'bg-amber-950/70 text-amber-300 border-amber-600/50', targetKind: 'batch' },
  REVOKE_TICKET: { vi: 'Thu hồi mã Ticket', en: 'Revoke Ticket', badgeCls: 'bg-rose-950/70 text-rose-300 border-rose-600/50', targetKind: 'ticket' },
  BULK_REVOKE_TICKETS: { vi: 'Thu hồi nhiều mã Ticket', en: 'Bulk Revoke Tickets', badgeCls: 'bg-rose-950/70 text-rose-300 border-rose-600/50', targetKind: 'ticket' },
  REVOKE_TICKET_BATCH: { vi: 'Thu hồi cả lô Ticket', en: 'Revoke Ticket Batch', badgeCls: 'bg-rose-950/70 text-rose-300 border-rose-600/50', targetKind: 'batch' },
  UPDATE_QUESTION_STATUS: { vi: 'Đổi trạng thái câu hỏi', en: 'Update Question Status', badgeCls: 'bg-amber-950/70 text-amber-300 border-amber-600/50', targetKind: 'question' },
  DELETE_QUESTION: { vi: 'Xóa câu hỏi khỏi kho', en: 'Delete Question', badgeCls: 'bg-rose-950/70 text-rose-300 border-rose-600/50', targetKind: 'question' },
  UPDATE_QUESTION_SETTINGS: { vi: 'Cập nhật cấu hình AI Gen', en: 'Update Question Settings', badgeCls: 'bg-sky-950/70 text-sky-300 border-sky-600/50', targetKind: 'question' },
  REFILL_QUESTIONS_MANUAL: { vi: 'Gen bổ sung câu hỏi thủ công', en: 'Manual Question Refill', badgeCls: 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50', targetKind: 'question' }
}

const getActionMeta = (action: string): ActionMeta => {
  return (
    ACTION_DICTIONARY[action] || {
      vi: action,
      en: action,
      badgeCls: 'bg-zinc-800 text-zinc-300 border-zinc-700',
      targetKind: 'user'
    }
  )
}

const getTargetKindLabel = (kind: ActionMeta['targetKind']) => {
  switch (kind) {
    case 'skin': return localeStore.t('Skin ID', 'Skin ID')
    case 'order': return localeStore.t('Order ID', 'Order ID')
    case 'news': return localeStore.t('Post ID', 'Post ID')
    case 'ticket': return localeStore.t('Ticket ID', 'Ticket ID')
    case 'batch': return localeStore.t('Batch ID', 'Batch ID')
    case 'reconciliation': return localeStore.t('Reconciliation ID', 'Reconciliation ID')
    case 'question': return localeStore.t('Question / Config', 'Question / Config')
    default: return localeStore.t('User ID', 'User ID')
  }
}

// State
const logs = ref<AdminAuditLog[]>([])
const availableActions = ref<string[]>(Object.keys(ACTION_DICTIONARY))
const selectedAction = ref('all')
const adminIdFilter = ref('')
const targetIdFilter = ref('')
const fromDate = ref('')
const toDate = ref('')
const currentPage = ref(1)
const pageLimit = 20
const totalItems = ref(0)
const totalPages = ref(1)
const isLoading = ref(true)
const isRefreshing = ref(false)
const errorBanner = ref('')

// Copy feedback
const copiedKey = ref<string | null>(null)
const copyText = async (text: string, key: string) => {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 1800)
  } catch {}
}

// Convert YYYY-MM-DD (Vietnam UTC+7 day boundary) to ISO UTC string for BE
const toVnStartUtcIso = (dateStr: string): string | undefined => {
  if (!dateStr) return undefined
  const d = new Date(`${dateStr}T00:00:00+07:00`)
  return isNaN(d.getTime()) ? undefined : d.toISOString()
}

const toVnEndUtcIso = (dateStr: string): string | undefined => {
  if (!dateStr) return undefined
  const d = new Date(`${dateStr}T23:59:59.999+07:00`)
  return isNaN(d.getTime()) ? undefined : d.toISOString()
}

const loadActions = async () => {
  try {
    const res = await adminService.getAuditActions()
    if (Array.isArray(res.data) && res.data.length > 0) {
      availableActions.value = res.data
    }
  } catch {
    // Fallback to known 14 actions
  }
}

const loadLogs = async () => {
  if (fromDate.value && toDate.value && fromDate.value > toDate.value) {
    errorBanner.value = localeStore.t(
      'Khoảng ngày không hợp lệ: "Từ Ngày" phải nhỏ hơn hoặc bằng "Đến Ngày".',
      'Invalid date range: "From Date" must be earlier than or equal to "To Date".'
    )
    return
  }

  isLoading.value = true
  errorBanner.value = ''
  try {
    const res = await adminService.getAuditLogs({
      action: selectedAction.value !== 'all' ? selectedAction.value : undefined,
      adminId: adminIdFilter.value.trim() || undefined,
      targetId: targetIdFilter.value.trim() || undefined,
      from: toVnStartUtcIso(fromDate.value),
      to: toVnEndUtcIso(toDate.value),
      page: currentPage.value,
      limit: pageLimit
    })
    if (res.data) {
      logs.value = res.data.items || []
      totalItems.value = res.data.totalItems ?? logs.value.length
      totalPages.value = Math.max(1, res.data.totalPages ?? 1)
    }
  } catch (err) {
    console.error('Lỗi khi tải Nhật ký kiểm toán:', err)
    logs.value = []
    errorBanner.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể tải nhật ký kiểm toán từ máy chủ.',
      'Failed to load audit logs from server.'
    )
  } finally {
    isLoading.value = false
  }
}

const refreshData = async () => {
  isRefreshing.value = true
  try {
    await loadLogs()
  } finally {
    isRefreshing.value = false
  }
}

const resetFilters = () => {
  selectedAction.value = 'all'
  adminIdFilter.value = ''
  targetIdFilter.value = ''
  fromDate.value = ''
  toDate.value = ''
  currentPage.value = 1
  loadLogs()
}

let textFilterTimer: ReturnType<typeof setTimeout> | null = null
watch([adminIdFilter, targetIdFilter], () => {
  if (textFilterTimer) clearTimeout(textFilterTimer)
  textFilterTimer = setTimeout(() => {
    currentPage.value = 1
    loadLogs()
  }, 400)
})

watch([selectedAction, fromDate, toDate], () => {
  currentPage.value = 1
  loadLogs()
})

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    loadLogs()
  }
}

const exportCsv = () => {
  if (logs.value.length === 0) return
  const esc = (v?: string | null) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const header = 'CreatedAt(UTC+7),Action,AdminUsername,AdminId,TargetId,TargetUsername,Reason,Duration,Details\n'
  const rows = logs.value.map(l =>
    [
      esc(formatDateTimeSeconds(l.createdAt)),
      esc(l.action),
      esc(l.adminUsername),
      esc(l.adminId),
      esc(l.targetUserId),
      esc(l.targetUsername),
      esc(l.reason),
      esc(l.duration),
      esc(l.details)
    ].join(',')
  )
  const blob = new Blob(['\uFEFF' + header + rows.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `admin-audit-logs-page-${currentPage.value}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

onMounted(() => {
  loadActions()
  loadLogs()
})
</script>

<template>
  <div class="space-y-6 max-w-7xl mx-auto font-sans">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222732]">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold tracking-wider text-white uppercase flex items-center gap-2.5">
          <ClipboardList class="w-6 h-6 text-amber-400" />
          <span>{{ localeStore.t('NHẬT KÝ KIỂM TOÁN (AUDIT LOGS)', 'ADMIN AUDIT LOGS') }}</span>
        </h1>
        <p class="text-xs text-zinc-400 font-mono mt-1">
          {{ localeStore.t('Bản ghi bất biến (Read-Only) mọi thao tác quản trị trên hệ thống • Múi giờ UTC+7', 'Immutable read-only trail of all administrative actions • Timezone UTC+7') }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          @click="exportCsv"
          :disabled="logs.length === 0"
          class="flex items-center gap-1.5 px-3 py-1.5 bg-[#171b26] hover:bg-[#222736] border border-[#262c3d] text-emerald-300 text-xs font-mono font-medium rounded transition disabled:opacity-40 cursor-pointer"
        >
          <Download class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Xuất CSV', 'Export CSV') }}</span>
        </button>

        <button
          @click="refreshData"
          :disabled="isRefreshing"
          class="flex items-center gap-2 px-3 py-1.5 bg-[#171b26] hover:bg-[#222736] border border-[#262c3d] text-slate-200 text-xs font-medium rounded transition disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRefreshing }" />
          <span>{{ isRefreshing ? localeStore.t('Đang đồng bộ...', 'Syncing...') : localeStore.t('Làm mới', 'Refresh') }}</span>
        </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="errorBanner" class="p-3.5 rounded-lg bg-red-950/60 border border-red-700/50 text-red-200 text-xs font-mono flex items-center gap-2">
      <AlertCircle class="w-4 h-4 text-red-400 shrink-0" />
      <span>{{ errorBanner }}</span>
    </div>

    <!-- Filter Panel -->
    <div class="bg-[#11141c] border border-[#222732] rounded-lg p-4 space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <!-- Action Dropdown -->
        <div>
          <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
            {{ localeStore.t('Loại Hành Động', 'Action Type') }}
          </label>
          <select
            v-model="selectedAction"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded px-2.5 py-2 text-zinc-200 focus:border-amber-400 focus:outline-none cursor-pointer"
          >
            <option value="all">{{ localeStore.t('Tất cả hành động', 'All actions') }}</option>
            <option v-for="act in availableActions" :key="act" :value="act">
              {{ localeStore.t(getActionMeta(act).vi, getActionMeta(act).en) }} ({{ act }})
            </option>
          </select>
        </div>

        <!-- Admin ID -->
        <div>
          <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
            {{ localeStore.t('Lọc Admin ID', 'Filter Admin ID') }}
          </label>
          <input
            v-model="adminIdFilter"
            type="text"
            :placeholder="localeStore.t('ObjectId của Admin...', 'Admin ObjectId...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded px-2.5 py-2 text-zinc-200 font-mono focus:border-amber-400 focus:outline-none placeholder-zinc-500"
          />
        </div>

        <!-- Target ID -->
        <div>
          <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
            {{ localeStore.t('Lọc Target ID', 'Filter Target ID') }}
          </label>
          <input
            v-model="targetIdFilter"
            type="text"
            :placeholder="localeStore.t('User / Skin / Order / Batch ID...', 'User / Skin / Order / Batch ID...')"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded px-2.5 py-2 text-zinc-200 font-mono focus:border-amber-400 focus:outline-none placeholder-zinc-500"
          />
        </div>

        <!-- From Date -->
        <div>
          <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
            {{ localeStore.t('Từ Ngày (UTC+7)', 'From Date (UTC+7)') }}
          </label>
          <input
            v-model="fromDate"
            type="date"
            class="w-full bg-[#181d28] border border-[#262c3b] rounded px-2.5 py-2 text-zinc-200 font-mono focus:border-amber-400 focus:outline-none"
          />
        </div>

        <!-- To Date -->
        <div>
          <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
            {{ localeStore.t('Đến Ngày (UTC+7)', 'To Date (UTC+7)') }}
          </label>
          <div class="flex items-center gap-1.5">
            <input
              v-model="toDate"
              type="date"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded px-2.5 py-2 text-zinc-200 font-mono focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              @click="resetFilters"
              class="p-2 rounded bg-[#181d28] hover:bg-[#262c3b] border border-[#262c3b] text-zinc-400 hover:text-amber-400 transition cursor-pointer shrink-0"
              :title="localeStore.t('Đặt lại bộ lọc', 'Reset filters')"
            >
              <RotateCcw class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Table Card -->
    <div class="bg-[#11141c] border border-[#222732] rounded-lg shadow-lg shadow-black/40 overflow-hidden flex flex-col">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-zinc-300 border-collapse">
          <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
            <tr>
              <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Thời Gian (UTC+7)', 'Timestamp (UTC+7)') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Hành Động', 'Action') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Quản Trị Viên', 'Admin Actor') }}</th>
              <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Đối Tượng Tác Động', 'Target Resource') }}</th>
              <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Chi Tiết / Lý Do', 'Details / Reason') }}</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-[#1c2230]">
            <tr v-if="isLoading">
              <td colspan="5" class="py-12">
                <DataLoading
                  mode="admin"
                  size="md"
                  :text="localeStore.t('Đang truy xuất nhật ký kiểm toán...', 'Querying audit log records...')"
                  :sub-text="localeStore.t('Đồng bộ dữ liệu lịch sử thao tác quản trị...', 'Syncing administrative action history...')"
                  min-height="160px"
                />
              </td>
            </tr>

            <template v-else>
              <tr
                v-for="log in logs"
                :key="log.id"
                class="hover:bg-[#151922] transition-colors"
              >
                <!-- Timestamp -->
                <td class="py-3 px-4 whitespace-nowrap font-mono text-zinc-300">
                  {{ formatDateTimeSeconds(log.createdAt, '--') }}
                </td>

                <!-- Action Badge -->
                <td class="py-3 px-3 whitespace-nowrap">
                  <span
                    :class="[
                      'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold border',
                      getActionMeta(log.action).badgeCls
                    ]"
                  >
                    {{ localeStore.t(getActionMeta(log.action).vi, getActionMeta(log.action).en) }}
                  </span>
                  <div class="text-[10px] font-mono text-zinc-500 mt-0.5">{{ log.action }}</div>
                </td>

                <!-- Admin Actor -->
                <td class="py-3 px-3 whitespace-nowrap">
                  <div class="font-semibold text-white">
                    {{ log.adminUsername || 'Admin' }}
                  </div>
                  <div class="flex items-center gap-1 text-[10px] font-mono text-zinc-500 mt-0.5">
                    <span>{{ log.adminId }}</span>
                    <button
                      type="button"
                      @click="copyText(log.adminId, 'adm-' + log.id)"
                      class="hover:text-amber-400 cursor-pointer"
                    >
                      <Check v-if="copiedKey === 'adm-' + log.id" class="w-3 h-3 text-emerald-400" />
                      <Copy v-else class="w-3 h-3" />
                    </button>
                  </div>
                </td>

                <!-- Target -->
                <td class="py-3 px-3 whitespace-nowrap">
                  <div class="text-[10px] font-mono uppercase text-zinc-500">
                    {{ getTargetKindLabel(getActionMeta(log.action).targetKind) }}
                  </div>
                  <div class="flex items-center gap-1.5 mt-0.5">
                    <router-link
                      v-if="getActionMeta(log.action).targetKind === 'user' && log.targetUserId"
                      :to="`/admin/users/${log.targetUserId}`"
                      class="font-mono text-sky-300 hover:text-amber-400 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{{ log.targetUsername || log.targetUserId }}</span>
                      <ExternalLink class="w-3 h-3" />
                    </router-link>
                    <span v-else class="font-mono text-amber-300 font-semibold">
                      {{ log.targetUsername || log.targetUserId || '--' }}
                    </span>
                    <button
                      v-if="log.targetUserId"
                      type="button"
                      @click="copyText(log.targetUserId, 'tgt-' + log.id)"
                      class="text-zinc-500 hover:text-white cursor-pointer"
                    >
                      <Check v-if="copiedKey === 'tgt-' + log.id" class="w-3 h-3 text-emerald-400" />
                      <Copy v-else class="w-3 h-3" />
                    </button>
                  </div>
                </td>

                <!-- Details / Reason -->
                <td class="py-3 px-4 max-w-md space-y-0.5">
                  <div v-if="log.reason" class="text-zinc-200">
                    <span class="text-zinc-500 font-mono">{{ localeStore.t('Lý do:', 'Reason:') }}</span>
                    {{ log.reason }}
                  </div>
                  <div v-if="log.duration" class="text-[11px] font-mono text-amber-300">
                    {{ localeStore.t('Thời hạn:', 'Duration:') }} {{ log.duration }}
                  </div>
                  <div v-if="log.details" class="text-[11px] text-zinc-400 font-mono break-words">
                    {{ log.details }}
                  </div>
                  <span v-if="!log.reason && !log.duration && !log.details" class="text-zinc-600 font-mono">--</span>
                </td>
              </tr>

              <tr v-if="logs.length === 0">
                <td colspan="5" class="py-12 text-center text-zinc-500 font-mono text-sm">
                  <AlertTriangle class="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                  {{ localeStore.t('Không có bản ghi kiểm toán nào khớp điều kiện lọc.', 'No audit logs match the filter criteria.') }}
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- Pagination Footer -->
      <div class="p-4 border-t border-[#222732] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 font-mono bg-[#141822]">
        <div>
          {{ localeStore.t('Hiển thị', 'Showing') }} <strong class="text-white">{{ logs.length }}</strong> {{ localeStore.t('trên tổng số', 'of') }} <strong class="text-amber-400">{{ totalItems }}</strong> {{ localeStore.t('bản ghi', 'entries') }}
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
  </div>
</template>

