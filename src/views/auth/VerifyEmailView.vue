<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { 
  Mail, 
  Key, 
  Lock,
  CheckCircle2, 
  ArrowLeft, 
  RefreshCw, 
  Terminal
} from 'lucide-vue-next'
import TerminalAlert from '../../components/common/TerminalAlert.vue'
import RetroButton from '../../components/common/RetroButton.vue'
import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { authService } from '../../services/authService'
import { getTranslatedText } from '../../utils/autoTranslate'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const localeStore = useLocaleStore()

const email = ref('')
const otpCode = ref('')
const isLoading = ref(false)
const isResending = ref(false)
const resendCountdown = ref(60)
let timer: any = null

const notificationMessage = ref('')
const errorMessage = ref('')

// Mục đích xác thực: 'register' (kích hoạt & auto login) hoặc 'reset_password' (khôi phục mật khẩu)
const purpose = computed<'register' | 'reset_password'>(() => {
  if (route.query.purpose === 'reset_password') {
    return 'reset_password'
  }
  return 'register'
})

const isResetMode = computed(() => purpose.value === 'reset_password')

onMounted(() => {
  otpCode.value = ''
  if (route.query.email && typeof route.query.email === 'string') {
    email.value = route.query.email
  }

  if (isResetMode.value) {
    notificationMessage.value = localeStore.t(
      `Mã xác thực OTP đã được gửi tới ${email.value || 'email của bạn'}. Vui lòng nhập mã 6 chữ số bên dưới để tiếp tục đổi mật khẩu.`,
      `An OTP verification code has been sent to ${email.value || 'your email'}. Please enter the 6-digit code below to continue resetting your password.`
    )
  } else if (route.query.unverified === 'true') {
    notificationMessage.value = localeStore.t(
      `Hồ sơ [${email.value || 'này'}] chưa được kích hoạt. Mã OTP kích hoạt đã được gửi tới hộp thư của bạn. Vui lòng nhập mã bên dưới để mở khóa tài khoản.`,
      `Account [${email.value || 'this account'}] is not activated yet. An activation OTP has been sent to your inbox. Please enter the code below to unlock your account.`
    )
  } else {
    notificationMessage.value = localeStore.t(
      'Hồ sơ đã được khởi tạo! Vui lòng kiểm tra email và nhập mã OTP 6 chữ số bên dưới để tự động kích hoạt phiên làm việc.',
      'Account created! Please check your email and enter the 6-digit OTP code below to activate your session.'
    )
  }

  startCountdown()
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const startCountdown = () => {
  resendCountdown.value = 60
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (resendCountdown.value > 0) {
      resendCountdown.value--
    } else {
      clearInterval(timer)
    }
  }, 1000)
}

const handleVerifyOtp = async () => {
  errorMessage.value = ''
  notificationMessage.value = ''

  if (!email.value || !otpCode.value) {
    errorMessage.value = localeStore.t(
      'Vui lòng điền đầy đủ Email và Mã OTP 6 chữ số.',
      'Please enter your email and 6-digit OTP code.'
    )
    return
  }

  if (otpCode.value.trim().length !== 6) {
    errorMessage.value = localeStore.t(
      'Mã OTP phải có đúng 6 chữ số.',
      'OTP code must be exactly 6 digits.'
    )
    return
  }

  isLoading.value = true

  try {
    const resData = await authStore.verifyOtp({
      email: email.value.trim(),
      otpCode: otpCode.value.trim(),
      purpose: purpose.value
    })

    if (isResetMode.value) {
      // TRƯỜNG HỢP 1: QUÊN MẬT KHẨU -> XÁC MINH OTP THÀNH CÔNG THÌ SANG TRANG RESET PASSWORD
      notificationMessage.value = localeStore.t(
        'Mã OTP chính xác! Danh tính đã được xác thực an toàn. Đang chuyển sang màn hình đặt mật khẩu mới...',
        'OTP verified! Your identity has been confirmed. Redirecting to the new password screen...'
      )
      setTimeout(() => {
        router.push({
          path: '/reset-password',
          query: { 
            email: email.value.trim(), 
            resetToken: resData.resetToken || '',
            verified: 'true' 
          }
        })
      }, 800)
    } else {
      // TRƯỜNG HỢP 2: ĐĂNG KÝ TÀI KHOẢN MỚI -> XÁC MINH OTP THÀNH CÔNG THÌ DÙNG TOKEN VÀO HOME LUÔN
      notificationMessage.value = localeStore.t(
        'Xác thực OTP thành công! Đã kích hoạt tài khoản. Đang chuyển về Trang chủ...',
        'OTP verified! Your account is now active. Redirecting to the Home page...'
      )
      setTimeout(() => {
        router.push('/')
      }, 800)
    }
  } catch (err: any) {
    errorMessage.value =
      err?.message ||
      localeStore.t(
        'Mã xác thực OTP không chính xác hoặc đã hết hạn.',
        'The OTP code is invalid or has expired.'
      )
  } finally {
    isLoading.value = false
  }
}

const handleResendOtp = async () => {
  if (resendCountdown.value > 0) return

  if (!email.value) {
    errorMessage.value = localeStore.t(
      'Vui lòng nhập Email để nhận lại mã xác thực.',
      'Please enter your email to resend the verification code.'
    )
    return
  }

  isResending.value = true
  errorMessage.value = ''
  try {
    if (isResetMode.value) {
      await authService.resendForgotPasswordOtp(email.value.trim())
    } else {
      await authService.resendVerificationOtp(email.value.trim())
    }
    notificationMessage.value = localeStore.t(
      `Mã OTP mới đã được gửi tới hộp thư ${email.value}.`,
      `A new OTP code has been sent to ${email.value}.`
    )
    startCountdown()
  } catch (err: any) {
    errorMessage.value =
      err?.message ||
      localeStore.t(
        'Không thể gửi lại mã OTP. Vui lòng thử lại sau.',
        'Unable to resend OTP code. Please try again later.'
      )
  } finally {
    isResending.value = false
  }
}
</script>

<template>
  <div class="space-y-8 py-4 max-w-xl mx-auto font-terminal">
    <!-- CỬA SỔ RETRO WINDOW: FORM XÁC THỰC EMAIL OTP -->
    <div 
      class="border-2 bg-backrooms-surface shadow-2xl overflow-hidden"
      :class="isResetMode ? 'border-amber-600/60' : 'border-emerald-900/60'"
    >
      <!-- Titlebar Cửa sổ -->
      <div 
        class="px-4 py-2 border-b flex items-center justify-between text-xs font-bold select-none"
        :class="isResetMode 
          ? 'bg-gradient-to-r from-amber-950 via-backrooms-surface to-amber-950 border-amber-800/60 text-amber-400' 
          : 'bg-gradient-to-r from-emerald-950 via-backrooms-surface to-emerald-950 border-emerald-800/60 text-emerald-400'"
      >
        <div class="flex items-center gap-2">
          <Terminal class="w-4 h-4" />
          <span>
            {{ isResetMode
              ? localeStore.t('XÁC MINH OTP ĐỔI MẬT KHẨU', 'PASSWORD RESET OTP VERIFICATION')
              : localeStore.t('XÁC THỰC OTP HỘP THƯ', 'EMAIL OTP VERIFICATION') }}
          </span>
        </div>
      </div>

      <!-- FORM NHẬP OTP -->
      <div class="p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div>
              <span 
                class="text-[11px] font-mono font-bold block uppercase tracking-wider"
                :class="isResetMode ? 'text-amber-400' : 'text-emerald-400'"
              >
                {{ isResetMode
                  ? localeStore.t('BƯỚC 2: XÁC MINH MÃ OTP', 'STEP 2: OTP VERIFICATION')
                  : localeStore.t('KÍCH HOẠT TÀI KHOẢN', 'ACCOUNT ACTIVATION') }}
              </span>
              <h2 class="text-xl font-classic font-bold text-white mt-0.5">
                {{ isResetMode
                  ? localeStore.t('NHẬP MÃ OTP KHÔI PHỤC', 'ENTER RECOVERY OTP CODE')
                  : localeStore.t('XÁC THỰC MÃ OTP HỘP THƯ', 'VERIFY EMAIL OTP CODE') }}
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
            <form @submit.prevent="handleVerifyOtp" class="space-y-4">
              <!-- FIELD EMAIL (KHÓA / READ-ONLY) -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
                    {{ localeStore.t('ĐỊA CHỈ EMAIL TIẾP NHẬN OTP:', 'OTP RECIPIENT EMAIL:') }}
                  </label>
                  <span class="text-[10px] font-mono text-gray-500 uppercase flex items-center gap-1 select-none">
                    <Lock class="w-3 h-3 text-gray-500" />
                    <span>{{ localeStore.t('CỐ ĐỊNH', 'READ-ONLY') }}</span>
                  </span>
                </div>
                <div class="relative">
                  <Mail class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input 
                    :value="email || localeStore.t('chua_xac_dinh@theemptyroom.vn', 'unknown@theemptyroom.vn')"
                    type="email" 
                    readonly
                    tabindex="-1"
                    :title="localeStore.t('Địa chỉ email đã được cố định theo phiên xác thực, không thể chỉnh sửa', 'Email address is locked for this verification session')"
                    class="w-full bg-black/60 border border-backrooms-border/70 pl-9 pr-3 py-2 text-xs font-mono text-gray-400 cursor-not-allowed select-none focus:outline-none"
                  />
                </div>
              </div>

              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs font-mono">
                  <label class="text-gray-300 uppercase font-bold">
                    {{ localeStore.t('MÃ XÁC THỰC OTP (6 CHỮ SỐ):', '6-DIGIT OTP CODE:') }}
                  </label>
                  <span v-if="resendCountdown > 0" class="text-gray-500 text-[11px]">
                    {{ localeStore.t(`Hiệu lực: ${resendCountdown}s`, `Resend in: ${resendCountdown}s`) }}
                  </span>
                </div>

                <div class="relative">
                  <Key class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="otpCode"
                    type="text" 
                    maxlength="6"
                    placeholder="849201"
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-3 py-2 text-base font-mono tracking-widest font-bold focus:outline-none placeholder:text-gray-600"
                    :class="isResetMode ? 'text-amber-400 focus:border-amber-400' : 'text-emerald-400 focus:border-emerald-500'"
                    required
                    autofocus
                  />
                </div>
              </div>

              <RetroButton
                type="submit"
                variant="primary"
                :disabled="isLoading"
                class="w-full"
                :class="isResetMode 
                  ? '!bg-amber-500 !border-amber-400 !text-black hover:!bg-amber-400' 
                  : '!bg-emerald-600 !border-emerald-500 !text-white hover:!bg-emerald-500'"
              >
                <CheckCircle2 class="w-4 h-4" />
                <span>
                  {{ isLoading 
                    ? localeStore.t('ĐANG KIỂM TRA MÃ...', 'VERIFYING CODE...') 
                    : isResetMode 
                      ? localeStore.t('XÁC NHẬN OTP & TIẾP TỤC ĐẶT MẬT KHẨU', 'VERIFY OTP & RESET PASSWORD') 
                      : localeStore.t('KÍCH HOẠT & ĐĂNG NHẬP NGAY', 'ACTIVATE & SIGN IN') 
                  }}
                </span>
              </RetroButton>
            </form>
          </div>

          <!-- Chân Form -->
          <div class="flex items-center justify-between text-xs font-mono text-gray-400 pt-3 border-t border-backrooms-border">
            <RouterLink to="/login" class="hover:text-white flex items-center gap-1">
              <ArrowLeft class="w-3.5 h-3.5" />
              <span>{{ localeStore.t('Quay lại Đăng nhập', 'Back to Login') }}</span>
            </RouterLink>

            <button 
              type="button" 
              @click="handleResendOtp" 
              :disabled="isResending || resendCountdown > 0"
              class="text-backrooms-yellow hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:hover:no-underline"
            >
              <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isResending }" />
              <span>
                {{ isResending
                  ? localeStore.t('Đang gửi...', 'Sending...')
                  : resendCountdown > 0
                    ? localeStore.t(`Gửi lại mã sau (${resendCountdown}s)`, `Resend code (${resendCountdown}s)`)
                    : localeStore.t('Gửi lại mã OTP', 'Resend OTP code') }}
              </span>
            </button>
          </div>
      </div>
    </div>
  </div>
</template>
