<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  Database,
  RefreshCw,
  Play,
  SlidersHorizontal,
  History,
  BookOpen,
  Search,
  X,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Save,
  Power
} from 'lucide-vue-next'
import type {
  AdminQuestionItemResponse,
  AdminQuestionsOverviewResponse,
  QuestionGenerationLogResponse,
  QuestionStatus
} from '../../types/question'
import { adminService } from '../../services/adminService'
import { useLocaleStore } from '../../stores/locale'
import { formatDateTimeSeconds } from '../../utils/formatters'
import { API_ERROR_CODES, getApiErrorMessage, getErrorCode } from '../../utils/apiErrors'
import DataLoading from '../../components/common/DataLoading.vue'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal.vue'

const localeStore = useLocaleStore()

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

// Active Main Tab (Default: Tab 1 - Generation Logs)
const activeTab = ref<'logs' | 'bank'>('logs')

// Toast Notification (z-[80], matches AdminTicketsView / AdminStoreView)
const toastMessage = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null
const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 5000)
}

// =========================================================================
// 1. OVERVIEW & SETTINGS STATE
// =========================================================================
const overview = ref<AdminQuestionsOverviewResponse>({
  availableCount: 0,
  usedCount: 0,
  disabledCount: 0,
  totalCount: 0,
  targetPoolSize: 20,
  refillThreshold: 18,
  maxRetryPerRun: 3,
  isAutoRefillEnabled: true,
  isRefillingNow: false,
  lastGenerationLog: null
})
const isLoadingOverview = ref(true)
const isRefreshingAll = ref(false)

const settingsForm = ref({
  targetPoolSize: 20,
  refillThreshold: 18,
  maxRetryPerRun: 3
})
const settingsError = ref('')
const isSavingSettings = ref(false)
const isTogglingAutoRefill = ref(false)

// Manual Refill State
const manualRefillCount = ref<string>('')
const isRefilling = ref(false)
let autoRefillFollowUpTimer: ReturnType<typeof setTimeout> | null = null

const isPoolLow = computed(() => overview.value.availableCount < overview.value.refillThreshold)

const loadOverview = async () => {
  try {
    const res = await adminService.getQuestionsOverview()
    if (res.data) {
      overview.value = res.data
      settingsForm.value = {
        targetPoolSize: res.data.targetPoolSize ?? 20,
        refillThreshold: res.data.refillThreshold ?? 18,
        maxRetryPerRun: res.data.maxRetryPerRun ?? 3
      }
    }
  } catch (err) {
    showToast(
      getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể tải tổng quan kho câu hỏi.',
        'Failed to load question pool overview.'
      ),
      'error'
    )
  } finally {
    isLoadingOverview.value = false
  }
}

const scheduleFollowUpIfRefilling = () => {
  if (autoRefillFollowUpTimer) {
    clearTimeout(autoRefillFollowUpTimer)
    autoRefillFollowUpTimer = null
  }
  if (overview.value.isRefillingNow || (overview.value.isAutoRefillEnabled && isPoolLow.value)) {
    autoRefillFollowUpTimer = setTimeout(async () => {
      await Promise.all([loadOverview(), loadLogs(), loadQuestions()])
    }, 3500)
  }
}

const handleToggleAutoRefill = async () => {
  if (isTogglingAutoRefill.value) return
  const nextVal = !overview.value.isAutoRefillEnabled
  isTogglingAutoRefill.value = true
  try {
    const res = await adminService.updateQuestionSettings({ isAutoRefillEnabled: nextVal })
    if (res.data) {
      overview.value.isAutoRefillEnabled = res.data.isAutoRefillEnabled
    } else {
      overview.value.isAutoRefillEnabled = nextVal
    }
    showToast(
      nextVal
        ? localeStore.t('Đã BẬT cơ chế tự động gen bù câu hỏi (Auto-Refill).', 'Auto-Refill has been ENABLED.')
        : localeStore.t('Đã TẮT cơ chế tự động gen bù câu hỏi (Auto-Refill).', 'Auto-Refill has been DISABLED.'),
      'info'
    )
    await loadOverview()
  } catch (err) {
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể cập nhật trạng thái Auto-Refill.', 'Failed to toggle Auto-Refill.'),
      'error'
    )
  } finally {
    isTogglingAutoRefill.value = false
  }
}

const handleSaveSettings = async () => {
  if (isSavingSettings.value) return
  settingsError.value = ''

  const target = Math.trunc(Number(settingsForm.value.targetPoolSize))
  const threshold = Math.trunc(Number(settingsForm.value.refillThreshold))
  const retries = Math.trunc(Number(settingsForm.value.maxRetryPerRun))

  if (!Number.isFinite(target) || target < 3 || target > 100) {
    settingsError.value = localeStore.t(
      'Mục tiêu kho (targetPoolSize) phải nằm trong khoảng 3 – 100.',
      'Target pool size must be between 3 and 100.'
    )
    return
  }
  if (!Number.isFinite(threshold) || threshold < 1 || threshold >= target) {
    settingsError.value = localeStore.t(
      `Ngưỡng tự gen (refillThreshold) phải từ 1 đến nhỏ hơn mục tiêu (${target - 1}).`,
      `Refill threshold must be between 1 and ${target - 1} (strictly less than target pool size).`
    )
    return
  }
  if (!Number.isFinite(retries) || retries < 1 || retries > 5) {
    settingsError.value = localeStore.t(
      'Số lần retry tối đa mỗi đợt phải từ 1 – 5.',
      'Max retries per run must be between 1 and 5.'
    )
    return
  }

  isSavingSettings.value = true
  try {
    const res = await adminService.updateQuestionSettings({
      targetPoolSize: target,
      refillThreshold: threshold,
      maxRetryPerRun: retries
    })
    if (res.data) {
      overview.value.targetPoolSize = res.data.targetPoolSize
      overview.value.refillThreshold = res.data.refillThreshold
      overview.value.maxRetryPerRun = res.data.maxRetryPerRun
      overview.value.isAutoRefillEnabled = res.data.isAutoRefillEnabled
    }
    showToast(
      localeStore.t(
        `Đã lưu cấu hình: Mục tiêu ${target} câu, tự gen khi dưới ${threshold} câu.`,
        `Settings saved: Target ${target} questions, auto-refill below ${threshold}.`
      ),
      'success'
    )
    await loadOverview()
  } catch (err) {
    settingsError.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể lưu cấu hình kho câu hỏi.',
      'Failed to save question pool settings.'
    )
  } finally {
    isSavingSettings.value = false
  }
}

const handleRefillNow = async () => {
  if (isRefilling.value || overview.value.isRefillingNow) return

  const payload: { count?: number } = {}
  const rawCount = manualRefillCount.value.trim()
  if (rawCount !== '') {
    const parsed = Math.trunc(Number(rawCount))
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 50) {
      showToast(
        localeStore.t(
          'Số câu gen thủ công phải từ 1 đến 50 (hoặc để trống để tự bù đủ kho).',
          'Manual refill count must be between 1 and 50 (or leave empty to fill to target).'
        ),
        'error'
      )
      return
    }
    payload.count = parsed
  }

  isRefilling.value = true
  try {
    const res = await adminService.refillQuestionsNow(payload)
    const log = res.data
    manualRefillCount.value = ''

    if (log) {
      const genCount = log.generatedCount ?? 0
      const dupCount = log.duplicateSkippedCount ?? 0
      const statusUpper = String(log.status || '').toUpperCase()
      if (statusUpper === 'FAILED') {
        showToast(
          localeStore.t(
            `Đợt gen thất bại: ${log.errorMessage || 'Vui lòng kiểm tra Nhật ký gen.'}`,
            `Refill run failed: ${log.errorMessage || 'Check Generation Logs for details.'}`
          ),
          'error'
        )
      } else {
        showToast(
          localeStore.t(
            `Gen bổ sung hoàn tất: +${genCount}/${log.requestedCount} câu mới${dupCount > 0 ? ` (bỏ qua ${dupCount} trùng)` : ''}.`,
            `Refill completed: +${genCount}/${log.requestedCount} new question(s)${dupCount > 0 ? ` (${dupCount} duplicates skipped)` : ''}.`
          ),
          statusUpper === 'PARTIAL' ? 'info' : 'success'
        )
      }
      // Mở sẵn dòng log vừa tạo để Admin xem ngay câu hỏi vừa sinh
      if (log.id) {
        expandedLogIds.value = new Set([log.id])
      }
    } else {
      showToast(
        localeStore.t('Đã hoàn tất kích hoạt gen bổ sung câu hỏi.', 'Manual question refill completed.'),
        'success'
      )
    }

    logsPage.value = 1
    questionsPage.value = 1
    await Promise.all([loadOverview(), loadLogs(), loadQuestions()])
  } catch (err: any) {
    const code = getErrorCode(err)
    const status = err?.status ?? err?.response?.status
    if (code === API_ERROR_CODES.REFILL_ALREADY_RUNNING || status === 409) {
      showToast(
        getApiErrorMessage(
          err,
          localeStore.locale,
          'Đang có tiến trình gen bổ sung chạy nền. Vui lòng đợi hoàn tất.',
          'A refill process is already running. Please wait for it to finish.'
        ),
        'info'
      )
      await loadOverview()
      scheduleFollowUpIfRefilling()
    } else {
      showToast(
        getApiErrorMessage(
          err,
          localeStore.locale,
          'Không thể chạy gen bổ sung câu hỏi.',
          'Failed to trigger manual question refill.'
        ),
        'error'
      )
    }
  } finally {
    isRefilling.value = false
  }
}

// =========================================================================
// 2. TAB 1 — GENERATION LOGS
// =========================================================================
const logs = ref<QuestionGenerationLogResponse[]>([])
const logsTriggerFilter = ref<'all' | 'AUTO_LOW_POOL' | 'STARTUP_SEED' | 'MANUAL_ADMIN'>('all')
const logsStatusFilter = ref<'all' | 'SUCCESS' | 'PARTIAL' | 'FAILED' | 'RUNNING'>('all')
const logsPage = ref(1)
const logsLimit = 15
const logsTotalItems = ref(0)
const logsTotalPages = ref(1)
const isLoadingLogs = ref(true)
const expandedLogIds = ref<Set<string>>(new Set())

const toggleExpandLog = (logId: string) => {
  const next = new Set(expandedLogIds.value)
  if (next.has(logId)) {
    next.delete(logId)
  } else {
    next.add(logId)
  }
  expandedLogIds.value = next
}

const isLogExpanded = (logId: string) => expandedLogIds.value.has(logId)

const loadLogs = async () => {
  isLoadingLogs.value = true
  try {
    const res = await adminService.getQuestionLogs({
      status: logsStatusFilter.value,
      triggerType: logsTriggerFilter.value,
      page: logsPage.value,
      limit: logsLimit
    })
    if (res.data) {
      logs.value = res.data.items || []
      logsTotalItems.value = res.data.totalItems ?? logs.value.length
      logsTotalPages.value = Math.max(1, res.data.totalPages ?? 1)
    }
  } catch (err) {
    logs.value = []
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể tải nhật ký gen câu hỏi.', 'Failed to load generation logs.'),
      'error'
    )
  } finally {
    isLoadingLogs.value = false
  }
}

watch([logsTriggerFilter, logsStatusFilter], () => {
  logsPage.value = 1
  void loadLogs()
})

const goToLogsPage = (page: number) => {
  if (page >= 1 && page <= logsTotalPages.value) {
    logsPage.value = page
    void loadLogs()
  }
}

const formatDuration = (ms?: number | null): string => {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return '--'
  if (ms < 1000) return `${Math.round(ms)} ms`
  return `${(ms / 1000).toFixed(2)} s`
}

const getTriggerBadge = (triggerType: string) => {
  switch (String(triggerType || '').toUpperCase()) {
    case 'AUTO_LOW_POOL':
      return {
        label: localeStore.t('Tự động (< ngưỡng)', 'Auto (Low Pool)'),
        cls: 'bg-sky-950/70 text-sky-300 border-sky-600/50'
      }
    case 'STARTUP_SEED':
      return {
        label: localeStore.t('Khởi động hệ thống', 'Startup Seed'),
        cls: 'bg-purple-950/70 text-purple-300 border-purple-600/50'
      }
    case 'MANUAL_ADMIN':
      return {
        label: localeStore.t('Admin thủ công', 'Manual Admin'),
        cls: 'bg-amber-950/70 text-amber-300 border-amber-600/50'
      }
    default:
      return {
        label: triggerType || '--',
        cls: 'bg-zinc-800 text-zinc-300 border-zinc-700'
      }
  }
}

const getLogStatusBadge = (status: string) => {
  switch (String(status || '').toUpperCase()) {
    case 'SUCCESS':
      return {
        label: localeStore.t('Thành công', 'Success'),
        cls: 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50',
        dot: 'bg-emerald-400'
      }
    case 'PARTIAL':
      return {
        label: localeStore.t('Một phần', 'Partial'),
        cls: 'bg-amber-950/70 text-amber-300 border-amber-600/50',
        dot: 'bg-amber-400'
      }
    case 'FAILED':
      return {
        label: localeStore.t('Thất bại', 'Failed'),
        cls: 'bg-rose-950/70 text-rose-300 border-rose-600/50',
        dot: 'bg-rose-400'
      }
    case 'RUNNING':
      return {
        label: localeStore.t('Đang chạy', 'Running'),
        cls: 'bg-sky-950/70 text-sky-300 border-sky-600/50',
        dot: 'bg-sky-400 animate-pulse'
      }
    default:
      return {
        label: status || '--',
        cls: 'bg-zinc-800 text-zinc-300 border-zinc-700',
        dot: 'bg-zinc-400'
      }
  }
}

// =========================================================================
// 3. TAB 2 — QUESTION BANK
// =========================================================================
const questions = ref<AdminQuestionItemResponse[]>([])
const questionsStatusFilter = ref<'all' | 'AVAILABLE' | 'USED' | 'DISABLED'>('all')
const questionsSearch = ref('')
const questionsPage = ref(1)
const questionsLimit = 20
const questionsTotalItems = ref(0)
const questionsTotalPages = ref(1)
const isLoadingQuestions = ref(true)
const busyQuestionIds = ref<Record<string, boolean>>({})

const questionPendingDelete = ref<AdminQuestionItemResponse | null>(null)
const isDeletingQuestion = ref(false)

const loadQuestions = async () => {
  isLoadingQuestions.value = true
  try {
    const res = await adminService.getQuestions({
      status: questionsStatusFilter.value,
      search: questionsSearch.value.trim() || undefined,
      page: questionsPage.value,
      limit: questionsLimit
    })
    if (res.data) {
      questions.value = res.data.items || []
      questionsTotalItems.value = res.data.totalItems ?? questions.value.length
      questionsTotalPages.value = Math.max(1, res.data.totalPages ?? 1)
    }
  } catch (err) {
    questions.value = []
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể tải danh sách câu hỏi.', 'Failed to load question bank.'),
      'error'
    )
  } finally {
    isLoadingQuestions.value = false
  }
}

let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null
watch(questionsSearch, () => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(() => {
    questionsPage.value = 1
    void loadQuestions()
  }, 350)
})

watch(questionsStatusFilter, () => {
  questionsPage.value = 1
  void loadQuestions()
})

const goToQuestionsPage = (page: number) => {
  if (page >= 1 && page <= questionsTotalPages.value) {
    questionsPage.value = page
    void loadQuestions()
  }
}

const getQuestionStatusBadge = (status: string) => {
  switch (String(status || '').toUpperCase()) {
    case 'AVAILABLE':
      return {
        label: localeStore.t('Sẵn sàng', 'Available'),
        cls: 'bg-emerald-950/70 text-emerald-300 border-emerald-600/50',
        dot: 'bg-emerald-400'
      }
    case 'USED':
      return {
        label: localeStore.t('Đã dùng', 'Used'),
        cls: 'bg-sky-950/70 text-sky-300 border-sky-600/50',
        dot: 'bg-sky-400'
      }
    case 'DISABLED':
      return {
        label: localeStore.t('Đã ẩn', 'Disabled'),
        cls: 'bg-zinc-800/80 text-zinc-400 border-zinc-600/50',
        dot: 'bg-zinc-500'
      }
    default:
      return {
        label: status || '--',
        cls: 'bg-zinc-800 text-zinc-300 border-zinc-700',
        dot: 'bg-zinc-400'
      }
  }
}

const getSourceLabel = (source: string) => {
  switch (String(source || '').toUpperCase()) {
    case 'AI_AUTO':
      return localeStore.t('AI Tự động', 'AI Auto')
    case 'AI_MANUAL':
      return localeStore.t('AI Thủ công', 'AI Manual')
    case 'SEED':
      return localeStore.t('Khởi tạo', 'Seed')
    default:
      return source || '--'
  }
}

const handleToggleQuestionStatus = async (item: AdminQuestionItemResponse) => {
  if (busyQuestionIds.value[item.id]) return
  const current = String(item.status || '').toUpperCase()
  const nextStatus: QuestionStatus = current === 'DISABLED' ? 'AVAILABLE' : 'DISABLED'

  busyQuestionIds.value = { ...busyQuestionIds.value, [item.id]: true }
  try {
    await adminService.updateQuestionStatus(item.id, nextStatus)
    showToast(
      nextStatus === 'DISABLED'
        ? localeStore.t('Đã ẩn câu hỏi khỏi kho khả dụng.', 'Question disabled from active pool.')
        : localeStore.t('Đã bật lại câu hỏi về trạng thái Sẵn sàng.', 'Question re-enabled as AVAILABLE.'),
      'info'
    )
    await Promise.all([loadOverview(), loadQuestions(), loadLogs()])
    scheduleFollowUpIfRefilling()
  } catch (err) {
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể cập nhật trạng thái câu hỏi.', 'Failed to update question status.'),
      'error'
    )
  } finally {
    const next = { ...busyQuestionIds.value }
    delete next[item.id]
    busyQuestionIds.value = next
  }
}

const confirmDeleteQuestion = async () => {
  const target = questionPendingDelete.value
  if (!target || isDeletingQuestion.value) return
  isDeletingQuestion.value = true
  try {
    await adminService.deleteQuestion(target.id)
    showToast(
      localeStore.t('Đã xóa câu hỏi khỏi kho dữ liệu.', 'Question deleted from pool.'),
      'info'
    )
    questionPendingDelete.value = null
    await Promise.all([loadOverview(), loadQuestions(), loadLogs()])
    scheduleFollowUpIfRefilling()
  } catch (err) {
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể xóa câu hỏi này.', 'Failed to delete question.'),
      'error'
    )
  } finally {
    isDeletingQuestion.value = false
  }
}

const filterBankByLogId = (logId: string) => {
  questionsStatusFilter.value = 'all'
  questionsSearch.value = logId
  questionsPage.value = 1
  activeTab.value = 'bank'
}

const refreshAll = async () => {
  isRefreshingAll.value = true
  try {
    await Promise.all([loadOverview(), loadLogs(), loadQuestions()])
  } finally {
    isRefreshingAll.value = false
  }
}

onMounted(() => {
  void refreshAll()
})

onUnmounted(() => {
  if (toastTimer) clearTimeout(toastTimer)
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
  if (autoRefillFollowUpTimer) clearTimeout(autoRefillFollowUpTimer)
})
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
        <span class="leading-relaxed">{{ toastMessage.text }}</span>
      </div>
    </transition>

    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222732]">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold tracking-wider text-white uppercase flex items-center gap-2.5">
          <Database class="w-6 h-6 text-amber-400" />
          <span>{{ localeStore.t('KHO CÂU HỎI & AI GEN', 'QUESTION POOL & AI GENERATOR') }}</span>
        </h1>
        <p class="text-xs font-mono text-zinc-400 mt-1">
          {{
            localeStore.t(
              `Duy trì kho sẵn sàng ${overview.targetPoolSize} câu hỏi Singleplayer — tự động gen bù nền khi tụt dưới ${overview.refillThreshold} câu.`,
              `Maintains a pool of ${overview.targetPoolSize} Singleplayer questions — auto-refills in background when available drops below ${overview.refillThreshold}.`
            )
          }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          @click="refreshAll"
          :disabled="isRefreshingAll"
          class="flex items-center gap-2 px-3 py-1.5 bg-[#171b26] hover:bg-[#222736] border border-[#262c3d] text-slate-200 text-xs font-medium rounded transition disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRefreshingAll }" />
          <span>{{ isRefreshingAll ? localeStore.t('Đang đồng bộ...', 'Syncing...') : localeStore.t('Làm mới', 'Refresh') }}</span>
        </button>

        <button
          type="button"
          @click="handleRefillNow"
          :disabled="isRefilling || overview.isRefillingNow"
          class="px-3.5 py-1.5 rounded bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 hover:bg-amber-300 transition shadow-md shadow-amber-400/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Loader2 v-if="isRefilling || overview.isRefillingNow" class="w-4 h-4 animate-spin" />
          <Play v-else class="w-3.5 h-3.5" />
          <span>
            {{
              isRefilling || overview.isRefillingNow
                ? localeStore.t('Đang gen bổ sung...', 'Refilling...')
                : localeStore.t('Gen bổ sung ngay', 'Refill Now')
            }}
          </span>
        </button>
      </div>
    </div>

    <!-- 4 KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- KPI 1: Available / Target -->
      <div
        :class="[
          'bg-[#11141c] border rounded-lg p-4 space-y-1.5 shadow-md transition-colors',
          isPoolLow ? 'border-rose-500/60 bg-rose-950/15' : 'border-emerald-500/25'
        ]"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
            {{ localeStore.t('ĐANG SẴN SÀNG (AVAILABLE)', 'AVAILABLE POOL') }}
          </span>
          <span
            v-if="isPoolLow"
            class="px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-500/50 text-rose-300 text-[9px] font-mono font-bold uppercase"
          >
            {{ localeStore.t(`< ${overview.refillThreshold} CẦN BÙ`, `< ${overview.refillThreshold} LOW`) }}
          </span>
        </div>
        <div class="flex items-baseline gap-1.5 font-mono">
          <span
            class="text-2xl font-bold"
            :class="isPoolLow ? 'text-rose-400' : 'text-emerald-400'"
          >
            {{ overview.availableCount }}
          </span>
          <span class="text-sm text-zinc-500 font-semibold">/ {{ overview.targetPoolSize }}</span>
        </div>
        <div class="text-[10px] font-mono text-zinc-500">
          {{ localeStore.t(`Ngưỡng tự gen bù: < ${overview.refillThreshold} câu`, `Auto-refill threshold: < ${overview.refillThreshold}`) }}
        </div>
      </div>

      <!-- KPI 2: Used -->
      <div class="bg-[#11141c] border border-sky-500/25 rounded-lg p-4 space-y-1.5 shadow-md">
        <div class="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {{ localeStore.t('ĐÃ PHÁT CHO NGƯỜI CHƠI (USED)', 'SERVED TO PLAYERS (USED)') }}
        </div>
        <div class="text-2xl font-mono font-bold text-sky-400">
          {{ overview.usedCount }}
        </div>
        <div class="text-[10px] font-mono text-zinc-500">
          {{ localeStore.t('Câu hỏi đã bốc trong Singleplayer', 'Questions drawn in Singleplayer') }}
        </div>
      </div>

      <!-- KPI 3: Total & Disabled -->
      <div class="bg-[#11141c] border border-[#222732] rounded-lg p-4 space-y-1.5 shadow-md">
        <div class="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {{ localeStore.t('TỔNG LỊCH SỬ KHO', 'TOTAL POOL HISTORY') }}
        </div>
        <div class="text-2xl font-mono font-bold text-white">
          {{ overview.totalCount }}
        </div>
        <div class="text-[10px] font-mono text-zinc-400">
          {{ overview.disabledCount }} {{ localeStore.t('câu đã ẩn (DISABLED)', 'disabled') }}
        </div>
      </div>

      <!-- KPI 4: Auto-Gen Status -->
      <div class="bg-[#11141c] border border-amber-500/25 rounded-lg p-4 space-y-2 shadow-md">
        <div class="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {{ localeStore.t('TRẠNG THÁI AUTO-GEN', 'AUTO-GEN STATUS') }}
        </div>
        <div>
          <span
            v-if="overview.isRefillingNow || isRefilling"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-bold bg-sky-950/70 border border-sky-500/60 text-sky-300"
          >
            <span class="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
            <span>{{ localeStore.t('Đang chạy...', 'Running...') }}</span>
          </span>
          <span
            v-else-if="overview.isAutoRefillEnabled"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-bold bg-emerald-950/70 border border-emerald-500/60 text-emerald-300"
          >
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>{{ localeStore.t('Đang bật', 'Enabled') }}</span>
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-bold bg-zinc-800/80 border border-zinc-600/60 text-zinc-400"
          >
            <span class="w-2 h-2 rounded-full bg-zinc-500"></span>
            <span>{{ localeStore.t('Đang tắt', 'Disabled') }}</span>
          </span>
        </div>
        <div class="text-[10px] font-mono text-zinc-500 truncate">
          <template v-if="overview.lastGenerationLog?.startedAt">
            {{ localeStore.t('Lần gần nhất:', 'Last run:') }}
            {{ formatDateTimeSeconds(overview.lastGenerationLog.startedAt, '--') }}
          </template>
          <template v-else>
            {{ localeStore.t('Chưa có lịch sử gen', 'No runs recorded yet') }}
          </template>
        </div>
      </div>
    </div>

    <!-- Admin Control Bar (Auto-Refill Toggle + Threshold Settings + Optional Count Refill) -->
    <div class="bg-[#11141c] border border-[#222732] rounded-lg p-4 sm:p-5 shadow-lg space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1f2533] pb-4">
        <div class="flex items-center gap-2.5">
          <SlidersHorizontal class="w-4 h-4 text-amber-400 shrink-0" />
          <h2 class="text-sm font-bold text-white uppercase tracking-wider">
            {{ localeStore.t('Điều Khiển Con API Gen Câu Hỏi', 'AI Question Generator Controls') }}
          </h2>
        </div>

        <!-- Auto-Refill Switch -->
        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            @click="handleToggleAutoRefill"
            :disabled="isTogglingAutoRefill || isLoadingOverview"
            :class="[
              'px-3.5 py-1.5 rounded border font-mono text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-50',
              overview.isAutoRefillEnabled
                ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300 hover:bg-emerald-900/60'
                : 'bg-[#181d28] border-[#262c3b] text-zinc-400 hover:text-white'
            ]"
          >
            <Loader2 v-if="isTogglingAutoRefill" class="w-3.5 h-3.5 animate-spin" />
            <Power v-else class="w-3.5 h-3.5" />
            <span>
              {{
                overview.isAutoRefillEnabled
                  ? localeStore.t('Auto-Refill: ĐANG BẬT', 'Auto-Refill: ON')
                  : localeStore.t('Auto-Refill: ĐANG TẮT', 'Auto-Refill: OFF')
              }}
            </span>
          </button>
        </div>
      </div>

      <div v-if="settingsError" class="p-3 bg-red-950/60 border border-red-700/50 rounded text-red-300 text-xs font-mono flex items-center gap-2">
        <AlertCircle class="w-4 h-4 shrink-0" />
        <span>{{ settingsError }}</span>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-end">
        <!-- Settings Form -->
        <form @submit.prevent="handleSaveSettings" class="xl:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
              {{ localeStore.t('Mục tiêu kho (3–100)', 'Target Pool (3–100)') }}
            </label>
            <input
              v-model.number="settingsForm.targetPoolSize"
              type="number"
              min="3"
              max="100"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded px-3 py-1.5 text-sm font-mono font-bold text-amber-300 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
              {{ localeStore.t('Ngưỡng tự gen (< mục tiêu)', 'Threshold (< target)') }}
            </label>
            <input
              v-model.number="settingsForm.refillThreshold"
              type="number"
              min="1"
              :max="Math.max(1, settingsForm.targetPoolSize - 1)"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded px-3 py-1.5 text-sm font-mono font-bold text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
              {{ localeStore.t('Retry tối đa (1–5)', 'Max Retries (1–5)') }}
            </label>
            <input
              v-model.number="settingsForm.maxRetryPerRun"
              type="number"
              min="1"
              max="5"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded px-3 py-1.5 text-sm font-mono font-bold text-zinc-200 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            :disabled="isSavingSettings"
            class="h-[34px] px-3.5 rounded bg-[#1d2332] hover:bg-[#273044] border border-[#2f384e] text-white font-mono font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Loader2 v-if="isSavingSettings" class="w-3.5 h-3.5 animate-spin" />
            <Save v-else class="w-3.5 h-3.5 text-amber-400" />
            <span>{{ isSavingSettings ? localeStore.t('Đang lưu...', 'Saving...') : localeStore.t('Lưu cấu hình', 'Save Config') }}</span>
          </button>
        </form>

        <!-- Manual Refill With Optional Count -->
        <div class="xl:col-span-4 flex items-end gap-2 xl:border-l xl:border-[#1f2533] xl:pl-4">
          <div class="flex-1">
            <label class="block text-[10px] font-mono uppercase text-zinc-400 mb-1">
              {{ localeStore.t('Số câu gen tay (1–50, trống = bù đủ)', 'Manual count (1–50, blank = auto)') }}
            </label>
            <input
              v-model="manualRefillCount"
              type="number"
              min="1"
              max="50"
              :placeholder="localeStore.t(`Tự bù đủ ${overview.targetPoolSize}`, `Auto fill to ${overview.targetPoolSize}`)"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded px-3 py-1.5 text-sm font-mono text-zinc-200 focus:border-amber-400 focus:outline-none placeholder-zinc-600"
            />
          </div>
          <button
            type="button"
            @click="handleRefillNow"
            :disabled="isRefilling || overview.isRefillingNow"
            class="h-[34px] px-3.5 rounded bg-amber-400 hover:bg-amber-300 text-black font-mono font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Loader2 v-if="isRefilling || overview.isRefillingNow" class="w-3.5 h-3.5 animate-spin" />
            <Play v-else class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('Gen ngay', 'Run') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Main Tabbed Panel -->
    <div class="bg-[#11141c] border border-[#222732] rounded-lg shadow-lg shadow-black/40 overflow-hidden flex flex-col">
      <!-- Primary Tab Bar -->
      <div class="px-4 sm:px-5 pt-3 border-b border-[#222732] bg-[#141822] flex flex-wrap items-center gap-2 font-mono text-xs">
        <button
          type="button"
          @click="activeTab = 'logs'"
          :class="[
            'px-4 py-2.5 rounded-t border-t-2 border-x font-bold uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2',
            activeTab === 'logs'
              ? 'border-t-amber-400 border-x-[#222732] bg-[#11141c] text-amber-400 -mb-px'
              : 'border-transparent text-zinc-400 hover:text-white'
          ]"
        >
          <History class="w-4 h-4" />
          <span>{{ localeStore.t('Nhật Ký Gen Câu Hỏi', 'Generation Logs') }}</span>
          <span class="px-1.5 py-0.5 rounded bg-[#181d28] border border-[#262c3b] text-[10px] text-zinc-300">
            {{ logsTotalItems }}
          </span>
        </button>

        <button
          type="button"
          @click="activeTab = 'bank'"
          :class="[
            'px-4 py-2.5 rounded-t border-t-2 border-x font-bold uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2',
            activeTab === 'bank'
              ? 'border-t-amber-400 border-x-[#222732] bg-[#11141c] text-amber-400 -mb-px'
              : 'border-transparent text-zinc-400 hover:text-white'
          ]"
        >
          <BookOpen class="w-4 h-4" />
          <span>{{ localeStore.t('Danh Sách Câu Hỏi', 'Question Bank') }}</span>
          <span class="px-1.5 py-0.5 rounded bg-[#181d28] border border-[#262c3b] text-[10px] text-zinc-300">
            {{ questionsTotalItems }}
          </span>
        </button>
      </div>

      <!-- ===============================================================
           TAB 1: GENERATION LOGS (GEN LÚC NÀO RA CÁI GÌ)
           =============================================================== -->
      <template v-if="activeTab === 'logs'">
        <!-- Filters -->
        <div class="p-4 sm:p-5 border-b border-[#222732] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <!-- Trigger Type Filter -->
          <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
            <button
              v-for="tr in (['all', 'AUTO_LOW_POOL', 'STARTUP_SEED', 'MANUAL_ADMIN'] as const)"
              :key="tr"
              type="button"
              @click="logsTriggerFilter = tr"
              :class="[
                'px-3 py-1.5 rounded transition cursor-pointer font-medium',
                logsTriggerFilter === tr
                  ? 'bg-amber-400 text-black font-bold shadow-md shadow-amber-400/20'
                  : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
              ]"
            >
              {{
                tr === 'all' ? localeStore.t('TẤT CẢ NGUỒN', 'ALL TRIGGERS') :
                tr === 'AUTO_LOW_POOL' ? localeStore.t('TỰ ĐỘNG', 'AUTO') :
                tr === 'STARTUP_SEED' ? localeStore.t('KHỞI ĐỘNG', 'STARTUP') :
                localeStore.t('THỦ CÔNG', 'MANUAL')
              }}
            </button>
          </div>

          <!-- Status Filter -->
          <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
            <button
              v-for="st in (['all', 'SUCCESS', 'PARTIAL', 'FAILED', 'RUNNING'] as const)"
              :key="st"
              type="button"
              @click="logsStatusFilter = st"
              :class="[
                'px-2.5 py-1.5 rounded transition cursor-pointer font-medium',
                logsStatusFilter === st
                  ? 'bg-[#262e42] text-amber-300 border border-amber-400/60 font-bold'
                  : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
              ]"
            >
              {{
                st === 'all' ? localeStore.t('Mọi trạng thái', 'All Status') :
                st === 'SUCCESS' ? localeStore.t('Thành công', 'Success') :
                st === 'PARTIAL' ? localeStore.t('Một phần', 'Partial') :
                st === 'FAILED' ? localeStore.t('Thất bại', 'Failed') :
                localeStore.t('Đang chạy', 'Running')
              }}
            </button>
          </div>
        </div>

        <!-- Logs Table -->
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-zinc-300 border-collapse">
            <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
              <tr>
                <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Thời Gian (UTC+7) & Thời Lượng', 'Timestamp (UTC+7) & Duration') }}</th>
                <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Nguồn Kích Hoạt & Model', 'Trigger & Model') }}</th>
                <th class="py-3.5 px-3 font-semibold text-center">{{ localeStore.t('Biến Động Kho', 'Pool Delta') }}</th>
                <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Kết Quả Gen', 'Result') }}</th>
                <th class="py-3.5 px-3 font-semibold text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
                <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Câu Hỏi Đã Gen', 'Generated Questions') }}</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-[#1c2230]">
              <tr v-if="isLoadingLogs">
                <td colspan="6" class="py-12">
                  <DataLoading
                    mode="admin"
                    size="md"
                    :text="localeStore.t('Đang tải nhật ký gen câu hỏi...', 'Loading generation logs...')"
                    min-height="150px"
                  />
                </td>
              </tr>

              <template v-else>
                <template v-for="log in logs" :key="log.id">
                  <tr class="hover:bg-[#151922] transition-colors">
                    <!-- Timestamp & Duration -->
                    <td class="py-3 px-4 whitespace-nowrap font-mono">
                      <div class="text-white font-semibold">{{ formatDateTimeSeconds(log.startedAt, '--') }}</div>
                      <div class="text-[10px] text-zinc-500 mt-0.5">
                        {{ localeStore.t('Thời lượng:', 'Duration:') }}
                        <span class="text-zinc-300">{{ formatDuration(log.durationMs) }}</span>
                      </div>
                    </td>

                    <!-- Trigger & Model -->
                    <td class="py-3 px-3 whitespace-nowrap">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span
                          :class="[
                            'inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold border',
                            getTriggerBadge(log.triggerType).cls
                          ]"
                        >
                          {{ getTriggerBadge(log.triggerType).label }}
                        </span>
                        <span v-if="log.triggeredByAdminName" class="text-[11px] font-semibold text-amber-300">
                          {{ log.triggeredByAdminName }}
                        </span>
                      </div>
                      <div v-if="log.modelOrProvider" class="text-[10px] font-mono text-zinc-500 mt-1">
                        {{ log.modelOrProvider }}
                      </div>
                    </td>

                    <!-- Pool Before -> After -->
                    <td class="py-3 px-3 text-center whitespace-nowrap font-mono">
                      <span class="text-zinc-400">{{ log.poolCountBefore }}</span>
                      <span class="mx-1.5 text-amber-400 font-bold">→</span>
                      <span class="text-emerald-400 font-bold">{{ log.poolCountAfter }}</span>
                    </td>

                    <!-- Generated & Duplicates -->
                    <td class="py-3 px-3 whitespace-nowrap font-mono">
                      <div class="text-emerald-300 font-bold">
                        +{{ log.generatedCount }} / {{ log.requestedCount }}
                        <span class="text-zinc-500 font-normal">{{ localeStore.t('câu', 'qs') }}</span>
                      </div>
                      <div class="text-[10px] text-zinc-500 mt-0.5">
                        {{ localeStore.t('Trùng bỏ qua:', 'Duplicates skipped:') }}
                        <span :class="log.duplicateSkippedCount > 0 ? 'text-amber-300 font-semibold' : 'text-zinc-400'">
                          {{ log.duplicateSkippedCount }}
                        </span>
                      </div>
                    </td>

                    <!-- Status -->
                    <td class="py-3 px-3 text-center">
                      <span
                        :class="[
                          'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold border whitespace-nowrap',
                          getLogStatusBadge(log.status).cls
                        ]"
                      >
                        <span :class="['w-1.5 h-1.5 rounded-full', getLogStatusBadge(log.status).dot]"></span>
                        <span>{{ getLogStatusBadge(log.status).label }}</span>
                      </span>
                      <div
                        v-if="log.errorMessage"
                        class="text-[10px] font-mono text-rose-300 mt-1 max-w-[200px] mx-auto truncate"
                        :title="log.errorMessage"
                      >
                        {{ log.errorMessage }}
                      </div>
                    </td>

                    <!-- Expand Generated Items -->
                    <td class="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        @click="toggleExpandLog(log.id)"
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#181d28] hover:bg-[#262c3b] border border-[#262c3b] hover:border-amber-400/60 text-amber-300 text-[11px] font-mono font-semibold transition cursor-pointer"
                      >
                        <span>
                          {{
                            localeStore.t(
                              `Xem câu hỏi (${log.generatedItems?.length || 0})`,
                              `View Questions (${log.generatedItems?.length || 0})`
                            )
                          }}
                        </span>
                        <ChevronUp v-if="isLogExpanded(log.id)" class="w-3.5 h-3.5" />
                        <ChevronDown v-else class="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>

                  <!-- Expanded Accordion Row: Snapshot of Generated Questions -->
                  <tr v-if="isLogExpanded(log.id)" class="bg-[#0c0e14]">
                    <td colspan="6" class="p-4 sm:p-5 border-t border-[#1f2533]">
                      <div class="space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-400">
                          <div>
                            Log ID: <span class="text-amber-300">{{ log.id }}</span>
                            <span v-if="log.completedAt" class="ml-3">
                              {{ localeStore.t('Hoàn tất:', 'Completed:') }}
                              <span class="text-zinc-300">{{ formatDateTimeSeconds(log.completedAt, '--') }}</span>
                            </span>
                          </div>
                          <button
                            type="button"
                            @click="filterBankByLogId(log.id)"
                            class="text-amber-400 hover:underline cursor-pointer"
                          >
                            {{ localeStore.t('Lọc các câu này trong Kho Câu Hỏi →', 'Filter these in Question Bank →') }}
                          </button>
                        </div>

                        <div
                          v-if="log.errorMessage"
                          class="p-3 rounded bg-rose-950/50 border border-rose-600/40 text-rose-200 font-mono text-xs flex items-start gap-2"
                        >
                          <AlertCircle class="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>{{ log.errorMessage }}</span>
                        </div>

                        <div v-if="log.generatedItems && log.generatedItems.length > 0" class="grid grid-cols-1 lg:grid-cols-2 gap-3">
                          <div
                            v-for="(item, idx) in log.generatedItems"
                            :key="item.questionId || idx"
                            class="p-3.5 rounded-lg bg-[#121620] border border-[#222732] space-y-2.5"
                          >
                            <div class="flex items-start justify-between gap-2">
                              <div class="font-semibold text-white text-xs leading-relaxed">
                                <span class="text-amber-400 font-mono mr-1.5">#{{ idx + 1 }}</span>
                                {{ item.question }}
                              </div>
                              <span class="text-[10px] font-mono text-zinc-500 shrink-0">
                                {{ formatDateTimeSeconds(item.createdAt, '') }}
                              </span>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono">
                              <div
                                v-for="(opt, optIdx) in item.options"
                                :key="optIdx"
                                :class="[
                                  'px-2.5 py-1.5 rounded border flex items-center gap-1.5',
                                  optIdx === item.correctIndex
                                    ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200 font-bold'
                                    : 'bg-[#0e1118] border-[#1f2533] text-zinc-400'
                                ]"
                              >
                                <span
                                  :class="[
                                    'font-bold shrink-0',
                                    optIdx === item.correctIndex ? 'text-emerald-400' : 'text-zinc-500'
                                  ]"
                                >
                                  {{ OPTION_LETTERS[optIdx] || optIdx }}.
                                </span>
                                <span class="truncate" :title="opt">{{ opt }}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div v-else class="p-4 text-center text-xs font-mono text-zinc-500 border border-dashed border-[#222732] rounded">
                          {{ localeStore.t('Lần chạy này không có câu hỏi mới nào được lưu vào kho.', 'No new questions were saved in this generation run.') }}
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>

                <tr v-if="logs.length === 0">
                  <td colspan="6" class="py-12 text-center text-zinc-500 font-mono text-sm">
                    <AlertTriangle class="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                    {{ localeStore.t('Chưa có nhật ký gen câu hỏi nào khớp bộ lọc.', 'No generation logs match the current filter.') }}
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <!-- Logs Pagination Footer -->
        <div class="p-4 border-t border-[#222732] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 font-mono bg-[#141822]">
          <div>
            {{ localeStore.t('Hiển thị', 'Showing') }} <strong class="text-white">{{ logs.length }}</strong> {{ localeStore.t('trên tổng số', 'of') }} <strong class="text-amber-400">{{ logsTotalItems }}</strong> {{ localeStore.t('lần gen', 'runs') }}
          </div>
          <div class="flex items-center gap-2 select-none">
            <button
              type="button"
              @click="goToLogsPage(logsPage - 1)"
              :disabled="logsPage === 1"
              class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:border-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition text-zinc-300 cursor-pointer"
            >
              <ChevronLeft class="w-4 h-4" />
            </button>
            <span class="px-2.5 py-1 bg-[#11141c] border border-[#222732] rounded text-white font-bold">
              {{ localeStore.t('Trang', 'Page') }} {{ logsPage }} / {{ logsTotalPages }}
            </span>
            <button
              type="button"
              @click="goToLogsPage(logsPage + 1)"
              :disabled="logsPage === logsTotalPages"
              class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:border-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition text-zinc-300 cursor-pointer"
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        </div>
      </template>

      <!-- ===============================================================
           TAB 2: QUESTION BANK (DANH SÁCH CÂU HỎI TRONG KHO)
           =============================================================== -->
      <template v-else>
        <!-- Filter Bar -->
        <div class="p-4 sm:p-5 border-b border-[#222732] flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
          <div class="flex flex-wrap items-center gap-1.5 text-xs font-mono">
            <button
              v-for="st in (['all', 'AVAILABLE', 'USED', 'DISABLED'] as const)"
              :key="st"
              type="button"
              @click="questionsStatusFilter = st"
              :class="[
                'px-3 py-1.5 rounded transition cursor-pointer font-medium',
                questionsStatusFilter === st
                  ? 'bg-amber-400 text-black font-bold shadow-md shadow-amber-400/20'
                  : 'bg-[#181d28] text-zinc-400 hover:text-white border border-[#262c3b]'
              ]"
            >
              {{
                st === 'all' ? localeStore.t('TẤT CẢ', 'ALL') :
                st === 'AVAILABLE' ? localeStore.t('SẴN SÀNG', 'AVAILABLE') :
                st === 'USED' ? localeStore.t('ĐÃ DÙNG', 'USED') :
                localeStore.t('ĐÃ ẨN', 'DISABLED')
              }}
            </button>
          </div>

          <div class="relative w-full lg:w-80">
            <Search class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="questionsSearch"
              type="text"
              :placeholder="localeStore.t('Tìm nội dung câu hỏi hoặc Log ID...', 'Search question text or Log ID...')"
              class="w-full bg-[#181d28] border border-[#262c3b] rounded text-sm text-zinc-200 pl-9 pr-8 py-1.5 focus:border-amber-400 focus:outline-none placeholder-zinc-500"
            />
            <button
              v-if="questionsSearch"
              type="button"
              @click="questionsSearch = ''"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <!-- Question Bank Table -->
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-zinc-300 border-collapse">
            <thead class="bg-[#141822] text-[11px] font-mono uppercase tracking-wider text-zinc-400 border-b border-[#222732]">
              <tr>
                <th class="py-3.5 px-4 font-semibold">{{ localeStore.t('Câu Hỏi & 4 Đáp Án', 'Question & Options') }}</th>
                <th class="py-3.5 px-3 font-semibold text-center">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
                <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Nguồn / Log', 'Source / Log') }}</th>
                <th class="py-3.5 px-3 font-semibold">{{ localeStore.t('Thời Gian (UTC+7)', 'Timestamps (UTC+7)') }}</th>
                <th class="py-3.5 px-4 font-semibold text-right">{{ localeStore.t('Thao Tác', 'Actions') }}</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-[#1c2230]">
              <tr v-if="isLoadingQuestions">
                <td colspan="5" class="py-12">
                  <DataLoading
                    mode="admin"
                    size="md"
                    :text="localeStore.t('Đang tải danh sách câu hỏi trong kho...', 'Loading question bank...')"
                    min-height="150px"
                  />
                </td>
              </tr>

              <template v-else>
                <tr
                  v-for="item in questions"
                  :key="item.id"
                  class="hover:bg-[#151922] transition-colors align-top"
                >
                  <!-- Question + 4 Options -->
                  <td class="py-3.5 px-4 min-w-[320px] max-w-xl space-y-2">
                    <div class="text-white font-semibold leading-relaxed">
                      {{ item.question }}
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono">
                      <div
                        v-for="(opt, optIdx) in item.options"
                        :key="optIdx"
                        :class="[
                          'px-2 py-1 rounded border flex items-center gap-1.5',
                          optIdx === item.correctIndex
                            ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200 font-bold'
                            : 'bg-[#0e1118] border-[#1f2533] text-zinc-400'
                        ]"
                      >
                        <span :class="optIdx === item.correctIndex ? 'text-emerald-400 font-bold' : 'text-zinc-500'">
                          {{ OPTION_LETTERS[optIdx] || optIdx }}.
                        </span>
                        <span class="truncate" :title="opt">{{ opt }}</span>
                      </div>
                    </div>
                  </td>

                  <!-- Status -->
                  <td class="py-3.5 px-3 text-center whitespace-nowrap">
                    <span
                      :class="[
                        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold border',
                        getQuestionStatusBadge(item.status).cls
                      ]"
                    >
                      <span :class="['w-1.5 h-1.5 rounded-full', getQuestionStatusBadge(item.status).dot]"></span>
                      <span>{{ getQuestionStatusBadge(item.status).label }}</span>
                    </span>
                  </td>

                  <!-- Source & Log ID -->
                  <td class="py-3.5 px-3 whitespace-nowrap font-mono">
                    <span class="px-2 py-0.5 rounded bg-[#181d28] border border-[#262c3b] text-zinc-300 text-[10px] font-semibold">
                      {{ getSourceLabel(item.source) }}
                    </span>
                    <div
                      v-if="item.generationLogId"
                      class="text-[10px] text-zinc-500 mt-1 max-w-[140px] truncate"
                      :title="item.generationLogId"
                    >
                      {{ item.generationLogId }}
                    </div>
                  </td>

                  <!-- Timestamps -->
                  <td class="py-3.5 px-3 whitespace-nowrap font-mono text-[11px]">
                    <div class="text-zinc-300">{{ formatDateTimeSeconds(item.createdAt, '--') }}</div>
                    <div v-if="item.usedAt" class="text-[10px] text-sky-400 mt-0.5">
                      {{ localeStore.t('Đã dùng:', 'Used:') }} {{ formatDateTimeSeconds(item.usedAt, '--') }}
                    </div>
                  </td>

                  <!-- Actions: Toggle Hide/Enable + Delete -->
                  <td class="py-3.5 px-4 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1.5">
                      <button
                        v-if="String(item.status || '').toUpperCase() !== 'USED'"
                        type="button"
                        :disabled="busyQuestionIds[item.id]"
                        @click="handleToggleQuestionStatus(item)"
                        :class="[
                          'inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-mono font-semibold transition cursor-pointer disabled:opacity-50',
                          String(item.status || '').toUpperCase() === 'DISABLED'
                            ? 'bg-emerald-950/60 hover:bg-emerald-900/70 border-emerald-600/40 text-emerald-300'
                            : 'bg-[#181d28] hover:bg-[#262c3b] border-[#262c3b] text-zinc-300 hover:text-amber-300'
                        ]"
                        :title="
                          String(item.status || '').toUpperCase() === 'DISABLED'
                            ? localeStore.t('Bật lại thành Sẵn sàng', 'Re-enable as AVAILABLE')
                            : localeStore.t('Ẩn câu hỏi khỏi kho', 'Disable question')
                        "
                      >
                        <Loader2 v-if="busyQuestionIds[item.id]" class="w-3.5 h-3.5 animate-spin" />
                        <Eye v-else-if="String(item.status || '').toUpperCase() === 'DISABLED'" class="w-3.5 h-3.5" />
                        <EyeOff v-else class="w-3.5 h-3.5" />
                        <span>
                          {{
                            String(item.status || '').toUpperCase() === 'DISABLED'
                              ? localeStore.t('Bật lại', 'Enable')
                              : localeStore.t('Ẩn', 'Disable')
                          }}
                        </span>
                      </button>

                      <button
                        type="button"
                        :disabled="busyQuestionIds[item.id]"
                        @click="questionPendingDelete = item"
                        class="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/60 hover:bg-rose-900/70 border border-rose-600/40 text-rose-300 text-[11px] font-mono font-semibold transition cursor-pointer disabled:opacity-50"
                        :title="localeStore.t('Xóa câu hỏi này', 'Delete this question')"
                      >
                        <Trash2 class="w-3.5 h-3.5" />
                        <span>{{ localeStore.t('Xóa', 'Delete') }}</span>
                      </button>
                    </div>
                  </td>
                </tr>

                <tr v-if="questions.length === 0">
                  <td colspan="5" class="py-12 text-center text-zinc-500 font-mono text-sm">
                    <AlertTriangle class="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                    {{ localeStore.t('Chưa có câu hỏi nào khớp bộ lọc.', 'No questions match the current filter.') }}
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <!-- Question Bank Pagination Footer -->
        <div class="p-4 border-t border-[#222732] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 font-mono bg-[#141822]">
          <div>
            {{ localeStore.t('Hiển thị', 'Showing') }} <strong class="text-white">{{ questions.length }}</strong> {{ localeStore.t('trên tổng số', 'of') }} <strong class="text-amber-400">{{ questionsTotalItems }}</strong> {{ localeStore.t('câu hỏi', 'questions') }}
          </div>
          <div class="flex items-center gap-2 select-none">
            <button
              type="button"
              @click="goToQuestionsPage(questionsPage - 1)"
              :disabled="questionsPage === 1"
              class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:border-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition text-zinc-300 cursor-pointer"
            >
              <ChevronLeft class="w-4 h-4" />
            </button>
            <span class="px-2.5 py-1 bg-[#11141c] border border-[#222732] rounded text-white font-bold">
              {{ localeStore.t('Trang', 'Page') }} {{ questionsPage }} / {{ questionsTotalPages }}
            </span>
            <button
              type="button"
              @click="goToQuestionsPage(questionsPage + 1)"
              :disabled="questionsPage === questionsTotalPages"
              class="p-1.5 rounded border border-[#262c3b] bg-[#181d28] hover:border-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition text-zinc-300 cursor-pointer"
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- Confirm Delete Question Modal -->
    <AdminConfirmModal
      :is-open="!!questionPendingDelete"
      :is-loading="isDeletingQuestion"
      :title="localeStore.t('Xác nhận xóa câu hỏi', 'Confirm Question Deletion')"
      :message="localeStore.t(
        `Bạn có chắc chắn muốn xóa vĩnh viễn câu hỏi '${(questionPendingDelete?.question || '').slice(0, 80)}'? Nếu kho sẵn sàng tụt dưới ${overview.refillThreshold} câu và Auto-Refill đang bật, hệ thống sẽ tự động gen câu bù.`,
        `Are you sure you want to permanently delete '${(questionPendingDelete?.question || '').slice(0, 80)}'? If available count drops below ${overview.refillThreshold} with Auto-Refill enabled, a background refill will run automatically.`
      )"
      :confirm-text="localeStore.t('Xóa Câu Hỏi', 'Delete Question')"
      @close="questionPendingDelete = null"
      @confirm="confirmDeleteQuestion"
    />
  </div>
</template>

