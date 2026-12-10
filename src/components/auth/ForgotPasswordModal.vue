<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Mail, Send, ShieldAlert } from 'lucide-vue-next'
import RetroModal from '../common/RetroModal.vue'
import RetroButton from '../common/RetroButton.vue'
import TerminalAlert from '../common/TerminalAlert.vue'
import { authService } from '../../services/authService'
import { useLocaleStore } from '../../stores/locale'
import { getTranslatedText } from '../../utils/autoTranslate'

const props = defineProps<{
  isOpen: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const router = useRouter()
const localeStore = useLocaleStore()
const email = ref('')
const isLoading = ref(false)
const errorMessage = ref('')

const handleSendOtp = async () => {
  errorMessage.value = ''

  if (!email.value.trim()) {
    errorMessage.value = localeStore.t(
      'Vui lòng nhập địa chỉ Email đã đăng ký hồ sơ.',
      'Please enter your registered email address.'
    )
    return
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email.value.trim())) {
    errorMessage.value = localeStore.t(
      'Định dạng email không hợp lệ.',
      'Invalid email format.'
    )
    return
  }

  isLoading.value = true
  try {
    const targetEmail = email.value.trim()
    await authService.forgotPassword({ email: targetEmail })
    emit('close')
    // Chuyển hướng sang trang xác thực OTP với purpose = reset_password
    router.push({
      path: '/verify-email',
      query: { 
        email: targetEmail, 
        purpose: 'reset_password',
        sent: 'true' 
      }
    })
  } catch (err: any) {
    const rawMsg = err?.response?.data?.message || err?.message || ''
    if (rawMsg.includes('404') || err?.status === 404) {
      errorMessage.value = localeStore.t(
        'Không tìm thấy máy chủ xử lý (404). Vui lòng kiểm tra lại kết nối hệ thống.',
        'Server endpoint not found (404). Please check your server connection.'
      )
    } else if (err?.errors && Array.isArray(err.errors) && err.errors.length > 0) {
      errorMessage.value = err.errors.join('; ')
    } else {
      errorMessage.value =
        rawMsg ||
        localeStore.t(
          'Không thể gửi mã OTP khôi phục. Vui lòng thử lại.',
          'Unable to send recovery OTP code. Please try again.'
        )
    }
  } finally {
    isLoading.value = false
  }
}

const handleClose = () => {
  errorMessage.value = ''
  emit('close')
}
</script>

<template>
  <RetroModal
    :is-open="isOpen"
    :title="localeStore.t('KHÔI PHỤC MẬT KHẨU', 'FORGOT PASSWORD')"
    :subtitle="localeStore.t('Nhập email tài khoản để nhận mã OTP xác minh danh tính', 'Enter your account email to receive an identity verification OTP')"
    max-width="max-w-md"
    @close="handleClose"
  >
    <div class="space-y-5 text-xs font-mono">
      <div class="space-y-2">
        <div class="p-3 bg-black/60 border border-backrooms-border rounded space-y-1.5">
          <div class="text-[11px] font-bold text-backrooms-yellow uppercase flex items-center gap-1.5">
            <ShieldAlert class="w-4 h-4 text-backrooms-yellow" />
            <span>{{ localeStore.t('XÁC THỰC BẢO MẬT HAI LỚP', 'TWO-FACTOR SECURITY VERIFICATION') }}</span>
          </div>
          <p class="text-[11px] text-gray-400 font-sans leading-relaxed">
            {{ localeStore.t(
              'Hệ thống sẽ gửi một mã OTP gồm 6 chữ số đến hộp thư của bạn để xác thực quyền sở hữu trước khi cho phép đặt mật khẩu mới.',
              'We will send a 6-digit OTP code to your inbox to verify account ownership before allowing you to set a new password.'
            ) }}
          </p>
        </div>
      </div>

      <TerminalAlert
        v-if="errorMessage"
        type="error"
        :message="getTranslatedText(errorMessage, localeStore.locale, { allowSingleWordEnToVi: true })"
      />

      <!-- Form nhập email -->
      <form @submit.prevent="handleSendOtp" class="space-y-4">
        <div class="space-y-1.5">
          <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
            {{ localeStore.t('ĐỊA CHỈ EMAIL ĐÃ ĐĂNG KÝ *:', 'REGISTERED EMAIL ADDRESS *:') }}
          </label>
          <div class="relative">
            <Mail class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="email"
              type="email"
              :placeholder="localeStore.t('nhap.email@theemptyroom.vn', 'enter.email@theemptyroom.vn')"
              class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600 transition"
              required
              autofocus
            />
          </div>
        </div>

        <div class="pt-2 border-t border-backrooms-border flex items-center justify-end gap-3">
          <button
            type="button"
            @click="handleClose"
            class="px-4 py-2 border border-backrooms-border bg-backrooms-surface text-gray-400 hover:text-white hover:border-gray-400 text-xs font-mono transition cursor-pointer"
          >
            {{ localeStore.t('HỦY BỎ', 'CANCEL') }}
          </button>

          <RetroButton
            type="submit"
            variant="bevel"
            :disabled="isLoading"
            class="px-5 py-2"
          >
            <Send class="w-3.5 h-3.5 text-backrooms-rec" />
            <span>{{ isLoading ? localeStore.t('ĐANG GỬI...', 'SENDING...') : localeStore.t('GỬI MÃ OTP', 'SEND OTP') }}</span>
          </RetroButton>
        </div>
      </form>
    </div>
  </RetroModal>
</template>
