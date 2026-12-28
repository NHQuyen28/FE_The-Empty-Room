<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  Radio,
  RefreshCw,
  Users,
  Clock,
  Gamepad2,
  Hourglass,
  Search,
  X,
  Lock,
  Save,
  Eye,
  Copy,
  Check,
  Crown,
  User,
  History,
  Layers,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  WifiOff
} from 'lucide-vue-next'
import type {
  LiveRoomKpis,
  LiveRoomState,
  LiveRoomStatus,
  LiveRoomWsMessage,
  RoomSessionHistoryItem
} from '../../types/liveRoom'
import { adminService } from '../../services/adminService'
import { useLocaleStore } from '../../stores/locale'
import { formatDateTimeSeconds } from '../../utils/formatters'
import { getApiErrorMessage } from '../../utils/apiErrors'
import { getWsBaseUrl } from '../../utils/env'
import { getStoredAuthToken } from '../../utils/authStorage'
import DataLoading from '../../components/common/DataLoading.vue'

const localeStore = useLocaleStore()

// =========================================================================
// TOAST NOTIFICATION (z-[80], matches AdminQuestionsView / AdminTicketsView)
// =========================================================================
const toastMessage = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null
const showToast = (text: string, type: 'success' | 'info' | 'error' = 'info') => {
  if (toastTimer) clearTimeout(toastTimer)
  toastMessage.value = { type, text }
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 4500)
}

// =========================================================================
// MAIN TABS & LIVE CLOCK (Server-synced to prevent local clock skew)
// =========================================================================
const activeTab = ref<'active' | 'history'>('active')
const nowMs = ref<number>(Date.now())
const serverOffsetMs = ref<number>(0)
let clockTimer: ReturnType<typeof setInterval> | null = null

const parseUtcMs = (iso?: string | null): number | null => {
  if (!iso) return null
  const raw = String(iso).trim()
  if (!raw) return null
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(raw) ? `${raw}Z` : raw
  const ms = new Date(normalized).getTime()
  return Number.isFinite(ms) ? ms : null
}

const syncServerClock = (serverTimeUtc?: string | null) => {
  const srvMs = parseUtcMs(serverTimeUtc)
  if (srvMs !== null) {
    serverOffsetMs.value = srvMs - Date.now()
  }
}

const formatDurationSec = (totalSec: number): string => {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0))
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  const mm = String(mins).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`
  }
  return `${mm}:${ss}`
}

const getElapsedDisplay = (startIso?: string | null): string => {
  const startMs = parseUtcMs(startIso)
  if (startMs === null) return '--:--'
  const syncedNow = nowMs.value + serverOffsetMs.value
  const diffSec = Math.max(0, Math.floor((syncedNow - startMs) / 1000))
  return formatDurationSec(diffSec)
}

// =========================================================================
// LIVE ROOMS STATE & KPIs
// =========================================================================
const rooms = ref<LiveRoomState[]>([])
const serverKpis = ref<LiveRoomKpis | null>(null)
const isLoadingInitial = ref<boolean>(true)
const isRefreshing = ref<boolean>(false)

const computeKpisFromRooms = (list: LiveRoomState[]): LiveRoomKpis => {
  let waitingRooms = 0
  let inGameRooms = 0
  let totalPlayers = 0
  for (const room of list) {
    if (room.status === 'IN_GAME') inGameRooms++
    else waitingRooms++
    totalPlayers += Array.isArray(room.players) ? room.players.length : 0
  }
  return {
    totalRooms: list.length,
    waitingRooms,
    inGameRooms,
    totalPlayers
  }
}

const kpis = computed<LiveRoomKpis>(() => {
  if (serverKpis.value) {
    return {
      totalRooms: Number(serverKpis.value.totalRooms) || 0,
      waitingRooms: Number(serverKpis.value.waitingRooms) || 0,
      inGameRooms: Number(serverKpis.value.inGameRooms) || 0,
      totalPlayers: Number(serverKpis.value.totalPlayers) || 0
    }
  }
  return computeKpisFromRooms(rooms.value)
})

const sortLiveRooms = (list: LiveRoomState[]): LiveRoomState[] => {
  return [...list].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'IN_GAME' ? -1 : 1
    }
    const ta = parseUtcMs(a.createdAtUtc) ?? 0
    const tb = parseUtcMs(b.createdAtUtc) ?? 0
    return tb - ta
  })
}

const applySnapshot = (list: LiveRoomState[], incomingKpis?: LiveRoomKpis | null, serverTimeUtc?: string | null) => {
  rooms.value = sortLiveRooms(Array.isArray(list) ? list : [])
  serverKpis.value = incomingKpis ?? computeKpisFromRooms(rooms.value)
  syncServerClock(serverTimeUtc)
  isLoadingInitial.value = false
}

const upsertRoom = (room: LiveRoomState, incomingKpis?: LiveRoomKpis | null, serverTimeUtc?: string | null) => {
  const idx = rooms.value.findIndex((r) => r.roomId === room.roomId)
  const next = [...rooms.value]
  if (idx >= 0) {
    next[idx] = room
  } else {
    next.push(room)
  }
  rooms.value = sortLiveRooms(next)
  serverKpis.value = incomingKpis ?? computeKpisFromRooms(rooms.value)
  syncServerClock(serverTimeUtc)
}

const removeRoom = (roomId: string, incomingKpis?: LiveRoomKpis | null, serverTimeUtc?: string | null) => {
  const wasSelected = selectedRoomId.value === roomId
  rooms.value = rooms.value.filter((r) => r.roomId !== roomId)
  serverKpis.value = incomingKpis ?? computeKpisFromRooms(rooms.value)
  syncServerClock(serverTimeUtc)

  if (wasSelected) {
    selectedRoomId.value = null
    showToast(
      localeStore.t('Phòng bạn đang xem chi tiết vừa kết thúc.', 'The room you were inspecting has just closed.'),
      'info'
    )
  }

  // Nếu đang mở tab Lịch sử, tự động làm mới để thấy phòng vừa đóng
  if (activeTab.value === 'history') {
    void loadHistory(historyPage.value, true)
  }
}

// =========================================================================
// FILTERS & SEARCH (ACTIVE ROOMS)
// =========================================================================
const statusFilter = ref<'ALL' | LiveRoomStatus>('ALL')
const searchKeyword = ref<string>('')

const filteredRooms = computed<LiveRoomState[]>(() => {
  const q = searchKeyword.value.trim().toLowerCase()
  return rooms.value.filter((room) => {
    if (statusFilter.value !== 'ALL' && room.status !== statusFilter.value) {
      return false
    }
    if (!q) return true
    if ((room.roomName || '').toLowerCase().includes(q)) return true
    if ((room.lobbyCode || '').toLowerCase().includes(q)) return true
    if ((room.hostUsername || '').toLowerCase().includes(q)) return true
    if ((room.currentScene || '').toLowerCase().includes(q)) return true
    if (
      Array.isArray(room.players) &&
      room.players.some((p) => (p.username || '').toLowerCase().includes(q))
    ) {
      return true
    }
    return false
  })
})

// =========================================================================
// COPY LOBBY CODE HELPER
// =========================================================================
const copiedCode = ref<string | null>(null)
let copiedTimer: ReturnType<typeof setTimeout> | null = null
const copyLobbyCode = async (code: string) => {
  if (!code) return
  try {
    await navigator.clipboard.writeText(code)
    copiedCode.value = code
    if (copiedTimer) clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => {
      copiedCode.value = null
    }, 1800)
  } catch {
    showToast(
      localeStore.t('Không thể sao chép mã phòng.', 'Failed to copy lobby code.'),
      'error'
    )
  }
}

// =========================================================================
// ROOM DETAIL MODAL (Live-bound by roomId)
// =========================================================================
const selectedRoomId = ref<string | null>(null)
const selectedRoom = computed<LiveRoomState | null>(() => {
  if (!selectedRoomId.value) return null
  return rooms.value.find((r) => r.roomId === selectedRoomId.value) ?? null
})

const openRoomDetail = (roomId: string) => {
  selectedRoomId.value = roomId
}

const closeRoomDetail = () => {
  selectedRoomId.value = null
}

// =========================================================================
// REST FALLBACK & MANUAL REFRESH
// =========================================================================
const loadLiveRoomsRest = async (silent: boolean = false) => {
  try {
    const res = await adminService.getLiveRooms()
    if (res?.data) {
      applySnapshot(res.data.rooms || [], res.data.kpis, res.data.serverTimeUtc)
    }
  } catch (err) {
    if (!silent) {
      showToast(
        getApiErrorMessage(
          err,
          localeStore.locale,
          'Không thể tải danh sách phòng đang hoạt động.',
          'Failed to load live rooms snapshot.'
        ),
        'error'
      )
    }
  } finally {
    isLoadingInitial.value = false
  }
}

// =========================================================================
// REAL-TIME WEBSOCKET CONNECTION (Exponential Backoff + Keepalive Ping)
// =========================================================================
type WsConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'fallback'
const wsState = ref<WsConnectionState>('connecting')
const reconnectAttempt = ref<number>(0)

let ws: WebSocket | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let pingTimer: ReturnType<typeof setInterval> | null = null
let isComponentUnmounted = false

const clearWsTimers = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (pingTimer) {
    clearInterval(pingTimer)
    pingTimer = null
  }
}

const closeWebSocket = () => {
  clearWsTimers()
  if (ws) {
    const socket = ws
    ws = null
    socket.onopen = null
    socket.onmessage = null
    socket.onerror = null
    socket.onclose = null
    if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
      try {
        socket.close(1000, 'Admin left live monitor')
      } catch {
        // ignore close errors
      }
    }
  }
}

const scheduleReconnect = () => {
  if (isComponentUnmounted) return
  clearWsTimers()
  reconnectAttempt.value += 1
  wsState.value = 'reconnecting'
  const delayMs = Math.min(15000, 1000 * Math.pow(2, Math.min(reconnectAttempt.value - 1, 4)))
  reconnectTimer = setTimeout(() => {
    connectWebSocket()
  }, delayMs)
}

const connectWebSocket = () => {
  if (isComponentUnmounted) return
  closeWebSocket()

  const token = getStoredAuthToken()
  if (!token) {
    wsState.value = 'fallback'
    return
  }

  wsState.value = reconnectAttempt.value > 0 ? 'reconnecting' : 'connecting'
  const wsUrl = `${getWsBaseUrl()}/ws/admin/live-rooms?access_token=${encodeURIComponent(token)}`

  try {
    const socket = new WebSocket(wsUrl)
    ws = socket

    socket.onopen = () => {
      if (isComponentUnmounted || ws !== socket) return
      wsState.value = 'connected'
      reconnectAttempt.value = 0

      // Keepalive ping mỗi 25s để giữ kết nối ổn định qua reverse proxy Render
      pingTimer = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ type: 'PING' }))
          } catch {
            // ignore
          }
        }
      }, 25000)
    }

    socket.onmessage = (event: MessageEvent) => {
      if (isComponentUnmounted || ws !== socket) return
      try {
        const msg = JSON.parse(String(event.data || '{}')) as LiveRoomWsMessage
        if (!msg || typeof msg !== 'object') return

        if (msg.type === 'SNAPSHOT') {
          applySnapshot(msg.rooms || [], msg.kpis, msg.serverTimeUtc)
        } else if (msg.type === 'ROOM_UPSERTED' && msg.room) {
          upsertRoom(msg.room, msg.kpis, msg.serverTimeUtc)
        } else if (msg.type === 'ROOM_REMOVED' && msg.roomId) {
          removeRoom(msg.roomId, msg.kpis, msg.serverTimeUtc)
        } else if (msg.type === 'PONG' && msg.serverTimeUtc) {
          syncServerClock(msg.serverTimeUtc)
        }
      } catch {
        // Ignore malformed non-JSON frames
      }
    }

    socket.onerror = () => {
      // onclose will handle fallback + backoff cleanly
    }

    socket.onclose = (ev: CloseEvent) => {
      if (isComponentUnmounted || ws !== socket) return
      clearWsTimers()
      ws = null

      // Không loop reconnect nếu server từ chối vì lỗi xác thực/quyền (4001/4003/1008)
      if (ev.code === 4001 || ev.code === 4003 || ev.code === 1008) {
        wsState.value = 'fallback'
        return
      }

      // Fallback tải snapshot REST ngay lập tức và lên lịch reconnect
      void loadLiveRoomsRest(true)
      scheduleReconnect()
    }
  } catch {
    void loadLiveRoomsRest(true)
    scheduleReconnect()
  }
}

// =========================================================================
// TAB 2 — RECENT ROOM HISTORY
// =========================================================================
const historyItems = ref<RoomSessionHistoryItem[]>([])
const historyPage = ref<number>(1)
const historyPageSize = 20
const historyTotalItems = ref<number>(0)
const historyTotalPages = ref<number>(1)
const isLoadingHistory = ref<boolean>(false)
const hasLoadedHistoryOnce = ref<boolean>(false)

const loadHistory = async (page: number = 1, silent: boolean = false) => {
  if (!silent) isLoadingHistory.value = true
  try {
    const res = await adminService.getLiveRoomHistory({ page, pageSize: historyPageSize })
    const payload = res?.data
    if (payload && Array.isArray(payload.items)) {
      historyItems.value = payload.items
      historyPage.value = Math.max(1, Number(payload.page) || page)
      historyTotalItems.value = Number(payload.totalItems) || payload.items.length
      historyTotalPages.value = Math.max(1, Number(payload.totalPages) || 1)
    } else if (Array.isArray(payload)) {
      historyItems.value = payload as unknown as RoomSessionHistoryItem[]
      historyPage.value = 1
      historyTotalItems.value = historyItems.value.length
      historyTotalPages.value = 1
    } else {
      historyItems.value = []
    }
    hasLoadedHistoryOnce.value = true
  } catch (err) {
    if (!silent) {
      showToast(
        getApiErrorMessage(
          err,
          localeStore.locale,
          'Không thể tải lịch sử phòng chơi gần đây.',
          'Failed to load recent room history.'
        ),
        'error'
      )
    }
  } finally {
    isLoadingHistory.value = false
  }
}

const goToHistoryPage = (nextPage: number) => {
  if (nextPage < 1 || nextPage > historyTotalPages.value || isLoadingHistory.value) return
  void loadHistory(nextPage)
}

watch(activeTab, (tab) => {
  if (tab === 'history' && !hasLoadedHistoryOnce.value) {
    void loadHistory(1)
  }
})

// Manual Refresh Button
const handleRefresh = async () => {
  if (isRefreshing.value) return
  isRefreshing.value = true
  try {
    await loadLiveRoomsRest(false)
    if (activeTab.value === 'history' || hasLoadedHistoryOnce.value) {
      await loadHistory(historyPage.value, true)
    }
    if (wsState.value !== 'connected') {
      reconnectAttempt.value = 0
      connectWebSocket()
    }
  } finally {
    isRefreshing.value = false
  }
}

const getEndReasonMeta = (reason?: string) => {
  if (reason === 'TIMED_OUT') {
    return {
      label: localeStore.t('Mất kết nối', 'Timed Out'),
      cls: 'bg-red-950/60 text-red-300 border-red-800/60'
    }
  }
  return {
    label: localeStore.t('Host đóng phòng', 'Closed by Host'),
    cls: 'bg-slate-800/80 text-slate-300 border-slate-700'
  }
}

// Keyboard Escape handler for Room Detail Modal
const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && selectedRoomId.value) {
    closeRoomDetail()
  }
}

// =========================================================================
// LIFECYCLE
// =========================================================================
onMounted(() => {
  isComponentUnmounted = false
  window.addEventListener('keydown', handleKeyDown)
  clockTimer = setInterval(() => {
    nowMs.value = Date.now()
  }, 1000)

  // Tải snapshot REST ngay để hiển thị nhanh và mở song song kết nối WebSocket real-time
  void loadLiveRoomsRest(true)
  connectWebSocket()
})

onUnmounted(() => {
  isComponentUnmounted = true
  window.removeEventListener('keydown', handleKeyDown)
  closeWebSocket()
  if (clockTimer) {
    clearInterval(clockTimer)
    clockTimer = null
  }
  if (toastTimer) {
    clearTimeout(toastTimer)
    toastTimer = null
  }
  if (copiedTimer) {
    clearTimeout(copiedTimer)
    copiedTimer = null
  }
})
</script>

<template>
  <div class="space-y-6 pb-8">
    <!-- Toast Notification -->
    <Transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0 translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition ease-in duration-150"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-2"
    >
      <div
        v-if="toastMessage"
        class="fixed bottom-5 right-5 z-[80] max-w-md px-4 py-3 rounded-lg border shadow-2xl flex items-start gap-2.5 text-xs font-mono"
        :class="
          toastMessage.type === 'error'
            ? 'bg-[#1f1215] border-red-700/70 text-red-200'
            : toastMessage.type === 'success'
              ? 'bg-[#101f17] border-emerald-700/70 text-emerald-200'
              : 'bg-[#151922] border-amber-500/60 text-amber-200'
        "
      >
        <AlertCircle v-if="toastMessage.type === 'error'" class="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
        <CheckCircle v-else-if="toastMessage.type === 'success'" class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <Radio v-else class="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span class="leading-relaxed">{{ toastMessage.text }}</span>
        <button
          type="button"
          @click="toastMessage = null"
          class="text-slate-400 hover:text-white ml-1 cursor-pointer"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </Transition>

    <!-- HEADER + CONNECTION STATUS BAR -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2.5">
          <Radio class="w-6 h-6 text-amber-400 shrink-0" />
          <h1 class="text-xl sm:text-2xl font-bold tracking-wide text-white uppercase">
            {{ localeStore.t('GIÁM SÁT PHÒNG LIVE', 'LIVE ROOM MONITOR') }}
          </h1>
        </div>
        <p class="text-xs sm:text-sm text-slate-400 mt-1">
          {{ localeStore.t(
            'Theo dõi thời gian thực các phòng Multiplayer đang mở, sĩ số người chơi và lịch sử phòng vừa kết thúc.',
            'Real-time monitoring of active multiplayer rooms, live player rosters, and recently ended room sessions.'
          ) }}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <!-- Real-time Connection Status Badge -->
        <div
          class="inline-flex items-center gap-2 px-3 py-2 rounded-md border text-xs font-mono font-semibold"
          :class="
            wsState === 'connected'
              ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
              : wsState === 'reconnecting' || wsState === 'connecting'
                ? 'bg-amber-950/40 border-amber-700/50 text-amber-300'
                : 'bg-[#141822] border-[#262c3b] text-slate-300'
          "
        >
          <span
            v-if="wsState === 'connected'"
            class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"
          ></span>
          <span
            v-else-if="wsState === 'reconnecting' || wsState === 'connecting'"
            class="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0"
          ></span>
          <WifiOff v-else class="w-3.5 h-3.5 text-slate-400 shrink-0" />

          <span v-if="wsState === 'connected'">
            {{ localeStore.t('Đang kết nối Real-time', 'Live Connected') }}
          </span>
          <span v-else-if="wsState === 'connecting'">
            {{ localeStore.t('Đang thiết lập Real-time...', 'Connecting...') }}
          </span>
          <span v-else-if="wsState === 'reconnecting'">
            {{ localeStore.t('Đang kết nối lại...', 'Reconnecting...') }}
          </span>
          <span v-else>
            {{ localeStore.t('Chế độ dự phòng (REST)', 'REST Fallback') }}
          </span>
        </div>

        <!-- Manual Refresh Button -->
        <button
          type="button"
          @click="handleRefresh"
          :disabled="isRefreshing"
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#262c3b] bg-[#141822] hover:bg-[#1a2030] text-slate-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="isRefreshing ? 'animate-spin text-amber-400' : ''" />
          <span>{{ localeStore.t('Làm mới', 'Refresh') }}</span>
        </button>
      </div>
    </div>

    <!-- 4 KPI CARDS (LIVE) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <!-- KPI 1: Total Active Rooms -->
      <div class="bg-[#11141c] border border-[#222732] rounded-lg p-4 flex items-center justify-between">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {{ localeStore.t('PHÒNG ĐANG HOẠT ĐỘNG', 'ACTIVE ROOMS') }}
          </div>
          <div class="text-2xl font-bold font-mono text-white mt-1.5">
            {{ kpis.totalRooms }}
          </div>
          <div class="text-[11px] text-slate-400 mt-1">
            {{ localeStore.t('Tổng phòng đang mở trong RAM', 'Total live rooms in registry') }}
          </div>
        </div>
        <div class="w-10 h-10 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0">
          <Layers class="w-5 h-5" />
        </div>
      </div>

      <!-- KPI 2: Waiting Lobby Rooms -->
      <div class="bg-[#11141c] border border-[#222732] rounded-lg p-4 flex items-center justify-between">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {{ localeStore.t('ĐANG Ở SẢNH CHỜ', 'WAITING LOBBY') }}
          </div>
          <div class="text-2xl font-bold font-mono text-sky-400 mt-1.5">
            {{ kpis.waitingRooms }}
          </div>
          <div class="text-[11px] text-slate-400 mt-1">
            {{ localeStore.t('Đang ghép đội tại Multiplayer 1', 'Forming squads in lobby') }}
          </div>
        </div>
        <div class="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0">
          <Hourglass class="w-5 h-5" />
        </div>
      </div>

      <!-- KPI 3: In-Game Rooms -->
      <div class="bg-[#11141c] border border-[#222732] rounded-lg p-4 flex items-center justify-between">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {{ localeStore.t('ĐANG TRONG TRẬN', 'IN GAME') }}
          </div>
          <div class="text-2xl font-bold font-mono text-emerald-400 mt-1.5">
            {{ kpis.inGameRooms }}
          </div>
          <div class="text-[11px] text-slate-400 mt-1">
            {{ localeStore.t('Đang chơi trong màn gameplay', 'Actively playing in level scenes') }}
          </div>
        </div>
        <div class="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
          <Gamepad2 class="w-5 h-5" />
        </div>
      </div>

      <!-- KPI 4: Multiplayer Online Players -->
      <div class="bg-[#11141c] border border-[#222732] rounded-lg p-4 flex items-center justify-between">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {{ localeStore.t('NGƯỜI CHƠI MULTIPLAYER', 'MULTIPLAYER PLAYERS') }}
          </div>
          <div class="text-2xl font-bold font-mono text-amber-400 mt-1.5">
            {{ kpis.totalPlayers }}
          </div>
          <div class="text-[11px] text-slate-400 mt-1">
            {{ localeStore.t('Tổng người chơi đang trong phòng', 'Players currently inside rooms') }}
          </div>
        </div>
        <div class="w-10 h-10 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0">
          <Users class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- MAIN CONTENT CARD WITH 2 TABS -->
    <div class="bg-[#11141c] border border-[#222732] rounded-lg overflow-hidden">
      <!-- Tab Header -->
      <div class="px-4 sm:px-5 pt-4 border-b border-[#222732] bg-[#141822] flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="activeTab = 'active'"
            class="px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer flex items-center gap-2 -mb-px"
            :class="
              activeTab === 'active'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            "
          >
            <Radio class="w-4 h-4" />
            <span>{{ localeStore.t('Phòng Đang Hoạt Động', 'Active Rooms') }}</span>
            <span
              class="px-1.5 py-0.5 rounded text-[10px] font-mono"
              :class="activeTab === 'active' ? 'bg-amber-400/20 text-amber-300' : 'bg-[#1c2230] text-slate-400'"
            >
              {{ kpis.totalRooms }}
            </span>
          </button>

          <button
            type="button"
            @click="activeTab = 'history'"
            class="px-4 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer flex items-center gap-2 -mb-px"
            :class="
              activeTab === 'history'
                ? 'border-amber-400 text-amber-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            "
          >
            <History class="w-4 h-4" />
            <span>{{ localeStore.t('Lịch Sử Phòng Gần Đây', 'Recent History') }}</span>
            <span
              v-if="hasLoadedHistoryOnce"
              class="px-1.5 py-0.5 rounded text-[10px] font-mono"
              :class="activeTab === 'history' ? 'bg-amber-400/20 text-amber-300' : 'bg-[#1c2230] text-slate-400'"
            >
              {{ historyTotalItems }}
            </span>
          </button>
        </div>
      </div>

      <!-- ================================================================= -->
      <!-- TAB 1: ACTIVE LIVE ROOMS                                          -->
      <!-- ================================================================= -->
      <div v-if="activeTab === 'active'" class="p-4 sm:p-5 space-y-4">
        <!-- Filters & Instant Search -->
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              @click="statusFilter = 'ALL'"
              class="px-3 py-1.5 rounded text-xs font-bold transition cursor-pointer border"
              :class="
                statusFilter === 'ALL'
                  ? 'bg-amber-400 text-black border-amber-400'
                  : 'bg-[#181d28] text-slate-300 border-[#262c3b] hover:text-white'
              "
            >
              {{ localeStore.t('Tất cả', 'All') }} ({{ rooms.length }})
            </button>
            <button
              type="button"
              @click="statusFilter = 'WAITING'"
              class="px-3 py-1.5 rounded text-xs font-bold transition cursor-pointer border"
              :class="
                statusFilter === 'WAITING'
                  ? 'bg-sky-500 text-black border-sky-400'
                  : 'bg-[#181d28] text-slate-300 border-[#262c3b] hover:text-white'
              "
            >
              {{ localeStore.t('Sảnh chờ (WAITING)', 'Waiting Lobby') }} ({{ kpis.waitingRooms }})
            </button>
            <button
              type="button"
              @click="statusFilter = 'IN_GAME'"
              class="px-3 py-1.5 rounded text-xs font-bold transition cursor-pointer border"
              :class="
                statusFilter === 'IN_GAME'
                  ? 'bg-emerald-500 text-black border-emerald-400'
                  : 'bg-[#181d28] text-slate-300 border-[#262c3b] hover:text-white'
              "
            >
              {{ localeStore.t('Đang chơi (IN_GAME)', 'In Game') }} ({{ kpis.inGameRooms }})
            </button>
          </div>

          <div class="relative w-full md:w-80">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="searchKeyword"
              type="text"
              :placeholder="localeStore.t('Tìm tên phòng, mã LobbyCode, Host, người chơi...', 'Search room, LobbyCode, host, player...')"
              class="w-full pl-9 pr-8 py-2 rounded-md bg-[#0a0c0f] border border-[#262c3b] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400 transition"
            />
            <button
              v-if="searchKeyword"
              type="button"
              @click="searchKeyword = ''"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <!-- Initial Loading -->
        <DataLoading v-if="isLoadingInitial" mode="admin" />

        <!-- Empty State -->
        <div
          v-else-if="filteredRooms.length === 0"
          class="py-14 px-4 text-center border border-dashed border-[#262c3b] rounded-lg bg-[#0d1017]"
        >
          <Radio class="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p class="text-sm font-semibold text-slate-300">
            {{
              rooms.length === 0
                ? localeStore.t('Hiện chưa có phòng chơi nào đang hoạt động', 'No live rooms are currently active')
                : localeStore.t('Không tìm thấy phòng phù hợp với bộ lọc hiện tại', 'No rooms match the current filter')
            }}
          </p>
          <p class="text-xs text-slate-500 mt-1">
            {{
              rooms.length === 0
                ? localeStore.t(
                  'Ngay khi có Host tạo phòng Multiplayer trong game, phòng sẽ tự động hiển thị tại đây.',
                  'As soon as a Host creates a multiplayer room in-game, it will appear here in real time.'
                )
                : localeStore.t('Hãy thử xóa từ khóa tìm kiếm hoặc chọn lại trạng thái Tất cả.', 'Try clearing your search keyword or switching back to All.')
            }}
          </p>
        </div>

        <!-- Active Rooms Table -->
        <div v-else class="overflow-x-auto border border-[#222732] rounded-lg">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-[#151922] border-b border-[#222732] text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                <th class="py-3 px-4">{{ localeStore.t('Tên Phòng & Mã Phòng', 'Room & Lobby Code') }}</th>
                <th class="py-3 px-4">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
                <th class="py-3 px-4">{{ localeStore.t('Màn Chơi', 'Current Scene') }}</th>
                <th class="py-3 px-4">{{ localeStore.t('Chủ Phòng (Host)', 'Host') }}</th>
                <th class="py-3 px-4">{{ localeStore.t('Sĩ Số', 'Players') }}</th>
                <th class="py-3 px-4">{{ localeStore.t('Hoạt Động', 'Uptime') }}</th>
                <th class="py-3 px-4 text-right">{{ localeStore.t('Thao Tác', 'Actions') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#1e2330]">
              <tr
                v-for="room in filteredRooms"
                :key="room.roomId"
                class="hover:bg-[#161b26] transition"
              >
                <!-- Room Name + Lobby Code + Lock + Load Save -->
                <td class="py-3.5 px-4 align-middle">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-bold text-slate-100 text-sm">{{ room.roomName || '--' }}</span>
                    <span
                      v-if="room.hasPassword"
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-950/50 border border-amber-700/50 text-amber-300 text-[10px] font-mono"
                      :title="localeStore.t('Phòng có mật khẩu bảo vệ', 'Password-protected room')"
                    >
                      <Lock class="w-3 h-3" />
                    </span>
                    <span
                      v-if="room.isLoadedFromSave"
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-950/50 border border-purple-700/50 text-purple-300 text-[10px] font-mono font-semibold"
                    >
                      <Save class="w-3 h-3" />
                      <span>Load Save</span>
                    </span>
                  </div>
                  <div class="flex items-center gap-1.5 mt-1">
                    <span class="text-[11px] font-mono text-amber-400 bg-[#0a0c0f] border border-[#262c3b] px-1.5 py-0.5 rounded tracking-wider">
                      {{ room.lobbyCode || '--' }}
                    </span>
                    <button
                      v-if="room.lobbyCode"
                      type="button"
                      @click="copyLobbyCode(room.lobbyCode)"
                      class="p-1 rounded text-slate-400 hover:text-amber-400 hover:bg-[#202636] transition cursor-pointer"
                      :title="localeStore.t('Sao chép mã phòng', 'Copy lobby code')"
                    >
                      <Check v-if="copiedCode === room.lobbyCode" class="w-3 h-3 text-emerald-400" />
                      <Copy v-else class="w-3 h-3" />
                    </button>
                  </div>
                </td>

                <!-- Status -->
                <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                  <span
                    v-if="room.status === 'IN_GAME'"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-700/60"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    {{ localeStore.t('Đang chơi', 'In Game') }}
                  </span>
                  <span
                    v-else
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-950/60 text-sky-300 border border-sky-700/60"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-sky-400"></span>
                    {{ localeStore.t('Sảnh chờ', 'Waiting') }}
                  </span>
                </td>

                <!-- Current Scene -->
                <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                  <span class="px-2 py-1 rounded bg-[#0a0c0f] border border-[#262c3b] font-mono text-[11px] text-slate-200">
                    {{ room.currentScene || '--' }}
                  </span>
                </td>

                <!-- Host -->
                <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                  <div class="flex items-center gap-1.5 text-slate-200 font-semibold">
                    <Crown class="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{{ room.hostUsername || '--' }}</span>
                  </div>
                </td>

                <!-- Player Count -->
                <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                  <div class="flex items-center gap-2">
                    <span
                      class="font-mono font-bold text-xs"
                      :class="room.players.length >= room.maxPlayers ? 'text-amber-400' : 'text-slate-100'"
                    >
                      {{ room.players.length }} / {{ room.maxPlayers }}
                    </span>
                    <span
                      v-if="room.players.length >= room.maxPlayers"
                      class="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-950/60 border border-amber-700/50 text-amber-300"
                    >
                      {{ localeStore.t('Đầy', 'Full') }}
                    </span>
                  </div>
                  <div class="w-20 h-1.5 bg-[#0a0c0f] rounded-full overflow-hidden mt-1 border border-[#222732]">
                    <div
                      class="h-full transition-all duration-300"
                      :class="room.players.length >= room.maxPlayers ? 'bg-amber-400' : 'bg-emerald-400'"
                      :style="{ width: `${Math.min(100, Math.round((room.players.length / Math.max(1, room.maxPlayers)) * 100))}%` }"
                    ></div>
                  </div>
                </td>

                <!-- Uptime -->
                <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                  <div class="flex items-center gap-1.5 font-mono text-slate-200 font-semibold">
                    <Clock class="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{{ getElapsedDisplay(room.createdAtUtc) }}</span>
                  </div>
                  <div
                    v-if="room.status === 'IN_GAME' && room.matchStartedAtUtc"
                    class="text-[10px] font-mono text-emerald-400/90 mt-0.5"
                  >
                    {{ localeStore.t('Trong trận:', 'In match:') }} {{ getElapsedDisplay(room.matchStartedAtUtc) }}
                  </div>
                </td>

                <!-- Actions -->
                <td class="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                  <button
                    type="button"
                    @click="openRoomDetail(room.roomId)"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#181d28] hover:bg-amber-400 hover:text-black border border-[#2a3142] hover:border-amber-400 text-slate-200 font-semibold transition cursor-pointer"
                  >
                    <Eye class="w-3.5 h-3.5" />
                    <span>{{ localeStore.t('Chi tiết', 'Details') }}</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ================================================================= -->
      <!-- TAB 2: RECENT ROOM HISTORY                                        -->
      <!-- ================================================================= -->
      <div v-else class="p-4 sm:p-5 space-y-4">
        <DataLoading v-if="isLoadingHistory" mode="admin" />

        <div
          v-else-if="historyItems.length === 0"
          class="py-14 px-4 text-center border border-dashed border-[#262c3b] rounded-lg bg-[#0d1017]"
        >
          <History class="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p class="text-sm font-semibold text-slate-300">
            {{ localeStore.t('Chưa có lịch sử phòng chơi nào được ghi nhận.', 'No closed room history recorded yet.') }}
          </p>
        </div>

        <template v-else>
          <div class="overflow-x-auto border border-[#222732] rounded-lg">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="bg-[#151922] border-b border-[#222732] text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                  <th class="py-3 px-4">{{ localeStore.t('Tên Phòng & Mã', 'Room & Code') }}</th>
                  <th class="py-3 px-4">{{ localeStore.t('Chủ Phòng', 'Host') }}</th>
                  <th class="py-3 px-4">{{ localeStore.t('Người Tham Gia (Tối Đa)', 'Participants (Peak)') }}</th>
                  <th class="py-3 px-4">{{ localeStore.t('Màn Chơi Cuối', 'Final Scene') }}</th>
                  <th class="py-3 px-4">{{ localeStore.t('Thời Lượng', 'Duration') }}</th>
                  <th class="py-3 px-4">{{ localeStore.t('Kết Thúc (UTC+7)', 'Ended At (UTC+7)') }}</th>
                  <th class="py-3 px-4 text-right">{{ localeStore.t('Lý Do Kết Thúc', 'End Reason') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#1e2330]">
                <tr
                  v-for="item in historyItems"
                  :key="item.id || `${item.roomId}-${item.endedAtUtc}`"
                  class="hover:bg-[#161b26] transition"
                >
                  <!-- Room & Code -->
                  <td class="py-3.5 px-4 align-middle">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="font-bold text-slate-100">{{ item.roomName || '--' }}</span>
                      <span
                        v-if="item.isLoadedFromSave"
                        class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-950/50 border border-purple-700/50 text-purple-300 text-[10px] font-mono"
                      >
                        <Save class="w-3 h-3" />
                        <span>Load Save</span>
                      </span>
                    </div>
                    <div class="text-[11px] font-mono text-slate-400 mt-0.5">
                      {{ item.lobbyCode || '--' }}
                    </div>
                  </td>

                  <!-- Host -->
                  <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                    <div class="flex items-center gap-1.5 text-slate-200 font-semibold">
                      <Crown class="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{{ item.hostUsername || '--' }}</span>
                    </div>
                  </td>

                  <!-- Peak & Participants -->
                  <td class="py-3.5 px-4 align-middle">
                    <div class="font-mono font-bold text-amber-400">
                      {{ item.peakPlayerCount }} {{ localeStore.t('người', 'players') }}
                    </div>
                    <div v-if="item.participantUsernames?.length" class="flex flex-wrap gap-1 mt-1">
                      <span
                        v-for="name in item.participantUsernames.slice(0, 6)"
                        :key="name"
                        class="px-1.5 py-0.5 rounded bg-[#181d28] border border-[#262c3b] text-[10px] text-slate-300"
                      >
                        {{ name }}
                      </span>
                      <span
                        v-if="item.participantUsernames.length > 6"
                        class="px-1.5 py-0.5 rounded bg-[#181d28] text-[10px] text-slate-400 font-mono"
                      >
                        +{{ item.participantUsernames.length - 6 }}
                      </span>
                    </div>
                  </td>

                  <!-- Final Scene -->
                  <td class="py-3.5 px-4 align-middle whitespace-nowrap">
                    <span class="px-2 py-1 rounded bg-[#0a0c0f] border border-[#262c3b] font-mono text-[11px] text-slate-200">
                      {{ item.finalScene || '--' }}
                    </span>
                  </td>

                  <!-- Duration -->
                  <td class="py-3.5 px-4 align-middle whitespace-nowrap font-mono text-slate-200 font-semibold">
                    {{ formatDurationSec(item.durationSeconds) }}
                  </td>

                  <!-- Ended At UTC+7 -->
                  <td class="py-3.5 px-4 align-middle whitespace-nowrap font-mono text-slate-300">
                    {{ formatDateTimeSeconds(item.endedAtUtc) }}
                  </td>

                  <!-- End Reason -->
                  <td class="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                    <span
                      class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                      :class="getEndReasonMeta(item.endReason).cls"
                    >
                      {{ getEndReasonMeta(item.endReason).label }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-400">
            <div class="font-mono">
              {{ localeStore.t('Tổng cộng:', 'Total:') }}
              <span class="text-slate-200 font-bold">{{ historyTotalItems }}</span>
              {{ localeStore.t('phiên phòng', 'sessions') }}
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="goToHistoryPage(historyPage - 1)"
                :disabled="historyPage <= 1 || isLoadingHistory"
                class="p-1.5 rounded border border-[#262c3b] bg-[#141822] hover:bg-[#1c2230] text-slate-300 disabled:opacity-40 cursor-pointer transition"
              >
                <ChevronLeft class="w-4 h-4" />
              </button>
              <span class="font-mono text-slate-200 px-2">
                {{ localeStore.t('Trang', 'Page') }} {{ historyPage }} / {{ historyTotalPages }}
              </span>
              <button
                type="button"
                @click="goToHistoryPage(historyPage + 1)"
                :disabled="historyPage >= historyTotalPages || isLoadingHistory"
                class="p-1.5 rounded border border-[#262c3b] bg-[#141822] hover:bg-[#1c2230] text-slate-300 disabled:opacity-40 cursor-pointer transition"
              >
                <ChevronRight class="w-4 h-4" />
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- ================================================================= -->
    <!-- ROOM DETAIL MODAL (LIVE-SYNCED)                                   -->
    <!-- ================================================================= -->
    <div
      v-if="selectedRoom"
      @click.self="closeRoomDetail"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <div class="bg-[#11141c] border border-[#262c3b] rounded-lg max-w-2xl w-full shadow-2xl shadow-black overflow-hidden flex flex-col max-h-[88vh]">
        <!-- Modal Header -->
        <div class="p-5 border-b border-[#222732] bg-[#151922] flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <Radio class="w-4 h-4 text-amber-400 shrink-0" />
              <h2 class="text-base font-bold text-white truncate">{{ selectedRoom.roomName }}</h2>
              <span
                v-if="selectedRoom.status === 'IN_GAME'"
                class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-700/60"
              >
                {{ localeStore.t('Đang chơi', 'In Game') }}
              </span>
              <span
                v-else
                class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-950/60 text-sky-300 border border-sky-700/60"
              >
                {{ localeStore.t('Sảnh chờ', 'Waiting') }}
              </span>
            </div>
            <div class="flex items-center gap-2 mt-1 text-xs font-mono text-slate-400 flex-wrap">
              <span>LobbyCode: <strong class="text-amber-400">{{ selectedRoom.lobbyCode || '--' }}</strong></span>
              <span>•</span>
              <span class="truncate max-w-[260px]">ID: {{ selectedRoom.roomId }}</span>
            </div>
          </div>

          <button
            type="button"
            @click="closeRoomDetail"
            class="p-1.5 text-slate-400 hover:text-white hover:bg-[#202736] rounded transition cursor-pointer shrink-0"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Modal Body -->
        <div class="p-5 overflow-y-auto space-y-5 text-xs">
          <!-- Room Metadata Grid -->
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div class="p-3 rounded-md bg-[#0a0c0f] border border-[#222732]">
              <div class="text-[10px] uppercase text-slate-500 font-bold">{{ localeStore.t('Màn chơi hiện tại', 'Current Scene') }}</div>
              <div class="font-mono text-slate-100 font-bold mt-1">{{ selectedRoom.currentScene || '--' }}</div>
            </div>
            <div class="p-3 rounded-md bg-[#0a0c0f] border border-[#222732]">
              <div class="text-[10px] uppercase text-slate-500 font-bold">{{ localeStore.t('Sĩ số', 'Capacity') }}</div>
              <div class="font-mono text-amber-400 font-bold mt-1">
                {{ selectedRoom.players.length }} / {{ selectedRoom.maxPlayers }}
              </div>
            </div>
            <div class="p-3 rounded-md bg-[#0a0c0f] border border-[#222732]">
              <div class="text-[10px] uppercase text-slate-500 font-bold">{{ localeStore.t('Thời gian mở', 'Uptime') }}</div>
              <div class="font-mono text-slate-100 font-bold mt-1">{{ getElapsedDisplay(selectedRoom.createdAtUtc) }}</div>
            </div>
            <div class="p-3 rounded-md bg-[#0a0c0f] border border-[#222732]">
              <div class="text-[10px] uppercase text-slate-500 font-bold">{{ localeStore.t('Bảo mật phòng', 'Access') }}</div>
              <div class="mt-1 font-semibold" :class="selectedRoom.hasPassword ? 'text-amber-300' : 'text-emerald-300'">
                {{ selectedRoom.hasPassword ? localeStore.t('Có mật khẩu', 'Password Protected') : localeStore.t('Công khai', 'Public') }}
              </div>
            </div>
            <div class="p-3 rounded-md bg-[#0a0c0f] border border-[#222732]">
              <div class="text-[10px] uppercase text-slate-500 font-bold">{{ localeStore.t('Tạo lúc (UTC+7)', 'Created (UTC+7)') }}</div>
              <div class="font-mono text-slate-200 mt-1">{{ formatDateTimeSeconds(selectedRoom.createdAtUtc) }}</div>
            </div>
            <div class="p-3 rounded-md bg-[#0a0c0f] border border-[#222732]">
              <div class="text-[10px] uppercase text-slate-500 font-bold">{{ localeStore.t('Heartbeat cuối', 'Last Heartbeat') }}</div>
              <div class="font-mono text-slate-200 mt-1">{{ formatDateTimeSeconds(selectedRoom.lastHeartbeatAtUtc) }}</div>
            </div>
          </div>

          <!-- Players Roster -->
          <div>
            <div class="flex items-center justify-between mb-2.5">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Users class="w-4 h-4 text-amber-400" />
                <span>{{ localeStore.t('Danh Sách Người Chơi Trong Phòng', 'Players In Room') }} ({{ selectedRoom.players.length }})</span>
              </h3>
              <span v-if="selectedRoom.isLoadedFromSave" class="text-[11px] font-mono text-purple-300 flex items-center gap-1">
                <Save class="w-3.5 h-3.5" />
                {{ localeStore.t('Đang tải từ Save', 'Loaded from Save') }}
              </span>
            </div>

            <div class="border border-[#222732] rounded-lg overflow-hidden">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-[#151922] border-b border-[#222732] text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                    <th class="py-2.5 px-3.5">{{ localeStore.t('Người Chơi', 'Player') }}</th>
                    <th class="py-2.5 px-3.5">{{ localeStore.t('Vai Trò', 'Role') }}</th>
                    <th class="py-2.5 px-3.5">{{ localeStore.t('Nhân Vật (CharacterKey)', 'CharacterKey') }}</th>
                    <th class="py-2.5 px-3.5 text-right">{{ localeStore.t('Thời Điểm Vào (UTC+7)', 'Joined At (UTC+7)') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#1e2330]">
                  <tr v-for="(player, idx) in selectedRoom.players" :key="player.userId || `${player.username}-${idx}`" class="bg-[#0d1017]">
                    <td class="py-2.5 px-3.5 font-semibold text-slate-100">
                      <div class="flex items-center gap-2">
                        <Crown v-if="player.isHost" class="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <User v-else class="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{{ player.username || '--' }}</span>
                      </div>
                    </td>
                    <td class="py-2.5 px-3.5">
                      <span
                        v-if="player.isHost"
                        class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-400/15 text-amber-300 border border-amber-400/40"
                      >
                        Host
                      </span>
                      <span
                        v-else
                        class="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#181d28] text-slate-300 border border-[#262c3b]"
                      >
                        {{ localeStore.t('Người chơi', 'Player') }}
                      </span>
                    </td>
                    <td class="py-2.5 px-3.5 font-mono text-slate-300">
                      <span class="px-2 py-0.5 rounded bg-[#141822] border border-[#222732]">
                        {{ player.characterKey || 'kane' }}
                      </span>
                    </td>
                    <td class="py-2.5 px-3.5 text-right font-mono text-slate-400">
                      {{ formatDateTimeSeconds(player.joinedAtUtc) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="p-4 border-t border-[#222732] bg-[#141822] flex items-center justify-end">
          <button
            type="button"
            @click="closeRoomDetail"
            class="px-4 py-2 rounded text-xs font-mono font-bold bg-[#1d2331] hover:bg-[#272f42] text-slate-200 transition cursor-pointer"
          >
            {{ localeStore.t('Đóng', 'Close') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

