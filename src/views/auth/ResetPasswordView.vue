<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  Terminal, 
  CheckCircle2,
  Check
} from 'lucide-vue-next'
import TerminalAlert from '../../components/common/TerminalAlert.vue'
import RetroButton from '../../components/common/RetroButton.vue'
import { authService } from '../../services/authService'
import { useLocaleStore } from '../../stores/locale'
import { getTranslatedText } from '../../utils/autoTranslate'

const route = useRoute()
const router = useRouter()
const localeStore = useLocaleStore()

const email = ref('')
const resetToken = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const isLoading = ref(false)
const notificationMessage = ref('')
const errorMessage = ref('')

onMounted(() => {
  if (route.query.email && typeof route.query.email === 'string') {
    email.value = route.query.email
  }
  if (route.query.resetToken && typeof route.query.resetToken === 'string') {
    resetToken.value = route.query.resetToken
  }

  // Nếu chưa có email xác minh
  if (!email.value) {
    errorMessage.value = localeStore.t(
      'Chưa tìm thấy thông tin xác minh OTP. Vui lòng bắt đầu lại từ màn hình Quên Mật Khẩu.',
      'OTP verification details not found. Please start again from the Forgot Password screen.'
    )
  }
})

const handleResetPassword = async () => {
  errorMessage.value = ''
  notificationMessage.value = ''

  if (!email.value) {
    errorMessage.value = localeStore.t(
      'Thiếu thông tin Email xác minh. Vui lòng thực hiện lại từ màn hình Đăng nhập.',
      'Missing verification email. Please start again from the Login screen.'
    )
    return
  }

  if (!resetToken.value) {
    errorMessage.value = localeStore.t(
      'Mã phiên khôi phục mật khẩu không hợp lệ. Vui lòng xác thực lại OTP.',
      'Invalid password reset session token. Please verify OTP again.'
    )
    return
  }

  if (!newPassword.value || !confirmPassword.value) {
    errorMessage.value = localeStore.t(
      'Vui lòng nhập Mật khẩu mới và Xác nhận mật khẩu.',
      'Please enter your new password and confirmation.'
    )
    return
  }

  if (newPassword.value.length < 6) {
    errorMessage.value = localeStore.t(
      'Mật khẩu mới phải có tối thiểu 6 ký tự.',
      'New password must be at least 6 characters.'
    )
    return
  }

  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = localeStore.t(
      'Mật khẩu xác nhận không trùng khớp với mật khẩu mới.',
      'Confirmation password does not match the new password.'
    )
    return
  }

  isLoading.value = true
  try {
    await authService.resetPassword({
      email: email.value.trim(),
      resetToken: resetToken.value.trim(),
      newPassword: newPassword.value
    })

    notificationMessage.value = localeStore.t(
      'Mật khẩu mới đã được cập nhật an toàn vào hệ thống! Đang chuyển hướng về trang Đăng nhập...',
      'Your new password has been saved securely! Redirecting to the Login page...'
    )
    
    // Chuyển về trang login và buộc người dùng đăng nhập bằng mật khẩu mới
    setTimeout(() => {
      router.push({
        path: '/login',
        query: { resetSuccess: 'true' }
      })
    }, 1000)
  } catch (err: any) {
    errorMessage.value =
      err?.message ||
      localeStore.t(
        'Không thể thiết lập mật khẩu mới. Mã xác thực có thể đã hết hạn.',
        'Unable to set new password. The reset token may have expired.'
      )
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="space-y-8 py-4 max-w-xl mx-auto font-terminal">
    <!-- CỬA SỔ RETRO WINDOW: FORM ĐẶT LẠI MẬT KHẨU -->
    <div class="border-2 border-backrooms-border bg-backrooms-surface shadow-2xl overflow-hidden">
      <!-- Titlebar Cửa sổ -->
      <div class="bg-gradient-to-r from-backrooms-carpet via-backrooms-surface-light to-backrooms-carpet px-4 py-2 border-b border-backrooms-border flex items-center justify-between text-xs font-bold text-backrooms-yellow select-none">
        <div class="flex items-center gap-2">
          <Terminal class="w-4 h-4 text-backrooms-rec" />
          <span>{{ localeStore.t('TÁI THIẾT LẬP MẬT KHẨU MỚI', 'RESET NEW PASSWORD') }}</span>
        </div>
      </div>

      <!-- FORM NHẬP MẬT KHẨU MỚI -->
      <div class="p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div>
              <span class="text-[11px] font-mono text-backrooms-yellow font-bold block uppercase tracking-wider">
                {{ localeStore.t('BƯỚC 3: TÁI CẤP MẬT KHẨU', 'STEP 3: SET NEW PASSWORD') }}
              </span>
              <h2 class="text-xl font-classic font-bold text-white mt-0.5">
                {{ localeStore.t('ĐẶT LẠI MẬT KHẨU MỚI', 'SET NEW PASSWORD') }}
              </h2>
            </div>

            <!-- THÔNG BÁO DÙNG REUSABLE ALERT -->
            <TerminalAlert
              v-if="notificationMessage"
              type="success"
              :message="getTranslatedText(notificationMessage, localeStore.locale, { allowSingleWordEnToVi: true })"
            />
            <TerminalAlert
              v-if="errorMessage"
              type="error"
              :message="getTranslatedText(errorMessage, localeStore.locale, { allowSingleWordEnToVi: true })"
            />

            <!-- FORM -->
            <form @submit.prevent="handleResetPassword" class="space-y-4">
              <!-- Mật khẩu mới -->
              <div class="space-y-1">
                <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
                  {{ localeStore.t('MẬT KHẨU MỚI (TỐI THIỂU 6 KÝ TỰ) *:', 'NEW PASSWORD (MIN 6 CHARACTERS) *:') }}
                </label>
                <div class="relative">
                  <Lock class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="newPassword"
                    :type="showPassword ? 'text' : 'password'" 
                    :placeholder="localeStore.t('Nhập mật khẩu an toàn mới...', 'Enter a new secure password...')"
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-10 py-2 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
                    required
                    autofocus
                  />
                  <button 
                    type="button" 
                    @click="showPassword = !showPassword"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
                  >
                    <component :is="showPassword ? EyeOff : Eye" class="w-4 h-4" />
                  </button>
                </div>
              </div>

              <!-- Xác nhận mật khẩu mới -->
              <div class="space-y-1">
                <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
                  {{ localeStore.t('XÁC NHẬN MẬT KHẨU MỚI *:', 'CONFIRM NEW PASSWORD *:') }}
                </label>
                <div class="relative">
                  <Lock class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="confirmPassword"
                    :type="showConfirmPassword ? 'text' : 'password'" 
                    :placeholder="localeStore.t('Nhập lại mật khẩu mới...', 'Re-enter your new password...')"
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-10 py-2 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
                    required
                  />
                  <button 
                    type="button" 
                    @click="showConfirmPassword = !showConfirmPassword"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
                  >
                    <component :is="showConfirmPassword ? EyeOff : Eye" class="w-4 h-4" />
                  </button>
                </div>
              </div>

              <!-- Checklist độ an toàn mật khẩu -->
              <div class="p-3 bg-black/40 border border-backrooms-border text-[11px] font-mono space-y-1 text-gray-400">
                <div class="flex items-center gap-1.5" :class="newPassword.length >= 6 ? 'text-emerald-400 font-bold' : ''">
                  <Check class="w-3.5 h-3.5" />
                  <span>{{ localeStore.t('Độ dài tối thiểu 6 ký tự', 'At least 6 characters long') }}</span>
                </div>
                <div class="flex items-center gap-1.5" :class="newPassword && newPassword === confirmPassword ? 'text-emerald-400 font-bold' : ''">
                  <Check class="w-3.5 h-3.5" />
                  <span>{{ localeStore.t('Hai mật khẩu hoàn toàn trùng khớp', 'Both passwords match') }}</span>
                </div>
              </div>

              <RetroButton
                type="submit"
                variant="primary"
                :disabled="isLoading"
                class="w-full"
              >
                <CheckCircle2 class="w-4 h-4" />
                <span>{{ isLoading ? localeStore.t('ĐANG LƯU MẬT KHẨU MỚI...', 'SAVING NEW PASSWORD...') : localeStore.t('HOÀN TẤT & ĐĂNG NHẬP LẠI', 'SAVE & RETURN TO LOGIN') }}</span>
              </RetroButton>
            </form>
          </div>

          <div class="flex items-center justify-between text-xs font-mono text-gray-400 pt-3 border-t border-backrooms-border">
            <RouterLink to="/login" class="hover:text-white flex items-center gap-1">
              <ArrowLeft class="w-3.5 h-3.5" />
              <span>{{ localeStore.t('Quay lại Đăng nhập', 'Back to Login') }}</span>
            </RouterLink>
          </div>
      </div>
    </div>
  </div>
</template>
