<script setup lang="ts">
import { computed } from 'vue'
import { ShieldCheck, User, Mail, CreditCard, AlertCircle, ArrowRight, Loader2, RefreshCw } from 'lucide-vue-next'
import RetroModal from '../common/RetroModal.vue'
import { formatVND } from '../../utils/formatters'
import { handleSkinImageError } from '../../utils/skinImages'
import type { CheckoutPayload } from '../../types/store'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'

const props = defineProps<{
  isOpen: boolean
  item: CheckoutPayload | null
  isSubmitting?: boolean
  errorMessage?: string
  needsRefresh?: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm', item: CheckoutPayload): void
  (e: 'refresh'): void
}>()

const authStore = useAuthStore()
const localeStore = useLocaleStore()

const currentUser = computed(() => {
  return authStore.user || {
    id: 'TER-GUEST-01',
    username: 'Guest_Survivor',
    displayName: localeStore.t('Người Dùng Khách (Demo)', 'Guest User (Demo)'),
    email: 'guest@theemptyroom.vn'
  }
})

const handleConfirm = () => {
  if (props.item && !props.isSubmitting && !props.needsRefresh) {
    emit('confirm', props.item)
  }
}

const handleClose = () => {
  if (!props.isSubmitting) {
    emit('close')
  }
}
</script>

<template>
  <RetroModal
    :is-open="isOpen && !!item"
    :title="localeStore.t('XÁC NHẬN THÔNG TIN ĐƠN HÀNG', 'ORDER CONFIRMATION')"
    :subtitle="localeStore.t('Vui lòng kiểm tra kỹ thông tin vật phẩm và tài khoản nhận trước khi chuyển sang bước thanh toán', 'Please verify item details and recipient account before proceeding to payment')"
    max-width="max-w-[94vw] sm:max-w-xl md:max-w-2xl"
    @close="handleClose"
  >
    <div v-if="item" class="space-y-4 text-xs font-mono">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
        <!-- Cột Trái (5/12): Vật Phẩm Đặt Mua + Ảnh Item -->
        <div class="md:col-span-5 border-2 border-backrooms-border bg-black/60 p-3 sm:p-4 rounded flex flex-col space-y-2.5">
          <div class="text-[10px] uppercase font-bold text-backrooms-yellow tracking-wider flex items-center gap-1.5">
            <ShieldCheck class="w-3.5 h-3.5 text-backrooms-yellow" />
            <span>{{ localeStore.t('VẬT PHẨM ĐẶT MUA', 'ORDERED ITEM') }}</span>
          </div>

          <!-- Ảnh Skin (hiển thị ảnh mặc định, responsive không tràn) -->
          <div class="w-full bg-black border border-backrooms-border rounded overflow-hidden flex items-center justify-center p-1.5">
            <img
              v-if="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.name"
              class="w-full h-auto max-h-[28vh] sm:max-h-52 object-contain"
              @error="handleSkinImageError"
            />
            <span v-else class="text-xs text-backrooms-yellow p-6 text-center font-bold">
              {{ item.name }}
            </span>
          </div>

          <!-- Chi tiết Skin -->
          <div class="space-y-1 flex-1">
            <h4 class="text-sm font-bold text-white font-classic uppercase" :title="item.name">
              {{ item.name }}
            </h4>
            <p class="text-[11px] text-gray-400 leading-relaxed font-sans line-clamp-3">
              {{ item.description }}
            </p>
          </div>
        </div>

        <!-- Cột Phải (7/12): Tài khoản tiếp nhận, Hình thức thanh toán & Cảnh báo -->
        <div class="md:col-span-7 flex flex-col gap-3">
          <!-- Khối 2: Thông tin Tài Khoản Thụ Hưởng (Cấp phát vào Túi Đồ) -->
          <div class="flex-1 border border-backrooms-border bg-backrooms-surface p-3 sm:p-4 rounded flex flex-col justify-between space-y-2.5">
            <div class="text-[11px] uppercase font-bold text-gray-300 tracking-wider flex items-center gap-2">
              <User class="w-3.5 h-3.5 text-emerald-400" />
              <span>{{ localeStore.t('TÀI KHOẢN TIẾP NHẬN TRANG BỊ', 'RECIPIENT ACCOUNT') }}</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-zinc-300">
              <div class="flex items-center gap-2">
                <User class="w-3.5 h-3.5 text-gray-500 shrink-0" />
                <div class="truncate">
                  <span class="text-gray-500 text-[10px] block">{{ localeStore.t('Người chơi:', 'Player:') }}</span>
                  <span class="font-bold text-white text-xs sm:text-sm truncate">{{ currentUser.displayName || currentUser.username }}</span>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <Mail class="w-3.5 h-3.5 text-gray-500 shrink-0" />
                <div class="truncate">
                  <span class="text-gray-500 text-[10px] block">{{ localeStore.t('Email xác nhận:', 'Email:') }}</span>
                  <span class="font-bold text-white text-xs sm:text-sm truncate">{{ currentUser.email }}</span>
                </div>
              </div>
            </div>

            <div class="pt-2.5 border-t border-backrooms-border/60 flex flex-wrap items-center justify-between gap-1 text-[11px] text-gray-400">
              <span>{{ localeStore.t('Phương thức kích hoạt:', 'Activation method:') }}</span>
              <span class="text-emerald-400 font-bold">{{ localeStore.t('Tự động nạp vào Túi đồ (/profile)', 'Auto-delivered to Inventory (/profile)') }}</span>
            </div>
          </div>

          <!-- Khối 3: Phương thức & Tổng tiền -->
          <div class="border border-backrooms-border bg-backrooms-dark p-3 sm:p-4 rounded flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <div class="p-2 rounded bg-backrooms-yellow/10 border border-backrooms-yellow/30 text-backrooms-yellow">
                <CreditCard class="w-4 h-4" />
              </div>
              <div>
                <span class="text-[10px] text-gray-400 block uppercase">{{ localeStore.t('Hình thức thanh toán:', 'Payment method:') }}</span>
                <span class="text-white font-bold text-xs sm:text-sm">{{ localeStore.t('Quét mã VietQR chuyển khoản', 'VietQR Bank Transfer') }}</span>
              </div>
            </div>

            <div class="text-right shrink-0">
              <span class="text-[10px] text-gray-400 block uppercase">{{ localeStore.t('Tổng tiền thanh toán:', 'Total amount:') }}</span>
              <span class="text-lg sm:text-xl font-bold font-mono text-backrooms-yellow">
                {{ formatVND(item.price) }}
              </span>
            </div>
          </div>

          <!-- Cảnh báo lưu ý -->
          <div class="p-3 bg-amber-500/10 border border-amber-500/30 rounded text-amber-300 text-[11px] flex items-start gap-2">
            <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
            <span class="leading-relaxed">
              {{ localeStore.t('Sau khi bấm xác nhận, hệ thống sẽ tạo mã QR thanh toán tương ứng. Khi giao dịch hoàn tất, trang phục sẽ được mở khóa vĩnh viễn trên tài khoản.', 'After confirming, a payment QR code will be generated. Once paid, the skin will be permanently unlocked on your account.') }}
            </span>
          </div>
        </div>
      </div>

      <!-- Thông báo lỗi / chặn khi trạng thái hoặc thông tin skin vừa thay đổi -->
      <div
        v-if="errorMessage"
        class="p-3.5 bg-red-950/60 border border-red-500/70 rounded text-red-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div class="flex items-start gap-2">
          <AlertCircle class="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span class="leading-relaxed">{{ errorMessage }}</span>
        </div>
        <button
          v-if="needsRefresh"
          type="button"
          @click="emit('refresh')"
          class="px-3 py-1.5 bg-red-500 hover:bg-red-400 text-black font-bold font-mono text-[11px] uppercase tracking-wider rounded transition cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <RefreshCw class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('TẢI LẠI CỬA HÀNG', 'RELOAD STORE') }}</span>
        </button>
      </div>

      <!-- Footer Buttons -->
      <div class="pt-3 border-t border-backrooms-border flex items-center justify-end gap-2.5">
        <button
          type="button"
          :disabled="isSubmitting"
          @click="handleClose"
          class="px-3.5 py-2 border border-backrooms-border bg-backrooms-surface text-gray-300 hover:text-white hover:border-gray-400 text-xs font-mono transition cursor-pointer disabled:opacity-50"
        >
          {{ localeStore.t('HỦY BỎ', 'CANCEL') }}
        </button>

        <button
          v-if="!needsRefresh"
          type="button"
          :disabled="isSubmitting"
          @click="handleConfirm"
          class="px-4 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold font-mono text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-backrooms-yellow/20 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Loader2 v-if="isSubmitting" class="w-3.5 h-3.5 animate-spin" />
          <span>
            {{
              isSubmitting
                ? localeStore.t('ĐANG KIỂM TRA & TẠO MÃ QR...', 'VERIFYING & CREATING QR...')
                : localeStore.t('XÁC NHẬN & THANH TOÁN', 'CONFIRM & PAY')
            }}
          </span>
          <ArrowRight v-if="!isSubmitting" class="w-3.5 h-3.5" />
        </button>

        <button
          v-else
          type="button"
          @click="emit('refresh')"
          class="px-4 py-2 bg-backrooms-yellow hover:bg-white text-black font-bold font-mono text-xs uppercase tracking-wider transition cursor-pointer shadow-lg shadow-backrooms-yellow/20 flex items-center gap-2"
        >
          <RefreshCw class="w-3.5 h-3.5" />
          <span>{{ localeStore.t('TẢI LẠI TRANG CỬA HÀNG', 'RELOAD STORE') }}</span>
        </button>
      </div>
    </div>
  </RetroModal>
</template>

