<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  Users,
  UserPlus,
  Search,
  Gift,
  UserMinus,
  Check,
  X,
  Clock,
  History,
  Send,
  Inbox,
  RefreshCw,
  Ticket,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2
} from 'lucide-vue-next'
import DataLoading from '../components/common/DataLoading.vue'
import RetroModal from '../components/common/RetroModal.vue'
import SendTicketToFriendModal from '../components/friends/SendTicketToFriendModal.vue'
import { friendService } from '../services/friendService'
import { ticketService } from '../services/ticketService'
import { useAuthStore } from '../stores/auth'
import { useFriendsStore } from '../stores/friends'
import { useLocaleStore } from '../stores/locale'
import { formatDate, formatLastSeen } from '../utils/formatters'
import { getApiErrorMessage } from '../utils/apiErrors'
import type { FriendItem, FriendRequestItem, FriendSearchItem } from '../types/friend'
import type { SendTicketToFriendResponse, TicketTransferItem } from '../types/ticket'

const authStore = useAuthStore()
const friendsStore = useFriendsStore()
const localeStore = useLocaleStore()

type ActiveTab = 'friends' | 'requests' | 'find' | 'history'
const activeTab = ref<ActiveTab>('friends')

// Toast notification
const toast = ref<{ type: 'success' | 'info' | 'error'; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null
const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
  if (toastTimer) clearTimeout(toastTimer)
  toast.value = { type, text }
  toastTimer = setTimeout(() => {
    toast.value = null
  }, 4500)
}

// Per-item action busy lock (anti-double-submit)
const busyKeys = ref<Record<string, boolean>>({})
const setBusy = (key: string, busy: boolean) => {
  if (busy) {
    busyKeys.value = { ...busyKeys.value, [key]: true }
  } else {
    const next = { ...busyKeys.value }
    delete next[key]
    busyKeys.value = next
  }
}
const isBusy = (key: string) => Boolean(busyKeys.value[key])

// Tab 1: Friends List
const friendSearch = ref('')
const friendsPage = ref(1)
const friendsTotalItems = ref(0)
const friendsTotalPages = ref(1)
const friendsError = ref('')

const loadFriendsList = async (targetPage: number = friendsPage.value, options?: { silent?: boolean }) => {
  if (!options?.silent) {
    friendsError.value = ''
  }
  try {
    const paged = await friendsStore.fetchFriends({
      search: friendSearch.value.trim() || undefined,
      page: targetPage,
      limit: 18,
      silent: options?.silent
    })
    friendsPage.value = paged.page
    friendsTotalItems.value = paged.totalItems
    friendsTotalPages.value = paged.totalPages
    presenceNowMs.value = Date.now()
  } catch (err) {
    if (!options?.silent) {
      friendsError.value = getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể tải danh sách bạn bè từ máy chủ.',
        'Unable to load friends list from the server.'
      )
    }
  }
}

// Presence ticker + 30s auto-refresh khi đang xem tab Bạn bè và tab đang hiển thị
const PRESENCE_POLL_MS = 30_000
const PRESENCE_TICK_MS = 15_000
const presenceNowMs = ref(Date.now())
let presencePollTimer: ReturnType<typeof setInterval> | null = null
let presenceTickTimer: ReturnType<typeof setInterval> | null = null

const elapsedSinceFriendsFetchSec = computed(() => {
  const diff = Math.floor((presenceNowMs.value - friendsStore.friendsFetchedAtMs) / 1000)
  return Math.max(0, diff)
})

const getFriendPresenceLabel = (friend: FriendItem) =>
  formatLastSeen(friend, localeStore.locale, elapsedSinceFriendsFetchSec.value)

const handleVisibilityChange = () => {
  if (typeof document === 'undefined') return
  if (document.visibilityState === 'visible') {
    presenceNowMs.value = Date.now()
    if (activeTab.value === 'friends') {
      void loadFriendsList(friendsPage.value, { silent: true })
    }
  }
}

const stopPresencePolling = () => {
  if (presencePollTimer !== null) {
    clearInterval(presencePollTimer)
    presencePollTimer = null
  }
  if (presenceTickTimer !== null) {
    clearInterval(presenceTickTimer)
    presenceTickTimer = null
  }
}

const startPresencePolling = () => {
  stopPresencePolling()
  if (typeof window === 'undefined') return
  presenceTickTimer = setInterval(() => {
    presenceNowMs.value = Date.now()
  }, PRESENCE_TICK_MS)

  presencePollTimer = setInterval(() => {
    if (activeTab.value !== 'friends') return
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    void loadFriendsList(friendsPage.value, { silent: true })
  }, PRESENCE_POLL_MS)
}

let friendSearchTimer: ReturnType<typeof setTimeout> | null = null
watch(friendSearch, () => {
  if (friendSearchTimer) clearTimeout(friendSearchTimer)
  friendSearchTimer = setTimeout(() => {
    friendsPage.value = 1
    void loadFriendsList(1)
  }, 350)
})

// Tab 2: Requests
const requestsError = ref('')
const loadRequests = async () => {
  requestsError.value = ''
  try {
    await friendsStore.fetchRequestsSummary()
  } catch (err) {
    requestsError.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể tải danh sách lời mời kết bạn.',
      'Unable to load friend requests.'
    )
  }
}

const handleAcceptRequest = async (req: FriendRequestItem | { friendshipId: string; username: string; userId: string }) => {
  const key = `accept-${req.friendshipId}`
  if (isBusy(key)) return
  setBusy(key, true)
  try {
    await friendService.acceptRequest(req.friendshipId)
    showToast(
      localeStore.t(
        `Đã chấp nhận lời mời kết bạn của ${req.username}!`,
        `Accepted friend request from ${req.username}!`
      ),
      'success'
    )
    // Cập nhật lại kết quả tìm kiếm nếu đang ở tab Tìm bạn
    searchResults.value = searchResults.value.map((u) =>
      u.userId === req.userId ? { ...u, relationStatus: 'FRIEND' } : u
    )
    await Promise.all([loadRequests(), loadFriendsList(1)])
  } catch (err) {
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể chấp nhận lời mời kết bạn.', 'Failed to accept friend request.'),
      'error'
    )
  } finally {
    setBusy(key, false)
  }
}

const handleRejectRequest = async (req: FriendRequestItem) => {
  const key = `reject-${req.friendshipId}`
  if (isBusy(key)) return
  setBusy(key, true)
  try {
    await friendService.rejectRequest(req.friendshipId)
    showToast(
      localeStore.t(
        `Đã từ chối lời mời kết bạn từ ${req.username}.`,
        `Declined friend request from ${req.username}.`
      ),
      'info'
    )
    await loadRequests()
  } catch (err) {
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể từ chối lời mời.', 'Failed to reject request.'),
      'error'
    )
  } finally {
    setBusy(key, false)
  }
}

const handleCancelOutgoing = async (req: FriendRequestItem) => {
  const key = `cancel-${req.friendshipId}`
  if (isBusy(key)) return
  setBusy(key, true)
  try {
    await friendService.cancelRequest(req.friendshipId)
    showToast(
      localeStore.t(
        `Đã hủy lời mời kết bạn gửi tới ${req.username}.`,
        `Cancelled friend request sent to ${req.username}.`
      ),
      'info'
    )
    searchResults.value = searchResults.value.map((u) =>
      u.userId === req.userId ? { ...u, relationStatus: 'NONE', friendshipId: null } : u
    )
    await loadRequests()
  } catch (err) {
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể hủy lời mời đã gửi.', 'Failed to cancel sent request.'),
      'error'
    )
  } finally {
    setBusy(key, false)
  }
}

// Tab 3: Find Friends (debounced search >= 2 chars)
const findQuery = ref('')
const searchResults = ref<FriendSearchItem[]>([])
const isSearchingUsers = ref(false)
const searchUsersError = ref('')
const hasSearchedOnce = ref(false)

const runUserSearch = async () => {
  const q = findQuery.value.trim()
  searchUsersError.value = ''
  if (q.length < 2) {
    searchResults.value = []
    hasSearchedOnce.value = false
    return
  }

  isSearchingUsers.value = true
  hasSearchedOnce.value = true
  try {
    const res = await friendService.searchUsers(q, 10)
    searchResults.value = res.data || []
  } catch (err) {
    searchResults.value = []
    searchUsersError.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể tìm kiếm người chơi lúc này.',
      'Unable to search players right now.'
    )
  } finally {
    isSearchingUsers.value = false
  }
}

let findSearchTimer: ReturnType<typeof setTimeout> | null = null
watch(findQuery, () => {
  if (findSearchTimer) clearTimeout(findSearchTimer)
  findSearchTimer = setTimeout(() => {
    void runUserSearch()
  }, 350)
})

const handleSendFriendRequest = async (target: FriendSearchItem) => {
  const key = `send-${target.userId}`
  if (isBusy(key)) return
  setBusy(key, true)
  try {
    const res = await friendService.sendRequest({ targetUserId: target.userId })
    const autoAccepted = Boolean(res.data?.autoAccepted || res.data?.status === 'ACCEPTED')
    if (autoAccepted) {
      searchResults.value = searchResults.value.map((u) =>
        u.userId === target.userId
          ? { ...u, relationStatus: 'FRIEND', friendshipId: res.data?.friendshipId || u.friendshipId }
          : u
      )
      showToast(
        localeStore.t(
          `${target.username} cũng đã gửi lời mời trước đó — hai bạn hiện đã trở thành bạn bè!`,
          `${target.username} had already sent you a request — you are now friends!`
        ),
        'success'
      )
      await Promise.all([loadFriendsList(1), loadRequests()])
    } else {
      searchResults.value = searchResults.value.map((u) =>
        u.userId === target.userId
          ? { ...u, relationStatus: 'PENDING_SENT', friendshipId: res.data?.friendshipId || null }
          : u
      )
      showToast(
        localeStore.t(
          `Đã gửi lời mời kết bạn tới ${target.username}.`,
          `Friend request sent to ${target.username}.`
        ),
        'success'
      )
      await loadRequests()
    }
  } catch (err) {
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể gửi lời mời kết bạn.', 'Failed to send friend request.'),
      'error'
    )
  } finally {
    setBusy(key, false)
  }
}

// Tab 4: Gift History
const transferType = ref<'all' | 'sent' | 'received'>('all')
const transfers = ref<TicketTransferItem[]>([])
const transfersPage = ref(1)
const transfersTotalItems = ref(0)
const transfersTotalPages = ref(1)
const isLoadingTransfers = ref(false)
const transfersError = ref('')

const loadTransfers = async (targetPage: number = transfersPage.value) => {
  isLoadingTransfers.value = true
  transfersError.value = ''
  try {
    const res = await ticketService.getTicketTransfers({
      type: transferType.value,
      page: targetPage,
      limit: 15
    })
    if (res.data) {
      transfers.value = res.data.items || []
      transfersPage.value = res.data.page || targetPage
      transfersTotalItems.value = res.data.totalItems ?? transfers.value.length
      transfersTotalPages.value = Math.max(1, res.data.totalPages || 1)
    } else {
      transfers.value = []
    }
  } catch (err) {
    transfers.value = []
    transfersError.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể tải lịch sử tặng Vé Đổi Nhân Vật.',
      'Unable to load Reward Ticket gift history.'
    )
  } finally {
    isLoadingTransfers.value = false
  }
}

watch(transferType, () => {
  transfersPage.value = 1
  void loadTransfers(1)
})

const isSentByMe = (t: TicketTransferItem): boolean => {
  if (t.direction === 'sent') return true
  if (t.direction === 'received') return false
  return Boolean(authStore.user?.id && t.fromUserId === authStore.user.id)
}

// Unfriend Modal
const friendPendingUnfriend = ref<FriendItem | null>(null)
const isUnfriending = ref(false)

const confirmUnfriend = async () => {
  const target = friendPendingUnfriend.value
  if (!target || isUnfriending.value) return
  isUnfriending.value = true
  try {
    await friendService.unfriend(target.userId)
    showToast(
      localeStore.t(
        `Đã hủy kết bạn với ${target.username}.`,
        `Removed ${target.username} from your friends list.`
      ),
      'info'
    )
    friendPendingUnfriend.value = null
    searchResults.value = searchResults.value.map((u) =>
      u.userId === target.userId ? { ...u, relationStatus: 'NONE', friendshipId: null } : u
    )
    await loadFriendsList(friendsPage.value)
  } catch (err) {
    showToast(
      getApiErrorMessage(err, localeStore.locale, 'Không thể hủy kết bạn lúc này.', 'Unable to unfriend right now.'),
      'error'
    )
  } finally {
    isUnfriending.value = false
  }
}

// Gift Ticket Modal
const friendPendingGift = ref<FriendItem | null>(null)
const hasUnusedTicket = computed(() => friendsStore.myTickets.length > 0)

const openGiftModal = (friend: FriendItem) => {
  if (!hasUnusedTicket.value) return
  friendPendingGift.value = friend
}

const handleTicketTransferred = async (result: SendTicketToFriendResponse) => {
  showToast(
    localeStore.t(
      `Đã tặng 1 Vé Đổi Nhân Vật cho ${result.toUsername} thành công!`,
      `Successfully sent 1 Reward Ticket to ${result.toUsername}!`
    ),
    'success'
  )
  await Promise.all([friendsStore.fetchMyTickets(), loadTransfers(1)])
}

// Refresh all
const isRefreshingAll = ref(false)
const refreshAll = async () => {
  isRefreshingAll.value = true
  try {
    await Promise.all([
      loadFriendsList(friendsPage.value),
      loadRequests(),
      friendsStore.fetchMyTickets(),
      activeTab.value === 'history' ? loadTransfers(transfersPage.value) : Promise.resolve()
    ])
  } finally {
    isRefreshingAll.value = false
  }
}

watch(activeTab, (tab) => {
  if (tab === 'friends') {
    void loadFriendsList(friendsPage.value, { silent: true })
  } else if (tab === 'history' && transfers.value.length === 0 && !isLoadingTransfers.value) {
    void loadTransfers(1)
  } else if (tab === 'requests') {
    void loadRequests()
  }
})

onMounted(async () => {
  await Promise.all([
    loadFriendsList(1),
    loadRequests(),
    friendsStore.fetchMyTickets()
  ])
  startPresencePolling()
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }
})

onUnmounted(() => {
  stopPresencePolling()
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
  if (toastTimer) clearTimeout(toastTimer)
  if (friendSearchTimer) clearTimeout(friendSearchTimer)
  if (findSearchTimer) clearTimeout(findSearchTimer)
})
</script>

<template>
  <div class="w-full px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mx-auto space-y-6 py-4 pb-16 font-terminal">
    <!-- Floating Toast (top-right below sticky header) -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="toast"
        :class="[
          'fixed top-16 right-4 sm:right-5 z-[60] max-w-[calc(100vw-2rem)] sm:max-w-md p-3.5 border-2 shadow-2xl flex items-start gap-2.5 font-mono text-xs backdrop-blur',
          toast.type === 'success'
            ? 'bg-emerald-950/95 border-emerald-500/80 text-emerald-100'
            : toast.type === 'error'
              ? 'bg-red-950/95 border-red-500/80 text-red-100'
              : 'bg-sky-950/95 border-sky-500/80 text-sky-100'
        ]"
      >
        <CheckCircle2 v-if="toast.type === 'success'" class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <AlertCircle
          v-else
          class="w-4 h-4 shrink-0 mt-0.5"
          :class="toast.type === 'error' ? 'text-red-400' : 'text-sky-400'"
        />
        <span class="flex-1 leading-relaxed">{{ toast.text }}</span>
        <button
          type="button"
          @click="toast = null"
          class="text-gray-400 hover:text-white cursor-pointer shrink-0"
        >
          <X class="w-4 h-4" />
        </button>
      </div>
    </Transition>

    <!-- MAIN RETRO DOSSIER CONTAINER -->
    <div class="border-2 border-backrooms-border bg-backrooms-surface shadow-2xl overflow-hidden">
      <!-- Page Header -->
      <div class="p-5 sm:p-7 border-b-2 border-backrooms-border bg-backrooms-dark/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="space-y-1.5">
          <div class="flex items-center gap-2.5">
            <Users class="w-6 h-6 text-backrooms-yellow shrink-0" />
            <h1 class="text-xl sm:text-2xl font-bold font-classic text-white uppercase tracking-wider">
              {{ localeStore.t('BẠN BÈ & TẶNG VÉ ĐỔI NHÂN VẬT', 'FRIENDS & TICKET GIFTING') }}
            </h1>
          </div>
          <p class="text-xs font-mono text-gray-400">
            {{
              localeStore.t(
                'Kết bạn với các khảo sát viên khác và chuyển tặng trực tiếp Vé Đổi Nhân Vật chưa dùng một cách an toàn.',
                'Connect with fellow explorers and securely transfer unused Reward Tickets directly to your friends.'
              )
            }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          <!-- Trạng thái số vé hiện đang giữ (không lộ code) -->
          <div
            class="px-3 py-1.5 border flex items-center gap-2"
            :class="
              hasUnusedTicket
                ? 'border-emerald-500/70 bg-emerald-950/40 text-emerald-300'
                : 'border-backrooms-border bg-black/50 text-gray-400'
            "
          >
            <Ticket class="w-3.5 h-3.5 shrink-0" :class="hasUnusedTicket ? 'text-backrooms-yellow' : 'text-gray-500'" />
            <span v-if="hasUnusedTicket">
              {{ localeStore.t('Vé hiện có:', 'Available tickets:') }}
              <strong class="text-backrooms-yellow">{{ friendsStore.myTickets.length }}</strong>
            </span>
            <span v-else>{{ localeStore.t('Chưa có vé để tặng', 'No unused ticket') }}</span>
          </div>

          <button
            type="button"
            @click="refreshAll"
            :disabled="isRefreshingAll"
            class="px-3 py-1.5 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isRefreshingAll }" />
            <span>{{ localeStore.t('LÀM MỚI', 'REFRESH') }}</span>
          </button>
        </div>
      </div>

      <!-- 4 Navigation Tabs -->
      <div class="px-4 sm:px-7 pt-3 bg-backrooms-dark/40 border-b border-backrooms-border flex flex-wrap gap-1.5 font-mono text-xs">
        <button
          type="button"
          @click="activeTab = 'friends'"
          :class="[
            'px-3.5 py-2.5 border-t-2 border-x uppercase font-bold tracking-wider transition cursor-pointer inline-flex items-center gap-2',
            activeTab === 'friends'
              ? 'border-t-backrooms-yellow border-x-backrooms-border bg-backrooms-surface text-backrooms-yellow -mb-px'
              : 'border-transparent text-gray-400 hover:text-white'
          ]"
        >
          <Users class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Bạn bè', 'Friends') }}</span>
          <span class="px-1.5 py-0.5 bg-backrooms-dark border border-backrooms-border text-[10px] text-gray-300">
            {{ friendsTotalItems }}
          </span>
        </button>

        <button
          type="button"
          @click="activeTab = 'requests'"
          :class="[
            'px-3.5 py-2.5 border-t-2 border-x uppercase font-bold tracking-wider transition cursor-pointer inline-flex items-center gap-2',
            activeTab === 'requests'
              ? 'border-t-backrooms-yellow border-x-backrooms-border bg-backrooms-surface text-backrooms-yellow -mb-px'
              : 'border-transparent text-gray-400 hover:text-white'
          ]"
        >
          <Inbox class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Lời mời', 'Requests') }}</span>
          <span
            v-if="friendsStore.incomingCount > 0"
            class="px-1.5 py-0.5 bg-backrooms-yellow text-black text-[10px] font-extrabold leading-none"
          >
            {{ friendsStore.incomingCount }}
          </span>
        </button>

        <button
          type="button"
          @click="activeTab = 'find'"
          :class="[
            'px-3.5 py-2.5 border-t-2 border-x uppercase font-bold tracking-wider transition cursor-pointer inline-flex items-center gap-2',
            activeTab === 'find'
              ? 'border-t-backrooms-yellow border-x-backrooms-border bg-backrooms-surface text-backrooms-yellow -mb-px'
              : 'border-transparent text-gray-400 hover:text-white'
          ]"
        >
          <UserPlus class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Tìm bạn', 'Find Friends') }}</span>
        </button>

        <button
          type="button"
          @click="activeTab = 'history'"
          :class="[
            'px-3.5 py-2.5 border-t-2 border-x uppercase font-bold tracking-wider transition cursor-pointer inline-flex items-center gap-2',
            activeTab === 'history'
              ? 'border-t-backrooms-yellow border-x-backrooms-border bg-backrooms-surface text-backrooms-yellow -mb-px'
              : 'border-transparent text-gray-400 hover:text-white'
          ]"
        >
          <History class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('Lịch sử tặng vé', 'Gift History') }}</span>
        </button>
      </div>

      <!-- TAB CONTENT -->
      <div class="p-5 sm:p-7 bg-backrooms-dark/30 min-h-[360px]">
        <!-- =============================================================
             TAB 1: DANH SÁCH BẠN BÈ
             ============================================================= -->
        <div v-if="activeTab === 'friends'" class="space-y-5 font-mono">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="relative w-full sm:w-80">
              <Search class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="friendSearch"
                type="text"
                :placeholder="localeStore.t('Lọc nhanh theo username...', 'Filter friends by username...')"
                class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-8 py-2 text-xs text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
              />
              <button
                v-if="friendSearch"
                type="button"
                @click="friendSearch = ''"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
              >
                <X class="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              @click="activeTab = 'find'"
              class="px-3.5 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold text-xs uppercase tracking-wider transition cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <UserPlus class="w-3.5 h-3.5" />
              <span>{{ localeStore.t('TÌM & KẾT BẠN MỚI', 'FIND NEW FRIENDS') }}</span>
            </button>
          </div>

          <DataLoading
            v-if="friendsStore.isLoadingFriends"
            mode="retro"
            :text="localeStore.t('ĐANG TẢI DANH SÁCH BẠN BÈ...', 'LOADING FRIENDS LIST...')"
            min-height="200px"
          />

          <div
            v-else-if="friendsError"
            class="border border-red-500/70 bg-red-950/30 p-4 text-xs text-red-300"
          >
            {{ friendsError }}
          </div>

          <template v-else-if="friendsStore.friends.length > 0">
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div
                v-for="friend in friendsStore.friends"
                :key="friend.userId"
                class="border border-backrooms-border bg-backrooms-surface/90 p-4 flex flex-col justify-between gap-4 hover:border-backrooms-yellow/60 transition"
              >
                <div class="flex items-center gap-3 min-w-0">
                  <div class="relative w-11 h-11 bg-backrooms-dark border-2 border-backrooms-yellow/70 text-backrooms-yellow font-bold text-base flex items-center justify-center uppercase shrink-0">
                    <span>{{ friend.username.slice(0, 1) }}</span>
                    <span
                      class="absolute -bottom-1 -right-1 w-3 h-3 rounded-full ring-2 ring-backrooms-surface"
                      :class="friend.isOnline ? 'bg-emerald-400' : 'bg-gray-500'"
                      :title="getFriendPresenceLabel(friend)"
                    ></span>
                  </div>
                  <div class="min-w-0 space-y-0.5">
                    <div class="text-sm font-bold text-white truncate" :title="friend.username">
                      {{ friend.username }}
                    </div>
                    <div
                      v-if="friend.displayName && friend.displayName !== friend.username"
                      class="text-[11px] text-gray-400 truncate"
                    >
                      {{ friend.displayName }}
                    </div>
                    <div
                      class="text-[11px] flex items-center gap-1.5 truncate"
                      :class="friend.isOnline ? 'text-emerald-400 font-bold' : 'text-gray-400'"
                      :title="
                        !friend.isOnline && friend.lastSeenAt
                          ? `${localeStore.t('Trực tuyến lần cuối:', 'Last seen:')} ${formatDate(friend.lastSeenAt, '--')}`
                          : getFriendPresenceLabel(friend)
                      "
                    >
                      <span
                        class="w-1.5 h-1.5 rounded-full shrink-0"
                        :class="friend.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'"
                      ></span>
                      <span class="truncate">{{ getFriendPresenceLabel(friend) }}</span>
                    </div>
                    <div class="text-[10px] text-gray-500 flex items-center gap-1">
                      <Clock class="w-3 h-3 shrink-0" />
                      <span>
                        {{ localeStore.t('Bạn bè từ:', 'Friends since:') }}
                        {{ formatDate(friend.friendsSince, '--') }}
                      </span>
                    </div>
                  </div>
                </div>

                <div class="pt-3 border-t border-backrooms-border/70 flex items-center gap-2">
                  <button
                    type="button"
                    :disabled="!hasUnusedTicket"
                    @click="openGiftModal(friend)"
                    class="flex-1 py-2 px-3 bg-backrooms-yellow hover:bg-white text-black font-bold text-[11px] uppercase tracking-wider transition cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-backrooms-yellow"
                    :title="
                      hasUnusedTicket
                        ? localeStore.t(`Tặng Vé Đổi Nhân Vật cho ${friend.username}`, `Gift Reward Ticket to ${friend.username}`)
                        : localeStore.t('Bạn hiện chưa có Vé Đổi Nhân Vật nào để tặng', 'You currently have no unused Reward Ticket to gift')
                    "
                  >
                    <Gift class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ localeStore.t('Tặng Ticket', 'Gift Ticket') }}</span>
                  </button>

                  <button
                    type="button"
                    @click="friendPendingUnfriend = friend"
                    class="py-2 px-2.5 border border-red-500/40 bg-red-950/30 hover:bg-red-950/70 hover:border-red-400 text-red-300 text-[11px] font-bold uppercase transition cursor-pointer inline-flex items-center gap-1"
                    :title="localeStore.t('Hủy kết bạn', 'Unfriend')"
                  >
                    <UserMinus class="w-3.5 h-3.5 shrink-0" />
                    <span class="hidden sm:inline">{{ localeStore.t('Hủy bạn', 'Unfriend') }}</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Pagination -->
            <div v-if="friendsTotalPages > 1" class="flex items-center justify-between text-xs text-gray-400 pt-2">
              <span>
                {{ localeStore.t('Trang', 'Page') }} {{ friendsPage }} / {{ friendsTotalPages }} ({{ friendsTotalItems }} {{ localeStore.t('bạn bè', 'friends') }})
              </span>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  :disabled="friendsPage <= 1"
                  @click="loadFriendsList(friendsPage - 1)"
                  class="px-2.5 py-1 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft class="w-4 h-4" />
                </button>
                <button
                  type="button"
                  :disabled="friendsPage >= friendsTotalPages"
                  @click="loadFriendsList(friendsPage + 1)"
                  class="px-2.5 py-1 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight class="w-4 h-4" />
                </button>
              </div>
            </div>
          </template>

          <div
            v-else
            class="border border-dashed border-backrooms-border bg-black/40 p-10 text-center space-y-3 text-xs text-gray-400"
          >
            <Users class="w-8 h-8 text-backrooms-yellow/50 mx-auto" />
            <p class="text-gray-200 font-bold uppercase">
              {{
                friendSearch.trim()
                  ? localeStore.t('KHÔNG TÌM THẤY BẠN BÈ KHỚP TỪ KHÓA', 'NO MATCHING FRIENDS FOUND')
                  : localeStore.t('CHƯA CÓ BẠN BÈ NÀO TRONG DANH SÁCH', 'NO FRIENDS YET')
              }}
            </p>
            <p class="text-[11px]">
              {{ localeStore.t('Chuyển sang tab "Tìm bạn" để gửi lời mời kết bạn theo username.', 'Switch to the "Find Friends" tab to search and add players by username.') }}
            </p>
          </div>
        </div>

        <!-- =============================================================
             TAB 2: LỜI MỜI KẾT BẠN (ĐẾN & ĐÃ GỬI)
             ============================================================= -->
        <div v-else-if="activeTab === 'requests'" class="space-y-6 font-mono text-xs">
          <div
            v-if="requestsError"
            class="border border-red-500/70 bg-red-950/30 p-4 text-red-300"
          >
            {{ requestsError }}
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- Lời mời đến -->
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-backrooms-border pb-2">
                <h2 class="font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Inbox class="w-4 h-4 text-backrooms-yellow" />
                  <span>{{ localeStore.t('LỜI MỜI KẾT BẠN ĐẾN', 'INCOMING REQUESTS') }}</span>
                </h2>
                <span class="px-2 py-0.5 bg-backrooms-dark border border-backrooms-border text-backrooms-yellow font-bold">
                  {{ friendsStore.incomingRequests.length }}
                </span>
              </div>

              <div v-if="friendsStore.incomingRequests.length > 0" class="space-y-2.5">
                <div
                  v-for="req in friendsStore.incomingRequests"
                  :key="req.friendshipId"
                  class="p-3.5 border border-backrooms-border bg-backrooms-surface/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-9 h-9 bg-backrooms-dark border border-backrooms-yellow/60 text-backrooms-yellow font-bold text-sm flex items-center justify-center uppercase shrink-0">
                      {{ req.username.slice(0, 1) }}
                    </div>
                    <div class="min-w-0">
                      <div class="font-bold text-white truncate">{{ req.username }}</div>
                      <div class="text-[10px] text-gray-500">{{ formatDate(req.createdAt, '--') }}</div>
                    </div>
                  </div>

                  <div class="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      :disabled="isBusy(`accept-${req.friendshipId}`) || isBusy(`reject-${req.friendshipId}`)"
                      @click="handleAcceptRequest(req)"
                      class="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase text-[11px] transition cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Loader2 v-if="isBusy(`accept-${req.friendshipId}`)" class="w-3 h-3 animate-spin" />
                      <Check v-else class="w-3.5 h-3.5" />
                      <span>{{ localeStore.t('Chấp nhận', 'Accept') }}</span>
                    </button>

                    <button
                      type="button"
                      :disabled="isBusy(`accept-${req.friendshipId}`) || isBusy(`reject-${req.friendshipId}`)"
                      @click="handleRejectRequest(req)"
                      class="px-3 py-1.5 border border-red-500/50 bg-red-950/40 hover:bg-red-950/80 text-red-300 font-bold uppercase text-[11px] transition cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Loader2 v-if="isBusy(`reject-${req.friendshipId}`)" class="w-3 h-3 animate-spin" />
                      <X v-else class="w-3.5 h-3.5" />
                      <span>{{ localeStore.t('Từ chối', 'Decline') }}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div v-else class="p-6 border border-dashed border-backrooms-border bg-black/40 text-center text-gray-500">
                {{ localeStore.t('Không có lời mời kết bạn nào đang chờ.', 'No pending incoming friend requests.') }}
              </div>
            </div>

            <!-- Lời mời đã gửi -->
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-backrooms-border pb-2">
                <h2 class="font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Send class="w-4 h-4 text-sky-400" />
                  <span>{{ localeStore.t('LỜI MỜI ĐÃ GỬI', 'SENT REQUESTS') }}</span>
                </h2>
                <span class="px-2 py-0.5 bg-backrooms-dark border border-backrooms-border text-sky-300 font-bold">
                  {{ friendsStore.outgoingRequests.length }}
                </span>
              </div>

              <div v-if="friendsStore.outgoingRequests.length > 0" class="space-y-2.5">
                <div
                  v-for="req in friendsStore.outgoingRequests"
                  :key="req.friendshipId"
                  class="p-3.5 border border-backrooms-border bg-backrooms-surface/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-9 h-9 bg-backrooms-dark border border-backrooms-border text-gray-300 font-bold text-sm flex items-center justify-center uppercase shrink-0">
                      {{ req.username.slice(0, 1) }}
                    </div>
                    <div class="min-w-0">
                      <div class="font-bold text-white truncate">{{ req.username }}</div>
                      <div class="text-[10px] text-gray-500">
                        {{ localeStore.t('Đã gửi lúc:', 'Sent at:') }} {{ formatDate(req.createdAt, '--') }}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    :disabled="isBusy(`cancel-${req.friendshipId}`)"
                    @click="handleCancelOutgoing(req)"
                    class="px-3 py-1.5 border border-backrooms-border bg-backrooms-dark hover:border-red-400 text-gray-300 hover:text-red-300 font-bold uppercase text-[11px] transition cursor-pointer inline-flex items-center gap-1 shrink-0 disabled:opacity-50"
                  >
                    <Loader2 v-if="isBusy(`cancel-${req.friendshipId}`)" class="w-3 h-3 animate-spin" />
                    <X v-else class="w-3.5 h-3.5" />
                    <span>{{ localeStore.t('Hủy lời mời', 'Cancel') }}</span>
                  </button>
                </div>
              </div>

              <div v-else class="p-6 border border-dashed border-backrooms-border bg-black/40 text-center text-gray-500">
                {{ localeStore.t('Bạn chưa gửi lời mời kết bạn nào đang chờ.', 'No pending outgoing friend requests.') }}
              </div>
            </div>
          </div>
        </div>

        <!-- =============================================================
             TAB 3: TÌM BẠN
             ============================================================= -->
        <div v-else-if="activeTab === 'find'" class="space-y-5 font-mono text-xs">
          <div class="max-w-xl space-y-2">
            <label class="block text-gray-300 uppercase font-bold">
              {{ localeStore.t('TÌM NGƯỜI CHƠI THEO USERNAME (TỐI THIỂU 2 KÝ TỰ):', 'SEARCH PLAYERS BY USERNAME (MIN 2 CHARS):') }}
            </label>
            <div class="relative">
              <Search class="w-4 h-4 text-backrooms-yellow absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                v-model="findQuery"
                type="text"
                :placeholder="localeStore.t('Nhập username người chơi muốn kết bạn...', 'Type player username to add...')"
                class="w-full bg-backrooms-dark border-2 border-backrooms-border pl-10 pr-9 py-2.5 text-sm text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
              />
              <button
                v-if="findQuery"
                type="button"
                @click="findQuery = ''"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
              >
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            v-if="searchUsersError"
            class="border border-red-500/70 bg-red-950/30 p-4 text-red-300"
          >
            {{ searchUsersError }}
          </div>

          <DataLoading
            v-else-if="isSearchingUsers"
            mode="retro"
            :text="localeStore.t('ĐANG TÌM KIẾM NGƯỜI CHƠI...', 'SEARCHING PLAYERS...')"
            min-height="160px"
          />

          <div v-else-if="searchResults.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div
              v-for="player in searchResults"
              :key="player.userId"
              class="p-4 border border-backrooms-border bg-backrooms-surface/90 flex items-center justify-between gap-3"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 bg-backrooms-dark border border-backrooms-yellow/60 text-backrooms-yellow font-bold text-sm flex items-center justify-center uppercase shrink-0">
                  {{ player.username.slice(0, 1) }}
                </div>
                <div class="min-w-0">
                  <div class="font-bold text-white text-sm truncate">{{ player.username }}</div>
                  <div
                    v-if="player.displayName && player.displayName !== player.username"
                    class="text-[11px] text-gray-400 truncate"
                  >
                    {{ player.displayName }}
                  </div>
                </div>
              </div>

              <div class="shrink-0">
                <span
                  v-if="player.relationStatus === 'FRIEND'"
                  class="px-3 py-1.5 border border-emerald-500/70 bg-emerald-950/60 text-emerald-300 font-bold uppercase text-[11px] inline-flex items-center gap-1"
                >
                  <Check class="w-3.5 h-3.5" />
                  <span>{{ localeStore.t('Bạn bè', 'Friends') }}</span>
                </span>

                <span
                  v-else-if="player.relationStatus === 'PENDING_SENT'"
                  class="px-3 py-1.5 border border-backrooms-border bg-black/50 text-gray-400 font-bold uppercase text-[11px] inline-flex items-center gap-1"
                >
                  <Clock class="w-3.5 h-3.5" />
                  <span>{{ localeStore.t('Đã gửi', 'Sent') }}</span>
                </span>

                <button
                  v-else-if="player.relationStatus === 'PENDING_RECEIVED' && player.friendshipId"
                  type="button"
                  :disabled="isBusy(`accept-${player.friendshipId}`)"
                  @click="handleAcceptRequest({ friendshipId: player.friendshipId, username: player.username, userId: player.userId })"
                  class="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase text-[11px] transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Loader2 v-if="isBusy(`accept-${player.friendshipId}`)" class="w-3.5 h-3.5 animate-spin" />
                  <Check v-else class="w-3.5 h-3.5" />
                  <span>{{ localeStore.t('Chấp nhận', 'Accept') }}</span>
                </button>

                <button
                  v-else
                  type="button"
                  :disabled="isBusy(`send-${player.userId}`)"
                  @click="handleSendFriendRequest(player)"
                  class="px-3.5 py-1.5 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase text-[11px] transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Loader2 v-if="isBusy(`send-${player.userId}`)" class="w-3.5 h-3.5 animate-spin" />
                  <UserPlus v-else class="w-3.5 h-3.5" />
                  <span>{{ localeStore.t('Kết bạn', 'Add Friend') }}</span>
                </button>
              </div>
            </div>
          </div>

          <div
            v-else-if="hasSearchedOnce && findQuery.trim().length >= 2"
            class="border border-dashed border-backrooms-border bg-black/40 p-8 text-center text-gray-400"
          >
            {{ localeStore.t(`Không tìm thấy người chơi nào khớp "${findQuery.trim()}".`, `No players found matching "${findQuery.trim()}".`) }}
          </div>

          <div
            v-else
            class="border border-dashed border-backrooms-border bg-black/40 p-8 text-center text-gray-500"
          >
            {{ localeStore.t('Nhập ít nhất 2 ký tự username để bắt đầu tìm kiếm bạn bè.', 'Enter at least 2 characters of a username to search for friends.') }}
          </div>
        </div>

        <!-- =============================================================
             TAB 4: LỊCH SỬ TẶNG VÉ
             ============================================================= -->
        <div v-else class="space-y-4 font-mono text-xs">
          <!-- Bộ lọc Sent / Received -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-1.5">
              <button
                v-for="mode in (['all', 'sent', 'received'] as const)"
                :key="mode"
                type="button"
                @click="transferType = mode"
                :class="[
                  'px-3 py-1.5 border uppercase font-bold text-[11px] transition cursor-pointer',
                  transferType === mode
                    ? 'border-backrooms-yellow bg-backrooms-yellow text-black'
                    : 'border-backrooms-border bg-backrooms-dark text-gray-300 hover:border-gray-500'
                ]"
              >
                {{
                  mode === 'all'
                    ? localeStore.t('Tất cả', 'All')
                    : mode === 'sent'
                      ? localeStore.t('Đã gửi', 'Sent')
                      : localeStore.t('Đã nhận', 'Received')
                }}
              </button>
            </div>
            <span class="text-gray-400">
              {{ transfersTotalItems }} {{ localeStore.t('giao dịch tặng vé', 'transfers') }}
            </span>
          </div>

          <DataLoading
            v-if="isLoadingTransfers"
            mode="retro"
            :text="localeStore.t('ĐANG TẢI LỊCH SỬ TẶNG VÉ...', 'LOADING GIFT HISTORY...')"
            min-height="180px"
          />

          <div
            v-else-if="transfersError"
            class="border border-red-500/70 bg-red-950/30 p-4 text-red-300"
          >
            {{ transfersError }}
          </div>

          <template v-else-if="transfers.length > 0">
            <div class="overflow-x-auto border border-backrooms-border bg-black/50">
              <table class="w-full text-left text-xs text-gray-300 border-collapse">
                <thead class="bg-backrooms-surface border-b border-backrooms-border text-[11px] uppercase text-backrooms-yellow">
                  <tr>
                    <th class="py-3 px-4">{{ localeStore.t('Trạng Thái', 'Status') }}</th>
                    <th class="py-3 px-4">{{ localeStore.t('Bạn Bè', 'Friend') }}</th>
                    <th class="py-3 px-4">{{ localeStore.t('Lời Nhắn', 'Message') }}</th>
                    <th class="py-3 px-4 text-right">{{ localeStore.t('Thời Gian (UTC+7)', 'Time (UTC+7)') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-backrooms-border/50">
                  <tr
                    v-for="(item, idx) in transfers"
                    :key="item.id || item.transferId || idx"
                    class="hover:bg-backrooms-surface/40 transition"
                  >
                    <td class="py-3 px-4 whitespace-nowrap">
                      <span
                        v-if="isSentByMe(item)"
                        class="inline-flex items-center gap-1 px-2 py-0.5 border border-amber-500/70 bg-amber-950/60 text-amber-300 text-[10px] font-bold uppercase"
                      >
                        <Send class="w-3 h-3" />
                        <span>{{ localeStore.t('Đã gửi', 'Sent') }}</span>
                      </span>
                      <span
                        v-else
                        class="inline-flex items-center gap-1 px-2 py-0.5 border border-emerald-500/70 bg-emerald-950/60 text-emerald-300 text-[10px] font-bold uppercase"
                      >
                        <Gift class="w-3 h-3" />
                        <span>{{ localeStore.t('Đã nhận', 'Received') }}</span>
                      </span>
                    </td>

                    <td class="py-3 px-4 whitespace-nowrap">
                      <span class="text-gray-400">
                        {{ isSentByMe(item) ? localeStore.t('Tới:', 'To:') : localeStore.t('Từ:', 'From:') }}
                      </span>
                      <strong class="text-white ml-1">
                        {{ isSentByMe(item) ? item.toUsername : item.fromUsername }}
                      </strong>
                    </td>

                    <td class="py-3 px-4 max-w-xs truncate text-gray-300" :title="item.message || ''">
                      {{ item.message || '--' }}
                    </td>

                    <td class="py-3 px-4 whitespace-nowrap text-right text-[11px] text-gray-400">
                      {{ formatDate(item.transferredAt, '--') }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="transfersTotalPages > 1" class="flex items-center justify-between text-xs text-gray-400 pt-1">
              <span>
                {{ localeStore.t('Trang', 'Page') }} {{ transfersPage }} / {{ transfersTotalPages }}
              </span>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  :disabled="transfersPage <= 1"
                  @click="loadTransfers(transfersPage - 1)"
                  class="px-2.5 py-1 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft class="w-4 h-4" />
                </button>
                <button
                  type="button"
                  :disabled="transfersPage >= transfersTotalPages"
                  @click="loadTransfers(transfersPage + 1)"
                  class="px-2.5 py-1 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight class="w-4 h-4" />
                </button>
              </div>
            </div>
          </template>

          <div
            v-else
            class="border border-dashed border-backrooms-border bg-black/40 p-10 text-center space-y-2 text-gray-400"
          >
            <History class="w-7 h-7 text-backrooms-yellow/50 mx-auto" />
            <p class="text-gray-300 font-bold uppercase">
              {{ localeStore.t('CHƯA CÓ LỊCH SỬ TẶNG / NHẬN VÉ NÀO', 'NO TICKET GIFT HISTORY YET') }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Tặng Vé cho Bạn Bè -->
    <SendTicketToFriendModal
      :is-open="!!friendPendingGift"
      :preset-friend="friendPendingGift"
      :tickets="friendsStore.myTickets"
      @close="friendPendingGift = null"
      @transferred="handleTicketTransferred"
    />

    <!-- Modal Xác Nhận Hủy Kết Bạn -->
    <RetroModal
      :is-open="!!friendPendingUnfriend"
      :title="localeStore.t('XÁC NHẬN HỦY KẾT BẠN', 'CONFIRM UNFRIEND')"
      :subtitle="localeStore.t('Thao tác này sẽ xóa người chơi khỏi danh sách bạn bè của bạn', 'This will remove the player from your friends list')"
      max-width="max-w-md"
      @close="!isUnfriending && (friendPendingUnfriend = null)"
    >
      <div v-if="friendPendingUnfriend" class="space-y-4 font-mono text-xs">
        <div class="p-3 bg-red-950/40 border border-red-500/50 text-red-200 flex items-start gap-2.5 leading-relaxed">
          <AlertTriangle class="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div class="space-y-1">
            <p>
              {{
                localeStore.t(
                  `Bạn có chắc chắn muốn hủy kết bạn với "${friendPendingUnfriend.username}" không?`,
                  `Are you sure you want to unfriend "${friendPendingUnfriend.username}"?`
                )
              }}
            </p>
            <p class="text-[11px] text-gray-300">
              {{
                localeStore.t(
                  'Lưu ý: Hủy kết bạn sẽ không thu hồi lại các Vé Đổi Nhân Vật đã chuyển tặng thành công trước đó.',
                  'Note: Unfriending will not revoke any reward tickets previously transferred.'
                )
              }}
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-backrooms-border">
          <button
            type="button"
            :disabled="isUnfriending"
            @click="friendPendingUnfriend = null"
            class="px-3.5 py-2 border border-backrooms-border bg-backrooms-surface text-gray-300 hover:text-white transition cursor-pointer disabled:opacity-50"
          >
            {{ localeStore.t('HỦY BỎ', 'CANCEL') }}
          </button>
          <button
            type="button"
            :disabled="isUnfriending"
            @click="confirmUnfriend"
            class="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Loader2 v-if="isUnfriending" class="w-3.5 h-3.5 animate-spin" />
            <UserMinus v-else class="w-3.5 h-3.5" />
            <span>{{ isUnfriending ? localeStore.t('ĐANG XỬ LÝ...', 'REMOVING...') : localeStore.t('XÁC NHẬN HỦY BẠN', 'CONFIRM UNFRIEND') }}</span>
          </button>
        </div>
      </div>
    </RetroModal>
  </div>
</template>

