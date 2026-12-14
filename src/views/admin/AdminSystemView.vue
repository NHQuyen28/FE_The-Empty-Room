<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import {
  Activity,
  Database,
  Server,
  RefreshCw,
  Send,
  Bot,
  Trash2,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  Loader2
} from 'lucide-vue-next'
import type { HealthCheckResponse, PangeaChatTurn } from '../../types/admin'
import { adminService } from '../../services/adminService'
import { useLocaleStore } from '../../stores/locale'
import { formatDateTimeSeconds } from '../../utils/formatters'
import { getApiErrorMessage, getErrorTraceId } from '../../utils/apiErrors'

const localeStore = useLocaleStore()

// =========================================================================
// 1. HEALTH CHECK MONITOR (/healthz & /healthz/ready)
// =========================================================================
interface HealthProbeState {
  ok: boolean | null
  statusCode: number | null
  latencyMs: number | null
  data: HealthCheckResponse | null
  error: string
}

const liveness = ref<HealthProbeState>({ ok: null, statusCode: null, latencyMs: null, data: null, error: '' })
const readiness = ref<HealthProbeState>({ ok: null, statusCode: null, latencyMs: null, data: null, error: '' })
const isProbing = ref(false)
const autoRefresh = ref(false)
let autoRefreshTimer: ReturnType<typeof setInterval> | null = null

const probeEndpoints = async () => {
  if (isProbing.value) return
  isProbing.value = true

  const runProbe = async (fn: () => Promise<HealthCheckResponse>): Promise<HealthProbeState> => {
    const start = performance.now()
    try {
      const res = await fn()
      const latencyMs = Math.round(performance.now() - start)
      const isOk =
        String(res?.status || '').toLowerCase() === 'healthy' ||
        String(res?.status || '').toLowerCase() === 'ready'
      return { ok: isOk, statusCode: 200, latencyMs, data: res, error: '' }
    } catch (err: any) {
      const latencyMs = Math.round(performance.now() - start)
      const status = err?.status || err?.response?.status || null
      const body = err?.response?.data
      return {
        ok: false,
        statusCode: status,
        latencyMs,
        data: body && typeof body === 'object' ? body : null,
        error: getApiErrorMessage(err, localeStore.locale, 'Không thể kết nối máy chủ.', 'Unable to reach server.')
      }
    }
  }

  const [liveRes, readyRes] = await Promise.all([
    runProbe(() => adminService.getHealthLiveness()),
    runProbe(() => adminService.getHealthReadiness())
  ])

  liveness.value = liveRes
  readiness.value = readyRes
  isProbing.value = false
}

const toggleAutoRefresh = () => {
  autoRefresh.value = !autoRefresh.value
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer)
    autoRefreshTimer = null
  }
  if (autoRefresh.value) {
    autoRefreshTimer = setInterval(() => {
      void probeEndpoints()
    }, 30000)
  }
}

onMounted(() => {
  probeEndpoints()
})

// =========================================================================
// 2. PANGEA AI DIAGNOSTICS SANDBOX (POST /api/pangea/chat)
// =========================================================================
interface ChatMessageItem {
  id: string
  role: 'user' | 'model'
  content: string
  modelUsed?: string
  latencyMs?: number
  timestamp: string
}

const chatMessages = ref<ChatMessageItem[]>([])
const userMessage = ref('')
const temperature = ref<number>(0.7)
const maxOutputTokens = ref<number>(512)
const isSendingChat = ref(false)
const chatError = ref('')
const chatErrorTraceId = ref<string | null>(null)
const rateLimitCountdown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

const copiedTrace = ref(false)
const copyTraceId = async () => {
  if (!chatErrorTraceId.value) return
  try {
    await navigator.clipboard.writeText(chatErrorTraceId.value)
    copiedTrace.value = true
    setTimeout(() => { copiedTrace.value = false }, 1800)
  } catch {}
}

const startRateLimitCooldown = (seconds: number) => {
  if (cooldownTimer) clearInterval(cooldownTimer)
  rateLimitCountdown.value = seconds
  cooldownTimer = setInterval(() => {
    rateLimitCountdown.value -= 1
    if (rateLimitCountdown.value <= 0 && cooldownTimer) {
      clearInterval(cooldownTimer)
      cooldownTimer = null
    }
  }, 1000)
}

const sendChatMessage = async () => {
  const text = userMessage.value.trim()
  if (!text || isSendingChat.value || rateLimitCountdown.value > 0) return
  if (text.length > 1000) {
    chatError.value = localeStore.t('Tin nhắn tối đa 1000 ký tự.', 'Message cannot exceed 1000 characters.')
    return
  }

  chatError.value = ''
  chatErrorTraceId.value = null

  const history: PangeaChatTurn[] = chatMessages.value.slice(-10).map(m => ({
    role: m.role,
    content: m.content
  }))

  const userTurn: ChatMessageItem = {
    id: `u-${Date.now()}`,
    role: 'user',
    content: text,
    timestamp: new Date().toISOString()
  }
  chatMessages.value.push(userTurn)
  userMessage.value = ''

  isSendingChat.value = true
  const start = performance.now()
  try {
    const res = await adminService.chatPangea({
      userMessage: text,
      history: history.length > 0 ? history : undefined,
      temperature: temperature.value,
      maxOutputTokens: maxOutputTokens.value
    })
    const latencyMs = Math.round(performance.now() - start)
    chatMessages.value.push({
      id: `m-${Date.now()}`,
      role: 'model',
      content: res.data?.reply || localeStore.t('(Không có phản hồi)', '(Empty reply)'),
      modelUsed: res.data?.modelUsed,
      latencyMs,
      timestamp: new Date().toISOString()
    })
  } catch (err: any) {
    const status = err?.status || err?.response?.status
    chatErrorTraceId.value = getErrorTraceId(err)
    if (status === 429) {
      startRateLimitCooldown(15)
      chatError.value = localeStore.t(
        'Vượt giới hạn tần suất gọi Pangea AI (429 Too Many Requests). Vui lòng đợi vài giây.',
        'Pangea AI rate limit exceeded (429 Too Many Requests). Please wait a few seconds.'
      )
    } else {
      chatError.value = getApiErrorMessage(
        err,
        localeStore.locale,
        'Lỗi dịch vụ Pangea AI (502/503). Vui lòng kiểm tra Gemini API Key hoặc hạn mức trên máy chủ.',
        'Pangea AI service error (502/503). Please check Gemini API Key or quota on the server.'
      )
    }
  } finally {
    isSendingChat.value = false
  }
}

const clearChat = () => {
  chatMessages.value = []
  chatError.value = ''
  chatErrorTraceId.value = null
}

onUnmounted(() => {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer)
    autoRefreshTimer = null
  }
  if (cooldownTimer) {
    clearInterval(cooldownTimer)
    cooldownTimer = null
  }
})
</script>

<template>
  <div class="space-y-6 max-w-7xl mx-auto font-sans">
    <!-- Page Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#222732]">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold tracking-wider text-white uppercase flex items-center gap-2.5">
          <Activity class="w-6 h-6 text-amber-400" />
          <span>{{ localeStore.t('SỨC KHỎE HỆ THỐNG & PANGEA AI', 'SYSTEM HEALTH & PANGEA AI') }}</span>
        </h1>
        <p class="text-xs text-zinc-400 font-mono mt-1">
          {{ localeStore.t('Giám sát Liveness, MongoDB Atlas Readiness và kiểm thử hộp cát AI NPC Pangea', 'Monitor Liveness, MongoDB Atlas Readiness, and test the Pangea NPC AI sandbox') }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          @click="toggleAutoRefresh"
          :class="[
            'px-3 py-1.5 rounded text-xs font-mono border transition cursor-pointer',
            autoRefresh
              ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300 font-bold'
              : 'bg-[#171b26] border-[#262c3d] text-zinc-400 hover:text-white'
          ]"
        >
          {{ autoRefresh ? localeStore.t('Tự động Ping (30s): BẬT', 'Auto-Ping (30s): ON') : localeStore.t('Tự động Ping (30s): TẮT', 'Auto-Ping (30s): OFF') }}
        </button>

        <button
          type="button"
          @click="probeEndpoints"
          :disabled="isProbing"
          class="flex items-center gap-2 px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-black text-xs font-mono font-bold rounded transition disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isProbing }" />
          <span>{{ isProbing ? localeStore.t('Đang Ping...', 'Pinging...') : localeStore.t('Ping Ngay', 'Ping Now') }}</span>
        </button>
      </div>
    </div>

    <!-- Critical DB Disconnected Alert -->
    <div
      v-if="readiness.ok === false"
      class="p-4 rounded-lg bg-rose-950/60 border border-rose-500/50 flex items-start gap-3 text-xs"
    >
      <AlertTriangle class="w-5 h-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
      <div class="space-y-0.5">
        <div class="font-bold font-mono uppercase text-rose-300">
          {{ localeStore.t('CẢNH BÁO: KẾT NỐI MONGODB ATLAS BỊ GIÁN ĐOẠN (503 UNHEALTHY)', 'WARNING: MONGODB ATLAS CONNECTION DISCONNECTED (503 UNHEALTHY)') }}
        </div>
        <p class="text-rose-200/80">
          {{ readiness.error || localeStore.t('Endpoint /healthz/ready trả về trạng thái không sẵn sàng. Kiểm tra chuỗi kết nối MongoDB hoặc cụm Render.', 'Endpoint /healthz/ready reported not ready. Check MongoDB connection string or Render instance.') }}
        </p>
      </div>
    </div>

    <!-- Section 1: 2 Health Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <!-- Card 1: Liveness (/healthz) -->
      <div class="bg-[#11141c] border border-[#222732] rounded-lg p-5 space-y-4 shadow-md">
        <div class="flex items-center justify-between border-b border-[#1f2533] pb-3">
          <div class="flex items-center gap-2.5">
            <div class="p-2 rounded bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Server class="w-4 h-4" />
            </div>
            <div>
              <h2 class="font-bold text-white text-sm">{{ localeStore.t('API Liveness Probe', 'API Liveness Probe') }}</h2>
              <div class="text-[11px] font-mono text-zinc-500">GET /healthz</div>
            </div>
          </div>

          <span
            v-if="liveness.ok === true"
            class="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 inline-flex items-center gap-1.5"
          >
            <CheckCircle2 class="w-3.5 h-3.5" />
            <span>HEALTHY</span>
          </span>
          <span
            v-else-if="liveness.ok === false"
            class="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-rose-950/70 text-rose-300 border border-rose-500/40 inline-flex items-center gap-1.5"
          >
            <AlertCircle class="w-3.5 h-3.5" />
            <span>OFFLINE</span>
          </span>
          <span v-else class="text-xs font-mono text-zinc-500">...</span>
        </div>

        <div class="grid grid-cols-2 gap-3 text-xs font-mono">
          <div class="p-3 rounded bg-[#0c0e14] border border-[#1f2533]">
            <span class="text-zinc-500 block text-[10px]">{{ localeStore.t('Độ trễ phản hồi', 'Response Latency') }}</span>
            <strong class="text-amber-400 text-base">{{ liveness.latencyMs !== null ? `${liveness.latencyMs} ms` : '--' }}</strong>
          </div>
          <div class="p-3 rounded bg-[#0c0e14] border border-[#1f2533]">
            <span class="text-zinc-500 block text-[10px]">{{ localeStore.t('Mã HTTP', 'HTTP Status') }}</span>
            <strong :class="liveness.statusCode === 200 ? 'text-emerald-400' : 'text-rose-400'" class="text-base">
              {{ liveness.statusCode ?? '--' }}
            </strong>
          </div>
          <div class="col-span-2 text-[11px] text-zinc-400">
            {{ localeStore.t('Mốc thời gian máy chủ (UTC+7):', 'Server timestamp (UTC+7):') }}
            <span class="text-zinc-200 ml-1">{{ formatDateTimeSeconds(liveness.data?.timestamp, '--') }}</span>
          </div>
        </div>
      </div>

      <!-- Card 2: Readiness (/healthz/ready) -->
      <div class="bg-[#11141c] border border-[#222732] rounded-lg p-5 space-y-4 shadow-md">
        <div class="flex items-center justify-between border-b border-[#1f2533] pb-3">
          <div class="flex items-center gap-2.5">
            <div class="p-2 rounded bg-amber-400/10 border border-amber-400/20 text-amber-400">
              <Database class="w-4 h-4" />
            </div>
            <div>
              <h2 class="font-bold text-white text-sm">{{ localeStore.t('MongoDB Readiness Probe', 'MongoDB Readiness Probe') }}</h2>
              <div class="text-[11px] font-mono text-zinc-500">GET /healthz/ready</div>
            </div>
          </div>

          <span
            v-if="readiness.ok === true"
            class="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 inline-flex items-center gap-1.5"
          >
            <CheckCircle2 class="w-3.5 h-3.5" />
            <span>READY</span>
          </span>
          <span
            v-else-if="readiness.ok === false"
            class="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-rose-950/70 text-rose-300 border border-rose-500/40 inline-flex items-center gap-1.5"
          >
            <AlertCircle class="w-3.5 h-3.5" />
            <span>DISCONNECTED</span>
          </span>
          <span v-else class="text-xs font-mono text-zinc-500">...</span>
        </div>

        <div class="grid grid-cols-2 gap-3 text-xs font-mono">
          <div class="p-3 rounded bg-[#0c0e14] border border-[#1f2533]">
            <span class="text-zinc-500 block text-[10px]">{{ localeStore.t('Trạng thái DB', 'Database Status') }}</span>
            <strong :class="readiness.ok ? 'text-emerald-400' : 'text-rose-400'" class="text-base uppercase">
              {{ readiness.data?.database || (readiness.ok === false ? 'disconnected' : '--') }}
            </strong>
          </div>
          <div class="p-3 rounded bg-[#0c0e14] border border-[#1f2533]">
            <span class="text-zinc-500 block text-[10px]">{{ localeStore.t('Độ trễ truy vấn', 'Query Latency') }}</span>
            <strong class="text-amber-400 text-base">{{ readiness.latencyMs !== null ? `${readiness.latencyMs} ms` : '--' }}</strong>
          </div>
          <div class="col-span-2 text-[11px] text-zinc-400">
            {{ localeStore.t('Mốc thời gian kiểm tra (UTC+7):', 'Check timestamp (UTC+7):') }}
            <span class="text-zinc-200 ml-1">{{ formatDateTimeSeconds(readiness.data?.timestamp, '--') }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Section 2: Pangea AI Diagnostics Sandbox -->
    <div class="bg-[#11141c] border border-[#222732] rounded-lg shadow-lg shadow-black/40 overflow-hidden flex flex-col">
      <div class="p-4 sm:p-5 border-b border-[#222732] bg-[#151922] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <div class="p-2 rounded bg-amber-400/10 border border-amber-400/20 text-amber-400">
            <Bot class="w-5 h-5" />
          </div>
          <div>
            <h2 class="font-bold text-white text-sm uppercase tracking-wide">
              {{ localeStore.t('Hộp Cát Kiểm Thử AI NPC — PANGEA', 'PANGEA NPC AI DIAGNOSTICS SANDBOX') }}
            </h2>
            <p class="text-[11px] font-mono text-zinc-400">POST /api/pangea/chat</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3 text-xs font-mono">
          <label class="flex items-center gap-1.5 text-zinc-400">
            <span>Temp:</span>
            <input
              v-model.number="temperature"
              type="number"
              min="0"
              max="2"
              step="0.1"
              class="w-16 bg-[#0c0e14] border border-[#262c3b] rounded px-2 py-1 text-amber-300 outline-none focus:border-amber-400"
            />
          </label>
          <label class="flex items-center gap-1.5 text-zinc-400">
            <span>Tokens:</span>
            <input
              v-model.number="maxOutputTokens"
              type="number"
              min="64"
              max="2048"
              step="64"
              class="w-20 bg-[#0c0e14] border border-[#262c3b] rounded px-2 py-1 text-amber-300 outline-none focus:border-amber-400"
            />
          </label>
          <button
            v-if="chatMessages.length > 0"
            type="button"
            @click="clearChat"
            class="px-2.5 py-1 rounded bg-[#181d28] hover:bg-rose-950/50 border border-[#262c3b] hover:border-rose-500/40 text-zinc-400 hover:text-rose-300 flex items-center gap-1 transition cursor-pointer"
          >
            <Trash2 class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('Xóa hội thoại', 'Clear') }}</span>
          </button>
        </div>
      </div>

      <!-- Error Banner with copyable TraceId -->
      <div v-if="chatError" class="mx-5 mt-4 p-3 rounded bg-red-950/60 border border-red-700/50 text-red-200 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <AlertCircle class="w-4 h-4 text-red-400 shrink-0" />
          <span>{{ chatError }}</span>
        </div>
        <button
          v-if="chatErrorTraceId"
          type="button"
          @click="copyTraceId"
          class="px-2 py-1 rounded bg-red-900/50 hover:bg-red-800/60 border border-red-500/40 text-red-200 text-[11px] inline-flex items-center gap-1 cursor-pointer"
        >
          <Check v-if="copiedTrace" class="w-3 h-3 text-emerald-400" />
          <Copy v-else class="w-3 h-3" />
          <span>TraceId: {{ chatErrorTraceId }}</span>
        </button>
      </div>

      <!-- Chat Transcript -->
      <div class="p-5 min-h-[260px] max-h-[420px] overflow-y-auto space-y-3 bg-[#0c0e14]/70">
        <div v-if="chatMessages.length === 0" class="h-48 flex flex-col items-center justify-center text-center text-zinc-500 font-mono text-xs space-y-2">
          <Bot class="w-8 h-8 text-zinc-600" />
          <p>{{ localeStore.t('Gửi tin nhắn thử nghiệm để kiểm tra kết nối Gemini / Pangea NPC AI.', 'Send a test prompt to verify Gemini / Pangea NPC AI connectivity.') }}</p>
        </div>

        <div
          v-for="msg in chatMessages"
          :key="msg.id"
          :class="['flex flex-col', msg.role === 'user' ? 'items-end' : 'items-start']"
        >
          <div
            :class="[
              'max-w-[85%] rounded-lg p-3 text-xs leading-relaxed whitespace-pre-wrap break-words',
              msg.role === 'user'
                ? 'bg-amber-400/15 border border-amber-400/30 text-amber-100'
                : 'bg-[#141822] border border-[#222732] text-zinc-200'
            ]"
          >
            {{ msg.content }}
          </div>
          <div class="text-[10px] font-mono text-zinc-500 mt-1 flex items-center gap-2">
            <span>{{ msg.role === 'user' ? 'ADMIN' : 'PANGEA' }}</span>
            <span v-if="msg.modelUsed" class="px-1.5 py-0 rounded bg-sky-950/70 text-sky-300 border border-sky-700/40">
              {{ msg.modelUsed }}
            </span>
            <span v-if="msg.latencyMs">{{ msg.latencyMs }} ms</span>
            <span>{{ formatDateTimeSeconds(msg.timestamp) }}</span>
          </div>
        </div>

        <div v-if="isSendingChat" class="flex items-center gap-2 text-xs font-mono text-amber-400">
          <Loader2 class="w-4 h-4 animate-spin" />
          <span>{{ localeStore.t('Pangea đang suy nghĩ...', 'Pangea is thinking...') }}</span>
        </div>
      </div>

      <!-- Prompt Input Form -->
      <form @submit.prevent="sendChatMessage" class="p-4 border-t border-[#222732] bg-[#141822] space-y-2">
        <div class="flex gap-2">
          <input
            v-model="userMessage"
            type="text"
            maxlength="1000"
            :disabled="isSendingChat || rateLimitCountdown > 0"
            :placeholder="localeStore.t('Nhập câu hỏi gửi tới Pangea AI (tối đa 1000 ký tự)...', 'Enter prompt for Pangea AI (max 1000 chars)...')"
            class="flex-1 bg-[#0c0e14] border border-[#262c3b] focus:border-amber-400 rounded px-3.5 py-2 text-xs text-white placeholder-zinc-500 outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            :disabled="isSendingChat || !userMessage.trim() || rateLimitCountdown > 0"
            class="px-4 py-2 rounded bg-amber-400 hover:bg-amber-300 text-black font-mono font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Send class="w-3.5 h-3.5" />
            <span>
              {{
                rateLimitCountdown > 0
                  ? `${rateLimitCountdown}s`
                  : localeStore.t('Gửi', 'Send')
              }}
            </span>
          </button>
        </div>
        <div class="flex items-center justify-between text-[10px] font-mono text-zinc-500">
          <span>{{ localeStore.t('Lịch sử tối đa 10 lượt gần nhất được gửi kèm ngữ cảnh.', 'Up to the last 10 turns are sent as conversation history.') }}</span>
          <span>{{ userMessage.length }} / 1000</span>
        </div>
      </form>
    </div>
  </div>
</template>

