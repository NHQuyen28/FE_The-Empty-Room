<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
import { AlertTriangle, Trash2, ShieldAlert, Clock, CheckCircle2 } from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'

defineProps<{
  username: string
}>()

const emit = defineEmits<{
  (e: 'account-deleted'): void
}>()

const authStore = useAuthStore()
const localeStore = useLocaleStore()

const isDeleteModalOpen = ref(false)
const deleteCountdown = ref(10)
let countdownTimer: number | undefined

const openDeleteModal = () => {
  deleteCountdown.value = 10
  isDeleteModalOpen.value = true

  if (countdownTimer) clearInterval(countdownTimer)
  countdownTimer = window.setInterval(() => {
    if (deleteCountdown.value > 0) {
      deleteCountdown.value -= 1
    } else {
      clearInterval(countdownTimer)
    }
  }, 1000)
}

const closeDeleteModal = () => {
  if (countdownTimer) clearInterval(countdownTimer)
  isDeleteModalOpen.value = false
}

const handleConfirmDeleteAccount = () => {
  if (deleteCountdown.value > 0) return
  closeDeleteModal()
  authStore.deleteAccount()
  emit('account-deleted')
}

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer)
})
</script>

<template>
  <div>
    <!-- SECTION DANGER ZONE BANNER -->
    <div class="border-2 border-red-900/80 bg-red-950/20 p-5 space-y-4">
      <div class="flex items-center justify-between border-b border-red-900/60 pb-3">
        <div class="flex items-center gap-2 text-red-400 font-bold text-xs sm:text-sm font-mono">
          <AlertTriangle class="w-4 h-4 text-backrooms-rec shrink-0" />
          <span class="uppercase">{{ localeStore.t('VÙNG NGUY HIỂM — HỦY HỒ SƠ', 'DANGER ZONE — DELETE ACCOUNT') }}</span>
        </div>
        <span class="text-[10px] text-red-400 font-mono hidden sm:inline">{{ localeStore.t('[KHÔNG THỂ HOÀN TÁC]', '[IRREVERSIBLE ACTION]') }}</span>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs font-mono">
        <p class="font-bold text-white">
          {{ localeStore.t('Tiêu hủy vĩnh viễn tài khoản này?', 'Permanently delete this account?') }}
        </p>

        <button 
          @click="openDeleteModal"
          class="px-4 py-2.5 border-2 border-red-600 bg-red-950/80 hover:bg-red-800 text-red-200 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer shrink-0 shadow-lg"
        >
          <Trash2 class="w-4 h-4 text-red-400" />
          <span>{{ localeStore.t('HỦY HỒ SƠ TÀI KHOẢN', 'DELETE ACCOUNT') }}</span>
        </button>
      </div>
    </div>

    <!-- MODAL CẢNH BÁO TIÊU HỦY TÀI KHOẢN (TIMEOUT 10 GIÂY) -->
    <div 
      v-if="isDeleteModalOpen" 
      class="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="border-2 border-red-600 bg-backrooms-dark max-w-lg w-full shadow-2xl font-terminal overflow-hidden">
        <!-- Titlebar cảnh báo đỏ -->
        <div class="bg-red-950 px-4 py-2 border-b-2 border-red-600 flex items-center justify-between text-xs font-bold text-red-200 select-none">
          <div class="flex items-center gap-2">
            <AlertTriangle class="w-4 h-4 text-red-400 animate-pulse" />
            <span class="tracking-widest uppercase">{{ localeStore.t('CẢNH BÁO NGHIÊM TRỌNG — XÓA VĨNH VIỄN', 'CRITICAL WARNING — PERMANENT DELETION') }}</span>
          </div>
          <button 
            @click="closeDeleteModal"
            class="text-red-300 hover:text-white font-mono text-sm px-1 cursor-pointer"
          >
            [X]
          </button>
        </div>

        <div class="p-6 space-y-5 text-xs font-mono">
          <div class="flex items-start gap-3 bg-red-950/40 border border-red-500/40 p-4">
            <ShieldAlert class="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
            <div class="space-y-1 text-gray-200">
              <span class="text-red-400 font-bold block uppercase text-sm">
                {{ localeStore.t('BẠN CÓ CHẮC CHẮN MUỐN XÓA HỒ SƠ NÀY?', 'ARE YOU SURE YOU WANT TO DELETE THIS ACCOUNT?') }}
              </span>
              <p class="leading-relaxed text-[11px] text-gray-300">
                <template v-if="localeStore.isVi">
                  Toàn bộ dữ liệu tài khoản <strong class="text-white">@{{ username }}</strong>, trang phục đã mua và tiến trình trò chơi sẽ bị xóa vĩnh viễn khỏi máy chủ.
                </template>
                <template v-else>
                  All account data for <strong class="text-white">@{{ username }}</strong>, purchased outfits, and game progress will be permanently deleted from the server.
                </template>
              </p>
            </div>
          </div>

          <!-- Bộ đếm ngược 10 giây -->
          <div class="border border-backrooms-border bg-black/60 p-3 text-center space-y-1">
            <span class="text-[11px] text-gray-400 block uppercase">{{ localeStore.t('KHÓA AN TOÀN CHỐNG NHẤN NHẦM:', 'SAFETY LOCK:') }}</span>
            <div v-if="deleteCountdown > 0" class="text-backrooms-yellow font-bold text-sm flex items-center justify-center gap-1.5">
              <Clock class="w-4 h-4 animate-spin" />
              <span>{{ localeStore.t(`Nút xác nhận sẽ mở khóa sau ${deleteCountdown} giây...`, `Confirm button unlocks in ${deleteCountdown}s...`) }}</span>
            </div>
            <div v-else class="text-emerald-400 font-bold text-sm flex items-center justify-center gap-1.5">
              <CheckCircle2 class="w-4 h-4" />
              <span>{{ localeStore.t('Khóa an toàn đã mở. Bạn có thể tiến hành xác nhận.', 'Safety lock released. You may now confirm.') }}</span>
            </div>
          </div>

          <!-- Nút hành động Modal -->
          <div class="pt-3 border-t border-backrooms-border flex items-center justify-end gap-3">
            <button 
              type="button"
              @click="closeDeleteModal"
              class="px-4 py-2 border border-backrooms-border bg-backrooms-surface text-gray-300 hover:text-white transition cursor-pointer"
            >
              {{ localeStore.t('HỦY BỎ', 'CANCEL') }}
            </button>

            <!-- Nút xóa có timeout 10s -->
            <button 
              type="button"
              @click="handleConfirmDeleteAccount"
              :disabled="deleteCountdown > 0"
              class="px-5 py-2 font-bold uppercase tracking-wider transition flex items-center gap-1.5 shadow-lg"
              :class="deleteCountdown > 0 
                ? 'bg-gray-800 text-gray-500 border border-gray-700 cursor-not-allowed opacity-60' 
                : 'bg-red-600 text-white border border-red-400 hover:bg-red-700 cursor-pointer animate-pulse'"
            >
              <Trash2 class="w-4 h-4" />
              <span v-if="deleteCountdown > 0">{{ localeStore.t(`XÁC NHẬN XÓA (${deleteCountdown} giây)`, `CONFIRM DELETE (${deleteCountdown}s)`) }}</span>
              <span v-else>{{ localeStore.t('XÁC NHẬN XÓA VĨNH VIỄN', 'CONFIRM PERMANENT DELETE') }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

