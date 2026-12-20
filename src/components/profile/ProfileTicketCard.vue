<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Ticket, Gift, RefreshCw, Send } from 'lucide-vue-next'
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
const redeemTicketId = ref<string | null>(null)
const ticketPendingGift = ref<MyTicketItem | null>(null)
const giftSuccessMessage = ref('')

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

const openRedeemForTicket = (ticket: MyTicketItem) => {
  redeemTicketId.value = ticket.ticketId || null
  isRedeemModalOpen.value = true
}

const handleRedeemed = async (result: RedeemTicketResponse) => {
  emit('redeemed', result)
  await Promise.all([loadTicketData(), friendsStore.fetchMyTickets()])
}

const handleTransferred = async (result: SendTicketToFriendResponse) => {
  giftSuccessMessage.value = localeStore.t(
    `Đã tặng thành công 1 Vé Đổi Nhân Vật cho bạn bè ${result.toUsername}.`,
    `Successfully sent 1 Reward Ticket to ${result.toUsername}.`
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
          {{ localeStore.t('KHO VÉ ĐỔI NHÂN VẬT', 'REWARD TICKETS') }}
        </h2>
        <span class="px-2 py-0.5 bg-backrooms-dark border border-backrooms-border text-xs font-mono text-backrooms-yellow font-bold">
          {{ myTickets.length }}
        </span>
      </div>

      <button
        type="button"
        @click="loadTicketData"
        :disabled="isLoading"
        class="flex items-center gap-1.5 px-3 py-1.5 bg-backrooms-surface border border-backrooms-border hover:border-backrooms-yellow text-gray-300 hover:text-backrooms-yellow text-xs font-mono uppercase transition cursor-pointer disabled:opacity-50"
        :title="localeStore.t('Làm mới kho vé', 'Refresh tickets')"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
        <span>{{ localeStore.t('LÀM MỚI', 'REFRESH') }}</span>
      </button>
    </div>

    <TerminalAlert v-if="giftSuccessMessage" type="success" :message="giftSuccessMessage" />

    <!-- Trạng thái đang tải -->
    <div v-if="isLoading" class="p-5 border border-backrooms-border bg-black/40 text-xs font-mono text-gray-400">
      {{ localeStore.t('Đang kiểm tra kho Vé Đổi Nhân Vật của tài khoản...', 'Checking your Reward Tickets...') }}
    </div>

    <!-- Danh sách Vé đang sở hữu (TUYỆT ĐỐI không hiển thị code hay nút Copy) -->
    <div v-else-if="myTickets.length > 0" class="space-y-3">
      <div
        v-for="(ticket, idx) in myTickets"
        :key="ticket.ticketId || idx"
        class="border-2 border-emerald-500/70 bg-emerald-950/20 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 font-mono"
      >
        <div class="space-y-2">
          <div class="flex flex-wrap items-center gap-2 text-xs text-emerald-300 font-bold uppercase">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>{{ localeStore.t('VÉ ĐỔI NHÂN VẬT KHẢ DỤNG', 'AVAILABLE REWARD TICKET') }}</span>
            <span
              v-if="ticket.giftedByUsername"
              class="px-2 py-0.5 bg-amber-950/70 border border-amber-500/60 text-amber-300 text-[10px] font-bold"
            >
              {{ localeStore.t(`Nhận từ ${ticket.giftedByUsername}`, `Received from ${ticket.giftedByUsername}`) }}
            </span>
          </div>

          <div class="flex items-center gap-2.5 text-white font-bold text-sm sm:text-base">
            <Ticket class="w-5 h-5 text-backrooms-yellow shrink-0" />
            <span>
              {{ localeStore.t('Vé Đổi Nhân Vật', 'Reward Ticket') }}
              <span v-if="myTickets.length > 1" class="text-backrooms-yellow">#{{ idx + 1 }}</span>
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-4 text-[11px] text-gray-400">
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

        <!-- Đúng 2 nút hành động: Dùng đổi nhân vật & Tặng bạn bè -->
        <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            @click="openRedeemForTicket(ticket)"
            class="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shadow-lg inline-flex items-center gap-1.5"
          >
            <Gift class="w-4 h-4" />
            <span>{{ localeStore.t('DÙNG ĐỔI NHÂN VẬT', 'REDEEM SKIN') }}</span>
          </button>

          <button
            type="button"
            @click="ticketPendingGift = ticket"
            class="px-4 py-2.5 border border-backrooms-yellow bg-backrooms-dark hover:bg-backrooms-yellow hover:text-black text-backrooms-yellow font-bold text-xs uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <Send class="w-3.5 h-3.5" />
            <span>{{ localeStore.t('TẶNG BẠN BÈ', 'GIFT TO FRIEND') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Trạng thái 0 vé -->
    <div
      v-else
      class="border border-dashed border-backrooms-border bg-black/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs"
    >
      <div class="space-y-1">
        <div class="text-gray-200 font-bold uppercase">
          {{ localeStore.t('HIỆN CHƯA CÓ VÉ ĐỔI NHÂN VẬT NÀO', 'NO REWARD TICKETS AVAILABLE') }}
        </div>
        <p class="text-[11px] text-gray-400">
          {{ localeStore.t(
            'Bạn có thể nhận Vé Đổi Nhân Vật khi trải nghiệm trong game hoặc được bạn bè chuyển tặng trực tiếp.',
            'You can earn a Reward Ticket in-game or receive one directly from an accepted friend.'
          ) }}
        </p>
      </div>
    </div>

    <RedeemTicketModal
      :is-open="isRedeemModalOpen"
      :skins="catalogSkins"
      :my-tickets="myTickets"
      :initial-ticket-id="redeemTicketId"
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
