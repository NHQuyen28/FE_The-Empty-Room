<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Ticket, Copy, Check, Gift, RefreshCw } from 'lucide-vue-next'
import { ticketService } from '../../services/ticketService'
import { useAuthStore } from '../../stores/auth'
import { useStoreStore } from '../../stores/store'
import { useLocaleStore } from '../../stores/locale'
import { formatDate } from '../../utils/formatters'
import { isLocalhost } from '../../utils/env'
import RedeemTicketModal from '../store/RedeemTicketModal.vue'
import type { MyTicketKeyResponse, RedeemTicketResponse } from '../../types/ticket'
import type { StoreItem } from '../../types/store'

const emit = defineEmits<{
  (e: 'redeemed', result: RedeemTicketResponse): void
}>()

const authStore = useAuthStore()
const storeStore = useStoreStore()
const localeStore = useLocaleStore()

const myKey = ref<MyTicketKeyResponse | null>(null)
const catalogSkins = ref<StoreItem[]>([])
const isLoading = ref(true)
const isRedeemModalOpen = ref(false)
const copied = ref(false)

const loadTicketData = async () => {
  if (!authStore.isAuthenticated || (isLocalhost() && authStore.token === 'demo-localhost-token')) {
    myKey.value = { hasKey: false, status: 'NO_KEY' }
    isLoading.value = false
    return
  }

  isLoading.value = true
  try {
    const [keyRes, skins] = await Promise.all([
      ticketService.getMyKey().catch(() => null),
      storeStore.fetchSkins().catch(() => [])
    ])
    myKey.value = keyRes?.data || { hasKey: false, status: 'NO_KEY' }
    catalogSkins.value = skins || []
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadTicketData()
})

const copyCode = async () => {
  if (!myKey.value?.code) return
  try {
    await navigator.clipboard.writeText(myKey.value.code)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    // Ignore clipboard error
  }
}

const handleRedeemed = async (result: RedeemTicketResponse) => {
  emit('redeemed', result)
  await loadTicketData()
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
          @click="isRedeemModalOpen = true"
          class="flex items-center gap-2 px-4 py-2 bg-backrooms-yellow hover:bg-white text-black text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer shadow"
        >
          <Gift class="w-4 h-4" />
          <span>{{ localeStore.t('NHẬP MÃ ĐỔI TRANG PHỤC', 'REDEEM GIFT CODE') }}</span>
        </button>
      </div>
    </div>

    <!-- Nội dung trạng thái mã đang giữ -->
    <div v-if="isLoading" class="p-5 border border-backrooms-border bg-black/40 text-xs font-mono text-gray-400">
      {{ localeStore.t('Đang kiểm tra mã quà tặng của tài khoản...', 'Checking your reward ticket status...') }}
    </div>

    <div
      v-else-if="myKey?.hasKey && myKey.code"
      class="border-2 border-emerald-500/70 bg-emerald-950/20 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 font-mono"
    >
      <div class="space-y-1.5">
        <div class="flex items-center gap-2 text-xs text-emerald-300 font-bold uppercase">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>{{ localeStore.t('BẠN ĐANG GIỮ 1 MÃ QUÀ TẶNG CHƯA SỬ DỤNG', 'YOU HOLD 1 UNUSED REWARD TICKET') }}</span>
        </div>

        <div class="flex flex-wrap items-center gap-3 pt-1">
          <span class="px-3.5 py-1.5 bg-black/80 border border-backrooms-yellow text-backrooms-yellow text-lg sm:text-xl font-extrabold tracking-widest select-all">
            {{ myKey.code }}
          </span>
          <button
            type="button"
            @click="copyCode"
            class="px-3 py-1.5 border border-backrooms-border bg-backrooms-surface hover:border-backrooms-yellow text-gray-200 hover:text-backrooms-yellow text-xs font-bold uppercase transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-400" />
            <Copy v-else class="w-3.5 h-3.5" />
            <span>{{ copied ? localeStore.t('ĐÃ SAO CHÉP', 'COPIED') : localeStore.t('SAO CHÉP MÃ', 'COPY CODE') }}</span>
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-4 text-[11px] text-gray-400 pt-1">
          <span v-if="myKey.claimedAt">
            {{ localeStore.t('Nhận lúc:', 'Claimed at:') }} <strong class="text-gray-200">{{ formatDate(myKey.claimedAt, '--') }}</strong>
          </span>
          <span>
            {{ localeStore.t('Áp dụng:', 'Redeemable for:') }}
            <strong class="text-backrooms-yellow">
              {{ localeStore.t('Tự chọn bất kỳ nhân vật đang mở bán trong Cửa hàng', 'Any active character skin in the Store') }}
            </strong>
          </span>
        </div>
      </div>

      <button
        type="button"
        @click="isRedeemModalOpen = true"
        class="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-xs uppercase tracking-wider transition cursor-pointer shrink-0 shadow-lg"
      >
        {{ localeStore.t('SỬ DỤNG MÃ NGAY', 'REDEEM NOW') }}
      </button>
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
            'Nếu bạn nhận được mã XXXX-XXXX từ sự kiện hoặc Ban Quản Trị, bấm "Nhập mã đổi trang phục" để kích hoạt.',
            'If you have an XXXX-XXXX gift code from an event or admin, click "Redeem Gift Code" to unlock a skin.'
          ) }}
        </p>
      </div>
    </div>

    <RedeemTicketModal
      :is-open="isRedeemModalOpen"
      :skins="catalogSkins"
      :my-key="myKey"
      @close="isRedeemModalOpen = false"
      @redeemed="handleRedeemed"
    />
  </div>
</template>

