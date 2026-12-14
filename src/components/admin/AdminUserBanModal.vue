<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  X,
  AlertTriangle,
  Lock,
  Unlock,
  ShieldCheck,
  Clock
} from 'lucide-vue-next'
import type { AdminUser, BanActionPayload } from '../../types/admin'
import { formatDate } from '../../utils/formatters'
import { useLocaleStore } from '../../stores/locale'

const props = withDefaults(
  defineProps<{
    isOpen: boolean
    user: AdminUser | null
    isLoading?: boolean
  }>(),
  {
    isLoading: false
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirmBan', payload: BanActionPayload): void
  (e: 'confirmUnban', userId: string): void
}>()

const localeStore = useLocaleStore()

type BanReasonKey = 'cheat' | 'fraud' | 'harassment' | 'exploit' | 'self' | 'other'

// Form State khi Ban (dùng key cố định để không vỡ khi đổi ngôn ngữ VI/EN)
const selectedReasonKey = ref<BanReasonKey>('cheat')
const customReason = ref('')
const selectedDuration = ref<'1d' | '3d' | '7d' | '30d' | 'permanent'>('7d')
const adminNote = ref('')
const confirmPermanent = ref(false)
const formError = ref('')

const reasonOptions = computed<{ key: BanReasonKey; label: string }[]>(() => [
  { key: 'cheat', label: localeStore.t('Gian lận phần mềm (Hack / Cheat / Speedhack)', 'Cheating / Third-party software (Hack / Cheat / Speedhack)') },
  { key: 'fraud', label: localeStore.t('Gian lận thanh toán / Hoàn tiền trái phép (Dispute Chargeback)', 'Payment fraud / Unauthorized chargeback') },
  { key: 'harassment', label: localeStore.t('Sử dụng ngôn từ xúc phạm / Quấy rối người chơi', 'Harassment / Abusive language') },
  { key: 'exploit', label: localeStore.t('Lạm dụng lỗi game (Exploit Game Bug)', 'Exploiting game bugs') },
  { key: 'self', label: localeStore.t('Yêu cầu tự khóa từ chủ tài khoản', 'Self-lock request from account owner') },
  { key: 'other', label: localeStore.t('Khác (Nhập lý do cụ thể)', 'Other (Specify reason)') }
])

const durationOptions = computed<{ value: '1d' | '3d' | '7d' | '30d' | 'permanent'; label: string }[]>(() => [
  { value: '1d', label: localeStore.t('1 Ngày (24 giờ)', '1 Day (24h)') },
  { value: '3d', label: localeStore.t('3 Ngày', '3 Days') },
  { value: '7d', label: localeStore.t('7 Ngày (1 tuần)', '7 Days (1 week)') },
  { value: '30d', label: localeStore.t('30 Ngày (1 tháng)', '30 Days (1 month)') },
  { value: 'permanent', label: localeStore.t('Khóa Vĩnh Viễn', 'Permanent') }
])

// Reset form khi mở modal
watch(() => props.isOpen, (open) => {
  if (open) {
    selectedReasonKey.value = 'cheat'
    customReason.value = ''
    selectedDuration.value = '7d'
    adminNote.value = ''
    confirmPermanent.value = false
    formError.value = ''
  }
})

watch(selectedDuration, (val) => {
  if (val !== 'permanent') {
    confirmPermanent.value = false
  }
  formError.value = ''
})

const handleBanSubmit = () => {
  if (!props.user || props.isLoading) return
  formError.value = ''

  let reason = ''
  if (selectedReasonKey.value === 'other') {
    if (!customReason.value.trim()) {
      formError.value = localeStore.t(
        'Vui lòng nhập cụ thể lý do khóa tài khoản.',
        'Please specify the ban reason.'
      )
      return
    }
    reason = customReason.value.trim()
  } else {
    const opt = reasonOptions.value.find(o => o.key === selectedReasonKey.value)
    reason = opt?.label || localeStore.t('Vi phạm điều khoản dịch vụ', 'Violation of Terms of Service')
  }

  if (selectedDuration.value === 'permanent' && !confirmPermanent.value) {
    formError.value = localeStore.t(
      'Vui lòng tích xác nhận trước khi áp dụng lệnh khóa vĩnh viễn.',
      'Please check the confirmation box before applying a permanent ban.'
    )
    return
  }

  const durationObj = durationOptions.value.find(d => d.value === selectedDuration.value)

  emit('confirmBan', {
    userId: props.user.id,
    reason,
    duration: selectedDuration.value,
    durationText: durationObj?.label || selectedDuration.value,
    note: adminNote.value.trim() || undefined
  })
}

const handleUnbanSubmit = () => {
  if (!props.user || props.isLoading) return
  emit('confirmUnban', props.user.id)
}
</script>

<template>
  <!-- Modal Backdrop -->
  <div
    v-if="isOpen && user"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs select-none"
    @click.self="!isLoading && emit('close')"
  >
    <!-- Modal Container -->
    <div class="bg-[#11141c] border border-[#222732] rounded-xl w-full max-w-lg shadow-2xl overflow-hidden font-sans">
      <!-- Modal Header -->
      <div
        class="p-4 sm:p-5 border-b border-[#1f2533] flex items-center justify-between"
        :class="user.status === 'BANNED' ? 'bg-emerald-950/20' : 'bg-rose-950/20'"
      >
        <div class="flex items-center gap-3">
          <div
            class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
            :class="user.status === 'BANNED' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'"
          >
            <Unlock v-if="user.status === 'BANNED'" class="w-5 h-5" />
            <Lock v-else class="w-5 h-5" />
          </div>
          <div>
            <h3 class="text-base font-bold text-white">
              {{ user.status === 'BANNED' ? localeStore.t('Mở Khóa Tài Khoản', 'Unban Account') : localeStore.t('Khóa Tài Khoản Người Dùng', 'Ban User Account') }}
            </h3>
            <p class="text-xs text-slate-400">
              {{ localeStore.t('Tài khoản:', 'Account:') }} <strong class="text-amber-400">{{ user.username }}</strong> ({{ user.email }})
            </p>
          </div>
        </div>

        <button
          type="button"
          :disabled="isLoading"
          @click="emit('close')"
          class="text-slate-400 hover:text-white p-1 rounded hover:bg-[#1f2533] transition disabled:opacity-40 cursor-pointer"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- TRƯỜNG HỢP 1: USER ĐANG BỊ KHÓA -> XÁC NHẬN MỞ KHÓA (UNBAN) -->
      <div v-if="user.status === 'BANNED'" class="p-5 space-y-4">
        <!-- Chi tiết án phạt hiện tại -->
        <div class="p-3.5 bg-rose-500/5 border border-rose-500/20 rounded-lg space-y-2 text-xs">
          <div class="flex items-center gap-2 text-rose-400 font-bold">
            <AlertTriangle class="w-4 h-4 shrink-0" />
            <span>{{ localeStore.t('Thông Tin Vi Phạm Hiện Tại:', 'Current Violation Details:') }}</span>
          </div>
          <div class="text-slate-300">
            <strong>{{ localeStore.t('Lý do:', 'Reason:') }}</strong> {{ user.banInfo?.reason || localeStore.t('Vi phạm điều khoản dịch vụ', 'Violation of Terms of Service') }}
          </div>
          <div class="text-slate-400 flex items-center gap-4 pt-1">
            <span>{{ localeStore.t('Thời hạn:', 'Duration:') }} <strong class="text-white">{{ user.banInfo?.durationText || localeStore.t('Vĩnh viễn', 'Permanent') }}</strong></span>
            <span>{{ localeStore.t('Ngày khóa:', 'Banned at:') }} {{ user.banInfo?.bannedAt ? formatDate(user.banInfo.bannedAt) : localeStore.t('Gần đây', 'Recently') }}</span>
          </div>
        </div>

        <p class="text-sm text-slate-300">
          {{ localeStore.t('Bạn có chắc chắn muốn', 'Are you sure you want to') }} <strong class="text-emerald-400">{{ localeStore.t('mở khóa (Unban)', 'unban') }}</strong> {{ localeStore.t('cho tài khoản này? Người chơi sẽ có thể đăng nhập vào game và thực hiện giao dịch trở lại ngay lập tức.', 'this account? The player will be able to log in and make purchases immediately.') }}
        </p>

        <!-- Footer Actions Mở Khóa -->
        <div class="flex items-center justify-end gap-3 pt-3 border-t border-[#1f2533]">
          <button
            type="button"
            :disabled="isLoading"
            @click="emit('close')"
            class="px-4 py-2 bg-[#141822] hover:bg-[#1c2230] border border-[#262e40] text-slate-300 text-sm font-medium rounded transition cursor-pointer disabled:opacity-50"
          >
            {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
          </button>
          <button
            type="button"
            :disabled="isLoading"
            @click="handleUnbanSubmit"
            class="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black text-sm font-bold rounded transition cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck class="w-4 h-4" />
            <span>{{ isLoading ? localeStore.t('Đang xử lý...', 'Processing...') : localeStore.t('Xác Nhận Mở Khóa', 'Confirm Unban') }}</span>
          </button>
        </div>
      </div>

      <!-- TRƯỜNG HỢP 2: USER ĐANG HOẠT ĐỘNG -> FORM XÁC LẬP ÁN PHẠT (BAN) -->
      <div v-else class="p-5 space-y-4">
        <div v-if="formError" class="p-2.5 bg-rose-950/60 border border-rose-500/40 rounded text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle class="w-4 h-4 text-rose-400 shrink-0" />
          <span>{{ formError }}</span>
        </div>

        <!-- 1. Chọn lý do khóa -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
            {{ localeStore.t('Lý do khóa tài khoản', 'Ban Reason') }} <span class="text-rose-400">*</span>
          </label>
          <select
            v-model="selectedReasonKey"
            :disabled="isLoading"
            class="w-full bg-[#0c0e14] border border-[#262e40] focus:border-rose-400 rounded-md px-3 py-2 text-sm text-white outline-none cursor-pointer disabled:opacity-50"
          >
            <option v-for="opt in reasonOptions" :key="opt.key" :value="opt.key" class="bg-[#11141c] text-white">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <!-- Nhập lý do tùy chỉnh nếu chọn Khác -->
        <div v-if="selectedReasonKey === 'other'" class="space-y-1.5">
          <input
            v-model="customReason"
            type="text"
            maxlength="200"
            :disabled="isLoading"
            :placeholder="localeStore.t('Nhập cụ thể lý do khóa tài khoản...', 'Enter specific ban reason...')"
            class="w-full bg-[#0c0e14] border border-[#262e40] focus:border-rose-400 rounded-md px-3 py-2 text-sm text-white outline-none disabled:opacity-50"
          />
        </div>

        <!-- 2. Chọn thời hạn khóa -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Clock class="w-3.5 h-3.5 text-slate-400" />
            <span>{{ localeStore.t('Thời hạn xử phạt', 'Ban Duration') }}</span>
          </label>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <button
              v-for="dur in durationOptions"
              :key="dur.value"
              type="button"
              :disabled="isLoading"
              @click="selectedDuration = dur.value"
              class="p-2 rounded border text-center transition cursor-pointer font-medium disabled:opacity-50"
              :class="selectedDuration === dur.value ? 'bg-rose-500/20 text-rose-300 border-rose-500 font-bold' : 'bg-[#0c0e14] border-[#222732] text-slate-400 hover:text-white'"
            >
              {{ dur.label }}
            </button>
          </div>
        </div>

        <!-- 3. Ghi chú nội bộ (Tùy chọn) -->
        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
            {{ localeStore.t('Ghi chú nội bộ (Tùy chọn)', 'Internal Admin Note (Optional)') }}
          </label>
          <input
            v-model="adminNote"
            type="text"
            maxlength="200"
            :disabled="isLoading"
            :placeholder="localeStore.t('Bằng chứng, mã báo cáo hoặc ghi chú xử lý...', 'Evidence, report ID, or moderation note...')"
            class="w-full bg-[#0c0e14] border border-[#262e40] focus:border-rose-400 rounded-md px-3 py-2 text-xs text-white outline-none disabled:opacity-50"
          />
        </div>

        <!-- Xác nhận bổ sung khi chọn Khóa Vĩnh Viễn -->
        <label
          v-if="selectedDuration === 'permanent'"
          class="p-3 bg-rose-950/40 border border-rose-500/40 rounded text-[11px] text-rose-200 flex items-start gap-2 cursor-pointer"
        >
          <input
            v-model="confirmPermanent"
            type="checkbox"
            :disabled="isLoading"
            class="mt-0.5 accent-rose-500"
          />
          <span>
            {{
              localeStore.t(
                'CẢNH BÁO KHÓA VĨNH VIỄN: Tôi xác nhận muốn đình chỉ vĩnh viễn tài khoản này và thu hồi toàn bộ phiên đang hoạt động.',
                'PERMANENT BAN WARNING: I confirm I want to permanently suspend this account and revoke all active sessions.'
              )
            }}
          </span>
        </label>

        <!-- Cảnh báo hậu quả -->
        <div class="p-3 bg-amber-500/10 border border-amber-500/20 rounded text-[11px] text-amber-300 flex items-start gap-2">
          <AlertTriangle class="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>{{ localeStore.t('Tài khoản bị khóa sẽ bị ngắt kết nối phiên chơi ngay lập tức và không thể truy cập sảnh game.', 'Banned accounts will be disconnected immediately and blocked from accessing the game lobby.') }}</span>
        </div>

        <!-- Footer Actions Khóa -->
        <div class="flex items-center justify-end gap-3 pt-3 border-t border-[#1f2533]">
          <button
            type="button"
            :disabled="isLoading"
            @click="emit('close')"
            class="px-4 py-2 bg-[#141822] hover:bg-[#1c2230] border border-[#262e40] text-slate-300 text-sm font-medium rounded transition cursor-pointer disabled:opacity-50"
          >
            {{ localeStore.t('Hủy Bỏ', 'Cancel') }}
          </button>
          <button
            type="button"
            :disabled="isLoading"
            @click="handleBanSubmit"
            class="flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold rounded transition cursor-pointer disabled:opacity-50"
          >
            <Lock class="w-4 h-4" />
            <span>{{ isLoading ? localeStore.t('Đang xử lý...', 'Processing...') : localeStore.t('Xác Nhận Khóa Tài Khoản', 'Confirm Ban Account') }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

