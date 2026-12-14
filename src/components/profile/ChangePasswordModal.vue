<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Key, Eye, EyeOff, CheckCircle2, AlertTriangle } from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { getApiErrorMessage } from '../../utils/apiErrors'

defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'success', message: string): void
}>()

const router = useRouter()
const authStore = useAuthStore()
const localeStore = useLocaleStore()

const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})
const showCurrentPassword = ref(false)
const showNewPassword = ref(false)
const passwordModalError = ref('')
const passwordModalSuccess = ref('')
const isChangingPassword = ref(false)

const resetForm = () => {
  passwordForm.value = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  }
  passwordModalError.value = ''
  passwordModalSuccess.value = ''
}

const handleClose = () => {
  resetForm()
  emit('close')
}

const handleSubmitChangePassword = async () => {
  passwordModalError.value = ''
  passwordModalSuccess.value = ''

  if (!passwordForm.value.currentPassword) {
    passwordModalError.value = localeStore.t('Vui lòng nhập mật khẩu hiện tại.', 'Please enter your current password.')
    return
  }
  if (!passwordForm.value.newPassword) {
    passwordModalError.value = localeStore.t('Vui lòng nhập mật khẩu mới.', 'Please enter a new password.')
    return
  }
  if (passwordForm.value.newPassword.length < 6) {
    passwordModalError.value = localeStore.t('Mật khẩu mới phải có ít nhất 6 ký tự.', 'New password must be at least 6 characters.')
    return
  }
  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    passwordModalError.value = localeStore.t('Mật khẩu xác nhận không khớp.', 'Confirmation password does not match.')
    return
  }

  isChangingPassword.value = true
  try {
    await authStore.changePassword({
      currentPassword: passwordForm.value.currentPassword,
      newPassword: passwordForm.value.newPassword
    })
    passwordModalSuccess.value = localeStore.t(
      'Đổi mật khẩu thành công! Phiên hiện tại đã được thu hồi, đang chuyển về trang Đăng nhập...',
      'Password changed successfully! Active sessions have been revoked, redirecting to Login...'
    )
    setTimeout(async () => {
      handleClose()
      emit('success', localeStore.t('Mật khẩu đã được cập nhật thành công.', 'Password updated successfully.'))
      await authStore.logout({ skipApi: true })
      void router.replace({ path: '/login', query: { passwordChanged: 'true' } })
    }, 1100)
  } catch (err: any) {
    passwordModalError.value = getApiErrorMessage(
      err,
      localeStore.locale,
      'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.',
      'Unable to change password. Please check your current password.'
    )
  } finally {
    isChangingPassword.value = false
  }
}
</script>

<template>
  <div 
    v-if="isOpen" 
    class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
  >
    <div class="border-2 border-backrooms-border bg-backrooms-surface max-w-md w-full shadow-2xl font-terminal overflow-hidden">
      <!-- Titlebar -->
      <div class="bg-gradient-to-r from-backrooms-carpet via-backrooms-surface-light to-backrooms-carpet px-4 py-2 border-b border-backrooms-border flex items-center justify-between text-xs font-bold text-backrooms-yellow select-none">
        <div class="flex items-center gap-2">
          <Key class="w-4 h-4 text-backrooms-rec" />
          <span>{{ localeStore.t('ĐỔI MẬT KHẨU', 'CHANGE PASSWORD') }}</span>
        </div>
        <button 
          @click="handleClose"
          class="text-gray-400 hover:text-white font-mono text-sm px-1 cursor-pointer"
        >
          [X]
        </button>
      </div>

      <!-- Nội dung Form Modal -->
      <form @submit.prevent="handleSubmitChangePassword" class="p-6 space-y-4">
        <!-- Thông báo lỗi modal -->
        <div v-if="passwordModalError" class="border border-red-500 bg-red-950/60 text-red-300 p-2.5 text-xs font-mono flex items-center gap-2">
          <AlertTriangle class="w-4 h-4 text-red-400 shrink-0" />
          <span>{{ passwordModalError }}</span>
        </div>

        <div v-if="passwordModalSuccess" class="border border-emerald-500 bg-emerald-950/60 text-emerald-300 p-2.5 text-xs font-mono flex items-center gap-2">
          <CheckCircle2 class="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{{ passwordModalSuccess }}</span>
        </div>

        <!-- Mật khẩu cũ -->
        <div class="space-y-1">
          <label class="block text-xs text-backrooms-yellow font-bold uppercase font-mono">
            {{ localeStore.t('MẬT KHẨU HIỆN TẠI:', 'CURRENT PASSWORD:') }}
          </label>
          <div class="relative">
            <input 
              v-model="passwordForm.currentPassword"
              :type="showCurrentPassword ? 'text' : 'password'"
              class="w-full bg-backrooms-dark border border-backrooms-border px-3 py-2 text-xs text-white focus:outline-none focus:border-backrooms-yellow font-mono pr-9"
              :placeholder="localeStore.t('Nhập mật khẩu hiện tại...', 'Enter current password...')"
            />
            <button 
              type="button" 
              @click="showCurrentPassword = !showCurrentPassword"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
            >
              <component :is="showCurrentPassword ? EyeOff : Eye" class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Mật khẩu mới -->
        <div class="space-y-1">
          <label class="block text-xs text-gray-300 font-bold uppercase font-mono">
            {{ localeStore.t('MẬT KHẨU MỚI:', 'NEW PASSWORD:') }}
          </label>
          <div class="relative">
            <input 
              v-model="passwordForm.newPassword"
              :type="showNewPassword ? 'text' : 'password'"
              class="w-full bg-backrooms-dark border border-backrooms-border px-3 py-2 text-xs text-white focus:outline-none focus:border-backrooms-yellow font-mono pr-9"
              :placeholder="localeStore.t('Tối thiểu 6 ký tự...', 'At least 6 characters...')"
            />
            <button 
              type="button" 
              @click="showNewPassword = !showNewPassword"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
            >
              <component :is="showNewPassword ? EyeOff : Eye" class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Xác nhận mật khẩu mới -->
        <div class="space-y-1">
          <label class="block text-xs text-gray-300 font-bold uppercase font-mono">
            {{ localeStore.t('XÁC NHẬN MẬT KHẨU MỚI:', 'CONFIRM NEW PASSWORD:') }}
          </label>
          <input 
            v-model="passwordForm.confirmPassword"
            type="password"
            class="w-full bg-backrooms-dark border border-backrooms-border px-3 py-2 text-xs text-white focus:outline-none focus:border-backrooms-yellow font-mono"
            :placeholder="localeStore.t('Nhập lại mật khẩu mới...', 'Re-enter new password...')"
          />
        </div>

        <!-- Nút hành động Modal -->
        <div class="pt-3 border-t border-backrooms-border flex items-center justify-end gap-2 text-xs font-mono">
          <button 
            type="button"
            @click="handleClose"
            class="px-4 py-2 border border-backrooms-border bg-backrooms-dark text-gray-300 hover:text-white transition cursor-pointer"
          >
            {{ localeStore.t('HỦY BỎ', 'CANCEL') }}
          </button>
          <button 
            type="submit"
            :disabled="isChangingPassword"
            class="px-5 py-2 bg-backrooms-yellow text-black font-bold uppercase tracking-wider hover:bg-white transition cursor-pointer disabled:opacity-50"
          >
            {{ isChangingPassword ? localeStore.t('ĐANG CẬP NHẬT...', 'UPDATING...') : localeStore.t('XÁC NHẬN ĐỔI MẬT KHẨU', 'CONFIRM CHANGE') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

