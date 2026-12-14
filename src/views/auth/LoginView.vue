<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { 
  User, 
  Lock, 
  Eye, 
  EyeOff, 
  Terminal, 
  LogIn
} from 'lucide-vue-next'

import { useAuthStore } from '../../stores/auth'
import { useLocaleStore } from '../../stores/locale'
import { isLocalhost } from '../../utils/env'
import { sampleProfileUser } from '../../data/samples'
import { getTranslatedText } from '../../utils/autoTranslate'
import { API_ERROR_CODES, getApiErrorMessage, getErrorCode } from '../../utils/apiErrors'
import TerminalAlert from '../../components/common/TerminalAlert.vue'
import RetroButton from '../../components/common/RetroButton.vue'
import ForgotPasswordModal from '../../components/auth/ForgotPasswordModal.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const localeStore = useLocaleStore()
const showLocalDemo = isLocalhost()

const handleDemoLogin = () => {
  if (!showLocalDemo) return
  authStore.setAuth(sampleProfileUser, 'demo-localhost-token')
  router.push('/profile')
}

const showPassword = ref(false)
const isLoading = ref(false)
const isForgotModalOpen = ref(false)
const notificationMessage = ref('')
const errorMessage = ref('')

onMounted(() => {
  if (authStore.isAuthenticated) {
    if (authStore.isAdmin) {
      router.replace('/admin/dashboard')
    } else {
      router.replace('/profile')
    }
    return
  }
  if (route.query.accountDeleted === 'true') {
    notificationMessage.value = localeStore.t(
      '[HỒ SƠ ĐÃ XÓA] Toàn bộ dữ liệu tài khoản đã được xóa an toàn khỏi máy chủ.',
      '[ACCOUNT DELETED] All account data has been safely removed from the server.'
    )
  }
  if (route.query.resetSuccess === 'true') {
    notificationMessage.value = localeStore.t(
      '[ĐỔI MẬT KHẨU THÀNH CÔNG] Mật khẩu mới đã được cập nhật an toàn. Vui lòng đăng nhập lại.',
      '[PASSWORD RESET SUCCESSFUL] Your new password has been updated securely. Please sign in again.'
    )
  }
  if (route.query.passwordChanged === 'true') {
    notificationMessage.value = localeStore.t(
      '[ĐỔI MẬT KHẨU THÀNH CÔNG] Toàn bộ phiên đăng nhập cũ đã được thu hồi để bảo mật. Vui lòng đăng nhập lại bằng mật khẩu mới.',
      '[PASSWORD CHANGED] All previous sessions have been revoked for security. Please sign in with your new password.'
    )
  }
  if (route.query.reason === 'session_revoked') {
    errorMessage.value = localeStore.t(
      '[PHIÊN ĐÃ BỊ THU HỒI] Phiên đăng nhập của bạn đã hết hạn, bị đăng xuất hoặc bị thu hồi do thay đổi bảo mật/quyền hạn. Vui lòng đăng nhập lại.',
      '[SESSION REVOKED] Your session expired or was revoked due to security or permission changes. Please sign in again.'
    )
  }
  if (route.query.forgot === 'true') {
    isForgotModalOpen.value = true
  }
})

const loginData = ref({
  usernameOrEmail: '',
  password: ''
})

const handleLogin = async () => {
  errorMessage.value = ''
  notificationMessage.value = ''

  if (!loginData.value.usernameOrEmail || !loginData.value.password) {
    errorMessage.value = localeStore.t(
      'Vui lòng nhập Tên đăng nhập / Email và Mật khẩu.',
      'Please enter your Username / Email and Password.'
    )
    return
  }

  isLoading.value = true
  try {
    await authStore.login({
      usernameOrEmail: loginData.value.usernameOrEmail.trim(),
      password: loginData.value.password
    })

    // Tự động phân luồng: Admin chuyển ngay sang trang Admin Dashboard
    if (authStore.isAdmin) {
      const redirectPath = (typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/admin'))
        ? route.query.redirect
        : '/admin/dashboard'
      router.push(redirectPath)
    } else {
      const redirectPath = (typeof route.query.redirect === 'string' && !route.query.redirect.startsWith('/admin'))
        ? route.query.redirect
        : '/profile'
      router.push(redirectPath)
    }
  } catch (err: any) {
    const errCode = getErrorCode(err)

    if (errCode === API_ERROR_CODES.AUTH_UNVERIFIED || err?.requiresVerification || err?.data?.requiresVerification) {
      const unverifiedEmail = err?.email || err?.data?.email || loginData.value.usernameOrEmail.trim()
      notificationMessage.value = localeStore.t(
        '[CHƯA XÁC THỰC EMAIL] Tài khoản chưa kích hoạt. Đang chuyển hướng sang trang xác minh OTP...',
        '[EMAIL NOT VERIFIED] Your account is not activated yet. Redirecting to OTP verification...'
      )
      setTimeout(() => {
        router.push({
          path: '/verify-email',
          query: {
            email: unverifiedEmail,
            purpose: 'register',
            unverified: 'true'
          }
        })
      }, 800)
      return
    }

    const ban = err?.banInfo || err?.data?.banInfo || authStore.banInfo
    if (errCode === API_ERROR_CODES.AUTH_BANNED || ban) {
      errorMessage.value = localeStore.t(
        `[TRUY CẬP BỊ TỪ CHỐI] Tài khoản này đã bị khóa: ${ban?.reason || err?.message || 'Vi phạm điều khoản'}. Thời hạn: ${ban?.durationText || 'Vĩnh viễn'}.${ban?.note ? ' Ghi chú: ' + ban.note : ''}`,
        `[ACCESS DENIED] This account has been suspended: ${ban?.reason || err?.message || 'Terms violation'}. Duration: ${ban?.durationText || 'Permanent'}.${ban?.note ? ' Note: ' + ban.note : ''}`
      )
    } else if (errCode === API_ERROR_CODES.ALREADY_ONLINE || err?.status === 409) {
      errorMessage.value = localeStore.t(
        `[PHIÊN ĐĂNG NHẬP TRÙNG] ${err?.message || 'Tài khoản này đang đăng nhập trên một trình duyệt web khác. Vui lòng đăng xuất phiên cũ hoặc chờ 90 giây trước khi thử lại.'}`,
        `[CONCURRENT SESSION] ${err?.message || 'This account is currently signed in on another web browser. Please log out there or wait 90 seconds before retrying.'}`
      )
    } else {
      errorMessage.value = getApiErrorMessage(
        err,
        localeStore.locale,
        'Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.',
        'Login failed. Please check your credentials.'
      )
    }
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="space-y-8 py-4 max-w-xl mx-auto font-terminal">
    <!-- CỬA SỔ RETRO WINDOW: FORM ĐĂNG NHẬP -->
    <div class="border-2 border-backrooms-border bg-backrooms-surface shadow-2xl overflow-hidden">
      <!-- Titlebar Cửa sổ -->
      <div class="bg-gradient-to-r from-backrooms-carpet via-backrooms-surface-light to-backrooms-carpet px-4 py-2 border-b border-backrooms-border flex items-center justify-between text-xs font-bold text-backrooms-yellow select-none">
        <div class="flex items-center gap-2">
          <Terminal class="w-4 h-4 text-backrooms-rec" />
          <span>{{ localeStore.t('ĐĂNG NHẬP HỆ THỐNG', 'SYSTEM LOGIN') }}</span>
        </div>
      </div>

      <!-- FORM ĐĂNG NHẬP -->
      <div class="p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div>
              <h2 class="text-xl sm:text-2xl font-classic font-bold text-white">
                {{ localeStore.t('ĐĂNG NHẬP HỆ THỐNG', 'SYSTEM LOGIN') }}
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
            <form @submit.prevent="handleLogin" class="space-y-4">
              <div class="space-y-1">
                <label class="text-xs font-mono text-gray-300 uppercase block font-bold">
                  {{ localeStore.t('TÊN ĐĂNG NHẬP HOẶC EMAIL:', 'USERNAME OR EMAIL:') }}
                </label>
                <div class="relative">
                  <User class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="loginData.usernameOrEmail"
                    type="text" 
                    :placeholder="localeStore.t('Nhập tên đăng nhập hoặc email...', 'Enter username or email...')"
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
                  />
                </div>
              </div>

              <div class="space-y-1">
                <div class="flex justify-between items-center text-xs font-mono">
                  <label class="text-gray-300 uppercase font-bold">{{ localeStore.t('MẬT KHẨU:', 'PASSWORD:') }}</label>
                  <button 
                    type="button"
                    @click="isForgotModalOpen = true" 
                    class="text-backrooms-yellow hover:underline text-[11px] cursor-pointer bg-transparent border-0 p-0"
                  >
                    {{ localeStore.t('Quên mật khẩu?', 'Forgot password?') }}
                  </button>
                </div>
                <div class="relative">
                  <Lock class="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    v-model="loginData.password"
                    :type="showPassword ? 'text' : 'password'" 
                    :placeholder="localeStore.t('Nhập mật khẩu an toàn...', 'Enter your password...')"
                    class="w-full bg-backrooms-dark border border-backrooms-border pl-9 pr-10 py-2 text-xs font-mono text-white focus:outline-none focus:border-backrooms-yellow placeholder:text-gray-600"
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

              <RetroButton 
                type="submit"
                variant="bevel"
                :disabled="isLoading"
                class="w-full"
              >
                <LogIn class="w-4 h-4 text-backrooms-rec" />
                <span>{{ isLoading ? localeStore.t('ĐANG XÁC THỰC...', 'AUTHENTICATING...') : localeStore.t('XÁC NHẬN ĐĂNG NHẬP', 'LOGIN') }}</span>
              </RetroButton>

              <!-- Nút Test Demo Account (Chỉ hiển thị khi đang ở localhost) -->
              <button
                v-if="showLocalDemo"
                type="button"
                @click="handleDemoLogin"
                class="w-full py-2.5 border border-emerald-500/70 bg-emerald-950/50 hover:bg-emerald-500 hover:text-black text-emerald-300 font-bold text-xs font-mono uppercase tracking-wider transition cursor-pointer"
              >
                {{ localeStore.t('DÙNG TÀI KHOẢN DEMO (LOCALHOST)', 'TEST DEMO ACCOUNT (LOCALHOST)') }}
              </button>
            </form>
          </div>

          <div class="border-t border-backrooms-border pt-4 text-center text-xs font-mono text-gray-400">
            {{ localeStore.t('Chưa có hồ sơ khảo sát viên?', "Don't have an operative account?") }}
            <RouterLink to="/register" class="text-backrooms-yellow font-bold underline ml-1 hover:text-white">
              {{ localeStore.t('Đăng ký tài khoản mới »', 'Create a new account »') }}
            </RouterLink>
          </div>
      </div>
    </div>

    <!-- Modal Quên Mật Khẩu (Điền Email) -->
    <ForgotPasswordModal
      :is-open="isForgotModalOpen"
      @close="isForgotModalOpen = false"
    />
  </div>
</template>
