<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Ticket, CheckCircle2, Gift, Loader2, AlertTriangle } from 'lucide-vue-next'
import RetroModal from '../common/RetroModal.vue'
import TerminalAlert from '../common/TerminalAlert.vue'
import { ticketService } from '../../services/ticketService'
import { setStoredAuthUser } from '../../utils/authStorage'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { localizeStoreItem } from '../../data/samples/translations'
import { formatDate } from '../../utils/formatters'
import { getApiErrorMessage } from '../../utils/apiErrors'
import { getSkinDefaultImage, handleSkinImageError } from '../../utils/skinImages'
import type { StoreItem } from '../../types/store'
import type { MyTicketItem, RedeemTicketResponse } from '../../types/ticket'

const props = defineProps<{
  isOpen: boolean
  skins: StoreItem[]
  myTickets?: MyTicketItem[]
  initialItemKey?: string
  initialTicketId?: string | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'redeemed', result: RedeemTicketResponse): void
}>()

const authStore = useAuthStore()
const localeStore = useLocaleStore()

const selectedItemKey = ref('')
const selectedTicketId = ref('')
const isSubmitting = ref(false)
const errorMessage = ref('')
const redeemedResult = ref<RedeemTicketResponse | null>(null)

const ownedKeySet = computed(() => {
  const keys = authStore.user?.ownedItemKeys || []
  return new Set(keys.map(k => (k || '').trim().toLowerCase()).filter(Boolean))
})

const localizedSkins = computed(() =>
  (props.skins || []).map(s => localizeStoreItem(s, localeStore.locale))
)

const eligibleSkins = computed(() =>
  localizedSkins.value.filter(s => {
    const key = (s.itemKey || '').trim().toLowerCase()
    const isActive = (s.status || 'active').toLowerCase() === 'active'
    return Boolean(key) && key !== 'kane' && isActive && !s.owned && !ownedKeySet.value.has(key)
  })
)

const availableTickets = computed<MyTicketItem[]>(() => props.myTickets || [])
const hasAvailableTicket = computed(() => availableTickets.value.length > 0)

const activeSelectedSkin = computed(() => {
  const target = selectedItemKey.value.trim().toLowerCase()
  return eligibleSkins.value.find(s => (s.itemKey || '').trim().toLowerCase() === target) || null
})

const resetModalState = () => {
  errorMessage.value = ''
  redeemedResult.value = null

  const requestedTicketId = (props.initialTicketId || '').trim()
  const matchedTicket = requestedTicketId
    ? availableTickets.value.find(t => t.ticketId === requestedTicketId)
    : null
  selectedTicketId.value = matchedTicket?.ticketId || availableTickets.value[0]?.ticketId || ''

  const requestedKey = (props.initialItemKey || '').trim().toLowerCase()
  const matchedSkin = requestedKey
    ? eligibleSkins.value.find(s => (s.itemKey || '').trim().toLowerCase() === requestedKey)
    : null
  selectedItemKey.value = matchedSkin?.itemKey || eligibleSkins.value[0]?.itemKey || ''
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      resetModalState()
    }
  }
)

const handleRedeem = async () => {
  if (isSubmitting.value) return
  errorMessage.value = ''

  if (!hasAvailableTicket.value) {
    errorMessage.value = localeStore.t(
      'Bạn hiện không có Vé Đổi Nhân Vật nào khả dụng. Hãy nhận vé trong game hoặc từ bạn bè.',
      'You currently have no available Reward Tickets. Earn one in-game or receive one from a friend.'
    )
    return
  }

  const chosenItemKey = selectedItemKey.value.trim()
  if (!chosenItemKey) {
    errorMessage.value = localeStore.t(
      'Vui lòng chọn nhân vật bạn muốn đổi.',
      'Please select a character skin to redeem.'
    )
    return
  }

  isSubmitting.value = true
  try {
    const res = await ticketService.redeemTicket({
      itemKey: chosenItemKey,
      ticketId: selectedTicketId.value || undefined
    })

    if (res.data) {
      redeemedResult.value = res.data
      const unlockedKey = res.data.redeemedItemKey || res.data.itemKey || chosenItemKey
      if (authStore.user && Array.isArray(res.data.ownedItemKeys)) {
        authStore.user.ownedItemKeys = [...res.data.ownedItemKeys]
        setStoredAuthUser(authStore.user)
      } else if (unlockedKey) {
        authStore.addPurchasedItem(unlockedKey)
      }
      emit('redeemed', res.data)
    }
  } catch (err: any) {
    errorMessage.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể đổi nhân vật bằng Vé lúc này. Vui lòng thử lại.',
      'Unable to redeem skin with your ticket right now. Please try again.'
    )
  } finally {
    isSubmitting.value = false
  }
}

const redeemedSkinName = computed(() => {
  if (!redeemedResult.value) return ''
  const rawKey = redeemedResult.value.redeemedItemKey || redeemedResult.value.itemKey || selectedItemKey.value
  const key = rawKey.trim().toLowerCase()
  const match = localizedSkins.value.find(s => (s.itemKey || '').trim().toLowerCase() === key)
  return match?.name || rawKey
})
</script>

<template>
  <RetroModal
    :is-open="isOpen"
    :title="localeStore.t('ĐỔI NHÂN VẬT BẰNG VÉ', 'REDEEM SKIN WITH TICKET')"
    :subtitle="localeStore.t('Sử dụng trực tiếp Vé Đổi Nhân Vật trong tài khoản để mở khóa trang phục miễn phí', 'Use a Reward Ticket directly from your account to unlock any active unowned skin')"
    max-width="max-w-[94vw] sm:max-w-lg md:max-w-xl"
    @close="!isSubmitting && emit('close')"
  >
    <div class="space-y-4 text-xs font-mono">
      <!-- TRẠNG THÁI ĐỔI THÀNH CÔNG (KHÔNG HIỂN THỊ CODE) -->
      <div v-if="redeemedResult" class="text-center space-y-4 py-4">
        <div class="w-14 h-14 mx-auto rounded-full bg-emerald-950 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 shadow-xl">
          <CheckCircle2 class="w-9 h-9" />
        </div>
        <div class="space-y-1.5">
          <h3 class="text-lg font-bold text-white font-classic tracking-wider">
            {{ localeStore.t('ĐỔI NHÂN VẬT THÀNH CÔNG!', 'SKIN REDEEMED SUCCESSFULLY!') }}
          </h3>
          <p class="text-xs text-gray-300 leading-relaxed">
            {{ localeStore.t('Nhân vật', 'Character skin') }}
            <strong class="text-backrooms-yellow">{{ redeemedSkinName }}</strong>
            {{ localeStore.t('đã được mở khóa và đồng bộ vào tủ đồ tài khoản của bạn.', 'has been unlocked and synced to your inventory.') }}
          </p>
          <p
            v-if="typeof redeemedResult.remainingTicketCount === 'number'"
            class="text-[11px] text-emerald-400"
          >
            {{ localeStore.t('Số vé còn lại:', 'Remaining tickets:') }}
            <strong>{{ redeemedResult.remainingTicketCount }}</strong>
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

      <!-- FORM XÁC NHẬN ĐỔI NHÂN VẬT TRỰC TIẾP BẰNG VÉ -->
      <form v-else @submit.prevent="handleRedeem" class="space-y-4">
        <!-- Trạng thái số vé hiện có trong tài khoản -->
        <div
          v-if="hasAvailableTicket"
          class="p-3 bg-emerald-950/30 border border-emerald-500/60 space-y-2"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 text-emerald-300 font-bold uppercase text-[11px]">
              <Gift class="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {{
                  localeStore.t(
                    `BẠN ĐANG CÓ ${availableTickets.length} VÉ ĐỔI NHÂN VẬT KHẢ DỤNG`,
                    `YOU HAVE ${availableTickets.length} AVAILABLE REWARD TICKET(S)`
                  )
                }}
              </span>
            </div>
            <span class="px-2 py-0.5 bg-black/60 border border-emerald-500/50 text-backrooms-yellow font-bold text-[11px]">
              1 {{ localeStore.t('vé / lượt đổi', 'ticket / redeem') }}
            </span>
          </div>

          <!-- Thông tin vé sẽ dùng (hoặc chọn nếu giữ > 1 vé) -->
          <div class="space-y-1.5">
            <button
              v-for="(t, idx) in availableTickets"
              :key="t.ticketId || idx"
              type="button"
              @click="selectedTicketId = t.ticketId"
              class="w-full px-2.5 py-2 border text-left transition cursor-pointer flex items-center justify-between gap-2 text-[11px]"
              :class="
                selectedTicketId === t.ticketId || availableTickets.length === 1
                  ? 'border-backrooms-yellow bg-backrooms-yellow/10 text-white'
                  : 'border-backrooms-border bg-black/50 text-gray-300 hover:border-gray-500'
              "
            >
              <div class="flex items-center gap-2 min-w-0">
                <Ticket class="w-3.5 h-3.5 text-backrooms-yellow shrink-0" />
                <span class="font-bold truncate">
                  {{ localeStore.t('Vé Đổi Nhân Vật', 'Reward Ticket') }}
                  <span v-if="availableTickets.length > 1">#{{ idx + 1 }}</span>
                </span>
                <span
                  v-if="t.giftedByUsername"
                  class="px-1.5 py-0.5 bg-amber-950/70 border border-amber-500/50 text-amber-300 text-[10px] shrink-0"
                >
                  {{ localeStore.t(`Nhận từ ${t.giftedByUsername}`, `From ${t.giftedByUsername}`) }}
                </span>
              </div>
              <span v-if="t.giftedAt || t.claimedAt" class="text-[10px] text-gray-400 shrink-0">
                {{ formatDate(t.giftedAt || t.claimedAt, '') }}
              </span>
            </button>
          </div>
        </div>

        <div
          v-else
          class="p-3.5 bg-amber-950/35 border border-amber-500/60 text-amber-200 flex items-start gap-2.5 text-[11px] leading-relaxed"
        >
          <AlertTriangle class="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div class="space-y-1">
            <div class="font-bold uppercase text-amber-300">
              {{ localeStore.t('BẠN HIỆN CÓ 0 VÉ ĐỔI NHÂN VẬT', 'YOU CURRENTLY HAVE 0 REWARD TICKETS') }}
            </div>
            <p>
              {{
                localeStore.t(
                  'Hãy nhặt Vé Đổi Nhân Vật trong game hoặc nhận tặng trực tiếp từ bạn bè để đổi miễn phí bất kỳ trang phục nào dưới đây.',
                  'Earn a Reward Ticket in-game or receive one from an accepted friend to unlock any active skin below for free.'
                )
              }}
            </p>
          </div>
        </div>

        <TerminalAlert v-if="errorMessage" type="error" :message="errorMessage" />

        <!-- Chọn nhân vật tự do trong các skin active chưa sở hữu -->
        <div class="space-y-2">
          <label class="block text-gray-300 uppercase font-bold">
            {{ localeStore.t('CHỌN NHÂN VẬT MUỐN ĐỔI *:', 'SELECT CHARACTER SKIN TO UNLOCK *:') }}
          </label>

          <div v-if="eligibleSkins.length > 0" class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto retro-scrollbar pr-1">
            <button
              v-for="skin in eligibleSkins"
              :key="skin.itemKey"
              type="button"
              @click="selectedItemKey = skin.itemKey"
              class="p-2 border text-left transition cursor-pointer flex items-center gap-2"
              :class="
                selectedItemKey === skin.itemKey
                  ? 'border-backrooms-yellow bg-backrooms-yellow/15 text-white'
                  : 'border-backrooms-border bg-black/50 text-gray-300 hover:border-gray-500'
              "
            >
              <div class="w-9 h-12 bg-black border border-backrooms-border overflow-hidden shrink-0">
                <img
                  v-if="getSkinDefaultImage(skin)"
                  :src="getSkinDefaultImage(skin)"
                  :alt="skin.name"
                  class="w-full h-full object-cover object-top"
                  @error="handleSkinImageError"
                />
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-[11px] font-bold truncate">{{ skin.name }}</div>
                <div class="text-[10px] text-gray-400 truncate">{{ skin.itemKey }}</div>
              </div>
            </button>
          </div>

          <div
            v-else
            class="p-3 border border-dashed border-backrooms-border bg-black/40 text-gray-400 text-center text-[11px]"
          >
            {{ localeStore.t(
              'Bạn đã sở hữu toàn bộ trang phục đang mở bán hoặc chưa có trang phục khả dụng.',
              'You already own all currently active skins or none are available.'
            ) }}
          </div>
        </div>

        <!-- Tóm tắt xác nhận trước khi bấm đổi -->
        <div
          v-if="hasAvailableTicket && activeSelectedSkin"
          class="p-2.5 border border-backrooms-border bg-black/50 text-[11px] text-gray-300"
        >
          {{ localeStore.t('Xác nhận tiêu hao 1 Vé Đổi Nhân Vật để mở khóa vĩnh viễn:', 'Confirm consuming 1 Reward Ticket to permanently unlock:') }}
          <strong class="text-backrooms-yellow ml-1">{{ activeSelectedSkin.name }}</strong>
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
            :disabled="isSubmitting || !hasAvailableTicket || eligibleSkins.length === 0"
            class="px-4 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
            <Ticket v-else class="w-3.5 h-3.5" />
            <span>
              {{
                isSubmitting
                  ? localeStore.t('ĐANG ĐỔI NHÂN VẬT...', 'REDEEMING...')
                  : localeStore.t('XÁC NHẬN ĐỔI BẰNG VÉ', 'CONFIRM REDEEM WITH TICKET')
              }}
            </span>
          </button>
        </div>
      </form>
    </div>
  </RetroModal>
</template>
