<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Ticket, Copy, Check, CheckCircle2, Gift, Loader2 } from 'lucide-vue-next'
import RetroModal from '../common/RetroModal.vue'
import TerminalAlert from '../common/TerminalAlert.vue'
import { ticketService } from '../../services/ticketService'
import { setStoredAuthUser } from '../../utils/authStorage'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { localizeStoreItem } from '../../data/samples/translations'
import { getApiErrorMessage } from '../../utils/apiErrors'
import { getSkinDefaultImage, handleSkinImageError } from '../../utils/skinImages'
import type { StoreItem } from '../../types/store'
import type { MyTicketKeyResponse, RedeemTicketResponse } from '../../types/ticket'

const props = defineProps<{
  isOpen: boolean
  skins: StoreItem[]
  myKey?: MyTicketKeyResponse | null
  initialCode?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'redeemed', result: RedeemTicketResponse): void
}>()

const authStore = useAuthStore()
const localeStore = useLocaleStore()

const codeInput = ref('')
const selectedItemKey = ref('')
const isSubmitting = ref(false)
const errorMessage = ref('')
const redeemedResult = ref<RedeemTicketResponse | null>(null)
const copiedCode = ref(false)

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

const lockedTargetItemKey = computed(() => {
  const held = props.myKey
  if (!held?.hasKey || !held.code || !held.targetItemKey) return null
  if (codeInput.value.trim().toUpperCase() === held.code.trim().toUpperCase()) {
    return held.targetItemKey.trim().toLowerCase()
  }
  return null
})

const lockedTargetSkin = computed(() => {
  if (!lockedTargetItemKey.value) return null
  return (
    localizedSkins.value.find(s => (s.itemKey || '').trim().toLowerCase() === lockedTargetItemKey.value) || null
  )
})

const resetModalState = () => {
  errorMessage.value = ''
  redeemedResult.value = null
  const seedCode = props.initialCode || (props.myKey?.hasKey && props.myKey.code ? props.myKey.code : '')
  codeInput.value = seedCode
  if (props.myKey?.hasKey && props.myKey.targetItemKey && seedCode === props.myKey.code) {
    selectedItemKey.value = props.myKey.targetItemKey.trim().toLowerCase()
  } else {
    selectedItemKey.value = eligibleSkins.value[0]?.itemKey || ''
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      resetModalState()
    }
  }
)

watch(lockedTargetItemKey, (locked) => {
  if (locked) {
    selectedItemKey.value = locked
  }
})

const useHeldKey = () => {
  if (!props.myKey?.code) return
  codeInput.value = props.myKey.code
  if (props.myKey.targetItemKey) {
    selectedItemKey.value = props.myKey.targetItemKey.trim().toLowerCase()
  }
}

const copyHeldCode = async () => {
  if (!props.myKey?.code) return
  try {
    await navigator.clipboard.writeText(props.myKey.code)
    copiedCode.value = true
    setTimeout(() => {
      copiedCode.value = false
    }, 1800)
  } catch {
    // Ignore clipboard failure
  }
}

const handleRedeem = async () => {
  if (isSubmitting.value) return
  errorMessage.value = ''

  const cleanCode = codeInput.value.trim().toUpperCase()
  if (cleanCode.length < 4) {
    errorMessage.value = localeStore.t(
      'Vui lòng nhập mã quà tặng hợp lệ (định dạng XXXX-XXXX).',
      'Please enter a valid gift code (format XXXX-XXXX).'
    )
    return
  }

  const chosenItemKey = lockedTargetItemKey.value || selectedItemKey.value.trim()
  if (!chosenItemKey && !lockedTargetItemKey.value) {
    errorMessage.value = localeStore.t(
      'Vui lòng chọn trang phục bạn muốn đổi.',
      'Please select a character skin to redeem.'
    )
    return
  }

  isSubmitting.value = true
  try {
    const res = await ticketService.redeemTicket({
      code: cleanCode,
      itemKey: chosenItemKey || undefined
    })

    if (res.data) {
      redeemedResult.value = res.data
      if (authStore.user && Array.isArray(res.data.ownedItemKeys)) {
        authStore.user.ownedItemKeys = [...res.data.ownedItemKeys]
        setStoredAuthUser(authStore.user)
      } else if (res.data.itemKey) {
        authStore.addPurchasedItem(res.data.itemKey)
      }
      emit('redeemed', res.data)
    }
  } catch (err: any) {
    errorMessage.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể đổi mã quà tặng. Vui lòng kiểm tra lại mã và trang phục đã chọn.',
      'Failed to redeem gift code. Please verify your code and selected skin.'
    )
  } finally {
    isSubmitting.value = false
  }
}

const redeemedSkinName = computed(() => {
  if (!redeemedResult.value) return ''
  const key = redeemedResult.value.itemKey.trim().toLowerCase()
  const match = localizedSkins.value.find(s => (s.itemKey || '').trim().toLowerCase() === key)
  return match?.name || redeemedResult.value.itemKey
})
</script>

<template>
  <RetroModal
    :is-open="isOpen"
    :title="localeStore.t('ĐỔI MÃ QUÀ TẶNG NHẬN TRANG PHỤC', 'REDEEM REWARD TICKET')"
    :subtitle="localeStore.t('Nhập mã XXXX-XXXX để mở khóa trang phục miễn phí vào tủ đồ tài khoản', 'Enter your XXXX-XXXX gift code to permanently unlock a character skin')"
    max-width="max-w-[94vw] sm:max-w-lg md:max-w-xl"
    @close="emit('close')"
  >
    <div class="space-y-4 text-xs font-mono">
      <!-- TRẠNG THÁI ĐỔI THÀNH CÔNG -->
      <div v-if="redeemedResult" class="text-center space-y-4 py-4">
        <div class="w-14 h-14 mx-auto rounded-full bg-emerald-950 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 shadow-xl">
          <CheckCircle2 class="w-9 h-9" />
        </div>
        <div class="space-y-1.5">
          <h3 class="text-lg font-bold text-white font-classic tracking-wider">
            {{ localeStore.t('ĐỔI TRANG PHỤC THÀNH CÔNG!', 'SKIN REDEEMED SUCCESSFULLY!') }}
          </h3>
          <p class="text-xs text-gray-300 leading-relaxed">
            {{ localeStore.t('Trang phục', 'Character skin') }}
            <strong class="text-backrooms-yellow">{{ redeemedSkinName }}</strong>
            {{ localeStore.t('đã được mở khóa và đồng bộ vào tài khoản của bạn.', 'has been unlocked and synced to your inventory.') }}
          </p>
          <span class="text-[11px] text-emerald-400 block">
            {{ localeStore.t('MÃ ĐÃ SỬ DỤNG:', 'REDEEMED CODE:') }} {{ redeemedResult.code }}
          </span>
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

      <!-- FORM NHẬP MÃ -->
      <form v-else @submit.prevent="handleRedeem" class="space-y-4">
        <!-- Gợi ý mã đang giữ từ GET /api/tickets/my-key -->
        <div
          v-if="myKey?.hasKey && myKey.code"
          class="p-3 bg-emerald-950/30 border border-emerald-500/60 flex flex-wrap items-center justify-between gap-2"
        >
          <div class="flex items-center gap-2 min-w-0">
            <Gift class="w-4 h-4 text-emerald-400 shrink-0" />
            <div class="min-w-0">
              <span class="text-[10px] text-emerald-300 uppercase block">
                {{ localeStore.t('BẠN ĐANG GIỮ 1 MÃ QUÀ TẶNG CHƯA SỬ DỤNG:', 'YOU HAVE 1 UNUSED GIFT CODE:') }}
              </span>
              <span class="text-sm font-bold text-backrooms-yellow tracking-widest">{{ myKey.code }}</span>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              @click="copyHeldCode"
              class="px-2 py-1 border border-backrooms-border bg-black/60 hover:border-backrooms-yellow text-gray-300 hover:text-backrooms-yellow transition cursor-pointer inline-flex items-center gap-1"
            >
              <Check v-if="copiedCode" class="w-3 h-3 text-emerald-400" />
              <Copy v-else class="w-3 h-3" />
              <span>{{ copiedCode ? localeStore.t('Đã chép', 'Copied') : localeStore.t('Chép', 'Copy') }}</span>
            </button>
            <button
              type="button"
              @click="useHeldKey"
              class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-black font-bold transition cursor-pointer"
            >
              {{ localeStore.t('Dùng mã này', 'Use Code') }}
            </button>
          </div>
        </div>

        <TerminalAlert v-if="errorMessage" type="error" :message="errorMessage" />

        <!-- Ô nhập mã XXXX-XXXX -->
        <div class="space-y-1.5">
          <label class="block text-gray-300 uppercase font-bold">
            {{ localeStore.t('MÃ QUÀ TẶNG (XXXX-XXXX) *:', 'REWARD CODE (XXXX-XXXX) *:') }}
          </label>
          <div class="relative">
            <Ticket class="w-4 h-4 text-backrooms-yellow absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="codeInput"
              type="text"
              maxlength="32"
              :placeholder="localeStore.t('VD: ABCD-EFGH', 'e.g. ABCD-EFGH')"
              class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-3 py-2.5 text-sm font-mono uppercase tracking-widest font-bold text-backrooms-yellow focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
              required
            />
          </div>
        </div>

        <!-- Chọn trang phục (Khóa cứng nếu mã có targetItemKey, hoặc cho chọn skin active chưa sở hữu) -->
        <div class="space-y-2">
          <label class="block text-gray-300 uppercase font-bold">
            {{
              lockedTargetItemKey
                ? localeStore.t('TRANG PHỤC CHỈ ĐỊNH THEO MÃ:', 'TARGET SKIN LOCKED BY CODE:')
                : localeStore.t('CHỌN TRANG PHỤC MUỐN ĐỔI *:', 'SELECT SKIN TO UNLOCK *:')
            }}
          </label>

          <!-- Trường hợp mã chỉ định sẵn targetItemKey -->
          <div
            v-if="lockedTargetItemKey"
            class="p-3 border border-backrooms-yellow bg-black/60 flex items-center gap-3"
          >
            <div class="w-12 h-16 bg-black border border-backrooms-border overflow-hidden shrink-0 flex items-center justify-center">
              <img
                v-if="lockedTargetSkin && getSkinDefaultImage(lockedTargetSkin)"
                :src="getSkinDefaultImage(lockedTargetSkin)"
                :alt="lockedTargetSkin.name"
                class="w-full h-full object-cover"
                @error="handleSkinImageError"
              />
              <Ticket v-else class="w-5 h-5 text-backrooms-yellow" />
            </div>
            <div class="min-w-0">
              <div class="text-sm font-bold text-white truncate">
                {{ lockedTargetSkin?.name || lockedTargetItemKey }}
              </div>
              <div class="text-[11px] text-backrooms-yellow font-mono">{{ lockedTargetItemKey }}</div>
              <div class="text-[10px] text-gray-400 mt-0.5">
                {{ localeStore.t('Mã này chỉ áp dụng đổi trang phục trên.', 'This ticket is bound to this skin.') }}
              </div>
            </div>
          </div>

          <!-- Trường hợp chọn tự do trong các skin active chưa sở hữu -->
          <div v-else-if="eligibleSkins.length > 0" class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto retro-scrollbar pr-1">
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
            :disabled="isSubmitting || (!lockedTargetItemKey && eligibleSkins.length === 0)"
            class="px-4 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
            <Ticket v-else class="w-3.5 h-3.5" />
            <span>
              {{
                isSubmitting
                  ? localeStore.t('ĐANG XÁC MINH MÃ...', 'REDEEMING...')
                  : localeStore.t('XÁC NHẬN ĐỔI TRANG PHỤC', 'REDEEM SKIN')
              }}
            </span>
          </button>
        </div>
      </form>
    </div>
  </RetroModal>
</template>

