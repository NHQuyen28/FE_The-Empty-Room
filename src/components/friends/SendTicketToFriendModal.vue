<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Gift, Ticket, Users, AlertTriangle, CheckCircle2, Loader2, Search } from 'lucide-vue-next'
import RetroModal from '../common/RetroModal.vue'
import TerminalAlert from '../common/TerminalAlert.vue'
import { ticketService } from '../../services/ticketService'
import { friendService } from '../../services/friendService'
import { useLocaleStore } from '../../stores/locale'
import { formatDate } from '../../utils/formatters'
import { API_ERROR_CODES, getApiErrorMessage, getErrorCode } from '../../utils/apiErrors'
import type { FriendItem } from '../../types/friend'
import type { MyTicketItem, SendTicketToFriendResponse } from '../../types/ticket'

const props = defineProps<{
  isOpen: boolean
  /** Khi mở từ trang /friends: cố định người bạn nhận vé */
  presetFriend?: FriendItem | null
  /** Khi mở từ trang /profile: cố định vé muốn tặng */
  presetTicket?: MyTicketItem | null
  /** Danh sách vé hiện có của user (truyền sẵn nếu có) */
  tickets?: MyTicketItem[]
  /** Danh sách bạn bè hiện có (truyền sẵn nếu có) */
  friends?: FriendItem[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'transferred', result: SendTicketToFriendResponse): void
}>()

const localeStore = useLocaleStore()

const localTickets = ref<MyTicketItem[]>([])
const localFriends = ref<FriendItem[]>([])
const isLoadingOptions = ref(false)
const friendFilter = ref('')

const selectedTicketId = ref('')
const selectedFriendUserId = ref('')
const giftMessage = ref('')
const isSubmitting = ref(false)
const errorMessage = ref('')
const transferResult = ref<SendTicketToFriendResponse | null>(null)

const resolvedTickets = computed<MyTicketItem[]>(() => {
  if (props.presetTicket) return [props.presetTicket]
  return localTickets.value
})

const resolvedFriends = computed<FriendItem[]>(() => {
  if (props.presetFriend) return [props.presetFriend]
  return localFriends.value
})

const filteredFriends = computed<FriendItem[]>(() => {
  const q = friendFilter.value.trim().toLowerCase()
  if (!q) return resolvedFriends.value
  return resolvedFriends.value.filter(
    (f) =>
      f.username.toLowerCase().includes(q) ||
      (f.displayName || '').toLowerCase().includes(q)
  )
})

const activeTicket = computed<MyTicketItem | null>(() => {
  if (props.presetTicket) return props.presetTicket
  return (
    resolvedTickets.value.find((t) => t.ticketId === selectedTicketId.value) ||
    resolvedTickets.value[0] ||
    null
  )
})

const activeFriend = computed<FriendItem | null>(() => {
  if (props.presetFriend) return props.presetFriend
  return resolvedFriends.value.find((f) => f.userId === selectedFriendUserId.value) || null
})

const canSubmit = computed(() => {
  return (
    !isSubmitting.value &&
    !isLoadingOptions.value &&
    Boolean(activeTicket.value) &&
    Boolean(activeFriend.value)
  )
})

const hydrateModal = async () => {
  errorMessage.value = ''
  transferResult.value = null
  giftMessage.value = ''
  friendFilter.value = ''

  localTickets.value = props.presetTicket
    ? [props.presetTicket]
    : props.tickets && props.tickets.length > 0
      ? [...props.tickets]
      : []

  localFriends.value = props.presetFriend
    ? [props.presetFriend]
    : props.friends && props.friends.length > 0
      ? [...props.friends]
      : []

  const needFetchTickets = !props.presetTicket && localTickets.value.length === 0
  const needFetchFriends = !props.presetFriend && localFriends.value.length === 0

  if (needFetchTickets || needFetchFriends) {
    isLoadingOptions.value = true
    try {
      const [fetchedTickets, fetchedFriends] = await Promise.all([
        needFetchTickets ? ticketService.getMyTickets().catch(() => []) : Promise.resolve(localTickets.value),
        needFetchFriends
          ? friendService
              .getFriends({ page: 1, limit: 50 })
              .then((res) => (Array.isArray(res.data) ? res.data : res.data?.items || []))
              .catch(() => [])
          : Promise.resolve(localFriends.value)
      ])
      localTickets.value = fetchedTickets
      localFriends.value = fetchedFriends
    } finally {
      isLoadingOptions.value = false
    }
  }

  selectedTicketId.value = props.presetTicket?.ticketId || localTickets.value[0]?.ticketId || ''
  selectedFriendUserId.value = props.presetFriend?.userId || localFriends.value[0]?.userId || ''
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      void hydrateModal()
    }
  }
)

const handleConfirmSend = async () => {
  if (!canSubmit.value || !activeTicket.value || !activeFriend.value) return
  const cleanMsg = giftMessage.value.trim()
  if (cleanMsg.length > 120) {
    errorMessage.value = localeStore.t(
      'Lời nhắn tối đa 120 ký tự.',
      'Gift message must be 120 characters or less.'
    )
    return
  }

  errorMessage.value = ''
  isSubmitting.value = true
  try {
    const res = await ticketService.sendTicketToFriend({
      friendUserId: activeFriend.value.userId,
      ticketId: activeTicket.value.ticketId || undefined,
      message: cleanMsg || null
    })
    const result: SendTicketToFriendResponse = res.data || {
      ticketId: activeTicket.value.ticketId,
      toUserId: activeFriend.value.userId,
      toUsername: activeFriend.value.username,
      message: cleanMsg || null,
      transferredAt: new Date().toISOString()
    }
    transferResult.value = result
    emit('transferred', result)
  } catch (err: any) {
    const errCode = getErrorCode(err)
    if (errCode === API_ERROR_CODES.FRIEND_ALREADY_HAS_TICKET) {
      errorMessage.value = localeStore.t(
        `${activeFriend.value.username} hiện đang giữ 1 Vé Đổi Nhân Vật chưa sử dụng. Mỗi tài khoản chỉ giữ tối đa 1 vé chưa dùng cùng lúc — hãy chờ bạn ấy dùng vé cũ trước khi tặng.`,
        `${activeFriend.value.username} already holds an unused Reward Ticket. Each account can hold at most 1 unused ticket at a time — please wait until they redeem it.`
      )
    } else {
      errorMessage.value = getApiErrorMessage(
        err,
        localeStore.locale,
        'Không thể tặng Vé Đổi Nhân Vật lúc này. Vui lòng thử lại.',
        'Unable to send this Reward Ticket right now. Please try again.'
      )
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <RetroModal
    :is-open="isOpen"
    :title="localeStore.t('TẶNG VÉ ĐỔI NHÂN VẬT CHO BẠN BÈ', 'SEND REWARD TICKET TO FRIEND')"
    :subtitle="localeStore.t('Chuyển quyền sở hữu Vé Đổi Nhân Vật chưa dùng trực tiếp sang tài khoản bạn bè', 'Transfer an unused Reward Ticket directly to an accepted friend')"
    max-width="max-w-[94vw] sm:max-w-lg"
    @close="!isSubmitting && emit('close')"
  >
    <div class="space-y-4 text-xs font-mono">
      <!-- TRẠNG THÁI TẶNG THÀNH CÔNG (KHÔNG HIỂN THỊ CODE) -->
      <div v-if="transferResult" class="text-center space-y-4 py-4">
        <div class="w-14 h-14 mx-auto rounded-full bg-emerald-950 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 shadow-xl">
          <CheckCircle2 class="w-9 h-9" />
        </div>
        <div class="space-y-1.5">
          <h3 class="text-lg font-bold text-white font-classic tracking-wider">
            {{ localeStore.t('TẶNG VÉ THÀNH CÔNG!', 'TICKET SENT SUCCESSFULLY!') }}
          </h3>
          <p class="text-xs text-gray-300 leading-relaxed">
            {{ localeStore.t('1 Vé Đổi Nhân Vật đã được chuyển trực tiếp sang tài khoản của', '1 Reward Ticket has been transferred directly to') }}
            <strong class="text-emerald-300">{{ transferResult.toUsername }}</strong>.
          </p>
          <p v-if="transferResult.message" class="text-[11px] text-gray-400 italic">
            "{{ transferResult.message }}"
          </p>
        </div>
        <div class="pt-2 flex justify-center">
          <button
            type="button"
            @click="emit('close')"
            class="px-5 py-2.5 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase tracking-wider transition cursor-pointer shadow"
          >
            {{ localeStore.t('HOÀN TẤT', 'DONE') }}
          </button>
        </div>
      </div>

      <!-- FORM TẶNG VÉ -->
      <form v-else @submit.prevent="handleConfirmSend" class="space-y-4">
        <TerminalAlert v-if="errorMessage" type="error" :message="errorMessage" />

        <div
          v-if="isLoadingOptions"
          class="p-6 border border-backrooms-border bg-black/40 text-center text-gray-400 flex items-center justify-center gap-2"
        >
          <Loader2 class="w-4 h-4 animate-spin text-backrooms-yellow" />
          <span>{{ localeStore.t('Đang tải dữ liệu vé & bạn bè...', 'Loading tickets & friends...') }}</span>
        </div>

        <template v-else>
          <!-- 1. Người nhận -->
          <div class="space-y-1.5">
            <label class="block text-gray-300 uppercase font-bold">
              {{ localeStore.t('BẠN BÈ NHẬN VÉ *:', 'RECIPIENT FRIEND *:') }}
            </label>

            <!-- Cố định nếu mở từ /friends -->
            <div
              v-if="presetFriend"
              class="p-3 border border-backrooms-yellow/70 bg-black/60 flex items-center gap-3"
            >
              <div class="w-9 h-9 bg-backrooms-dark border border-backrooms-yellow text-backrooms-yellow font-bold text-sm flex items-center justify-center uppercase shrink-0">
                {{ presetFriend.username.slice(0, 1) }}
              </div>
              <div class="min-w-0">
                <div class="text-sm font-bold text-white truncate">{{ presetFriend.username }}</div>
                <div v-if="presetFriend.displayName && presetFriend.displayName !== presetFriend.username" class="text-[11px] text-gray-400 truncate">
                  {{ presetFriend.displayName }}
                </div>
              </div>
            </div>

            <!-- Chọn bạn bè nếu mở từ /profile -->
            <div v-else-if="resolvedFriends.length > 0" class="space-y-2">
              <div v-if="resolvedFriends.length > 4" class="relative">
                <Search class="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  v-model="friendFilter"
                  type="text"
                  :placeholder="localeStore.t('Lọc nhanh tên bạn bè...', 'Filter friends by username...')"
                  class="w-full bg-backrooms-dark border border-backrooms-border pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto retro-scrollbar pr-0.5">
                <button
                  v-for="f in filteredFriends"
                  :key="f.userId"
                  type="button"
                  @click="selectedFriendUserId = f.userId"
                  class="p-2 border text-left transition cursor-pointer flex items-center gap-2.5"
                  :class="
                    selectedFriendUserId === f.userId
                      ? 'border-backrooms-yellow bg-backrooms-yellow/15 text-white'
                      : 'border-backrooms-border bg-black/50 text-gray-300 hover:border-gray-500'
                  "
                >
                  <div class="w-7 h-7 bg-backrooms-dark border border-backrooms-border text-backrooms-yellow font-bold text-xs flex items-center justify-center uppercase shrink-0">
                    {{ f.username.slice(0, 1) }}
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="font-bold text-xs truncate">{{ f.username }}</div>
                  </div>
                </button>
              </div>
            </div>

            <div
              v-else
              class="p-3 border border-dashed border-backrooms-border bg-black/40 text-gray-400 text-[11px] flex items-center gap-2"
            >
              <Users class="w-4 h-4 text-backrooms-yellow/70 shrink-0" />
              <span>
                {{ localeStore.t('Bạn chưa có bạn bè nào. Hãy vào mục "Bạn bè" để kết bạn trước khi tặng vé.', 'You have no friends yet. Visit the "Friends" page to add friends before sending tickets.') }}
              </span>
            </div>
          </div>

          <!-- 2. Vé sẽ chuyển (KHÔNG HIỂN THỊ MÃ CODE) -->
          <div class="space-y-1.5">
            <label class="block text-gray-300 uppercase font-bold">
              {{ localeStore.t('VÉ ĐỔI NHÂN VẬT SẼ CHUYỂN *:', 'REWARD TICKET TO TRANSFER *:') }}
            </label>

            <div v-if="resolvedTickets.length > 0" class="space-y-1.5">
              <button
                v-for="(t, idx) in resolvedTickets"
                :key="t.ticketId || idx"
                type="button"
                @click="selectedTicketId = t.ticketId"
                class="w-full p-2.5 border text-left transition cursor-pointer flex items-center justify-between gap-2"
                :class="
                  selectedTicketId === t.ticketId || resolvedTickets.length === 1
                    ? 'border-backrooms-yellow bg-backrooms-yellow/15'
                    : 'border-backrooms-border bg-black/50 hover:border-gray-500'
                "
              >
                <div class="flex items-center gap-2 min-w-0">
                  <Ticket class="w-4 h-4 text-backrooms-yellow shrink-0" />
                  <div class="min-w-0">
                    <div class="font-bold text-xs text-white truncate">
                      {{ localeStore.t('Vé Đổi Nhân Vật', 'Reward Ticket') }}
                      <span v-if="resolvedTickets.length > 1" class="text-backrooms-yellow">#{{ idx + 1 }}</span>
                    </div>
                    <div class="text-[10px] text-gray-400">
                      <span v-if="t.giftedByUsername" class="text-amber-300">
                        {{ localeStore.t(`Vé nhận từ ${t.giftedByUsername}`, `Received from ${t.giftedByUsername}`) }}
                      </span>
                      <span v-else-if="t.claimedAt">
                        {{ localeStore.t('Nhận lúc:', 'Claimed at:') }} {{ formatDate(t.claimedAt, '--') }}
                      </span>
                      <span v-else>
                        {{ localeStore.t('Vé khả dụng trong tài khoản', 'Available in your account') }}
                      </span>
                    </div>
                  </div>
                </div>
                <span class="px-2 py-0.5 bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-[10px] font-bold uppercase shrink-0">
                  {{ localeStore.t('Sẵn sàng', 'Ready') }}
                </span>
              </button>
            </div>

            <div
              v-else
              class="p-3 border border-dashed border-backrooms-border bg-black/40 text-gray-400 text-[11px]"
            >
              {{ localeStore.t('Bạn hiện không có Vé Đổi Nhân Vật nào chưa sử dụng để tặng.', 'You currently have no unused Reward Tickets to send.') }}
            </div>
          </div>

          <!-- 3. Lời nhắn (tùy chọn <= 120 ký tự) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="text-gray-300 uppercase font-bold">
                {{ localeStore.t('LỜI NHẮN KÈM THEO (TÙY CHỌN):', 'OPTIONAL MESSAGE:') }}
              </label>
              <span class="text-[10px] text-gray-500">{{ giftMessage.length }} / 120</span>
            </div>
            <textarea
              v-model="giftMessage"
              rows="2"
              maxlength="120"
              :placeholder="localeStore.t('VD: Chúc bạn chơi game vui vẻ!', 'e.g. Enjoy a new skin!')"
              class="w-full bg-backrooms-dark border border-backrooms-border p-2.5 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600 resize-none"
            ></textarea>
          </div>

          <!-- 4. Cảnh báo chuyển quyền sở hữu vĩnh viễn + quy tắc 1 vé/tài khoản -->
          <div class="p-3 bg-amber-950/40 border border-amber-500/50 text-amber-200 text-[11px] leading-relaxed flex items-start gap-2.5">
            <AlertTriangle class="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div class="space-y-1">
              <p>
                {{
                  localeStore.t(
                    `Sau khi tặng, Vé Đổi Nhân Vật sẽ chuyển hoàn toàn sang tài khoản của ${activeFriend?.username || 'bạn bè'} và bạn sẽ không thể sử dụng vé này nữa.`,
                    `Once sent, this Reward Ticket will permanently transfer to ${activeFriend?.username || 'your friend'} and you will no longer be able to use it.`
                  )
                }}
              </p>
              <p class="text-[10px] text-amber-300/80">
                {{
                  localeStore.t(
                    'Lưu ý: Mỗi tài khoản chỉ giữ tối đa 1 vé chưa dùng cùng lúc (bạn bè đang có sẵn vé cần sử dụng trước khi nhận vé mới).',
                    'Note: Each account can hold at most 1 unused ticket at a time (recipients holding an unused ticket must redeem it first).'
                  )
                }}
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div class="pt-3 border-t border-backrooms-border flex items-center justify-end gap-2.5">
            <button
              type="button"
              :disabled="isSubmitting"
              @click="emit('close')"
              class="px-3.5 py-2 border border-backrooms-border bg-backrooms-surface text-gray-300 hover:text-white transition cursor-pointer disabled:opacity-50"
            >
              {{ localeStore.t('HỦY BỎ', 'CANCEL') }}
            </button>
            <button
              type="submit"
              :disabled="!canSubmit"
              class="px-4 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
              <Gift v-else class="w-3.5 h-3.5" />
              <span>
                {{
                  isSubmitting
                    ? localeStore.t('ĐANG CHUYỂN VÉ...', 'SENDING TICKET...')
                    : localeStore.t('XÁC NHẬN TẶNG VÉ', 'CONFIRM SEND TICKET')
                }}
              </span>
            </button>
          </div>
        </template>
      </form>
    </div>
  </RetroModal>
</template>
