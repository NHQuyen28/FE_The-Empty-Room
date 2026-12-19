<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Ticket, Copy, Check, Gift, RefreshCw, Send } from 'lucide-vue-next'
import { ticketService } from '../../services/ticketService'
import { useAuthStore } from '../../stores/auth'
import { useStoreStore } from '../../stores/store'
import { useFriendsStore } from '../../stores/friends'
import { useLocaleStore } from '../../stores/locale'
import { formatDate } from '../../utils/formatters'
import { isLocalhost } from '../../utils/env'
import RedeemTicketModal from '../store/RedeemTicketModal.vue'
import SendTicketToFriendModal from '../friends/SendTicketToFriendModal.vue'
import TerminalAlert from '../common/TerminalAlert.vue'
import type {
  MyTicketItem,
  MyTicketKeyResponse,
  RedeemTicketResponse,
  SendTicketToFriendResponse
} from '../../types/ticket'
import type { StoreItem } from '../../types/store'

const emit = defineEmits<{
  (e: 'redeemed', result: RedeemTicketResponse): void
}>()

const authStore = useAuthStore()
const storeStore = useStoreStore()
const friendsStore = useFriendsStore()
const localeStore = useLocaleStore()

const myTickets = ref<MyTicketItem[]>([])
const catalogSkins = ref<StoreItem[]>([])
const isLoading = ref(true)
const isRedeemModalOpen = ref(false)
const redeemInitialCode = ref('')
const ticketPendingGift = ref<MyTicketItem | null>(null)
const copiedCode = ref<string | null>(null)
const giftSuccessMessage = ref('')

const primaryMyKey = computed<MyTicketKeyResponse | null>(() => {
  const first = myTickets.value[0]
  if (!first) return { hasKey: false, status: 'NO_KEY' }
  return {
    hasKey: true,
    status: 'HAS_UNUSED_KEY',
    code: first.code,
    claimedAt: first.claimedAt || null,
    giftedByUsername: first.giftedByUsername || null,
    giftedAt: first.giftedAt || null
  }
})

const loadTicketData = async () => {
  if (!authStore.isAuthenticated || (isLocalhost() && authStore.token === 'demo-localhost-token')) {
    myTickets.value = []
    isLoading.value = false
    return
  }

  isLoading.value = true
  try {
    const [ticketsList, skins] = await Promise.all([
      ticketService.getMyTickets().catch(() => []),
      storeStore.fetchSkins().catch(() => [])
    ])
    myTickets.value = ticketsList || []
    catalogSkins.value = skins || []
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadTicketData()
})

const copyCode = async (code: string) => {
  if (!code) return
  try {
    await navigator.clipboard.writeText(code)
    copiedCode.value = code
    setTimeout(() => {
      if (copiedCode.value === code) copiedCode.value = null
    }, 1800)
  } catch {
    // Ignore clipboard error
  }
}

const openRedeemWithCode = (code: string = '') => {
  redeemInitialCode.value = code
  isRedeemModalOpen.value = true
}

const handleRedeemed = async (result: RedeemTicketResponse) => {
  emit('redeemed', result)
  await Promise.all([loadTicketData(), friendsStore.fetchMyTickets()])
}

const handleTransferred = async (result: SendTicketToFriendResponse) => {
  giftSuccessMessage.value = localeStore.t(
    `Đã tặng thành công mã quà tặng ${result.code} cho bạn bè ${result.toUsername}.`,
    `Successfully gifted ticket ${result.code} to ${result.toUsername}.`
  )
  await Promise.all([loadTicketData(), friendsStore.fetchMyTickets()])
}
</script>

<template>
  <div class="p-6 sm:p-8 space-y-5 font-terminal border-t-2 border-backrooms-border">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-backrooms-border pb-4">
      <div class="flex items-center gap-2">
        <Ticket class="w-5 h-5 text-backrooms-yellow" />
        <h2 class="text-base sm:text-lg font-bold text-white uppercase tracking-wider font-classic">
          {{ localeStore.t('MÃ QUÀ TẶNG & ĐỔI TRANG PHỤC', 'REWARD TICKET & GIFT CODE') }}
        </h2>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="loadTicketData"
          :disabled="isLoading"
          class="p-2 bg-backrooms-surface border border-backrooms-border hover:border-backrooms-yellow text-gray-300 hover:text-backrooms-yellow transition cursor-pointer disabled:opacity-50"
          :title="localeStore.t('Làm mới trạng thái mã', 'Refresh ticket status')"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
        </button>

        <button
          type="button"
          @click="openRedeemWithCode('')"
          class="flex items-center gap-2 px-4 py-2 bg-backrooms-yellow hover:bg-white text-black text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer shadow"
        >
          <Gift class="w-4 h-4" />
          <span>{{ localeStore.t('NHẬP MÃ ĐỔI TRANG PHỤC', 'REDEEM GIFT CODE') }}</span>
        </button>
      </div>
    </div>

    <TerminalAlert v-if="giftSuccessMessage" type="success" :message="giftSuccessMessage" />

    <!-- Nội dung trạng thái mã đang giữ -->
    <div v-if="isLoading" class="p-5 border border-backrooms-border bg-black/40 text-xs font-mono text-gray-400">
      {{ localeStore.t('Đang kiểm tra mã quà tặng của tài khoản...', 'Checking your reward ticket status...') }}
    </div>

    <div v-else-if="myTickets.length > 0" class="space-y-3">
      <div
        v-for="ticket in myTickets"
        :key="ticket.ticketId || ticket.code"
        class="border-2 border-emerald-500/70 bg-emerald-950/20 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 font-mono"
      >
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center gap-2 text-xs text-emerald-300 font-bold uppercase">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>{{ localeStore.t('BẠN ĐANG GIỮ MÃ QUÀ TẶNG CHƯA SỬ DỤNG', 'YOU HOLD AN UNUSED REWARD TICKET') }}</span>
            <span
              v-if="ticket.giftedByUsername"
              class="px-2 py-0.5 bg-amber-950/70 border border-amber-500/60 text-amber-300 text-[10px] font-bold"
            >
              {{ localeStore.t(`Nhận từ ${ticket.giftedByUsername}`, `Received from ${ticket.giftedByUsername}`) }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <span class="px-3.5 py-1.5 bg-black/80 border border-backrooms-yellow text-backrooms-yellow text-lg sm:text-xl font-extrabold tracking-widest select-all">
              {{ ticket.code }}
            </span>
            <button
              type="button"
              @click="copyCode(ticket.code)"
              class="px-3 py-1.5 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow text-xs font-bold uppercase transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <Check v-if="copiedCode === ticket.code" class="w-3.5 h-3.5 text-emerald-400" />
              <Copy v-else class="w-3.5 h-3.5" />
              <span>{{ copiedCode === ticket.code ? localeStore.t('ĐÃ SAO CHÉP', 'COPIED') : localeStore.t('SAO CHÉP MÃ', 'COPY CODE') }}</span>
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-4 text-[11px] text-gray-400 pt-1">
            <span v-if="ticket.giftedAt || ticket.claimedAt">
              {{ localeStore.t('Nhận lúc:', 'Received at:') }}
              <strong class="text-gray-200">{{ formatDate(ticket.giftedAt || ticket.claimedAt, '--') }}</strong>
            </span>
            <span>
              {{ localeStore.t('Áp dụng:', 'Redeemable for:') }}
              <strong class="text-backrooms-yellow">
                {{ localeStore.t('Tự chọn bất kỳ nhân vật đang mở bán trong Cửa hàng', 'Any active character skin in the Store') }}
              </strong>
            </span>
          </div>
        </div>

        <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            @click="ticketPendingGift = ticket"
            class="px-4 py-2.5 border border-backrooms-yellow bg-backrooms-dark hover:bg-backrooms-yellow hover:text-black text-backrooms-yellow font-bold text-xs uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <Send class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('TẶNG BẠN BÈ', 'GIFT TO FRIEND') }}</span>
          </button>

          <button
            type="button"
            @click="openRedeemWithCode(ticket.code)"
            class="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg"
          >
            {{ localeStore.t('SỬ DỤNG MÃ NGAY', 'REDEEM NOW') }}
          </button>
        </div>
      </div>
    </div>

    <div
      v-else
      class="border border-dashed border-backrooms-border bg-black/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs"
    >
      <div class="space-y-1">
        <div class="text-gray-200 font-bold uppercase">
          {{ localeStore.t('HIỆN CHƯA CÓ MÃ QUÀ TẶNG NÀO ĐANG LƯU GIỮ', 'NO UNUSED REWARD TICKET HELD') }}
        </div>
        <p class="text-[11px] text-gray-400">
          {{ localeStore.t(
            'Nếu bạn nhận được mã XXXX-XXXX từ sự kiện, bạn bè hoặc Ban Quản Trị, bấm "Nhập mã đổi trang phục" để kích hoạt.',
            'If you have an XXXX-XXXX gift code from an event, a friend, or admin, click "Redeem Gift Code" to unlock a skin.'
          ) }}
        </p>
      </div>
    </div>

    <RedeemTicketModal
      :is-open="isRedeemModalOpen"
      :skins="catalogSkins"
      :my-key="primaryMyKey"
      :my-tickets="myTickets"
      :initial-code="redeemInitialCode"
      @close="isRedeemModalOpen = false"
      @redeemed="handleRedeemed"
    />

    <SendTicketToFriendModal
      :is-open="!!ticketPendingGift"
      :preset-ticket="ticketPendingGift"
      @close="ticketPendingGift = null"
      @transferred="handleTransferred"
    />
  </div>
</template>
